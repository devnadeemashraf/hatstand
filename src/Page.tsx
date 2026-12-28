// The page: exact PDF drawing, clickable sections, and the live editor on top of one of them.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { AnimatePresence, cubicBezier, motion, useReducedMotion } from 'motion/react'
import type { Content, Resume, Section } from './model.ts'
import { resolve, styleOf } from './model.ts'
import { PAGE, type Drawn } from './engine.ts'
import { plain } from './markup.ts'
import { tagOf } from './brand.ts'
import { OUT } from './live.ts'
import { finish, SectionEditor } from './Editor.tsx'
import { Icon } from './ui.tsx'
import { find, masterText, move, useApp, useSmall } from './store.ts'

/** The new page is drawn from top to bottom. `reach` is the moment it gets to a given height. */
const WIPE = 0.36,
  FALL = [0.4, 0, 0.4, 1] as const,
  fall = cubicBezier(...FALL)
const reach = (part: number) => {
  for (let t = 0; t < 1; t += 0.02) if (fall(t) >= part) return t * WIPE
  return WIPE
}
const spanOf = (k: string) => (k.startsWith('header.') || k.endsWith('.title') ? k : k.split('.')[0])
export const stale = (doc: Resume, active: string | null) => {
  const v = doc.variants.find(x => x.id === active)
  return v
    ? Object.keys(v.text).filter(k => {
        const [id, f] = k.split('.')
        return v.text[k].base !== masterText(doc.content, id, f)
      })
    : []
}

/** The resume as real headings and lists, for screen readers. The drawing itself is hidden from them. */
function Spoken({ sec, content, doc }: { sec: Section | 'header'; content: Content; doc: Resume }) {
  const t = (s: string) => plain(s, doc.shared)
  if (sec === 'header')
    return (
      <div className="sr">
        <h1>{t(content.name) || 'Untitled resume'}</h1>
        <p>{t(content.headline)}</p>
        <p>{t(content.location)}</p>
        <p>{t(content.contact)}</p>
      </div>
    )
  return (
    <div className="sr">
      <h2>{t(sec.title)}</h2>
      {sec.blocks.map(b =>
        b.kind === 'text' ? (
          <p key={b.id}>{t(b.text)}</p>
        ) : b.kind === 'rows' ? (
          <ul key={b.id}>
            {b.rows.map(r => (
              <li key={r.id}>
                {t(r.label)}: {t(r.value)}
              </li>
            ))}
          </ul>
        ) : (
          <div key={b.id}>
            <h3>{[b.left, b.subleft].filter(Boolean).map(t).join(', ')}</h3>
            <p>{[b.right, b.subright].filter(Boolean).map(t).join(', ')}</p>
            <ul>
              {b.bullets.map(x => (
                <li key={x.id}>{t(x.text)}</li>
              ))}
            </ul>
          </div>
        ),
      )}
    </div>
  )
}

