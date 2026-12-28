// State and every edit a person can make. Saved to localStorage.
import { useSyncExternalStore } from 'react'
import { create } from 'zustand'
import type { Block, Content, Entry, Resume, Section, Style, Variant } from './model.ts'
import { resolve } from './model.ts'
import { freeTag } from './brand.ts'

type Any = { id: string } & Record<string, unknown>
export type Focus = { id: string; field: string } | null
export type Act = { label: string; run: () => void }
export type Toast = { text: string; act?: Act; key: number } | null
/** One resume kept on this device. */
export type Kept = { id: string; doc: Resume; active: string | null; at: number }
type State = {
  doc: Resume | null
  active: string | null
  editing: string | null
  focus: Focus
  past: Resume[]
  future: Resume[]
  toast: Toast
  say: string
  extra: string[]
  zoom: boolean
  open: null | 'palette' | 'keys' | 'add' | 'export' | 'done'
  /** The inspector tab, and which side panels are showing. */
  tab: 'edit' | 'style' | 'values'
  left: boolean
  right: boolean
  /** Which kept resume is open, everything kept, and whether the last save worked. */
  rid: string | null
  shelf: Kept[]
  safe: boolean
  /** The name box for a new version is open. */
  adding: boolean
  last: { file: string; kind: string } | null
}
const SHELF = 'hatstand-shelf',
  OPEN = 'hatstand-open',
  OLD = 'hatstand-prototype'
const look = new URLSearchParams(location.search).has('demo') // Demo links never touch saved work.
const readShelf = (): Kept[] => {
  try {
    const x = JSON.parse(localStorage.getItem(SHELF) ?? '[]')
    return Array.isArray(x)
      ? x.filter(k => k?.id && Array.isArray(k.doc?.content?.sections) && Array.isArray(k.doc.variants))
      : []
  } catch {
    return []
  }
}
function first(): Partial<State> {
  if (look) return {}
  try {
    // The first build kept a single resume under another name.
    const old = JSON.parse(localStorage.getItem(OLD) ?? 'null')
    if (old?.doc) {
      localStorage.setItem(
        SHELF,
        JSON.stringify([
          { id: 'first', doc: old.doc, active: old.active ?? null, at: Date.now() },
          ...readShelf(),
        ]),
      )
      localStorage.setItem(OPEN, 'first')
      localStorage.removeItem(OLD)
    }
    const shelf = readShelf(),
      k = shelf.find(x => x.id === localStorage.getItem(OPEN))
    return k ? { shelf, rid: k.id, doc: k.doc, active: k.active } : { shelf }
  } catch {
    return { shelf: readShelf() }
  }
}
/** Panels stay docked while there is room for a readable page beside them. */
const wideLeft = matchMedia('(min-width: 1180px)'),
  wideRight = matchMedia('(min-width: 1000px)')
export const useApp = create<State>(() => ({
  doc: null,
  active: null,
  editing: null,
  focus: null,
  past: [],
  future: [],
  toast: null,
  say: '',
  extra: [],
  zoom: false,
  open: null,
  rid: null,
  shelf: [],
  safe: true,
  adding: false,
  last: null,
  tab: 'edit',
  left: wideLeft.matches,
  right: wideRight.matches,
  ...first(),
}))
const get = useApp.getState,
  set = useApp.setState

/** Panels that float over the page get out of the way once they have been used. */
export const tuck = () =>
  set({ ...(!wideLeft.matches && { left: false }), ...(!wideRight.matches && { right: false }) })
wideLeft.addEventListener('change', e => set({ left: e.matches }))
wideRight.addEventListener('change', e => set({ right: e.matches }))

let timer = 0,
  savedAt = 0
function write(shelf: Kept[]) {
  try {
    localStorage.setItem(SHELF, JSON.stringify(shelf))
    set({ shelf, safe: true })
  } catch {
    if (get().safe) toast('This browser won’t let Hatstand save. Export a backup before you close the tab.')
    set({ safe: false })
  }
}
/** Saves now. Reads the shelf again first, so another tab's resumes are never lost. */
function flush() {
  clearTimeout(timer)
  timer = 0
  const { doc, active, rid, past, future } = get()
  if (look || !doc || !rid) return
  const shelf = readShelf(),
    had = shelf.some(k => k.id === rid)
  if (!had && !past.length && !future.length) return // Only looked at, never changed.
  savedAt = Date.now()
  write([{ id: rid, doc, active, at: savedAt }, ...shelf.filter(k => k.id !== rid)])
}
useApp.subscribe((s, p) => {
  if (s.doc && s.rid === p.rid && (s.doc !== p.doc || s.active !== p.active)) {
    clearTimeout(timer)
    timer = window.setTimeout(flush, 250)
  }
})
addEventListener('pagehide', () => {
  if (timer) flush()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && timer) flush()
})
addEventListener('beforeunload', e => {
  if (!get().safe) e.preventDefault()
})
addEventListener('storage', e => {
  if (e.key !== SHELF || look) return
  const shelf = readShelf(),
    { rid } = get(),
    mine = shelf.find(k => k.id === rid)
  set({ shelf })
  if (rid && mine && mine.at > savedAt)
    toast('This resume just changed in another tab.', { label: 'Use that one', run: () => openKept(rid) })
})

