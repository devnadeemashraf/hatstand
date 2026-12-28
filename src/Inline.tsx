// Floating helpers inside the text: formatting bar, links, and smart values.
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { create } from 'zustand'
import { evaluate, smart } from './model.ts'
import { Icon } from './ui.tsx'
import { useApp } from './store.ts'
import { OUT } from './live.ts'

type Smart = { el: HTMLElement; range: Range | null; token: HTMLElement | null; x: number; y: number }
const useSmart = create<{ at: Smart | null }>(() => ({ at: null }))
export function openSmart(el: HTMLElement, token: HTMLElement | null = null) {
  const s = getSelection(),
    range = !token && s?.rangeCount && el.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null
  const r = token?.getBoundingClientRect() ?? range?.getClientRects()[0] ?? el.getBoundingClientRect()
  useSmart.setState({ at: { el, range, token, x: r.left, y: r.bottom + 8 } })
}
const back = (a: Smart, r: Range | null) => {
  a.el.focus({ preventScroll: true })
  const s = getSelection()
  if (r) {
    s?.removeAllRanges()
    s?.addRange(r)
  }
}
const place = (x: number, y: number, w: number, h: number) => ({
  left: Math.max(12, Math.min(x, innerWidth - w - 12)),
  top: y + h > innerHeight - 12 ? Math.max(12, y - h - 36) : y,
})
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
export const pop = {
  initial: { opacity: 0, y: 6, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, scale: 0.97, transition: { duration: 0.09 } },
  transition: { duration: 0.2, ease: OUT },
}

