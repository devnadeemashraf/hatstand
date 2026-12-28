// Search-everything palette, shortcut sheet, toast.
import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { leave, OUT } from './live.ts'
import { sectionIcon, type IconName } from './icons.ts'
import { tagOf } from './brand.ts'
import { addSection, keepFocus, KINDS, redo, setStyle, show, undo, useApp } from './store.ts'
import { TEMPLATES } from './data/templates.ts'
import { save } from './save.ts'
import { ALT as A, Keys as K, MOD as C, Icon } from './ui.tsx'
import { Dialog as D } from 'radix-ui'

function Dialog({
  open,
  label,
  children,
  className,
}: {
  open: boolean
  label: string
  children: React.ReactNode
  className: string
}) {
  return (
    <D.Root open={open} onOpenChange={o => !o && useApp.setState({ open: null })}>
      <D.Portal>
        <D.Overlay className="scrim" />
        <D.Content
          className={`dialog ${className}`}
          aria-describedby={undefined}
          data-keep
          onCloseAutoFocus={keepFocus}
        >
          <D.Title className={className === 'palette' ? 'sr' : undefined}>{label}</D.Title>
          {children}
        </D.Content>
      </D.Portal>
    </D.Root>
  )
}
function Palette() {
  const doc = useApp(s => s.doc),
    [q, setQ] = useState(''),
    [i, setI] = useState(0)
  const all = useMemo(() => {
    const o = (p: 'export' | 'keys') => () => useApp.setState({ open: p }),
      t = (tab: 'style' | 'values') => () => useApp.setState({ open: null, tab, right: true }),
      x = (f: () => void) => () => {
        useApp.setState({ open: null })
        f()
      }
    type Row = { n: string; k: string; f: () => void; i: IconName | { tag: string } }
    return [
      ...(doc?.variants.length
        ? [
            { n: 'Show Master', i: { tag: 'none' }, k: '', f: x(() => show(null)) },
            ...doc.variants.map((v, at) => ({
              n: `Show ${v.name}`,
              i: { tag: tagOf(v, at) },
              k: '',
              f: x(() => show(v.id)),
            })),
          ]
        : []),
      { n: 'Export PDF', i: 'pdf', k: `${C} P`, f: () => save('pdf') },
      { n: 'Export LaTeX', i: 'tex', k: '', f: () => save('tex') },
      { n: 'Export a backup', i: 'backup', k: '', f: () => save('json') },
      ...KINDS.map(k => ({
        n: `Add ${k.toLowerCase()}`,
        i: sectionIcon(k),
        k: '',
        f: x(() => addSection(k)),
      })),
      ...TEMPLATES.map(t => ({
        n: `Use the ${t.name} template`,
        i: 'template' as const,
        k: '',
        f: x(() => setStyle(t.style, '')),
      })),
      { n: 'Adjust style', i: 'style', k: '', f: t('style') },
      { n: 'Edit shared values', i: 'values', k: '', f: t('values') },
      { n: 'New version', i: 'version', k: '', f: x(() => useApp.setState({ adding: true, left: true })) },
      { n: 'Undo', i: 'undo', k: `${C} Z`, f: x(undo) },
      { n: 'Redo', i: 'redo', k: `${C} Shift Z`, f: x(redo) },
      { n: 'See all shortcuts', i: 'keyboard', k: '?', f: o('keys') },
      { n: 'All resumes', i: 'home', k: '', f: leave },
    ] as Row[]
  }, [doc])
  const hits = all.filter(a =>
      q
        .toLowerCase()
        .split(/\s+/)
        .every(w => a.n.toLowerCase().includes(w)),
    ),
    at = Math.min(i, hits.length - 1)
  useEffect(() => {
    document.getElementById(`cmd-${at}`)?.scrollIntoView({ block: 'nearest' })
  }, [at])
  return (
    <>
      <div className="search">
        <Icon n="search" />
        <input
          autoFocus
          role="combobox"
          aria-expanded
          aria-controls="cmds"
          aria-activedescendant={hits.length ? `cmd-${at}` : undefined}
          aria-label="Search every action"
          placeholder="Search actions"
          value={q}
          onChange={e => {
            setQ(e.target.value)
            setI(0)
          }}
          onKeyDown={e => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setI((at + 1) % hits.length)
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setI((at - 1 + hits.length) % hits.length)
            } else if (e.key === 'Enter') {
              e.preventDefault()
              hits[at]?.f()
            }
          }}
        />
      </div>
      <ul id="cmds" role="listbox" aria-label="Actions">
        {hits.map((a, n) => (
          <li
            key={a.n}
            id={`cmd-${n}`}
            role="option"
            aria-selected={n === at}
            onPointerMove={() => setI(n)}
            onClick={a.f}
          >
            {typeof a.i === 'string' ? <Icon n={a.i} /> : <i className="dot" data-tag={a.i.tag} />}
            <span>{a.n}</span>
            {a.k && <K k={a.k} />}
          </li>
        ))}
        {!hits.length && <li className="none">Nothing matches “{q}”. Try “export” or “add”.</li>}
      </ul>
    </>
  )
}
const KEYS: [string, [string, string][]][] = [
  [
    'On the page',
    [
      ['↑ ↓', 'Go between sections'],
      ['Enter', 'Edit the section'],
      [`${A} ↑ ↓`, 'Move a section, entry or bullet'],
      ['Esc', 'Finish editing'],
    ],
  ],
  [
    'While writing',
    [
      ['Enter', 'New bullet'],
      ['Enter Enter', 'New entry'],
      ['Backspace', 'Remove an empty bullet'],
      ['Tab', 'Next field'],
      ['=', 'Years of experience and shared values'],
      ['/', 'Add a section, from an empty line'],
      [`${C} B I U`, 'Bold, italic, underline'],
    ],
  ],
  [
    'Anywhere',
    [
      [`${C} K`, 'Search every action'],
      [`${C} Z`, 'Undo'],
      [`${C} P`, 'Export PDF'],
      ['?', 'Show this list'],
    ],
  ],
]
const Keys = () => (
  <>
    <D.Close asChild>
      <button className="icon closer" aria-label="Close">
        <Icon n="close" size={16} />
      </button>
    </D.Close>
    <div>
      {KEYS.map(([t, ks]) => (
        <section key={t}>
          <h3>{t}</h3>
          <dl>
            {ks.map(([k, d]) => (
              <div key={k + d}>
                <dt>
                  <K k={k} />
                </dt>
                <dd>{d}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  </>
)
export function Overlays() {
  const { open, toast, say } = useApp()
  return (
    <>
      <Dialog open={open === 'palette'} label="Search every action" className="palette">
        <Palette />
      </Dialog>
      <Dialog open={open === 'keys'} label="Keyboard shortcuts" className="sheet">
        <Keys />
      </Dialog>
      <div className="sr" role="status" aria-live="polite">
        {say}
      </div>
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.key}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, transition: { duration: 0.12 } }}
            transition={{ duration: 0.32, ease: OUT }}
            className="toast"
            data-keep
          >
            {toast.text}
            {toast.act && <button onClick={toast.act.run}>{toast.act.label}</button>}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
export function useKeys() {
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const s = useApp.getState()
      if (!s.doc) return
      const mod = e.ctrlKey || e.metaKey,
        k = e.key.toLowerCase(),
        typing =
          e.target instanceof HTMLElement &&
          (e.target.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)),
        field = typing && !(e.target as HTMLElement).isContentEditable
      if (mod && k === 'k') {
        e.preventDefault()
        useApp.setState({ open: s.open === 'palette' ? null : 'palette' })
      } else if (mod && k === 'p') {
        e.preventDefault()
        save('pdf')
      } else if (mod && k === 's') {
        e.preventDefault()
        useApp.setState({
          toast: { text: 'Already saved on this device', key: Date.now() },
          say: 'Already saved on this device',
        })
      } else if (mod && k === 'z' && !field) {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if (mod && k === 'y' && !field) {
        e.preventDefault()
        redo()
      } else if (e.key === '?' && !typing && !s.open) {
        e.preventDefault()
        useApp.setState({ open: 'keys' })
      }
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [])
}