/** Phones and touch tablets read, switch versions and export. A full page of 10pt type needs a real pointer or a wider window. */
const small = matchMedia('(max-width: 560px), (max-width: 820px) and (pointer: coarse)')
export const useSmall = () =>
  useSyncExternalStore(
    f => {
      small.addEventListener('change', f)
      return () => small.removeEventListener('change', f)
    },
    () => small.matches,
  )
export const uid = () => Math.random().toString(36).slice(2, 9)
/** A closing menu or dialog hands focus back to its button, unless the action already moved it somewhere better. */
export const keepFocus = (e: Event) => {
  const { adding, editing } = get()
  if (adding || editing) e.preventDefault()
}
export const say = (text: string) => set({ say: text })
let toastTimer = 0
export const toast = (text: string, act?: true | Act) => {
  clearTimeout(toastTimer)
  set({ toast: { text, act: act === true ? { label: 'Undo', run: undo } : act, key: Date.now() }, say: text })
  toastTimer = window.setTimeout(() => set({ toast: null }), 6000)
}

let lastKey = '',
  lastAt = 0
/** Typing in one place folds into a single undo step. */
function commit(f: (d: Resume) => void, key = '') {
  const { doc, past } = get()
  if (!doc) return
  const next = structuredClone(doc)
  f(next)
  const fold = key !== '' && key === lastKey && Date.now() - lastAt < 900
  lastKey = key
  lastAt = Date.now()
  set({ doc: next, past: fold ? past : [...past.slice(-99), doc], future: [] })
}
const fix = () => {
  const { doc, active } = get()
  if (active && !doc?.variants.some(v => v.id === active)) set({ active: null })
}
export const undo = () => {
  const { past, doc, future } = get()
  if (!past.length || !doc) return
  lastKey = ''
  set({ doc: past[past.length - 1], past: past.slice(0, -1), future: [doc, ...future], toast: null })
  fix()
  say('Undone')
}
export const redo = () => {
  const { past, doc, future } = get()
  if (!future.length || !doc) return
  lastKey = ''
  set({ doc: future[0], past: [...past, doc], future: future.slice(1) })
  fix()
  say('Redone')
}

const fresh: Partial<State> = {
  editing: null,
  focus: null,
  past: [],
  future: [],
  toast: null,
  open: null,
  adding: false,
  extra: [],
  zoom: false,
}
const remember = (id: string | null) => {
  if (look) return
  try {
    if (id) localStorage.setItem(OPEN, id)
    else localStorage.removeItem(OPEN)
  } catch {
    /* Saving is off; flush says so. */
  }
}
export const load = (doc: Resume, active: string | null = null) => {
  if (timer) flush()
  const rid = uid()
  remember(rid)
  set({ ...fresh, rid, doc, active })
}
export const close = () => {
  if (timer) flush()
  remember(null)
  set({ ...fresh, rid: null, doc: null, active: null })
}
export function openKept(id: string) {
  const k = readShelf().find(x => x.id === id)
  if (!k) return
  savedAt = k.at
  remember(id)
  set({
    ...fresh,
    rid: id,
    doc: k.doc,
    active: k.doc.variants.some(v => v.id === k.active) ? k.active : null,
  })
}
export function dropKept(id: string, name: string) {
  const all = readShelf(),
    k = all.find(x => x.id === id)
  if (!k) return
  write(all.filter(x => x.id !== id))
  toast(`${name} removed from this device`, {
    label: 'Undo',
    run: () => {
      write([k, ...readShelf()])
      set({ toast: null })
    },
  })
}
/** A backup is kept straight away: the person already meant to keep it. */
export function restore(doc: Resume) {
  load(doc)
  const { rid } = get()
  savedAt = Date.now()
  write([{ id: rid!, doc, active: null, at: savedAt }, ...readShelf()])
  toast('Backup opened')
}

