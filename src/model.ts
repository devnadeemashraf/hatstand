// Document model, variants, smart values, and resolution to template JSON.
export type Entry = {
  id: string
  kind: 'entry'
  left: string
  right: string
  subleft: string
  subright: string
  bullets: { id: string; text: string }[]
}
export type Row = { id: string; label: string; value: string }
export type Block =
  { id: string; kind: 'text'; text: string } | { id: string; kind: 'rows'; rows: Row[] } | Entry
export type Section = { id: string; title: string; blocks: Block[] }
export type Style = {
  font: string
  size: number
  leading: number
  marginX: number
  marginY: number
  gap: number
  sectionGap: number
  accent: string
  bullet: string
  divider: boolean
  paper: string
  tracking: number
  sep: number
}
export type Content = {
  name: string
  headline: string
  location: string
  contact: string
  sections: Section[]
}
/** A variant stores only what differs from Master, keyed by item id and field. */
export type Variant = {
  id: string
  name: string
  tag?: string
  text: Record<string, { value: string; base: string }>
  hidden: string[]
  order: Record<string, string[]>
  style: Partial<Style>
}
/** `only` lists items that exist in some variants but not in Master. */
export type Resume = {
  content: Content
  style: Style
  shared: Record<string, string>
  variants: Variant[]
  only: Record<string, string[]>
}
/** Links come from people and from backup files, so only plain web, mail and phone addresses are kept. */
export const safeHref = (url: string) =>
  /^(https?:|mailto:|tel:)/i.test(url.trim()) ? url.trim() : undefined
export type Run = { t: string; b?: boolean; i?: boolean; u?: boolean; href?: string }

const WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
]

export function monthsSince(ym: string, now: Date): number {
  const [y, m] = ym.split('-').map(Number)
  return (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m)
}

/** Small arithmetic parser: + - * / ( ), round/roundup/rounddown, years/months(YYYY-MM), year(), shared names. No eval. */
export function evaluate(src: string, shared: Record<string, string>, now: Date): number {
  const s = src.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')
  let p = 0
  const ws = () => {
    while (s[p] === ' ') p++
  }
  const fail = (m: string): never => {
    throw new Error(m)
  }
  const eat = (c: string) => {
    ws()
    if (s[p] !== c) fail(`Expected ${c}`)
    p++
  }
  function sum(): number {
    let v = product()
    for (;;) {
      ws()
      if (s[p] === '+') {
        p++
        v += product()
      } else if (s[p] === '-') {
        p++
        v -= product()
      } else return v
    }
  }
  function product(): number {
    let v = atom()
    for (;;) {
      ws()
      if (s[p] === '*') {
        p++
        v *= atom()
      } else if (s[p] === '/') {
        p++
        const d = atom()
        if (d === 0) fail('Cannot divide by zero')
        v /= d
      } else return v
    }
  }
  function atom(): number {
    ws()
    if (s[p] === '-') {
      p++
      return -atom()
    }
    if (s[p] === '(') {
      p++
      const v = sum()
      eat(')')
      return v
    }
    const num = /^\d+(\.\d+)?/.exec(s.slice(p))
    if (num) {
      p += num[0].length
      return Number(num[0])
    }
    const id = /^[a-zA-Z_]\w*/.exec(s.slice(p))
    if (!id) return fail('Unfinished formula')
    p += id[0].length
    const name = id[0].toLowerCase()
    ws()
    if (s[p] !== '(') {
      const v = parseFloat(Object.hasOwn(shared, id[0]) ? shared[id[0]] : '')
      return Number.isNaN(v) ? fail(`Unknown value "${id[0]}"`) : v
    }
    p++
    if (name === 'years' || name === 'months') {
      ws()
      const d = /^(\d{4})-(0[1-9]|1[0-2])/.exec(s.slice(p))
      if (!d) return fail('Use a month like 2021-09')
      p += d[0].length
      eat(')')
      const m = Math.max(0, monthsSince(d[0], now))
      return name === 'years' ? m / 12 : m
    }
    if (name === 'year') {
      eat(')')
      return now.getFullYear()
    }
    const v = sum()
    eat(')')
    if (name === 'round') return Math.round(v)
    if (name === 'roundup') return Math.ceil(v)
    if (name === 'rounddown') return Math.floor(v)
    return fail(`Unknown function "${id[0]}"`)
  }
  const v = sum()
  ws()
  if (p < s.length) fail('Unexpected text after the formula')
  return v
}

