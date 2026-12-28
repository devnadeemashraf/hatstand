import fs from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { mark } from './src/brand.ts'
import { icon, type IconName } from './src/icons.ts'

/**
 * The public address, used for canonical links, share images and the sitemap.
 * Set SITE_URL once there is a custom domain. Until then Render supplies the address it gave the site.
 */
const SITE = (process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:4173').replace(
  /\/$/,
  '',
)

/** Values for `<!--if:name-->…{{url}}…<!--end-->` blocks. A block without a value is left out. */
const OPTIONAL: Record<string, string | undefined> = {
  repo: process.env.REPO_URL || 'https://github.com/devnadeemashraf/hatstand',
  sponsor: process.env.SPONSOR_URL,
  google: process.env.GOOGLE_SITE_VERIFICATION,
}

/** Every page search engines should know, with the day its content last changed. */
const PAGES: Record<string, string> = {
  '': '2026-12-29',
  'resume-templates/': '2026-12-29',
  'ats-friendly-resume/': '2026-12-29',
  'tailor-your-resume/': '2026-12-29',
  'latex-resume/': '2026-12-29',
  'open-source-resume-builder/': '2026-12-29',
}
const HIDDEN = { app: 'app/index.html', lost: '404.html' }

const robots = `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.entries(PAGES)
  .map(([path, day]) => `  <url><loc>${SITE}/${path}</loc><lastmod>${day}</lastmod></url>`)
  .join('\n')}
</urlset>
`

/** Fills in the shared pieces of the static pages, and writes robots.txt and the sitemap. */
const site = (): Plugin => ({
  name: 'hatstand-site',
  transformIndexHtml: {
    order: 'pre',
    handler: (html, { path }) => {
      const include = (s: string): string =>
        s.replace(/<!--include:([\w-]+)-->/g, (_, name) =>
          include(fs.readFileSync(`site/partials/${name}.html`, 'utf8')),
        )
      const page = path.replace(/^\//, '').replace(/index\.html$/, '')
      return include(html)
        .replace(/<!--if:(\w+)-->([\s\S]*?)<!--end-->/g, (_, name, body) =>
          OPTIONAL[name] ? body.replaceAll('{{url}}', OPTIONAL[name]) : '',
        )
        .replaceAll('{{mark}}', mark())
        .replace(/\{\{icon:(\w+)(?::(\d+))?\}\}/g, (_, name, size) =>
          icon(name as IconName, Number(size) || 20),
        )
        .replaceAll('{{updated}}', PAGES[page] ?? '')
        .replaceAll('{{site}}', SITE)
    },
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots })
    this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap })
  },
})

/**
 * While starting, the Typst compiler turns a few constant strings such as 'return 0' into functions. The Content
 * Security Policy in render.yaml forbids running text as code, so this hands it the same functions ready-made.
 * Anything not in the list is refused, with its text in the error.
 */
const withoutEval = (): Plugin => ({
  name: 'hatstand-typst-without-eval',
  transform(code, id) {
    if (!/typst_ts_web_compiler\.mjs(\?|$)/.test(id)) return
    const calls = [
      'new Function(getStringFromWasm0(arg0, arg1));',
      'new Function(getStringFromWasm0(arg0, arg1), getStringFromWasm0(arg2, arg3));',
    ]
    if (!calls.every(c => code.includes(c)))
      this.error('The Typst compiler changed. Check whether withoutEval is still needed.')
    const table = `
function readyMade(...parts) {
  const text = parts.at(-1)
  if (text === 'return 0') return () => 0
  if (text === 'return true') return () => true
  if (text === 'return this') return () => globalThis
  if (text === 'return path') return path => path
  if (text.startsWith("throw new Error('Dummy ")) return () => { throw new Error('Typst has no file or package access here.') }
  throw new Error('The Typst compiler asked to run: ' + text)
}
`
    const patched = calls.reduce((all, c) => all.replace(c, c.replace('new Function', 'readyMade')), code)
    return { code: patched + table, map: null }
  },
})

export default defineConfig({
  plugins: [site(), withoutEval(), react()],
  optimizeDeps: { exclude: ['@myriaddreamin/typst-ts-web-compiler', '@myriaddreamin/typst-ts-renderer'] },
  build: {
    rolldownOptions: {
      input: {
        ...Object.fromEntries(Object.keys(PAGES).map(p => [p.replace('/', '') || 'home', `${p}index.html`])),
        ...HIDDEN,
      },
    },
  },
})