/** Visits every list in the document with the id of whatever owns it. */
export function lists(c: Content, visit: (xs: Any[], owner: string) => void) {
  visit(c.sections as unknown as Any[], 'sections')
  for (const s of c.sections) {
    visit(s.blocks as unknown as Any[], s.id)
    for (const b of s.blocks) {
      if (b.kind === 'entry') visit(b.bullets as Any[], b.id)
      if (b.kind === 'rows') visit(b.rows as Any[], b.id)
    }
  }
}
export function find(c: Content, id: string) {
  let hit: { xs: Any[]; owner: string; i: number; item: Any } | null = null
  lists(c, (xs, owner) => {
    const i = xs.findIndex(x => x.id === id)
    if (i >= 0) hit = { xs, owner, i, item: xs[i] }
  })
  return hit as { xs: Any[]; owner: string; i: number; item: Any } | null
}
export const masterText = (c: Content, id: string, field: string): string =>
  id === 'header' ? String(c[field as 'name']) : String(find(c, id)?.item[field] ?? '')
const put = (c: Content, id: string, field: string, value: string) => {
  if (id === 'header') c[field as 'name'] = value
  else {
    const h = find(c, id)
    if (h) h.item[field] = value
  }
}
const cur = (d: Resume) => d.variants.find(v => v.id === get().active)

export const setText = (id: string, field: string, value: string) =>
  commit(d => {
    const v = cur(d)
    if (!v || d.only[id]) return put(d.content, id, field, value)
    const k = `${id}.${field}`,
      base = masterText(d.content, id, field)
    if (value === base) delete v.text[k]
    else v.text[k] = { value, base: v.text[k]?.base ?? base }
  }, `${id}.${field}`)
export const useMaster = (k: string) => {
  commit(d => {
    const v = cur(d)
    if (v) delete v.text[k]
  })
  toast('Now the same as Master', true)
}
export const keepMine = (k: string) => {
  commit(d => {
    const v = cur(d)
    if (v?.text[k]) {
      const [id, f] = k.split('.')
      v.text[k].base = masterText(d.content, id, f)
    }
  })
  say('Kept this version')
}
export const applyToAll = (k: string) => {
  commit(d => {
    const v = cur(d)
    const value = v?.text[k]?.value
    if (value !== undefined) {
      const [id, f] = k.split('.')
      put(d.content, id, f, value)
      for (const x of d.variants) if (x.text[k]?.value === value) delete x.text[k]
    }
  })
  toast('Applied to Master and every version that follows it', true)
}

export function insertAfter(owner: string, after: string | null, item: Any, field: string) {
  commit(d => {
    const a = get().active
    lists(d.content, (xs, o) => {
      if (o === owner && !xs.some(x => x.id === item.id))
        xs.splice(after ? xs.findIndex(x => x.id === after) + 1 : xs.length, 0, item)
    })
    if (a) {
      d.only[item.id] = [a]
      const o = cur(d)?.order[owner]
      if (o) o.splice(after ? o.indexOf(after) + 1 : o.length, 0, item.id)
    }
  })
  focusOn(item.id, field)
}
export function remove(id: string, quiet = false) {
  const name = cur(get().doc!)?.name
  commit(d => {
    const v = cur(d)
    if (v && !d.only[id]) v.hidden.push(id)
    else {
      const h = find(d.content, id)
      h?.xs.splice(h.i, 1)
      delete d.only[id]
    }
  })
  if (!quiet)
    toast(
      name && !useApp.getState().past.at(-1)?.only[id] ? `Hidden in ${name}. Still in Master.` : 'Deleted',
      true,
    )
}
export const unhide = (id: string) => {
  commit(d => {
    const v = cur(d)
    if (v) v.hidden = v.hidden.filter(x => x !== id)
  })
  say('Shown again')
}
export function move(id: string, dir: -1 | 1): boolean {
  const { doc, active } = get()
  if (!doc) return false
  const seen = find(resolve(doc, active), id)
  if (!seen) return false
  const other = seen.xs[seen.i + dir]
  if (!other) {
    say(dir < 0 ? 'Already first' : 'Already last')
    return false
  }
  commit(d => {
    const v = cur(d),
      all = find(resolve(d, active, true), id)!.xs.map(x => x.id),
      a = all.indexOf(id)
    all.splice(a, 1)
    all.splice(all.indexOf(other.id) + (dir > 0 ? 1 : 0), 0, id)
    if (v) v.order[seen.owner] = all
    else {
      const h = find(d.content, id)!
      const rest = h.xs.filter(x => !all.includes(x.id))
      h.xs.splice(0, h.xs.length, ...all.map(i => h.xs.find(x => x.id === i)!), ...rest)
    }
  })
  say(`Moved to position ${seen.i + dir + 1} of ${seen.xs.length}`)
  return true
}
/** True when a version lists something in a different order from Master. Things only this version has don’t count. */
export function reordered(doc: Resume, id: string | null) {
  const v = doc.variants.find(x => x.id === id)
  let hit = false
  if (v)
    lists(doc.content, (xs, owner) => {
      const ids = xs.filter(x => !doc.only[x.id]).map(x => x.id),
        mine = v.order[owner]?.filter(x => ids.includes(x))
      if (mine?.some((x, i) => x !== ids.filter(y => mine.includes(y))[i])) hit = true
    })
  return hit
}
export const resetOrder = () => {
  commit(d => {
    const v = cur(d)
    if (v) v.order = {}
  })
  toast('Same order as Master again', true)
}
export const setStyle = (s: Partial<Style>, key = 'style') =>
  commit(d => {
    const v = cur(d)
    if (v) Object.assign(v.style, s)
    else Object.assign(d.style, s)
  }, key)
