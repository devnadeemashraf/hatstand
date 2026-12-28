// Markup string <-> editable HTML. The markup is the source of truth.
import { parse, smart } from './model.ts'
const esc = (s: string) =>
  s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
export const show = (body: string, shared: Record<string, string>) => {
  try {
    return smart(body, shared, new Date())
  } catch {
    return '?'
  }
}
export function toHtml(src: string, shared: Record<string, string>): string {
  // Smart values travel through the parser as private-use characters so they keep their own element.
  const bodies: string[] = []
  const held = src.replace(/(?<!\\)\{=([^}]*)\}/g, (_, b) => {
    bodies.push(b)
    return String.fromCharCode(0xe000 + bodies.length - 1)
  })
  return parse(held, () => '')
    .map(r => {
      let h = esc(r.t).replace(/[\ue000-\uefff]/g, c => {
        const b = bodies[c.charCodeAt(0) - 0xe000]
        return b === undefined
          ? ''
          : `<span class="sv" contenteditable="false" data-body="${esc(b)}" title="Works itself out. Click to change.">${esc(show(b, shared))}</span>`
      })
      h = h.replace(/ · /g, '<span class="sep"> ·</span> ')
      if (r.u) h = `<u>${h}</u>`
      if (r.i) h = `<i>${h}</i>`
      if (r.b) h = `<b>${h}</b>`
      if (r.href) h = `<a href="${esc(r.href)}">${h}</a>`
      return h
    })
    .join('')
}
export function fromDom(n: Node): string {
  let out = ''
  n.childNodes.forEach(c => {
    if (c.nodeType === Node.TEXT_NODE) {
      out += (c.textContent ?? '').replace(/[\u00a0\n]/g, ' ').replace(/[\\[{*]|_(?=_)|\+(?=\+)/g, '\\$&')
      return
    }
    if (!(c instanceof HTMLElement)) return
    if (c.dataset.body !== undefined) {
      out += `{=${c.dataset.body}}`
      return
    }
    const inner = fromDom(c)
    if (!inner) return
    const t = c.tagName
    out +=
      t === 'B' || t === 'STRONG'
        ? `**${inner}**`
        : t === 'I' || t === 'EM'
          ? `__${inner}__`
          : t === 'U'
            ? `++${inner}++`
            : t === 'A' && c.getAttribute('href')
              ? `[${inner}](${c.getAttribute('href')!.replace(/[)\s]/g, encodeURIComponent)})`
              : inner
  })
  return out
}
export function caret(el: HTMLElement, at: 'start' | 'end') {
  el.focus({ preventScroll: false })
  const r = document.createRange()
  r.selectNodeContents(el)
  r.collapse(at === 'start')
  const s = getSelection()
  s?.removeAllRanges()
  s?.addRange(r)
}
export function halves(el: HTMLElement): [string, string] {
  const r = getSelection()?.getRangeAt(0)
  if (!r) return [fromDom(el), '']
  const a = document.createRange(),
    b = document.createRange()
  a.selectNodeContents(el)
  a.setEnd(r.startContainer, r.startOffset)
  b.selectNodeContents(el)
  b.setStart(r.endContainer, r.endOffset)
  return [fromDom(a.cloneContents()), fromDom(b.cloneContents())]
}
export const plain = (src: string, shared: Record<string, string>) =>
  parse(src, b => show(b, shared))
    .map(r => r.t)
    .join('')
