// The top bar: where you are on the left, what you can do on the right.
import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Popover } from 'radix-ui'
import type { Resume } from './model.ts'
import { resolve } from './model.ts'
import { leftovers } from './check.ts'
import { tagOf } from './brand.ts'
import { plain } from './markup.ts'
import { save } from './save.ts'
import { stale, zoomAt } from './Page.tsx'
import { leave } from './live.ts'
import { sectionIcon } from './icons.ts'
import { addSection, focusOn, keepFocus, KINDS, redo, show, undo, useApp, useSmall } from './store.ts'
import {
  Choice,
  Choices,
  Hint,
  IconButton,
  Item,
  Mark,
  Menu,
  MenuBody,
  MenuTrigger,
  MOD,
  Icon,
} from './ui.tsx'

/** Opens a line for editing and brings it into view. */
export function goTo(section: string, id: string, field: string) {
  focusOn(id, field)
  useApp.setState({ editing: section, open: null, tab: 'edit' })
  requestAnimationFrame(() => document.querySelector('.ring')?.scrollIntoView({ block: 'center' }))
}
/** What to look at before sending. It never blocks the export. */
function Checks({ doc, pages, onFit }: { doc: Resume; pages: number; onFit: () => void }) {
  const active = useApp(s => s.active),
    left = leftovers(doc, active),
    todo = stale(doc, active)
  const secOf = (id: string) =>
    id === 'header'
      ? 'header'
      : resolve(doc, active).sections.find(
          s =>
            s.id === id ||
            s.blocks.some(
              b =>
                b.id === id ||
                (b.kind === 'entry' && b.bullets.some(x => x.id === id)) ||
                (b.kind === 'rows' && b.rows.some(x => x.id === id)),
            ),
        )?.id
  if (!left.length && !todo.length && pages < 2) return null
  return (
    <ul className="checks" aria-label="Before you send it">
      {left.length > 0 && (
        <li>
          <Icon n="warn" size={16} />
          <span>{left.length === 1 ? '1 line is' : `${left.length} lines are`} still sample text</span>
          <button className="link" onClick={() => goTo(left[0].sec, left[0].id, left[0].field)}>
            Show
          </button>
        </li>
      )}
      {todo.length > 0 && (
        <li>
          <Icon n="warn" size={16} />
          <span>{todo.length === 1 ? '1 line' : `${todo.length} lines`} changed in Master</span>
          <button
            className="link"
            onClick={() => {
              const [id, field] = todo[0].split('.'),
                sec = secOf(id)
              useApp.setState({ right: true })
              if (sec) goTo(sec, id, field)
            }}
          >
            Review
          </button>
        </li>
      )}
      {pages > 1 && (
        <li>
          <Icon n="warn" size={16} />
          <span>{pages} pages long</span>
          <button
            className="link"
            onClick={() => {
              useApp.setState({ open: null })
              onFit()
            }}
          >
            Fit to one
          </button>
        </li>
      )}
    </ul>
  )
}
function Export({ doc, pages, onFit }: { doc: Resume; pages: number; onFit: () => void }) {
  const { open, active, last } = useApp(),
    small = useSmall(),
    name = doc.variants.find(v => v.id === active)?.name ?? (doc.variants.length ? 'Master' : 'resume'),
    shown = open === 'export' || open === 'done',
    view = useRef(open),
    [busy, setBusy] = useState('')
  if (shown) view.current = open // The panel keeps its content while it closes.
  const get = async (kind: 'pdf' | 'tex' | 'json') => {
    if (busy) return
    setBusy(kind)
    await save(kind)
    setBusy('')
  }
  const row = ({
    kind,
    icon,
    name,
    children,
  }: {
    kind: 'pdf' | 'tex' | 'json'
    icon: 'pdf' | 'tex' | 'backup'
    name: string
    children: string
  }) => (
    <button onClick={() => get(kind)} aria-busy={busy === kind || undefined}>
      <Icon n={icon} size={24} />
      <span>
        <b>{name}</b>
        {children}
      </span>
      <Icon n="export" />
    </button>
  )
  return (
    <Popover.Root open={shown} onOpenChange={o => useApp.setState({ open: o ? 'export' : null })}>
      <Popover.Trigger asChild>
        <button className="btn primary">
          <Icon n="export" size={16} /> Export
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="pop export"
          data-keep
          align="end"
          sideOffset={8}
          collisionPadding={8}
          onCloseAutoFocus={keepFocus}
          aria-label={open === 'done' ? 'Exported' : `Export ${name}`}
        >
          {view.current === 'done' ? (
            <div className="turn" key="done">
              <div className="done" role="status">
                <Icon n="done" size={24} />
                <div>
                  <h2>{last?.kind === 'json' ? 'Backup saved' : 'Exported'}</h2>
                  <p>{last?.file}</p>
                </div>
              </div>
              {last?.kind === 'json' ? (
                <p className="aside">Open it from the start screen on any computer.</p>
              ) : (
                !small && (
                  <>
                    <p className="aside">
                      Applying somewhere else? Start from this one and change only what that job needs.
                    </p>
                    <button
                      className="btn wide"
                      onClick={() => useApp.setState({ open: null, adding: true, left: true })}
                    >
                      <Icon n="plus" size={16} /> New version
                    </button>
                  </>
                )
              )}
            </div>
          ) : (
            <>
              <h2>Export {name}</h2>
              <Checks doc={doc} pages={pages} onFit={onFit} />
              <div className="files">
                {row({ kind: 'pdf', icon: 'pdf', name: 'PDF', children: 'For applications and email' })}
                {row({ kind: 'tex', icon: 'tex', name: 'LaTeX', children: 'A .tex file to edit elsewhere' })}
                {row({
                  kind: 'json',
                  icon: 'backup',
                  name: 'Backup',
                  children: 'Every version, to open here later',
                })}
              </div>
            </>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
/** The tick is drawn again after every save, so you can see it happen. */
function Saved() {
  const { safe, shelf } = useApp()
  return (
    <span className={`status ${safe ? '' : 'bad'}`}>
      {safe ? <Icon key={shelf[0]?.at} n="saved" size={20} /> : <Icon n="warn" />}
      <span>{safe ? 'Saved on this device' : 'Not saving'}</span>
    </span>
  )
}
function VersionMenu({ doc }: { doc: Resume }) {
  const active = useApp(s => s.active),
    small = useSmall(),
    i = doc.variants.findIndex(v => v.id === active),
    v = doc.variants[i]
  if (!doc.variants.length) return null
  return (
    <Menu>
      <MenuTrigger asChild>
        <button className="btn quiet versions" aria-label={`Version: ${v?.name ?? 'Master'}`}>
          <i className="dot" data-tag={v ? tagOf(v, i) : 'none'} />
          <span>{v?.name ?? 'Master'}</span>
          <Icon n="caret" size={16} />
        </button>
      </MenuTrigger>
      <MenuBody width={220} onCloseAutoFocus={keepFocus}>
        <Choices value={active ?? ''} onChange={x => show(x || null)}>
          <Choice value="">Master</Choice>
          {doc.variants.map((x, n) => (
            <Choice key={x.id} value={x.id} tag={tagOf(x, n)}>
              {x.name}
            </Choice>
          ))}
        </Choices>
        {!small && (
          <>
            <div className="rule" />
            <Item
              icon={<Icon n="plus" size={16} />}
              onSelect={() => useApp.setState({ adding: true, left: true })}
            >
              New version
            </Item>
          </>
        )}
      </MenuBody>
    </Menu>
  )
}
export function Bar({ doc, pages, onFit }: { doc: Resume; pages: number; onFit: () => void }) {
  const { open, past, future, zoom, left, right } = useApp(),
    small = useSmall(),
    name = plain(doc.content.name, doc.shared) || 'Untitled resume'
  return (
    <header className="bar" data-keep>
      <div className="where">
        {!small && (
          <IconButton
            label={left ? 'Hide versions' : 'Show versions'}
            aria-pressed={left}
            onClick={() => useApp.setState({ left: !left })}
          >
            <Icon n="left" />
          </IconButton>
        )}
        <Hint label="All resumes">
          <button className="home" aria-label="All resumes" onClick={leave}>
            <Mark />
          </button>
        </Hint>
        {!small && <span className="docname">{name}</span>}
        <AnimatePresence initial={false}>
          {(small || !left) && (
            <motion.span
              key="at"
              className="fold"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.13 }}
            >
              {!small && doc.variants.length > 0 && (
                <span className="slash" aria-hidden>
                  /
                </span>
              )}
              <VersionMenu doc={doc} />
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <div className="tools">
        {!small && (
          <>
            <Saved />
            <IconButton label="Undo" keys={`${MOD} Z`} disabled={!past.length} onClick={undo}>
              <Icon n="undo" />
            </IconButton>
            <IconButton label="Redo" keys={`${MOD} Shift Z`} disabled={!future.length} onClick={redo}>
              <Icon n="redo" />
            </IconButton>
            <IconButton
              label="Search actions"
              keys={`${MOD} K`}
              onClick={() => useApp.setState({ open: 'palette' })}
            >
              <Icon n="search" />
            </IconButton>
            <Menu open={open === 'add'} onOpenChange={o => useApp.setState({ open: o ? 'add' : null })}>
              <MenuTrigger asChild>
                <button className="btn">
                  <Icon n="plus" size={16} /> <span>Add section</span>
                </button>
              </MenuTrigger>
              <MenuBody width={200} onCloseAutoFocus={keepFocus}>
                {KINDS.map(k => (
                  <Item key={k} icon={<Icon n={sectionIcon(k)} />} onSelect={() => addSection(k)}>
                    {k}
                  </Item>
                ))}
              </MenuBody>
            </Menu>
          </>
        )}
        {small && (
          <IconButton label={zoom ? 'Show the whole page' : 'Zoom in'} onClick={() => zoomAt()}>
            {zoom ? <Icon n="zoomOut" size={20} /> : <Icon n="zoomIn" size={20} />}
          </IconButton>
        )}
        {!small && !right && (
          <Hint label={pages > 1 ? 'Open the inspector to fit it to one page' : 'Fits on one page'}>
            <button
              className={`btn quiet pages ${pages > 1 ? 'over' : ''}`}
              onClick={() => useApp.setState({ right: true })}
            >
              {pages > 1 ? `${pages} pages` : '1 page'}
            </button>
          </Hint>
        )}
        <Export doc={doc} pages={pages} onFit={onFit} />
        {!small && (
          <IconButton
            label={right ? 'Hide inspector' : 'Show inspector'}
            aria-pressed={right}
            onClick={() => useApp.setState({ right: !right })}
          >
            <Icon n="right" />
          </IconButton>
        )}
      </div>
    </header>
  )
}
