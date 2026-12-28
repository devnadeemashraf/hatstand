// Hatstand: the start screen and the editor frame.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Tooltip } from 'radix-ui'
import { AnimatePresence, MotionConfig } from 'motion/react'
import { enter, latest, picked } from './live.ts'
import { draw, PAGE, running, start, type Drawn } from './engine.ts'
import { resolve, styleOf, toTemplate, type Resume } from './model.ts'
import { screenData } from './screen.ts'
import { demo } from './data/demo.ts'
import { tagOf } from './brand.ts'
import { IconButton, Mark, Icon } from './ui.tsx'
import { readBackup } from './backup.ts'
import { plain } from './markup.ts'
import { fromTemplate, TEMPLATES } from './data/templates.ts'
import {
  dropKept,
  focusOn,
  load,
  openKept,
  restore,
  setStyle,
  toast,
  tuck,
  useApp,
  useSmall,
} from './store.ts'
import { Page } from './Page.tsx'
import { Bar } from './Bar.tsx'
import { Sidebar } from './Sidebar.tsx'
import { Inspector } from './Inspector.tsx'
import { FormatBar, SmartMenu } from './Inline.tsx'
import { Overlays, useKeys } from './Overlays.tsx'
import { Safety } from './Safety.tsx'

type Choice = { id: string; name: string; note: string; make: () => Resume; as?: string | null }
const CHOICES: Choice[] = [
  ...TEMPLATES.map(t => ({ id: t.id, name: t.name, note: t.note, make: () => fromTemplate(t.id) })),
  {
    id: 'example',
    name: 'Example',
    note: 'Finished, with three versions',
    make: () => structuredClone(demo),
    as: 'studio',
  },
]
/** To work with your own resume, export `sample` from src/data/mine.local.ts. Git ignores the file and builds leave it out. */
if (import.meta.env.DEV)
  for (const [path, get] of Object.entries(import.meta.glob<{ sample: Resume }>('./data/*.local.ts'))) {
    const { sample } = await get()
    CHOICES.push({
      id: path,
      name: 'My resume',
      note: 'Development only',
      make: () => structuredClone(sample),
    })
  }
