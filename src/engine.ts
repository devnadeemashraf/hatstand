// Typst in the browser: JSON in, page SVG + item positions out.
import { createTypstCompiler, createTypstRenderer } from '@myriaddreamin/typst.ts'
import compilerWasm from '@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm?url'
import rendererWasm from '@myriaddreamin/typst-ts-renderer/pkg/typst_ts_renderer_bg.wasm?url'

export const PAGE = { a4: { w: 595.28, h: 841.89 }, 'us-letter': { w: 612, h: 792 } } as const
export type Span = { y0: number; y1: number }
export type Drawn = {
  svg: string
  spans: Record<string, Span>
  pages: number
  end: number
  ms: number
  /** Changes when the page becomes a different page, not when a line is edited. */ look?: string
  /** The version it shows. The page catches up with a switch a moment later. */ of?: string | null
}
type Mark = { id: string; edge: 'start' | 'end'; page: number; y: number }

let compiler = createTypstCompiler(),
  renderer = createTypstRenderer()
const faces = [
  'NewCM10-Regular.otf',
  'NewCM10-Bold.otf',
  'NewCM10-Italic.otf',
  'NewCM10-BoldItalic.otf',
  'Lato-Regular.ttf',
  'Lato-Bold.ttf',
  'Lato-Italic.ttf',
  'Lato-BoldItalic.ttf',
  'LibertinusSerif-Regular.otf',
  'LibertinusSerif-Bold.otf',
  'LibertinusSerif-Italic.otf',
  'LibertinusSerif-BoldItalic.otf',
]
const get = async (url: string) => {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${url}: ${r.status}`)
  return r
}

/**
 * Hands the fonts straight to the engine. The library's own `loadFonts` evaluates a string as code,
 * which the Content Security Policy in render.yaml rightly forbids.
 */
const withFonts = (fonts: Uint8Array[]) =>
  Object.assign(
    async (_: unknown, ctx: { builder: { add_raw_font(font: Uint8Array): Promise<void> } }) => {
      for (const font of fonts) await ctx.builder.add_raw_font(font)
    },
    { _kind: 'fontLoader', _preloadRemoteFontOptions: { assets: false } },
  ) as never

let ready: Promise<void> | undefined
export const start = () =>
  (ready ??= (async () => {
    compiler = createTypstCompiler()
    renderer = createTypstRenderer() // A half-started engine is never reused: a second start on the same one can lock it for good.
    const [tpl, ...fonts] = (await Promise.all([
      get('/template.typ').then(r => r.text()),
      ...faces.map(f => get(`/fonts/${f}`).then(async r => new Uint8Array(await r.arrayBuffer()))),
    ])) as [string, ...Uint8Array[]]
    // Both have to settle, even when one fails. Starting again while a WebAssembly module is still loading would give it
    // two memories, and the engine then breaks at random.
    const parts = await Promise.allSettled([
      compiler.init({
        beforeBuild: [withFonts(fonts)],
        getModule: () => ({ module_or_path: compilerWasm }) as never,
      }),
      renderer.init({ getModule: () => ({ module_or_path: rendererWasm }) as never }),
    ])
    for (const part of parts) if (part.status === 'rejected') throw part.reason
    compiler.addSource('/main.typ', tpl)
    // The live editor uses the same faces, so have them ready before the first click.
    await Promise.allSettled(
      ['New Computer Modern', 'Lato', 'Libertinus Serif'].flatMap(f =>
        ['', '700 ', 'italic '].map(s => document.fonts.load(`${s}12px "${f}"`)),
      ),
    )
  })().catch(e => {
    ready = undefined
    throw e
  })) // So that "Try again" really tries again.

/** False once a start has failed. */
export const running = () => ready !== undefined

let line: Promise<unknown> = Promise.resolve()
const queued = <T>(f: () => Promise<T>): Promise<T> => {
  const p = line.then(f, f)
  line = p.catch(() => {})
  return p
}

/** Draws the page. If a loaded engine breaks, it is replaced and the page is drawn again, so nobody has to notice. */
export const draw = (data: { style: { paper: string } }): Promise<Drawn> =>
  queued(async () => {
    await start()
    try {
      return await once(data)
    } catch (e) {
      console.warn('Restarting the page engine', e)
      ready = undefined
      await start()
      return once(data)
    }
  })
async function once(data: { style: { paper: string } }): Promise<Drawn> {
  const t = performance.now(),
    { w, h } = PAGE[data.style.paper as keyof typeof PAGE]
  compiler.mapShadow('/data.json', new TextEncoder().encode(JSON.stringify(data)))
  const { marks, vec } = await compiler.runWithWorld({ mainFilePath: '/main.typ' }, async w => {
    await w.compile({ diagnostics: 'unix' })
    const marks: Mark[] = await w.query({ selector: '<mark>', field: 'value' }),
      v = (await w.vector({ diagnostics: 'none' })) as unknown as { result?: Uint8Array }
    return { marks, vec: v.result ?? (v as unknown as Uint8Array) }
  })
  const raw = await renderer.renderSvg({
    format: 'vector',
    artifactContent: vec,
    data_selection: { body: true, defs: true, css: false, js: false },
  })
  const pages = Math.max(1, ...marks.map(m => m.page)),
    svg = raw.replace(/viewBox="[^"]*"/, `viewBox="0 0 ${w} ${h * pages}"`) // Typst rounds the page up to whole points.
  const spans: Record<string, Span> = {}
  for (const m of marks) {
    const y = m.y + (m.page - 1) * h
    if (m.edge === 'start') spans[m.id] = { y0: y, y1: y }
    else spans[m.id].y1 = y
  }
  const end = Math.max(0, ...Object.values(spans).map(s => s.y1))
  return { svg, spans, end, pages, ms: performance.now() - t }
}

export const pdf = (data: object): Promise<Uint8Array> =>
  queued(async () => {
    await start()
    compiler.mapShadow('/data.json', new TextEncoder().encode(JSON.stringify(data)))
    return compiler.runWithWorld({ mainFilePath: '/main.typ' }, async w => {
      await w.compile({})
      const p = (await w.pdf({ diagnostics: 'none' })) as unknown as { result?: Uint8Array }
      return p.result ?? (p as unknown as Uint8Array)
    })
  })