/** The earliest date in an experience section is almost always the one people mean. */
function firstJob(): [number, number] {
  const dates = (useApp.getState().doc?.content.sections ?? [])
    .filter(s => /experience|work|employment/i.test(s.title))
    .flatMap(s =>
      s.blocks.flatMap(b =>
        b.kind === 'entry'
          ? [...b.subright.matchAll(/([A-Z][a-z]{2})[a-z]*\.? (\d{4})/g)].map(
              m => [+m[2], MONTHS.findIndex(x => x.startsWith(m[1])) + 1] as [number, number],
            )
          : [],
      ),
    )
    .filter(d => d[1] > 0)
  return dates.sort((a, b) => a[0] - b[0] || a[1] - b[1])[0] ?? [new Date().getFullYear() - 5, 1]
}
export function SmartMenu() {
  const at = useSmart(s => s.at)
  return <AnimatePresence>{at && <SmartBody key="smart" at={at} />}</AnimatePresence>
}
function SmartBody({ at }: { at: Smart }) {
  const shared = useApp(s => s.doc?.shared ?? {}),
    box = useRef<HTMLDivElement>(null),
    now = new Date()
  const [body0, fmt0] = (at.token?.dataset.body ?? '').split('|'),
    since = /^years\((\d{4})-(\d{2})\)$/.exec(body0 ?? '')
  const first = firstJob(),
    [year, setYear] = useState(since ? +since[1] : first[0]),
    [month, setMonth] = useState(since ? +since[2] : first[1]),
    [fmt, setFmt] = useState(fmt0 || 'number')
  const [formula, setFormula] = useState(
    since || (body0 && Object.hasOwn(shared, body0)) ? '' : (body0 ?? ''),
  )
  const years = `years(${year}-${String(month).padStart(2, '0')})`
  const close = (typed = '') => {
    useSmart.setState({ at: null })
    back(at, at.range)
    if (typed) document.execCommand('insertText', false, typed)
  }
  const insert = (body: string) => {
    useSmart.setState({ at: null })
    const n = document.createElement('span')
    n.className = 'sv fresh'
    n.contentEditable = 'false'
    n.dataset.body = body
    n.textContent = smart(body, shared, now)
    if (at.token) at.token.replaceWith(n)
    else {
      const r = at.range ?? document.createRange()
      if (!at.range) {
        r.selectNodeContents(at.el)
        r.collapse(false)
      }
      r.deleteContents()
      r.insertNode(n)
    }
    const r = document.createRange()
    r.setStartAfter(n)
    r.collapse(true)
    back(at, r)
    at.el.dispatchEvent(new InputEvent('input', { bubbles: true }))
  }
  let result = '',
    problem = ''
  if (formula.trim())
    try {
      evaluate(formula.split('|')[0], shared, now)
      result = smart(formula, shared, now)
    } catch (e) {
      problem = (e as Error).message
    }
  useEffect(() => {
    box.current?.querySelector<HTMLElement>('[data-first]')?.focus()
    const out = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) useSmart.setState({ at: null })
    }
    addEventListener('pointerdown', out, true)
    return () => removeEventListener('pointerdown', out, true)
  }, [])
  const names = Object.keys(shared)
  return (
    <motion.div
      ref={box}
      {...pop}
      className="pop float smart"
      style={place(at.x, at.y, 320, names.length ? 400 : 330)}
      data-keep
      role="dialog"
      aria-label="Smart value"
      onKeyDown={e => {
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          close(at.token ? '' : '=')
        }
      }}
    >
      <h3>
        <Icon n="years" size={16} /> Years since
      </h3>
      <div className="row">
        <select data-first aria-label="Month" value={month} onChange={e => setMonth(+e.target.value)}>
          {MONTHS.map((m, i) => (
            <option key={m} value={i + 1}>
              {m}
            </option>
          ))}
        </select>
        <select aria-label="Year" value={year} onChange={e => setYear(+e.target.value)}>
          {Array.from({ length: 50 }, (_, i) => now.getFullYear() - i).map(y => (
            <option key={y}>{y}</option>
          ))}
        </select>
      </div>
      <div className="row picks" role="group" aria-label="Insert as">
        {['number', 'plus', 'word', 'Word'].map(f => (
          <button
            key={f}
            className={at.token && since && f === fmt ? 'on' : ''}
            onClick={() => {
              setFmt(f)
              insert(`${years}${f === 'number' ? '' : '|' + f}`)
            }}
          >
            {smart(`${years}|${f}`, shared, now)}
          </button>
        ))}
      </div>
      {names.length > 0 && (
        <>
          <h3>Shared values</h3>
          <div className="row picks wrap">
            {names.map(n => (
              <button key={n} onClick={() => insert(n)}>
                {shared[n]} <small>{n}</small>
              </button>
            ))}
          </div>
        </>
      )}
      <h3>
        <label htmlFor="formula">Or a formula</label>
      </h3>
      <form
        className="row"
        onSubmit={e => {
          e.preventDefault()
          if (result) insert(formula.trim())
        }}
      >
        <input
          id="formula"
          value={formula}
          onChange={e => setFormula(e.target.value)}
          placeholder="roundup(years(2021-09))"
          autoComplete="off"
          spellCheck={false}
          aria-describedby="formula-note"
        />
        <button className="icon solid" disabled={!result} aria-label={result ? `Insert ${result}` : 'Insert'}>
          <Icon n="next" size={16} />
        </button>
      </form>
      <p id="formula-note" className={problem ? 'problem' : ''} role="status">
        {problem || (result ? `Shows as ${result}` : 'Use + − × ÷, round, roundup, year().')}
      </p>
      {at.token && (
        <button
          className="link"
          onClick={() => {
            const t = document.createTextNode(at.token!.textContent ?? '')
            at.token!.replaceWith(t)
            useSmart.setState({ at: null })
            at.el.dispatchEvent(new InputEvent('input', { bubbles: true }))
            at.el.focus()
          }}
        >
          Turn into plain text
        </button>
      )}
    </motion.div>
  )
}

