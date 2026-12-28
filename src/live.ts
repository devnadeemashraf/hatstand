// Motion that needs to know where things are: gliding selection, reordered lines, and the sheet that becomes the page.
import { useLayoutEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import type { Drawn } from './engine.ts'
import { close, useApp } from './store.ts'

/** Fast start, long settle. The same curve as --out in site/tokens.css. */
export const OUT = [0.16, 1, 0.3, 1] as const
const still = matchMedia('(prefers-reduced-motion: reduce)')

/** Moves one highlight to whichever child is selected. It glides when the choice changes and just stays put when the list does. */
export function useGlide<T extends HTMLElement>(at: string | null) {
  const ref = useRef<T>(null),
    was = useRef<string | null | undefined>(undefined)
  useLayoutEffect(() => {
    const box = ref.current
    if (!box) return
    const on = box.querySelector<HTMLElement>('[data-on], [data-state=on], [data-state=active]'),
      s = box.style
    s.setProperty(
      '--glide',
      was.current !== undefined && was.current !== at && box.style.getPropertyValue('--w') ? '240ms' : '0ms',
    )
    was.current = on ? at : undefined
    if (!on) {
      s.removeProperty('--w')
      return
    }
    s.setProperty('--x', `${on.offsetLeft}px`)
    s.setProperty('--y', `${on.offsetTop}px`)
    s.setProperty('--w', `${on.offsetWidth}px`)
    s.setProperty('--h', `${on.offsetHeight}px`)
  })
  return ref
}

/** Lines that change places slide there, and new ones settle in. Text that only rewraps does not move on its own. */
export function useReorder(ref: React.RefObject<HTMLElement | null>, order: string) {
  const was = useRef<{ order: string; at: Map<string, number> } | null>(null)
  useLayoutEffect(() => {
    const box = ref.current
    if (!box) return
    const at = new Map<string, number>(),
      els = [...box.querySelectorAll<HTMLElement>('[data-move]')],
      before = was.current
    for (const el of els) {
      const inside = el.parentElement!.closest<HTMLElement>('[data-move]')
      at.set(el.dataset.move!, el.offsetTop - (inside?.offsetTop ?? 0))
    }
    if (before && before.order !== order && !still.matches)
      for (const el of els) {
        const a = before.at.get(el.dataset.move!),
          b = at.get(el.dataset.move!)!
        if (a === undefined)
          el.animate(
            [
              { opacity: 0, translate: '0 -10px' },
              { opacity: 1, translate: '0 0' },
            ],
            { duration: 200, easing: `cubic-bezier(${OUT})` },
          )
        else if (Math.abs(a - b) > 1)
          el.animate([{ translate: `0 ${a - b}px` }, { translate: '0 0' }], {
            duration: 240,
            easing: `cubic-bezier(${OUT})`,
          })
      }
    was.current = { order, at }
  })
}

/** The last drawing of the open resume, so its thumbnail is ready the moment you go back. */
export const latest: { rid: string | null; svg: string } = { rid: null, svg: '' }
/** The drawing of the sheet that was just picked, so the editor opens with it instead of waiting for the engine. */
export const picked: { drawn: Drawn | null } = { drawn: null }
type Doc = Document & { startViewTransition?: (f: () => Promise<void>) => { finished: Promise<void> } }
/** The sheet you picked grows into the page you edit, and shrinks back onto the shelf when you leave. */
function carry(from: HTMLElement | null, change: () => void, to: () => HTMLElement | null, ready: string) {
  const d = document as Doc
  if (!from || !d.startViewTransition || still.matches) return change()
  from.style.viewTransitionName = 'sheet'
  let el: HTMLElement | null = null
  const t = d.startViewTransition(async () => {
    from.style.viewTransitionName = ''
    flushSync(change)
    for (let i = 0; i < 25 && !document.querySelector(ready); i++) await new Promise(r => setTimeout(r, 16)) // At most 0.4s; a cold engine shows its waiting page instead.
    el = to()
    if (el) el.style.viewTransitionName = 'sheet'
  })
  const done = () => {
    delete d.documentElement.dataset.leaving
    if (el) el.style.viewTransitionName = ''
  }
  t.finished.then(done, done)
}
export const enter = (tile: HTMLElement, change: () => void) =>
  carry(
    tile.querySelector<HTMLElement>('.thumb'),
    change,
    () => document.querySelector<HTMLElement>('.paper'),
    '.paper .svg svg',
  )
export const leave = () => {
  const { rid } = useApp.getState()
  if (!still.matches && 'startViewTransition' in document) document.documentElement.dataset.leaving = ''
  carry(
    document.querySelector<HTMLElement>('.paper'),
    close,
    () => document.querySelector<HTMLElement>(`[data-kept="${rid}"] .thumb`),
    '.start',
  )
}
