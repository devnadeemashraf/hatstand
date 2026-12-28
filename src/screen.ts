// What the page on screen draws: like an export, but empty fields in the section being edited hold their place.
import type { Content, Entry, Resume } from './model.ts'
import { resolve, toTemplate } from './model.ts'
export const HINT: Record<string, string> = {
  name: 'Your name',
  headline: 'What you do',
  location: 'City, country',
  contact: 'Email · phone · links',
  title: 'Section name',
  text: 'What you did, and what changed because of it',
  label: 'Group',
  value: 'Skills, separated by commas',
  left: 'Company or school',
  right: 'Location',
  subleft: 'Your role',
  subright: 'Dates',
}
const blank = (b: Entry) => !b.left && !b.right && !b.subleft && !b.subright
export const topShown = (b: Entry, extra: string[]) =>
  !!(b.left || b.right) || blank(b) || extra.includes(b.id)
export const subShown = (b: Entry, extra: string[]) =>
  !!(b.subleft || b.subright) || blank(b) || extra.includes(b.id)
export function screenData(r: Resume, active: string | null, editing: string | null, extra: string[]) {
  if (!editing) return toTemplate(r, active)
  const c: Content = structuredClone(resolve(r, active)),
    h = (v: string, f: string) => v || HINT[f]
  if (editing === 'header')
    for (const f of ['name', 'headline', 'location', 'contact'] as const) c[f] = h(c[f], f)
  for (const s of c.sections)
    if (s.id === editing) {
      s.title = h(s.title, 'title')
      for (const b of s.blocks) {
        if (b.kind === 'text') b.text = h(b.text, 'text')
        if (b.kind === 'rows')
          for (const x of b.rows) {
            x.label = h(x.label, 'label')
            x.value = h(x.value, 'value')
          }
        if (b.kind === 'entry') {
          const t = topShown(b, extra),
            u = subShown(b, extra)
          if (t) {
            b.left = h(b.left, 'left')
            b.right = h(b.right, 'right')
          }
          if (u) {
            b.subleft = h(b.subleft, 'subleft')
            b.subright = h(b.subright, 'subright')
          }
          for (const x of b.bullets) x.text = h(x.text, 'text')
        }
      }
    }
  return {
    ...toTemplate({ ...r, content: c, variants: [], only: {} }, null),
    style: toTemplate(r, active).style,
  }
}
