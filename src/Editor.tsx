// The section being edited, laid over its own place on the page.
import { useLayoutEffect, useRef } from 'react'
import type { Content, Entry, Resume, Section, Style } from './model.ts'
import { caret, fromDom, halves, toHtml } from './markup.ts'
import {
  addEntry,
  clearWanted,
  focusOn,
  insertAfter,
  move,
  remove,
  setText,
  takeWanted,
  uid,
  useApp,
} from './store.ts'
import { HINT, subShown, topShown } from './screen.ts'
import { openSmart } from './Inline.tsx'
import { useReorder } from './live.ts'

export const exec = (cmd: string, arg?: string) => document.execCommand(cmd, false, arg)
export const finish = () => {
  const id = useApp.getState().editing
  useApp.setState({ editing: null, focus: null })
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>(`[data-hit="${id}"]`)?.focus({ preventScroll: true }),
  )
}
const fields = () => [...document.querySelectorAll<HTMLElement>('.editing [data-k]')]
const step = (el: HTMLElement, d: 1 | -1) => {
  const all = fields(),
    n = all[all.indexOf(el) + d]
  if (n) caret(n, d > 0 ? 'start' : 'end')
  return !!n
}

type FieldProps = {
  id: string
  field: string
  value: string
  doc: Resume
  label: string
  className?: string
  mover?: string
  onEnter?: (el: HTMLElement) => void
  onErase?: () => void
}
function Field({ id, field, value, doc, label, className = '', mover, onEnter, onErase }: FieldProps) {
  const ref = useRef<HTMLDivElement>(null),
    last = useRef<string | null>(null),
    shared = JSON.stringify(doc.shared),
    sharedWas = useRef(shared)
  const v = useApp(s => s.active),
    own = !!doc.variants.find(x => x.id === v)?.text[`${id}.${field}`] || !!doc.only[id]
  useLayoutEffect(() => {
    const el = ref.current!
    if (value !== last.current || shared !== sharedWas.current) {
      const here = document.activeElement === el && last.current !== null
      el.innerHTML = toHtml(value, doc.shared)
      last.current = value
      sharedWas.current = shared
      if (here) caret(el, 'end')
    }
  })
  const save = () => {
    const el = ref.current!
    if (!el.textContent) el.innerHTML = ''
    const m = fromDom(el)
    last.current = m
    setText(id, field, m)
  }
  return (
    <div
      ref={ref}
      className={`f ${className} ${own ? 'own' : ''}`}
      data-k={`${id}.${field}`}
      data-hint={HINT[field]}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label={label}
      aria-multiline={false}
      spellCheck
      onInput={save}
      onFocus={() => useApp.setState({ focus: { id, field } })}
      onClick={e => {
        const t = (e.target as HTMLElement).closest<HTMLElement>('.sv')
        if (t) openSmart(ref.current!, t)
      }}
      onPaste={e => {
        e.preventDefault()
        exec(
          'insertText',
          e.clipboardData
            .getData('text/plain')
            .replace(/\s*[\r\n]+\s*/g, ' ')
            .replace(/^[•\-–*]\s+/, ''),
        )
      }}
      onKeyDown={e => {
        const el = ref.current!,
          mod = e.ctrlKey || e.metaKey,
          sel = getSelection()
        if (e.nativeEvent.isComposing) return
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          finish()
        } else if (e.key === 'Enter') {
          e.preventDefault()
          if (onEnter) onEnter(el)
          else step(el, 1)
        } else if (e.key === 'Backspace' && !el.textContent && onErase) {
          e.preventDefault()
          onErase()
        } else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && mover) {
          e.preventDefault()
          if (move(mover, e.key === 'ArrowUp' ? -1 : 1)) focusOn(id, field)
        } else if (mod && !e.altKey && 'biu'.includes(e.key.toLowerCase()) && e.key.length === 1) {
          e.preventDefault()
          exec({ b: 'bold', i: 'italic', u: 'underline' }[e.key.toLowerCase() as 'b'])
        } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !e.shiftKey && !mod && sel?.rangeCount) {
          const r = sel.getRangeAt(0).getClientRects()[0] ?? el.getBoundingClientRect(),
            b = el.getBoundingClientRect(),
            h = parseFloat(getComputedStyle(el).lineHeight) / 2
          if (
            !el.textContent ||
            (e.key === 'ArrowUp' ? r.top - b.top < h * 0.7 : b.bottom - r.bottom < h * 0.7)
          ) {
            if (step(el, e.key === 'ArrowUp' ? -1 : 1)) e.preventDefault()
          }
        } else if (e.key === '=' && !mod && !e.altKey && sel?.isCollapsed) {
          const before = halves(el)[0]
          if (!before || /\s$/.test(before)) {
            e.preventDefault()
            openSmart(el)
          }
        } else if (e.key === '/' && !mod && !el.textContent) {
          e.preventDefault()
          useApp.setState({ open: 'add' })
        }
      }}
    />
  )
}

