// Reads backup files. A backup can come from anyone, so nothing in it is trusted: every value is checked and anything unknown is dropped.
import type { Block, Content, Resume, Section, Style, Variant } from './model.ts'
import { CLASSIC } from './model.ts'
import { TEMPLATES } from './data/templates.ts'

type Loose = Record<string, unknown>
const no = () => new Error('That isn’t a Hatstand backup. Choose the .json file you saved from Export.')

const isObject = (x: unknown): x is Loose => typeof x === 'object' && x !== null && !Array.isArray(x)
const object = (x: unknown): Loose => (isObject(x) ? x : {})
const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : [])
/** Every field is a single line. */
const text = (x: unknown) => (typeof x === 'string' ? x.replace(/\s*[\r\n]+\s*/g, ' ') : '')
/** Ids end up in selectors and as keys, so they stay plain. */
const isId = (x: unknown): x is string => typeof x === 'string' && /^[\w-]{1,64}$/.test(x) && !(x in {})
const id = (x: unknown) => {
  if (!isId(x)) throw no()
  return x
}
const ids = (x: unknown) => list(x).filter(isId)

function block(x: unknown): Block[] {
  const b = object(x)
  if (b.kind === 'text') return [{ id: id(b.id), kind: 'text', text: text(b.text) }]
  if (b.kind === 'rows') {
    const rows = list(b.rows).map(object)
    return [
      {
        id: id(b.id),
        kind: 'rows',
        rows: rows.map(r => ({ id: id(r.id), label: text(r.label), value: text(r.value) })),
      },
    ]
  }
  if (b.kind === 'entry') {
    const bullets = list(b.bullets).map(object)
    return [
      {
        id: id(b.id),
        kind: 'entry',
        left: text(b.left),
        right: text(b.right),
        subleft: text(b.subleft),
        subright: text(b.subright),
        bullets: bullets.map(p => ({ id: id(p.id), text: text(p.text) })),
      },
    ]
  }
  return []
}
function section(x: unknown): Section {
  const s = object(x)
  if (!Array.isArray(s.blocks)) throw no()
  return { id: id(s.id), title: text(s.title), blocks: s.blocks.flatMap(block) }
}

/** The widest range each number may have. Outside it the page could not be drawn. */
const RANGE = {
  size: [6, 16],
  leading: [1, 2],
  marginX: [0.2, 2],
  marginY: [0.2, 2],
  gap: [0, 12],
  sectionGap: [0, 40],
  tracking: [-0.1, 0.2],
  sep: [-0.5, 0.5],
} as const
function style(x: unknown): Partial<Style> {
  const s = object(x)
  const out: Partial<Style> = {}
  for (const [k, [min, max]] of Object.entries(RANGE) as [keyof typeof RANGE, readonly [number, number]][]) {
    const n = s[k]
    if (typeof n === 'number' && Number.isFinite(n)) out[k] = Math.min(max, Math.max(min, n))
  }
  if (TEMPLATES.some(t => t.style.font === s.font)) out.font = s.font as string
  if (s.paper === 'a4' || s.paper === 'us-letter') out.paper = s.paper
  if (typeof s.bullet === 'string' && s.bullet.length <= 2) out.bullet = s.bullet
  if (typeof s.divider === 'boolean') out.divider = s.divider
  if (typeof s.accent === 'string' && /^#[0-9a-f]{6}$/i.test(s.accent)) out.accent = s.accent
  return out
}

/** Keeps the entries of a keyed object whose key is safe. */
const entries = <T>(x: unknown, key: (k: string) => boolean, value: (v: unknown) => T): Record<string, T> =>
  Object.fromEntries(
    Object.entries(object(x))
      .filter(([k]) => key(k))
      .map(([k, v]) => [k, value(v)]),
  )
const isField = (k: string) => {
  const [a, b, ...rest] = k.split('.')
  return isId(a) && isId(b) && !rest.length
}
function variant(x: unknown): Variant {
  const v = object(x)
  return {
    id: id(v.id),
    name: text(v.name).slice(0, 80) || 'Untitled version',
    ...(isId(v.tag) && { tag: v.tag }),
    text: entries(v.text, isField, t => ({ value: text(object(t).value), base: text(object(t).base) })),
    hidden: ids(v.hidden),
    order: entries(v.order, isId, ids),
    style: style(v.style),
  }
}

/** Reads a backup file, or explains why it cannot. */
export function readBackup(source: string): Resume {
  let d: unknown
  try {
    d = JSON.parse(source)
  } catch {
    throw no()
  }
  if (!isObject(d) || !isObject(d.content) || !Array.isArray(d.variants)) throw no()
  const c = d.content
  if (typeof c.name !== 'string' || !Array.isArray(c.sections)) throw no()
  const content: Content = {
    name: text(c.name),
    headline: text(c.headline),
    location: text(c.location),
    contact: text(c.contact),
    sections: c.sections.map(section),
  }
  return {
    content,
    style: { ...CLASSIC, ...style(d.style) },
    shared: entries(d.shared, isId, text),
    only: entries(d.only, isId, ids),
    variants: d.variants.map(variant),
  }
}