/** Token body: "formula|format". Formats: number (default), plus, word, Word. A bare shared name prints its text. */
export function smart(body: string, shared: Record<string, string>, now: Date): string {
  const [expr, fmt = 'number'] = body.split('|').map(x => x.trim())
  if (Object.hasOwn(shared, expr)) return shared[expr]
  const raw = evaluate(expr, shared, now)
  const n = /^years\(/i.test(expr) ? Math.floor(raw) : Math.round(raw * 100) / 100
  if (fmt === 'plus') return `${n}+`
  if (fmt === 'word' || fmt === 'Word') {
    const w = WORDS[n] ?? String(n)
    return fmt === 'Word' ? w[0].toUpperCase() + w.slice(1) : w
  }
  return String(n)
}

/** Inline markup: **bold**, __italic__, ++underline++, [text](url), {=formula|format}, and backslash to escape. */
export function parse(src: string, value: (body: string) => string): Run[] {
  const out: Run[] = []
  let b = false,
    i = false,
    u = false,
    buf = '',
    href: string | undefined
  const push = () => {
    if (buf) out.push({ t: buf, ...(b && { b }), ...(i && { i }), ...(u && { u }), ...(href && { href }) })
    buf = ''
  }
  for (let p = 0; p < src.length;) {
    if (src[p] === '\\' && p + 1 < src.length) {
      buf += src[p + 1]
      p += 2
      continue
    }
    const two = src.slice(p, p + 2)
    if (two === '**') {
      push()
      b = !b
      p += 2
      continue
    }
    if (two === '__') {
      push()
      i = !i
      p += 2
      continue
    }
    if (two === '++') {
      push()
      u = !u
      p += 2
      continue
    }
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)/.exec(src.slice(p))
    if (link) {
      push()
      const to = safeHref(link[2])
      for (const r of parse(link[1], value))
        out.push({ ...r, ...(b && { b }), ...(i && { i }), ...(u && { u }), ...(to && { href: to }) })
      p += link[0].length
      continue
    }
    const tok = /^\{=([^}]*)\}/.exec(src.slice(p))
    if (tok) {
      try {
        buf += value(tok[1])
      } catch {
        buf += '?'
      }
      p += tok[0].length
      continue
    }
    buf += src[p++]
  }
  push()
  return out
}

const ordered = <T extends { id: string }>(xs: T[], ids?: string[]) =>
  !ids
    ? xs
    : [...xs].sort((a, b) => {
        const r = (x: T) => {
          const k = ids.indexOf(x.id)
          return k < 0 ? 1e6 + xs.indexOf(x) : k
        }
        return r(a) - r(b)
      })

/** Master content with one variant's differences applied. Hidden items are kept when `keepHidden` so the editor can show them. */
export function resolve(r: Resume, variantId: string | null, keepHidden = false): Content {
  const v = r.variants.find(x => x.id === variantId)
  const mine = <T extends { id: string }>(xs: T[]) =>
    xs.filter(x => !r.only[x.id] || (v && r.only[x.id].includes(v.id)))
  const t = (id: string, f: string, base: string) => v?.text[`${id}.${f}`]?.value ?? base
  const list = <T extends { id: string }>(owner: string, xs: T[]) =>
    ordered(mine(xs), v?.order[owner]).filter(x => keepHidden || !v?.hidden.includes(x.id))
  const c = r.content
  return {
    name: t('header', 'name', c.name),
    headline: t('header', 'headline', c.headline),
    location: t('header', 'location', c.location),
    contact: t('header', 'contact', c.contact),
    sections: list('sections', c.sections).map(s => ({
      ...s,
      title: t(s.id, 'title', s.title),
      blocks: list(s.id, s.blocks).map(b =>
        b.kind === 'text'
          ? { ...b, text: t(b.id, 'text', b.text) }
          : b.kind === 'rows'
            ? {
                ...b,
                rows: list(b.id, b.rows).map(x => ({
                  ...x,
                  label: t(x.id, 'label', x.label),
                  value: t(x.id, 'value', x.value),
                })),
              }
            : {
                ...b,
                left: t(b.id, 'left', b.left),
                right: t(b.id, 'right', b.right),
                subleft: t(b.id, 'subleft', b.subleft),
                subright: t(b.id, 'subright', b.subright),
                bullets: list(b.id, b.bullets).map(x => ({ ...x, text: t(x.id, 'text', x.text) })),
              },
      ),
    })),
  }
}

/** Also fills in settings that did not exist when a saved resume was made. */
export const CLASSIC: Style = {
  font: 'New Computer Modern',
  size: 10,
  leading: 1.2,
  marginX: 0.5,
  marginY: 0.45,
  gap: 2,
  sectionGap: 8.6,
  accent: '#000000',
  bullet: '•',
  divider: true,
  paper: 'a4',
  tracking: -0.0025,
  sep: -0.16,
}
export const styleOf = (r: Resume, id: string | null): Style => ({
  ...CLASSIC,
  ...r.style,
  ...r.variants.find(v => v.id === id)?.style,
})

/** What the Typst template reads. */
export function toTemplate(r: Resume, variantId: string | null, now = new Date()) {
  const c = resolve(r, variantId),
    rich = (s: string) => parse(s, b => smart(b, r.shared, now)),
    plain = (s: string) =>
      rich(s)
        .map(x => x.t)
        .join('')
  return {
    style: styleOf(r, variantId),
    name: plain(c.name),
    headline: rich(c.headline),
    location: rich(c.location),
    contact: rich(c.contact),
    sections: c.sections.map(s => ({
      id: s.id,
      title: plain(s.title),
      blocks: s.blocks.map(b =>
        b.kind === 'text'
          ? { id: b.id, kind: b.kind, runs: rich(b.text) }
          : b.kind === 'rows'
            ? {
                id: b.id,
                kind: b.kind,
                rows: b.rows.map(x => ({ id: x.id, label: plain(x.label), value: rich(x.value) })),
              }
            : {
                id: b.id,
                kind: b.kind,
                left: rich(b.left),
                right: rich(b.right),
                subleft: rich(b.subleft),
                subright: rich(b.subright),
                bullets: b.bullets.map(x => ({ id: x.id, runs: rich(x.text) })),
              },
      ),
    })),
  }
}