const WAIT = '<span class="wait"><i></i><i></i><i></i><i></i><i></i></span>'
const thumbs: Record<string, Drawn> = {}
const ago = (at: number) => {
  const d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 864e5)
  return d <= 0
    ? 'Edited today'
    : d === 1
      ? 'Edited yesterday'
      : `Edited ${new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`
}
function Start() {
  const small = useSmall(),
    shelf = useApp(s => s.shelf),
    [, tick] = useState(0),
    [bad, setBad] = useState(false),
    [turn, again] = useState(0),
    [oops, setOops] = useState(''),
    file = useRef<HTMLInputElement>(null)
  useEffect(() => {
    let live = true
    setBad(false)
    ;(async () => {
      for (const [id, data] of [
        ...shelf.map(k => [k.id + k.at, () => toTemplate(k.doc, k.active)] as const),
        ...CHOICES.map(c => [c.id, () => toTemplate(c.make(), c.as ?? null)] as const),
      ])
        if (!thumbs[id]) {
          try {
            thumbs[id] = await draw(data())
          } catch (e) {
            if (!running()) throw e
            console.error(e) // Only this sheet is damaged, so carry on with the rest.
          }
          if (live) tick(n => n + 1)
        }
    })().catch(e => {
      console.error(e)
      if (live) setBad(true)
    })
    return () => {
      live = false
    }
  }, [shelf, turn])
  const pick = async (f?: File) => {
    if (!f) return
    try {
      restore(readBackup(await f.text()))
    } catch (e) {
      setOops((e as Error).message)
    }
  }
  const sheet = (id: string, kept?: string) => (
    <span
      className="thumb"
      aria-hidden
      dangerouslySetInnerHTML={{
        __html: thumbs[id]?.svg ?? (kept && kept === latest.rid ? latest.svg : WAIT),
      }}
      data-drawn={!!thumbs[id] || undefined}
    />
  )
  const take = (id: string, tile: HTMLElement, change: () => void) =>
    enter(tile, () => {
      picked.drawn = thumbs[id] ?? null
      change()
    })
  const touch = matchMedia('(pointer: coarse)').matches,
    order = small ? CHOICES.filter(c => c.id === 'example') : CHOICES
  return (
    <div className="start">
      <header className="bar">
        <div className="where">
          <a href="/" className="word">
            <Mark /> Hatstand
          </a>
        </div>
        <div className="tools">
          <button className="btn" onClick={() => file.current?.click()}>
            <Icon n="open" size={16} /> Open a backup
          </button>
          <input
            ref={file}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={e => {
              setOops('')
              pick(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>
      </header>
      <main>
        {oops && (
          <p className="notice" role="alert">
            {oops}
          </p>
        )}
        {bad && (
          <p className="notice" role="alert">
            The page engine didn’t load. Check your connection.{' '}
            <button className="link" onClick={() => again(n => n + 1)}>
              Try again
            </button>
          </p>
        )}
        {shelf.length > 0 && (
          <section aria-labelledby="shelf">
            <h1 id="shelf">Your resumes</h1>
            <ul className="sheets">
              {shelf.map(k => {
                const name = plain(k.doc.content.name, k.doc.shared) || 'Untitled resume',
                  i = k.doc.variants.findIndex(v => v.id === k.active),
                  n = k.doc.variants.length
                return (
                  <li key={k.id} data-kept={k.id}>
                    <button
                      className="pick"
                      onClick={e => take(k.id + k.at, e.currentTarget, () => openKept(k.id))}
                    >
                      {sheet(k.id + k.at, k.id)}
                      <b>{name}</b>
                      <span className="meta">
                        {i >= 0 && <i className="dot" data-tag={tagOf(k.doc.variants[i], i)} />}
                        {ago(k.at)}
                        {n > 0 && ` · ${n} ${n === 1 ? 'version' : 'versions'}`}
                      </span>
                    </button>
                    <IconButton
                      className="drop"
                      label={`Remove ${name}`}
                      onClick={() => dropKept(k.id, name)}
                    >
                      <Icon n="trash" size={16} />
                    </IconButton>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
        <section aria-labelledby="new">
          {shelf.length ? (
            <h2 id="new">{small ? 'Look at an example' : 'Start another'}</h2>
          ) : (
            <>
              <h1 id="new">{small ? 'Your resume on this phone' : 'Start a resume'}</h1>
              <p>
                {small
                  ? `Open a backup from your computer to read it, switch versions and export. To edit, ${touch ? 'use a laptop' : 'make this window wider'}.`
                  : 'Pick a template and type on the page. You can switch template at any time and keep your words.'}
              </p>
            </>
          )}
          <ul className="sheets">
            {!small && (
              <li>
                <button
                  className="pick"
                  onClick={e => enter(e.currentTarget, () => load(fromTemplate('empty')))}
                >
                  <span className="thumb blank" aria-hidden>
                    <Icon n="plus" size={24} />
                  </span>
                  <b>Blank</b>
                  <span className="meta">Add only what you need</span>
                </button>
              </li>
            )}
            {order.map(c => (
              <li key={c.id}>
                <button
                  className="pick"
                  onClick={e => take(c.id, e.currentTarget, () => load(c.make(), c.as ?? null))}
                >
                  {sheet(c.id)}
                  <b>{c.name}</b>
                  <span className="meta">{c.note}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  )
}
/** What makes it a different page: the version, the template or the order. Editing a line does not. */
const lookOf = (doc: Resume, active: string | null) => {
  const s = styleOf(doc, active)
  return [
    active,
    s.font,
    s.paper,
    s.bullet,
    s.divider,
    ...resolve(doc, active).sections.map(x => x.id),
  ].join()
}
function Editor({ doc }: { doc: Resume }) {
  const { active, editing, extra, zoom, left, right, rid } = useApp(),
    small = useSmall(),
    [turn2, again] = useState(0),
    [drawn, setDrawn] = useState<Drawn | null>(() => {
      const d = picked.drawn
      picked.drawn = null
      return d && { ...d, look: lookOf(doc, active), of: active }
    }),
    [bad, setBad] = useState(''),
    room = useRef<HTMLDivElement>(null),
    [width, setWidth] = useState(0),
    turn = useRef(0),
    drawnOnce = useRef(false)
  useLayoutEffect(() => {
    const el = room.current!,
      fit = () => setWidth(Math.min(794, el.clientWidth - (el.clientWidth < 600 ? 24 : 64))),
      o = new ResizeObserver(fit)
    fit()
    o.observe(el)
    return () => o.disconnect()
  }, [])
  useEffect(() => {
    const n = ++turn.current,
      look = lookOf(doc, active)
    draw(screenData(doc, active, editing, extra)).then(
      d => {
        if (n === turn.current) {
          drawnOnce.current = true
          latest.rid = rid
          latest.svg = d.svg
          setDrawn({ ...d, look, of: active })
          setBad('')
        }
      },
      e => {
        console.error(e)
        if (n === turn.current)
          setBad(
            drawnOnce.current
              ? 'The page couldn’t be redrawn. Undo the last change to get it back.'
              : 'The page engine didn’t load. Your words are safe.',
          )
      },
    )
  }, [doc, active, editing, extra, turn2])
  const st = styleOf(doc, active),
    pg = PAGE[st.paper as keyof typeof PAGE]
  const fit = async () => {
    // Tighten in the order people notice least: spacing, then lines, margins, and text size last.
    const steps: ((s: typeof st) => typeof st | null)[] = [
      s => (s.sectionGap > 5 ? { ...s, sectionGap: s.sectionGap - 0.6 } : null),
      s => (s.leading > 1.16 ? { ...s, leading: s.leading - 0.02 } : null),
      s => (s.gap > 0.8 ? { ...s, gap: s.gap - 0.4 } : null),
      s => (s.marginY > 0.4 ? { ...s, marginY: s.marginY - 0.05 } : null),
      s => (s.marginX > 0.5 ? { ...s, marginX: s.marginX - 0.05 } : null),
      s => (s.size > 9 ? { ...s, size: s.size - 0.25 } : null),
    ]
    let s = { ...st }
    const base = toTemplate(doc, active)
    for (const f of steps)
      for (let n = f(s); n; n = f(s)) {
        s = n
        if ((await draw({ ...base, style: s })).pages === 1) {
          const { sectionGap, leading, gap, marginX, marginY, size } = s
          setStyle({ sectionGap, leading, gap, marginX, marginY, size }, '')
          return toast('Fitted to one page', true)
        }
      }
    toast('This is too much for one page, even at its tightest. Try hiding a few older bullets.')
  }
  const i = doc.variants.findIndex(v => v.id === active)
  return (
    <div
      className="app"
      data-tag={i >= 0 ? tagOf(doc.variants[i], i) : undefined}
      data-left={(left && !small) || undefined}
      data-right={(right && !small) || undefined}
    >
      <a className="skip" href="#page">
        Skip to the page
      </a>
      <Bar doc={doc} pages={drawn?.pages ?? 1} onFit={fit} />
      <AnimatePresence initial={false}>{left && !small && <Sidebar key="side" doc={doc} />}</AnimatePresence>
      <main ref={room} id="page" onPointerDown={tuck} tabIndex={-1} aria-label="Your resume">
        {bad && (
          <p className="notice" role="alert">
            {bad}{' '}
            {!drawnOnce.current && (
              <button className="link" onClick={() => again(n => n + 1)}>
                Try again
              </button>
            )}
          </p>
        )}
        {small && (
          <p className="note">
            {matchMedia('(pointer: coarse)').matches
              ? 'To edit, open this on a laptop.'
              : 'To edit, make this window wider.'}
          </p>
        )}
        {drawn && width ? (
          <Page drawn={drawn} width={small && zoom ? width * 2.2 : width} />
        ) : (
          <div
            className="paper wait"
            style={{ width: width || '100%', aspectRatio: pg.w / pg.h }}
            role="status"
            aria-label="Setting up your page"
          >
            <i />
            <i />
            <i />
            <i />
            <i />
            <p>Getting the page ready. The first visit takes a few seconds.</p>
          </div>
        )}
      </main>
      <AnimatePresence initial={false}>
        {right && !small && (
          <Inspector
            key="insp"
            doc={doc}
            drawn={drawn}
            lineHeight={st.leading * st.size}
            bottom={pg.h - st.marginY * 72}
            onFit={fit}
          />
        )}
      </AnimatePresence>
      <FormatBar />
      <SmartMenu />
    </div>
  )
}
/** The landing page links to ?start=classic. Test links such as ?demo=studio&edit=experience&panel=style opens a state directly, without touching saved work. */
const q = new URLSearchParams(location.search)
if (q.has('start')) {
  const id = q.get('start')!
  history.replaceState(null, '', location.pathname)
  if (id === 'example') load(structuredClone(demo), 'studio')
  else if (id === 'empty' || TEMPLATES.some(t => t.id === id)) load(fromTemplate(id))
}
if (q.has('demo')) {
  load(structuredClone(demo), q.get('demo') || null)
  if (q.has('line')) focusOn(q.get('line')!, 'text')
  if (q.has('edit')) useApp.setState({ editing: q.get('edit') })
  if (q.has('zoom')) useApp.setState({ zoom: true })
  if (q.has('panel')) {
    const p = q.get('panel')!
    useApp.setState(p === 'style' || p === 'values' ? { tab: p } : { open: p as 'export' })
  }
}
export function App() {
  const doc = useApp(s => s.doc)
  useKeys()
  useEffect(() => {
    start().catch(() => {})
  }, [])
  return (
    <Tooltip.Provider delayDuration={400} skipDelayDuration={150}>
      <MotionConfig reducedMotion="user">
        <Safety key={doc ? 'editor' : 'start'}>
          {doc ? <Editor doc={doc} /> : <Start />}
          <Overlays />
        </Safety>
      </MotionConfig>
    </Tooltip.Provider>
  )
}