/** Selecting a whole line can anchor on the field itself instead of the text inside it. */
const holder = (n?: Node | null) => (n instanceof Element ? n : n?.parentElement)
export function FormatBar() {
  const [r, setR] = useState<{ x: number; y: number; on: Record<string, boolean> } | null>(null),
    [link, setLink] = useState<{ range: Range; el: HTMLElement; url: string } | null>(null),
    linkOpen = useRef(false)
  linkOpen.current = !!link
  useEffect(() => {
    const f = () => {
      if (linkOpen.current) return
      const s = getSelection(),
        el = holder(s?.anchorNode)?.closest('.editing [data-k]')
      if (!s || s.isCollapsed || !el || !s.toString().trim() || !el.contains(s.focusNode)) return setR(null)
      const b = s.getRangeAt(0).getBoundingClientRect()
      setR({
        x: b.left + b.width / 2,
        y: b.top,
        on: {
          bold: document.queryCommandState('bold'),
          italic: document.queryCommandState('italic'),
          underline: document.queryCommandState('underline'),
        },
      })
    }
    document.addEventListener('selectionchange', f)
    addEventListener('scroll', f, true)
    return () => {
      document.removeEventListener('selectionchange', f)
      removeEventListener('scroll', f, true)
    }
  }, [])
  const editing = useApp(x => x.editing)
  useEffect(() => {
    if (!editing) {
      setR(null)
      setLink(null)
    }
  }, [editing])
  const done = (url: string | null) => {
    if (!link) return
    const { range, el } = link
    setLink(null)
    el.focus({ preventScroll: true })
    const s = getSelection()!
    s.removeAllRanges()
    s.addRange(range)
    if (url === null) return
    if (!url) document.execCommand('unlink')
    else
      document.execCommand(
        'createLink',
        false,
        /^(https?:|mailto:|tel:)/i.test(url)
          ? url
          : /^[^\s@/]+@[^\s@/]+$/.test(url)
            ? `mailto:${url}`
            : `https://${url}`,
      )
    el.dispatchEvent(new InputEvent('input', { bubbles: true }))
  }
  const start = () => {
    const s = getSelection()
    if (!s?.rangeCount) return
    const range = s.getRangeAt(0).cloneRange(),
      n = holder(s.anchorNode)!
    setLink({
      range,
      el: n.closest<HTMLElement>('[data-k]')!,
      url: n.closest('a')?.getAttribute('href') ?? '',
    })
  }
  const B = ({ cmd, name, children }: { cmd: string; name: string; children: React.ReactNode }) => (
    <button
      className={r?.on[cmd] ? 'on' : ''}
      aria-pressed={!!r?.on[cmd]}
      aria-label={name}
      title={name}
      onPointerDown={e => e.preventDefault()}
      onClick={() => document.execCommand(cmd)}
    >
      {children}
    </button>
  )
  return (
    <AnimatePresence>
      {r && (
        <motion.div
          {...pop}
          className="pop float fmt"
          data-keep
          role="toolbar"
          aria-label="Formatting"
          style={{
            left: Math.max(12, Math.min(r.x - (link ? 150 : 72), innerWidth - 320)),
            top: Math.max(12, r.y - 48),
          }}
        >
          {link ? (
            <form
              className="row"
              onSubmit={e => {
                e.preventDefault()
                done(link.url.trim())
              }}
              onKeyDown={e => {
                if (e.key === 'Escape') {
                  e.preventDefault()
                  e.stopPropagation()
                  done(null)
                }
              }}
            >
              <input
                autoFocus
                aria-label="Link address"
                placeholder="Paste a link"
                value={link.url}
                onChange={e => setLink({ ...link, url: e.target.value })}
              />
              <button className="icon solid" aria-label="Add link">
                <Icon n="next" size={16} />
              </button>
              <button type="button" className="icon" aria-label="Remove link" onClick={() => done('')}>
                <Icon n="trash" size={16} />
              </button>
            </form>
          ) : (
            <>
              <B cmd="bold" name="Bold (Ctrl+B)">
                <Icon n="bold" size={16} />
              </B>
              <B cmd="italic" name="Italic (Ctrl+I)">
                <Icon n="italic" size={16} />
              </B>
              <B cmd="underline" name="Underline (Ctrl+U)">
                <Icon n="underline" size={16} />
              </B>
              <button aria-label="Link" title="Link" onPointerDown={e => e.preventDefault()} onClick={start}>
                <Icon n="link" size={16} />
              </button>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