export const resetStyle = () => {
  commit(d => {
    const v = cur(d)
    if (v) v.style = {}
  })
  toast('Styling matches Master again', true)
}
export const setShared = (name: string, value: string | null) =>
  commit(d => {
    if (value === null) delete d.shared[name]
    else d.shared[name] = value
  }, `shared.${name}`)

export function addVariant(name: string, from?: string) {
  const id = uid()
  commit(d => {
    const src = d.variants.find(v => v.id === from)
    const v: Variant = src
      ? { ...structuredClone(src), id, name, tag: freeTag(d.variants) }
      : { id, name, tag: freeTag(d.variants), text: {}, hidden: [], order: {}, style: {} }
    d.variants.push(v)
    if (src) for (const k in d.only) if (d.only[k].includes(src.id)) d.only[k].push(id)
  })
  set({ active: id, editing: null, focus: null, adding: false })
  say(`${name} created. Edits here stay in ${name}.`)
}
export const setTag = (id: string, tag: string) =>
  commit(d => {
    const v = d.variants.find(x => x.id === id)
    if (v) v.tag = tag
  })
export const renameVariant = (id: string, name: string) =>
  commit(d => {
    const v = d.variants.find(x => x.id === id)
    if (v) v.name = name
  })
export function deleteVariant(id: string) {
  const name = get().doc?.variants.find(v => v.id === id)?.name
  commit(d => {
    d.variants = d.variants.filter(v => v.id !== id)
    for (const k in d.only) {
      d.only[k] = d.only[k].filter(x => x !== id)
      if (!d.only[k].length) {
        const h = find(d.content, k)
        h?.xs.splice(h.i, 1)
        delete d.only[k]
      }
    }
  })
  fix()
  toast(`${name} deleted`, true)
}
export const show = (id: string | null) => {
  set({ active: id, focus: null, editing: null })
  say(`Showing ${get().doc?.variants.find(v => v.id === id)?.name ?? 'Master'}`)
}

// Focus survives re-renders: the editor picks this up once the field exists.
let wanted: { id: string; field: string; at: 'start' | 'end' } | null = null
export const focusOn = (id: string, field: string, at: 'start' | 'end' = 'end') => {
  wanted = { id, field, at }
}
export const takeWanted = () => wanted
export const clearWanted = () => {
  wanted = null
}

const entry = (): Entry => ({
  id: uid(),
  kind: 'entry',
  left: '',
  right: '',
  subleft: '',
  subright: '',
  bullets: [{ id: uid(), text: '' }],
})
export const KINDS = ['Summary', 'Experience', 'Projects', 'Education', 'Skills', 'Custom section'] as const
export function addSection(kind: (typeof KINDS)[number]) {
  const block: Block =
    kind === 'Summary'
      ? { id: uid(), kind: 'text', text: '' }
      : kind === 'Skills'
        ? { id: uid(), kind: 'rows', rows: [{ id: uid(), label: '', value: '' }] }
        : entry()
  const s: Section = { id: uid(), title: kind === 'Custom section' ? '' : kind, blocks: [block] }
  const [id, field] =
    kind === 'Custom section'
      ? [s.id, 'title']
      : block.kind === 'text'
        ? [block.id, 'text']
        : block.kind === 'rows'
          ? [block.rows[0].id, 'label']
          : [block.id, 'left']
  insertAfter(
    'sections',
    get().editing && get().editing !== 'header' ? get().editing : null,
    s as unknown as Any,
    field,
  )
  focusOn(id, field)
  set({ editing: s.id })
  say(`${kind} added`)
}
export const addEntry = (sid: string, after: string | null) =>
  insertAfter(sid, after, entry() as unknown as Any, 'left')
