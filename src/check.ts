// Things worth knowing before a resume is sent. Nothing here blocks an export.
import type { Content, Resume } from './model.ts'
import { resolve } from './model.ts'
import { fromTemplate } from './data/templates.ts'
type Line = { sec: string; id: string; field: string; value: string }
function flat(c: Content): Line[] {
  const out: Line[] = (['name', 'headline', 'location', 'contact'] as const).map(f => ({
    sec: 'header',
    id: 'header',
    field: f,
    value: c[f],
  }))
  for (const s of c.sections)
    for (const b of s.blocks) {
      if (b.kind === 'text') out.push({ sec: s.id, id: b.id, field: 'text', value: b.text })
      if (b.kind === 'rows')
        for (const r of b.rows) out.push({ sec: s.id, id: r.id, field: 'value', value: r.value })
      if (b.kind === 'entry') {
        for (const f of ['left', 'right', 'subleft', 'subright'] as const)
          out.push({ sec: s.id, id: b.id, field: f, value: b[f] })
        for (const x of b.bullets) out.push({ sec: s.id, id: x.id, field: 'text', value: x.text })
      }
    }
  return out.filter(l => l.value.trim())
}
const SAMPLE = new Set(flat(fromTemplate('classic').content).map(l => l.value))
/** Lines that still say what the template said. */
export const leftovers = (doc: Resume, active: string | null) =>
  flat(resolve(doc, active)).filter(l => SAMPLE.has(l.value))
