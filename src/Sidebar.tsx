// The left panel: versions of this resume, the sections on the page, and whatever this version hides.
import { useRef, useState } from 'react'
import type { Resume } from './model.ts'
import { resolve } from './model.ts'
import { TAGS, tagOf } from './brand.ts'
import { motion } from 'motion/react'
import { plain } from './markup.ts'
import { sectionIcon } from './icons.ts'
import { OUT } from './live.ts'
import { stale } from './Page.tsx'
import { goTo } from './Bar.tsx'
import {
  addVariant,
  deleteVariant,
  find,
  renameVariant,
  reordered,
  resetOrder,
  setTag,
  show,
  tuck,
  unhide,
  useApp,
} from './store.ts'
import {
  Choice,
  Choices,
  IconButton,
  Item,
  Menu,
  MenuBody,
  MenuTitle,
  MenuTrigger,
  Rule,
  Glide,
  Icon,
} from './ui.tsx'

function NameBox({
  start = '',
  label,
  action,
  done,
}: {
  start?: string
  label: string
  action: string
  done: (n: string | null) => void
}) {
  const [n, setN] = useState(start)
  return (
    <form
      className="namebox"
      onSubmit={e => {
        e.preventDefault()
        done(n.trim() || null)
      }}
      onKeyDown={e => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          done(null)
        }
      }}
    >
      <input
        autoFocus
        aria-label={label}
        placeholder="Company or role"
        maxLength={40}
        value={n}
        onFocus={e => e.target.select()}
        onChange={e => setN(e.target.value)}
      />
      <div className="row">
        <button className="btn primary sm" disabled={!n.trim()}>
          {action}
        </button>
        <button type="button" className="btn quiet sm" onClick={() => done(null)}>
          Cancel
        </button>
      </div>
    </form>
  )
}
function Versions({ doc }: { doc: Resume }) {
  const { active, adding } = useApp(),
    [naming, setNaming] = useState<string | null>(null),
    setAdding = (adding: boolean) => useApp.setState({ adding })
  const seen = useRef(new Set(doc.variants.map(v => v.id))),
    at = doc.variants.findIndex(v => v.id === active),
    tagNow = at < 0 ? 'none' : tagOf(doc.variants[at], at)
  const box = adding && (
    <NameBox
      label="Name the new version"
      action="Create"
      done={n => {
        setAdding(false)
        if (n) addVariant(n, active ?? undefined)
      }}
    />
  )
  if (!doc.variants.length)
    return (
      <section aria-labelledby="vh">
        <h2 id="vh">Versions</h2>
        {box || (
          <>
            <p className="empty">Tailor this resume for one job and keep the original as it is.</p>
            <button className="btn wide" onClick={() => setAdding(true)}>
              <Icon n="plus" size={16} /> New version
            </button>
          </>
        )}
      </section>
    )
  return (
    <nav aria-labelledby="vh">
      <div className="head">
        <h2 id="vh">Versions</h2>
        <IconButton label="New version" className="sm" onClick={() => setAdding(true)}>
          <Icon n="plus" size={16} />
        </IconButton>
      </div>
      <Glide at={active ?? 'master'} tag={tagNow}>
        {[null, ...doc.variants].map((v, i) => {
          const id = v?.id ?? null,
            name = v?.name ?? 'Master',
            on = id === active,
            todo = stale(doc, id).length,
            tag = v ? tagOf(v, i - 1) : 'none'
          if (v && naming === v.id)
            return (
              <li key={v.id}>
                <NameBox
                  start={v.name}
                  label="Rename version"
                  action="Save"
                  done={n => {
                    setNaming(null)
                    if (n) renameVariant(v.id, n)
                  }}
                />
              </li>
            )
          return (
            <motion.li
              key={id ?? 'm'}
              className={on ? 'on' : ''}
              data-on={on || undefined}
              initial={id && !seen.current.has(id) ? { opacity: 0, x: -12 } : false}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.28, ease: OUT }}
            >
              <button
                className="line"
                aria-current={on || undefined}
                onClick={() => {
                  show(id)
                  tuck()
                }}
              >
                <i className="dot" data-tag={tag} />
                <span>{name}</span>
                {todo > 0 && (
                  <small title={`${todo === 1 ? '1 line' : `${todo} lines`} changed in Master`}>
                    {todo}
                    <span className="sr"> to review</span>
                  </small>
                )}
              </button>
              {v && (
                <Menu>
                  <MenuTrigger asChild>
                    <button className="icon sm more" aria-label={`${name} options`}>
                      <Icon n="more" />
                    </button>
                  </MenuTrigger>
                  <MenuBody
                    width={190}
                    onCloseAutoFocus={e => {
                      if (naming || document.querySelector('.namebox')) e.preventDefault()
                    }}
                  >
                    <Item icon={<Icon n="edit" size={16} />} onSelect={() => setNaming(v.id)}>
                      Rename
                    </Item>
                    <Item
                      icon={<Icon n="copy" size={16} />}
                      onSelect={() => addVariant(`${name} copy`, v.id)}
                    >
                      Duplicate
                    </Item>
                    <Rule />
                    <MenuTitle>
                      <Icon n="colour" size={16} /> Colour
                    </MenuTitle>
                    <Choices value={tag!} onChange={t => setTag(v.id, t)}>
                      {TAGS.map(([t, n]) => (
                        <Choice key={t} value={t} tag={t}>
                          {n}
                        </Choice>
                      ))}
                    </Choices>
                    <Rule />
                    <Item danger icon={<Icon n="trash" size={16} />} onSelect={() => deleteVariant(v.id)}>
                      Delete
                    </Item>
                  </MenuBody>
                </Menu>
              )}
            </motion.li>
          )
        })}
      </Glide>
      {box}
    </nav>
  )
}
export function Sidebar({ doc }: { doc: Resume }) {
  const { active, editing } = useApp(),
    v = doc.variants.find(x => x.id === active),
    t = (s: string) => plain(s, doc.shared)
  const label = (id: string) => {
    const i = find(doc.content, id)?.item
    return i ? t(String(i.title ?? i.text ?? i.label ?? (i.left || i.subleft) ?? '')) || 'Empty item' : ''
  }
  const secs = [
      ['header', 'Name and contact', 'name'],
      ...resolve(doc, active).sections.map(s => [s.id, t(s.title) || 'Untitled section', 'title']),
    ],
    hidden = v?.hidden.filter(label) ?? []
  return (
    <motion.div
      className="side"
      data-keep
      initial={{ x: -240 }}
      animate={{ x: 0 }}
      exit={{ x: -240 }}
      transition={{ duration: 0.24, ease: OUT }}
    >
      <Versions doc={doc} />
      <nav aria-labelledby="oh">
        <h2 id="oh">On the page</h2>
        <Glide at={editing}>
          {secs.map(([id, name, field]) => (
            <li key={id} className={editing === id ? 'on' : ''} data-on={editing === id || undefined}>
              <button
                className="line"
                onClick={() => {
                  goTo(id, id, field)
                  tuck()
                }}
              >
                <Icon n={id === 'header' ? 'contact' : sectionIcon(name)} />
                <span>{name}</span>
              </button>
            </li>
          ))}
        </Glide>
        {v && reordered(doc, active) && (
          <p className="differs">
            Order differs from Master{' '}
            <button className="link" onClick={resetOrder}>
              Match
            </button>
          </p>
        )}
      </nav>
      {v && hidden.length > 0 && (
        <section aria-labelledby="hh">
          <h2 id="hh">Hidden in {v.name}</h2>
          <ul className="rows-ui">
            {hidden.map(id => (
              <li key={id}>
                <span className="line still">
                  <span>{label(id)}</span>
                </span>
                <IconButton
                  className="sm"
                  label={`Show ${label(id).slice(0, 40)}`}
                  side="right"
                  onClick={() => unhide(id)}
                >
                  <Icon n="eye" size={16} />
                </IconButton>
              </li>
            ))}
          </ul>
        </section>
      )}
    </motion.div>
  )
}
