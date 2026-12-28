// The right panel: the current line, the look of the page, and shared values. Page length is always in view.
import { useState } from 'react'
import { motion } from 'motion/react'
import { Tabs, ToggleGroup } from 'radix-ui'
import { OUT, useGlide } from './live.ts'
import type { Resume, Style } from './model.ts'
import { resolve, styleOf } from './model.ts'
import type { Drawn } from './engine.ts'
import { plain } from './markup.ts'
import { TEMPLATES } from './data/templates.ts'
import { finish } from './Editor.tsx'
import { stale } from './Page.tsx'
import {
  addEntry,
  applyToAll,
  find,
  focusOn,
  insertAfter,
  keepMine,
  masterText,
  move,
  remove,
  resetStyle,
  setShared,
  setStyle,
  uid,
  useApp,
  useMaster,
} from './store.ts'
import { ALT, IconButton, Keys, Roll, Icon } from './ui.tsx'

function Edit({ doc }: { doc: Resume }) {
  const { active, focus, editing, extra } = useApp(),
    v = doc.variants.find(x => x.id === active)
  const k = focus ? `${focus.id}.${focus.field}` : '',
    o = v?.text[k],
    hit = focus && focus.id !== 'header' ? find(resolve(doc, active), focus.id) : null
  const isBullet = !!hit && 'text' in hit.item && !('kind' in hit.item),
    isEntry = hit?.item.kind === 'entry',
    isRow = !!hit && 'label' in hit.item
  const now = focus ? masterText(doc.content, focus.id, focus.field) : '',
    changed = o && o.base !== now,
    ownItem = !!focus && !!doc.only[focus.id],
    todo = stale(doc, active).length
  const all = resolve(doc, active).sections,
    sec = editing ? all.find(s => s.id === editing) : null,
    last = sec?.blocks.at(-1),
    mine = !v || !!(sec && doc.only[sec.id])
  const addInside = () => {
    if (!sec || !last || last.kind === 'text') return
    if (last.kind === 'rows')
      return insertAfter(last.id, last.rows.at(-1)?.id ?? null, { id: uid(), label: '', value: '' }, 'label')
    const here = sec.blocks.find(
      x => x.id === focus?.id || (x.kind === 'entry' && x.bullets.some(y => y.id === focus?.id)),
    )
    addEntry(sec.id, here?.id ?? null)
  }
  const [title, text] =
    !editing || !focus
      ? todo
        ? [
            `${todo === 1 ? '1 line' : `${todo} lines`} changed in Master`,
            `${v!.name} keeps its own wording. Click an outlined line to compare.`,
          ]
        : [
            'Click any line to edit it',
            v
              ? `Highlighted lines have their own wording in ${v.name}. Other wording follows Master.`
              : 'You’re typing on the finished page. What you see is the PDF.',
          ]
      : changed
        ? ['Master changed this line', now ? `It now says “${plain(now, doc.shared)}”` : 'Master removed it.']
        : ownItem
          ? [`Only in ${v?.name ?? 'one version'}`, 'You added it here, so other versions don’t have it.']
          : o
            ? [`Only in ${v!.name}`, 'Changes to Master won’t affect this line.']
            : v
              ? ['Follows Master', `Edit it here and only ${v.name} changes.`]
              : doc.variants.length
                ? ['Editing Master', 'Every version follows, except lines with their own wording.']
                : ['Editing', 'Changes save as you type.']
  const thing = isBullet ? 'Bullet' : isEntry ? 'Entry' : 'Row',
    gone = v && !ownItem ? `Hide in ${v.name}` : `Delete ${thing.toLowerCase()}`
  return (
    <>
      <section aria-live="polite">
        <h3>{title}</h3>
        <p>{text}</p>
        {o && editing && (
          <div className="row">
            {changed ? (
              <>
                <button className="btn sm" onClick={() => useMaster(k)}>
                  Use Master’s
                </button>
                <button className="btn sm" onClick={() => keepMine(k)}>
                  Keep this one
                </button>
              </>
            ) : (
              <>
                <button className="btn sm" onClick={() => useMaster(k)}>
                  Use Master’s
                </button>
                <button className="btn sm" onClick={() => applyToAll(k)}>
                  Apply to all
                </button>
              </>
            )}
          </div>
        )}
      </section>
      {(sec || isBullet || isEntry || isRow) && editing && (
        <section aria-label="Arrange">
          <h3>Arrange</h3>
          {(isBullet || isEntry || isRow) && focus && (
            <div className="arrange" role="group" aria-label={`This ${thing.toLowerCase()}`}>
              <span>{thing}</span>
              <IconButton
                label="Move up"
                keys={`${ALT} ↑`}
                disabled={hit!.i === 0}
                onClick={() => {
                  move(focus.id, -1)
                  focusOn(focus.id, focus.field)
                }}
              >
                <Icon n="up" size={16} />
              </IconButton>
              <IconButton
                label="Move down"
                keys={`${ALT} ↓`}
                disabled={hit!.i === hit!.xs.length - 1}
                onClick={() => {
                  move(focus.id, 1)
                  focusOn(focus.id, focus.field)
                }}
              >
                <Icon n="down" size={16} />
              </IconButton>
              <IconButton
                label={gone}
                onClick={() => {
                  useApp.setState({ focus: null })
                  remove(focus.id)
                }}
              >
                {v && !ownItem ? <Icon n="hide" size={16} /> : <Icon n="trash" size={16} />}
              </IconButton>
            </div>
          )}
          {sec && (
            <div className="arrange" role="group" aria-label="This section">
              <span>Section</span>
              <IconButton label="Move section up" disabled={all[0] === sec} onClick={() => move(sec.id, -1)}>
                <Icon n="up" size={16} />
              </IconButton>
              <IconButton
                label="Move section down"
                disabled={all.at(-1) === sec}
                onClick={() => move(sec.id, 1)}
              >
                <Icon n="down" size={16} />
              </IconButton>
              <IconButton
                label={mine ? 'Delete section' : `Hide section in ${v!.name}`}
                onClick={() => {
                  finish()
                  remove(sec.id)
                }}
              >
                {mine ? <Icon n="trash" size={16} /> : <Icon n="hide" size={16} />}
              </IconButton>
            </div>
          )}
          {sec && last && last.kind !== 'text' && (
            <div className="row adds">
              <button className="btn" onClick={addInside}>
                <Icon n="plus" size={16} /> {last.kind === 'rows' ? 'Add row' : 'Add entry'}
              </button>
              {(isBullet || isEntry) && focus && (
                <button
                  className="btn"
                  onClick={() =>
                    isEntry
                      ? insertAfter(focus.id, null, { id: uid(), text: '' }, 'text')
                      : insertAfter(hit!.owner, focus.id, { id: uid(), text: '' }, 'text')
                  }
                >
                  <Icon n="plus" size={16} /> Add bullet
                </button>
              )}
            </div>
          )}
          {isEntry &&
            focus &&
            ((!hit!.item.left && !hit!.item.right) || (!hit!.item.subleft && !hit!.item.subright)) &&
            !extra.includes(focus.id) && (
              <button
                className="link"
                onClick={() => {
                  useApp.setState({ extra: [...extra, focus.id] })
                  focusOn(focus.id, hit!.item.left || hit!.item.right ? 'subleft' : 'left')
                }}
              >
                {hit!.item.left || hit!.item.right ? 'Add a role line' : 'Add a company line'}
              </button>
            )}
        </section>
      )}
      <section>
        <h3>Handy keys</h3>
        <dl className="keylist">
          {(editing
            ? [
                ['Enter', isBullet ? 'New bullet' : 'Next line'],
                ['=', 'Insert years of experience'],
                ['Esc', 'Finish'],
              ]
            : [
                ['↑ ↓', 'Move between sections'],
                ['Enter', 'Edit the section'],
                ['?', 'All shortcuts'],
              ]
          ).map(([a, b]) => (
            <div key={a}>
              <dt>
                <Keys k={a} />
              </dt>
              <dd>{b}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  )
}
function Range({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit: string
  onChange: (n: number) => void
}) {
  return (
    <label className="range">
      <span>{label}</span>
      <b>
        {Number(value.toFixed(2))}
        {unit}
      </b>
      <input
        type="range"
        aria-label={label}
        {...{ min, max, step, value }}
        aria-valuetext={`${Number(value.toFixed(2))}${unit}`}
        style={{ '--at': `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}
        onChange={e => onChange(+e.target.value)}
      />
    </label>
  )
}
function Seg({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: [string, string, string?][]
  onChange: (v: string) => void
}) {
  const ref = useGlide<HTMLDivElement>(value)
  return (
    <div className="opt">
      <span>{label}</span>
      <ToggleGroup.Root
        type="single"
        className="seg glide"
        ref={ref}
        aria-label={label}
        value={value}
        onValueChange={x => x && onChange(x)}
      >
        {options.map(([id, text, name]) => (
          <ToggleGroup.Item key={id} value={id} aria-label={name}>
            {text}
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
    </div>
  )
}
function Look({ doc }: { doc: Resume }) {
  const active = useApp(s => s.active),
    s = styleOf(doc, active),
    v = doc.variants.find(x => x.id === active),
    set = (k: keyof Style) => (n: number | string | boolean) => setStyle({ [k]: n }, `style.${k}`)
  return (
    <>
      {v && (
        <section>
          <p>
            Changes here apply only to {v.name}.
            {Object.keys(v.style).length > 0 && (
              <>
                {' '}
                <button className="link" onClick={resetStyle}>
                  Match Master
                </button>
              </>
            )}
          </p>
        </section>
      )}
      <section>
        <h3 id="th">Template</h3>
        <ToggleGroup.Root
          type="single"
          className="looks"
          aria-labelledby="th"
          value={TEMPLATES.find(t => t.style.font === s.font)?.id ?? ''}
          onValueChange={x => {
            const t = TEMPLATES.find(y => y.id === x)
            if (t) setStyle({ ...t.style, paper: s.paper }, '')
          }}
        >
          {TEMPLATES.map(t => (
            <ToggleGroup.Item key={t.id} value={t.id}>
              <b style={{ fontFamily: `"${t.css}"` }}>Ag</b>
              <span>{t.name}</span>
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
      </section>
      <section>
        <h3>Spacing</h3>
        <Range
          label="Text size"
          value={s.size}
          min={8.5}
          max={12}
          step={0.25}
          unit=" pt"
          onChange={set('size')}
        />
        <Range
          label="Line height"
          value={s.leading}
          min={1.1}
          max={1.6}
          step={0.02}
          unit=""
          onChange={set('leading')}
        />
        <Range
          label="Between sections"
          value={s.sectionGap}
          min={3}
          max={20}
          step={0.4}
          unit=" pt"
          onChange={set('sectionGap')}
        />
        <Range
          label="Margins"
          value={s.marginX}
          min={0.4}
          max={1.1}
          step={0.05}
          unit=" in"
          onChange={n => setStyle({ marginX: n, marginY: Math.max(0.4, n - 0.05) }, 'style.margin')}
        />
      </section>
      <section>
        <h3>Details</h3>
        <Seg
          label="Bullets"
          value={s.bullet}
          options={[
            ['•', '•', 'Dot'],
            ['–', '–', 'Dash'],
            ['›', '›', 'Arrow'],
          ]}
          onChange={set('bullet')}
        />
        <Seg
          label="Paper"
          value={s.paper}
          options={[
            ['a4', 'A4'],
            ['us-letter', 'Letter'],
          ]}
          onChange={set('paper')}
        />
        <label className="opt">
          <span>Line under headings</span>
          <input
            type="checkbox"
            role="switch"
            checked={s.divider}
            onChange={e => set('divider')(e.target.checked)}
          />
        </label>
      </section>
    </>
  )
}
function Values({ doc }: { doc: Resume }) {
  const [name, setName] = useState(''),
    [value, setValue] = useState(''),
    used = (n: string) =>
      (
        JSON.stringify([doc.content, doc.variants]).match(new RegExp(`\\{=[^}]*\\b${n}\\b[^}]*\\}`, 'g')) ??
        []
      ).length
  const key = name.trim().toLowerCase().replace(/\W+/g, '_').replace(/^\d+/, ''),
    taken = Object.hasOwn(doc.shared, key),
    rows = Object.entries(doc.shared)
  return (
    <>
      <section>
        <h3>Shared values</h3>
        <p>
          Type a fact once, such as your team size, and use it anywhere. Press <kbd>=</kbd> while writing to
          insert it.
        </p>
        {rows.length > 0 && (
          <ul className="vals">
            {rows.map(([n, v]) => {
              const c = used(n)
              return (
                <li key={n}>
                  <label htmlFor={`v-${n}`}>
                    {n}
                    <small>{c ? `Used ${c === 1 ? 'once' : `${c} times`}` : 'Not used yet'}</small>
                  </label>
                  <input id={`v-${n}`} value={v} onChange={e => setShared(n, e.target.value)} />
                  <IconButton
                    label={c ? `${n} is on the page, so it can’t be deleted` : `Delete ${n}`}
                    aria-disabled={c > 0}
                    onClick={() => {
                      if (!c) setShared(n, null)
                    }}
                  >
                    <Icon n="trash" size={16} />
                  </IconButton>
                </li>
              )
            })}
          </ul>
        )}
      </section>
      <section>
        <h3>Add a value</h3>
        <form
          className="addval"
          onSubmit={e => {
            e.preventDefault()
            if (key && value && !taken) {
              setShared(key, value)
              setName('')
              setValue('')
            }
          }}
        >
          <label>
            Name
            <input
              placeholder="team size"
              value={name}
              aria-invalid={taken}
              onChange={e => setName(e.target.value)}
            />
          </label>
          <label>
            Value
            <input placeholder="12" value={value} onChange={e => setValue(e.target.value)} />
          </label>
          <button className="btn wide" disabled={!key || !value || taken}>
            Add value
          </button>
        </form>
        {taken && (
          <p className="problem" role="status">
            “{key}” already exists.
          </p>
        )}
      </section>
    </>
  )
}
function Length({
  drawn,
  lineHeight,
  bottom,
  onFit,
}: {
  drawn: Drawn
  lineHeight: number
  bottom: number
  onFit: () => void
}) {
  const spare = Math.floor((bottom - drawn.end) / lineHeight),
    over = drawn.pages > 1
  return (
    <footer className={`length ${over ? 'over' : ''}`} aria-label="Page length">
      <div>
        <b>
          <Roll>{over ? `${drawn.pages} pages` : '1 page'}</Roll>
        </b>
        <span>
          <Roll>
            {over
              ? 'Longer than one page'
              : spare > 0
                ? `${spare} ${spare === 1 ? 'line' : 'lines'} free`
                : 'Exactly full'}
          </Roll>
        </span>
      </div>
      {over ? (
        <button className="btn wide" onClick={onFit}>
          <Icon n="fit" /> Fit to one page
        </button>
      ) : (
        <div className="full" aria-hidden>
          <i style={{ transform: `scaleX(${Math.min(1, drawn.end / bottom)})` }} />
        </div>
      )}
    </footer>
  )
}
export function Inspector({
  doc,
  ...length
}: {
  doc: Resume
  drawn: Drawn | null
  lineHeight: number
  bottom: number
  onFit: () => void
}) {
  const tab = useApp(s => s.tab),
    ref = useGlide<HTMLDivElement>(tab)
  return (
    <motion.aside
      className="inspector"
      data-keep
      aria-label="Inspector"
      initial={{ x: 280 }}
      animate={{ x: 0 }}
      exit={{ x: 280 }}
      transition={{ duration: 0.24, ease: OUT }}
    >
      <Tabs.Root value={tab} onValueChange={t => useApp.setState({ tab: t as 'edit' })}>
        <Tabs.List className="tabs glide" ref={ref} aria-label="Inspector">
          <Tabs.Trigger value="edit">
            <Icon n="edit" />
            Edit
          </Tabs.Trigger>
          <Tabs.Trigger value="style">
            <Icon n="style" />
            Style
          </Tabs.Trigger>
          <Tabs.Trigger value="values">
            <Icon n="values" />
            Values
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="edit">
          <Edit doc={doc} />
        </Tabs.Content>
        <Tabs.Content value="style">
          <Look doc={doc} />
        </Tabs.Content>
        <Tabs.Content value="values">
          <Values doc={doc} />
        </Tabs.Content>
      </Tabs.Root>
      {length.drawn && <Length {...length} drawn={length.drawn} />}
    </motion.aside>
  )
}