export function SectionEditor({
  sec,
  content,
  doc,
  style,
  u: px,
  top,
  extra,
}: {
  sec: Section | 'header'
  content: Content
  doc: Resume
  style: Style
  u: number
  top: number
  extra: string[]
}) {
  const box = useRef<HTMLDivElement>(null),
    u = px * 2 // Laid out at twice the size and scaled down, like the drawing, so both land on the same sub-pixels.
  useLayoutEffect(() => {
    // Before the next paint, so the highlight never blinks when a line moves.
    const w = takeWanted()
    if (!w) return
    const el = box.current?.querySelector<HTMLElement>(`[data-k="${w.id}.${w.field}"]`)
    if (el) {
      caret(el, w.at)
      clearWanted()
    }
  })
  useReorder(
    box,
    sec === 'header'
      ? ''
      : sec.blocks
          .map(b => b.id + (b.kind === 'entry' ? b.bullets : b.kind === 'rows' ? b.rows : []).map(x => x.id))
          .join(),
  )
  const L = (((style.leading - 1) * style.size * 72) / 72.27) * u
  const css = {
    top,
    fontFamily: `"${style.font}"`,
    fontSize: ((style.size * 72) / 72.27) * u,
    letterSpacing: `${style.tracking}em`,
    paddingInline: style.marginX * 72 * u,
    color: '#000',
    '--L': `${L}px`,
    '--sep': `${style.sep}em`,
    '--u': `${u}px`,
    '--gap': style.gap,
    '--sg': style.sectionGap,
  } as React.CSSProperties
  const F = (id: string, field: string, value: string, label: string, more: Partial<FieldProps> = {}) => (
    <Field key={`${id}.${field}`} {...{ id, field, value, doc, label }} {...more} />
  )
  if (sec === 'header')
    return (
      <div
        ref={box}
        className="editing"
        style={{ ...css, top }}
        data-keep
        role="group"
        aria-label="Editing your name and contact details"
      >
        <div className="k" style={{ fontSize: '2.07em', fontWeight: 700 }}>
          {F('header', 'name', content.name, 'Name')}
        </div>
        <div className="k" style={{ fontSize: '1.17em', marginTop: 1.5 * u }}>
          {F('header', 'headline', content.headline, 'What you do')}
        </div>
        <div className="k" style={{ marginTop: 8.5 * u }}>
          {F('header', 'location', content.location, 'Location')}
        </div>
        <div className="k" style={{ marginTop: 'var(--L)' }}>
          {F('header', 'contact', content.contact, 'Contact details')}
        </div>
      </div>
    )
  const bullets = (b: Entry) =>
    b.bullets.map((x, i) => (
      <div
        className="k bl"
        data-move={x.id}
        key={x.id}
        style={{ marginTop: `calc(var(--L) + ${style.gap * u}px)` }}
      >
        <span className="dot" aria-hidden>
          {style.bullet}
        </span>
        {F(x.id, 'text', x.text, `Bullet ${i + 1}`, {
          mover: x.id,
          onEnter: el => {
            if (!x.text) {
              if (b.bullets.length > 1) {
                remove(x.id, true)
                addEntry(sec.id, b.id)
              }
              return
            }
            const [a, z] = halves(el)
            setText(x.id, 'text', a.trimEnd())
            insertAfter(b.id, x.id, { id: uid(), text: z.trimStart() }, 'text')
            const w = takeWanted()
            if (w) w.at = 'start'
          },
          onErase: () => {
            const p = b.bullets[i - 1]
            focusOn(p ? p.id : b.id, p ? 'text' : subShown(b, extra) ? 'subleft' : 'left')
            remove(x.id, !x.text)
          },
        })}
      </div>
    ))
  return (
    <div
      ref={box}
      className="editing"
      style={css}
      data-keep
      role="group"
      aria-label={`Editing ${sec.title || 'section'}`}
    >
      <div className="k" style={{ marginTop: style.sectionGap * u, fontSize: '1.2em', fontWeight: 700 }}>
        {F(sec.id, 'title', sec.title, 'Section name', { mover: sec.id })}
      </div>
      {style.divider ? (
        <hr style={{ margin: `${3.85 * u}px 0 ${4.25 * u}px`, height: 0.5 * u }} />
      ) : (
        <div style={{ height: 3 * u }} />
      )}
      {sec.blocks.map((b, n) =>
        b.kind === 'text' ? (
          <div className="k" key={b.id} style={{ marginTop: n ? 'var(--L)' : 0 }}>
            {F(b.id, 'text', b.text, 'Text')}
          </div>
        ) : b.kind === 'rows' ? (
          <div className="rows" key={b.id} style={{ marginTop: n ? 'var(--L)' : 0 }}>
            {b.rows.flatMap(x => {
              const add = () => insertAfter(b.id, x.id, { id: uid(), label: '', value: '' }, 'label')
              const erase = () => {
                if (x.label || x.value) return
                const i = b.rows.indexOf(x),
                  p = b.rows[i - 1]
                if (p) {
                  focusOn(p.id, 'value')
                  remove(x.id, true)
                }
              }
              return [
                <div className="k" data-move={x.id + 'l'} key={x.id + 'l'} style={{ fontWeight: 700 }}>
                  {F(x.id, 'label', x.label, 'Group', { mover: x.id, onErase: erase })}
                </div>,
                <div className="k" data-move={x.id + 'v'} key={x.id + 'v'}>
                  {F(x.id, 'value', x.value, `${x.label || 'Group'} details`, {
                    mover: x.id,
                    onEnter: add,
                    onErase: erase,
                  })}
                </div>,
              ]
            })}
          </div>
        ) : (
          <div
            key={b.id}
            data-move={b.id}
            style={{ marginTop: n ? `calc(var(--L) + ${(style.gap + 2.6) * u}px)` : 0 }}
          >
            {topShown(b, extra) && (
              <div className="split">
                <div className="k">{F(b.id, 'left', b.left, 'Company or school', { mover: b.id })}</div>
                <div className="k">{F(b.id, 'right', b.right, 'Location', { mover: b.id })}</div>
              </div>
            )}
            {subShown(b, extra) && (
              <div
                className="split"
                style={{ fontStyle: 'italic', marginTop: topShown(b, extra) ? 'var(--L)' : 0 }}
              >
                <div className="k">{F(b.id, 'subleft', b.subleft, 'Role', { mover: b.id })}</div>
                <div className="k">
                  {F(b.id, 'subright', b.subright, 'Dates', {
                    mover: b.id,
                    onEnter: () => {
                      const f = b.bullets[0]
                      if (f) {
                        focusOn(f.id, 'text', 'start')
                        useApp.setState({})
                        document.querySelector<HTMLElement>(`[data-k="${f.id}.text"]`)?.focus()
                      } else insertAfter(b.id, null, { id: uid(), text: '' }, 'text')
                    },
                  })}
                </div>
              </div>
            )}
            {bullets(b)}
          </div>
        ),
      )}
    </div>
  )
}
