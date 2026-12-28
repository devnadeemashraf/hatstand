// The mark, and the colours a version can have. Shared by the app and the static site.
export const mark = (size = 24) =>
  `<svg class="mark" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="6" fill="var(--mark-bg, #1d5d3e)"/><path d="M7.5 14V11.2a4.5 4.5 0 0 1 9 0V14z" fill="var(--mark-fg, #fff)"/><rect x="4" y="15.25" width="16" height="2" rx="1" fill="var(--mark-fg, #fff)"/></svg>`
export const TAGS = [
  ['orange', 'Orange'],
  ['blue', 'Blue'],
  ['crimson', 'Crimson'],
  ['cyan', 'Cyan'],
  ['plum', 'Plum'],
  ['amber', 'Amber'],
] as const
type Tagged = { tag?: string }
const known = (t?: string) => TAGS.some(x => x[0] === t)
/** Older saved versions have no colour, so theirs comes from their position. Teal sat too close to the brand green, so it became blue. */
export const tagOf = (v: Tagged | undefined, i: number) =>
  v?.tag === 'teal' ? 'blue' : v && known(v.tag) ? v.tag! : TAGS[Math.max(0, i) % TAGS.length][0]
export const freeTag = (vs: Tagged[]) => {
  const used = vs.map(tagOf)
  return (TAGS.find(t => !used.includes(t[0])) ?? TAGS[vs.length % TAGS.length])[0]
}