/** Lines start at the left edge, so a tap on the left half starts there. Phones: zoom to a readable size around the point that was tapped, or back out to the whole page. */
export function zoomAt(x = 0, y = 0) {
  const room = document.querySelector<HTMLElement>('.app main')!,
    r = room.getBoundingClientRect(),
    into = !useApp.getState().zoom,
    fx = (x - r.left) / r.width,
    sheet = document.querySelector('.paper')!,
    p0 = sheet.getBoundingClientRect(),
    fy = y ? (y - p0.top) / p0.height : 0
  useApp.setState({ zoom: into })
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const b = sheet.getBoundingClientRect()
      room.scrollLeft = into && fx > 0.55 ? fx * room.scrollWidth - r.width / 2 : 0
      if (y) room.scrollBy(0, b.top + fy * b.height - innerHeight / 2)
    }),
  )
}
export function Page({ drawn, width }: { drawn: Drawn; width: number }) {
  const { doc, active, editing, extra } = useApp(),
    small = useSmall()
  const paper = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Clicking or tabbing anywhere that is not a tool settles the section back into the PDF.
    if (!editing) return
    const inside = (n: EventTarget | null) => n instanceof Element && !!n.closest('[data-keep]')
    const down = (e: PointerEvent) => {
      if (!inside(e.target)) useApp.setState({ editing: null, focus: null })
    }
    const moved = (e: FocusEvent) => {
      if (e.target !== document.body && !inside(e.target)) useApp.setState({ editing: null, focus: null })
    }
    addEventListener('pointerdown', down)
    addEventListener('focusin', moved)
    return () => {
      removeEventListener('pointerdown', down)
      removeEventListener('focusin', moved)
    }
  }, [editing])
  useEffect(() => {
    if (small) useApp.setState({ editing: null, focus: null })
  }, [small])
  const tall = useRef(0),
    pages = drawn.pages,
    calm = useReducedMotion()
  useLayoutEffect(() => {
    // Losing or gaining a page is worth seeing.
    const el = paper.current,
      was = tall.current
    if (!el) return
    tall.current = el.offsetHeight
    if (was && was !== tall.current && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      el.animate([{ height: `${was}px` }, { height: `${tall.current}px` }], {
        duration: 420,
        easing: `cubic-bezier(${OUT})`,
      })
  }, [pages])
  if (!doc) return null
  const st = styleOf(doc, active),
    pg = PAGE[st.paper as keyof typeof PAGE],
    u = width / pg.w,
    content = resolve(doc, active),
    shown = drawn.of === undefined ? active : drawn.of,
    v = doc.variants.find(x => x.id === shown)
  const air = Math.min(3, ((st.leading - 1) * st.size * u) / 2) // Half the gap between lines, so a tint never touches its neighbour.
  const all: (Section | 'header')[] = ['header', ...content.sections],
    review = new Set(stale(doc, shown).map(spanOf))
  const own = v
    ? [
        ...new Set([
          ...Object.keys(v.text).map(spanOf),
          ...Object.keys(doc.only).filter(k => doc.only[k].includes(v.id)),
        ]),
      ].filter(k => drawn.spans[k])
    : []
  const open = (id: string, y?: number, x = 0) => {
    useApp.setState({ editing: id, focus: null })
    requestAnimationFrame(() => {
      // Put the caret in the line that was clicked.
      const fs = [...document.querySelectorAll<HTMLElement>('.editing [data-k]')]
      if (!fs.length || fs.includes(document.activeElement as HTMLElement)) return
      const at =
        y === undefined
          ? fs[Math.min(fs.length - 1, id === 'header' ? 0 : 1)]
          : fs.reduce((a, b) => {
              const d = (e: HTMLElement) => {
                const r = e.getBoundingClientRect()
                return y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0
              }
              return d(b) < d(a) ? b : a
            })
      at.focus({ preventScroll: true })
      const s = getSelection()
      s?.selectAllChildren(at)
      s?.collapseToEnd()
      const p = y === undefined ? null : document.caretPositionFromPoint?.(x, y)
      if (p && at.contains(p.offsetNode)) s?.collapse(p.offsetNode, p.offset)
    })
  }
  const nav = (e: React.KeyboardEvent, i: number) => {
    const id = all[i] === 'header' ? 'header' : (all[i] as Section).id
    if (e.altKey && id !== 'header' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault()
      move(id, e.key === 'ArrowUp' ? -1 : 1)
      requestAnimationFrame(() => paper.current?.querySelector<HTMLElement>(`[data-hit="${id}"]`)?.focus())
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const hits = [...paper.current!.querySelectorAll<HTMLElement>('[data-hit]')]
      hits[hits.indexOf(e.currentTarget as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1)]?.focus()
    }
  }
  const sp = editing ? drawn.spans[editing] : null,
    ring = sp
      ? {
          top: sp.y0 * u + (editing === 'header' ? -12 : Math.min(4, st.sectionGap * u * 0.35)),
          height: (sp.y1 - sp.y0) * u + (editing === 'header' ? 17 : 0),
        }
      : null
  return (
    <div
      className="paper"
      ref={paper}
      onClick={small ? e => zoomAt(e.clientX, e.clientY) : undefined}
      style={{ width, height: pg.h * u * drawn.pages }}
    >
      {Array.from({ length: drawn.pages - 1 }, (_, i) => (
        <div key={i} className="cut" style={{ top: pg.h * u * (i + 1) }}>
          <span>Page {i + 2}</span>
        </div>
      ))}
      {/* A different page is drawn down over the old one, so two texts never show through each other. */}
      <AnimatePresence initial={false}>
        <motion.div
          key={drawn.look}
          className="svg"
          aria-hidden
          initial={calm ? false : { clipPath: 'inset(0 0 100% 0)' }}
          animate={{ clipPath: 'inset(0 0 0% 0)' }}
          exit={{ opacity: 0.999, transition: { duration: calm ? 0 : WIPE + 0.02 } }}
          transition={{ duration: calm ? 0 : WIPE, ease: FALL }}
          dangerouslySetInnerHTML={{ __html: drawn.svg }}
        />
      </AnimatePresence>
      {/* A line is stroked in once the new page has reached it, and the old tint leaves at the same moment. */}
      <AnimatePresence key={calm ? `calm${shown}` : 'live'}>
        {own.map(k => {
          const at = calm ? 0 : reach((drawn.spans[k].y1 * u) / (pg.h * u * drawn.pages)),
            lines = {
              left: st.marginX * 72 * u - 8,
              right: st.marginX * 72 * u - 8,
              top: drawn.spans[k].y0 * u - air - st.size * u * 0.08,
              height: (drawn.spans[k].y1 - drawn.spans[k].y0) * u + air * 2,
            }
          return (
            <motion.div
              key={shown + k}
              data-tag={v ? tagOf(v, doc.variants.indexOf(v)) : undefined}
              className={`tint ${review.has(k) ? 'review' : ''}`}
              style={lines}
              initial={calm ? { opacity: 0 } : { opacity: 0, clipPath: 'inset(-2px 100% -2px -20px)' }}
              animate={calm ? { opacity: 1 } : { opacity: 1, clipPath: 'inset(-2px -2px -2px -20px)' }}
              exit={{ opacity: 0, transition: { duration: calm ? 0 : 0.04, delay: at } }}
              transition={{
                duration: calm ? 0.15 : 0.4,
                ease: OUT,
                delay: at,
                opacity: { duration: calm ? 0.15 : 0.04, delay: at },
              }}
            />
          )
        })}
      </AnimatePresence>
      {all.map((s, i) => {
        const id = s === 'header' ? 'header' : s.id,
          name = s === 'header' ? 'name and contact details' : plain(s.title, doc.shared) || 'section',
          q = drawn.spans[id]
        if (!q) return null
        if (id === editing)
          return (
            <SectionEditor
              key={id}
              sec={s}
              content={content}
              doc={doc}
              style={st}
              u={u}
              top={q.y0 * u}
              extra={extra}
            />
          )
        const pad = s === 'header' ? 10 : 0
        return (
          <div key={id}>
            <Spoken sec={s} content={content} doc={doc} />
            {!small && (
              <button
                className="hit"
                data-hit={id}
                aria-label={`Edit ${name}`}
                aria-keyshortcuts="Enter"
                style={{
                  top: q.y0 * u + (s === 'header' ? -pad : 3),
                  height: (q.y1 - q.y0) * u + (s === 'header' ? pad + 3 : 2),
                  left: st.marginX * 72 * u - 14,
                  right: st.marginX * 72 * u - 14,
                }}
                onClick={e => open(id, e.detail ? e.clientY : undefined, e.clientX)}
                onKeyDown={e => nav(e, i)}
              ></button>
            )}
          </div>
        )
      })}
      <AnimatePresence>
        {editing && sp && (
          <motion.div
            key="ring"
            className="ring"
            aria-hidden
            initial={{ opacity: 0, ...ring, scale: 1.012 }}
            animate={{ opacity: 1, ...ring, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.24, ease: OUT }}
            style={{ left: st.marginX * 72 * u - 14, right: st.marginX * 72 * u - 14 }}
          />
        )}
      </AnimatePresence>
      {!small && !content.sections.length && editing !== 'header' && (
        <div className="nothing" style={{ top: Math.max(210, drawn.end * u + 60) }}>
          <p>{content.name ? 'Next, add a section.' : 'Start with your name.'}</p>
          <div>
            {!content.name && (
              <button className="btn primary" onClick={() => open('header')}>
                <Icon n="edit" size={16} /> Add your name
              </button>
            )}
            <button className="btn" data-keep onClick={() => useApp.setState({ open: 'add' })}>
              <Icon n="plus" size={16} /> Add a section
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
export { find }
