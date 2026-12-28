// The live example on the landing page. It follows the same rule as the editor: a version keeps only what it changes.
type Key = 'name' | 'headline' | 'contact' | 'role' | 'b1' | 'b2' | 'b3' | 'p1'
const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!,
  $$ = <T extends Element = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)]
const versions: Record<
  string,
  { name: string; tag: string; own: Partial<Record<Key, string>>; hidden: Key[] }
> = {
  studio: {
    name: 'Design studio',
    tag: 'blue',
    own: { headline: 'Graphic designer for print and screen' },
    hidden: ['b2'],
  },
  cafe: {
    name: 'Café manager',
    tag: 'orange',
    own: { headline: 'Café lead who makes busy mornings feel easy', role: 'Shift lead' },
    hidden: ['p1'],
  },
  startup: {
    name: 'Startup',
    tag: 'plum',
    own: { headline: 'Product designer who ships, then watches people use it' },
    hidden: ['b2'],
  },
}
const spans = $$('[data-f]'),
  key = (e: HTMLElement) => e.dataset.f as Key
const master = Object.fromEntries(spans.map(e => [key(e), e.textContent!.trim()])) as Record<Key, string>
master.headline = 'Designer who has also run a very busy café'
let now = 'studio'
const read = (id: string, k: Key) => versions[id]?.own[k] ?? master[k]

function info(k?: Key) {
  const v = versions[now],
    own = v && k && k in v.own,
    b = $<HTMLButtonElement>('#ir')
  $('#it').textContent = !v
    ? 'Editing Master'
    : !k
      ? `Viewing ${v.name}`
      : own
        ? `Only in ${v.name}`
        : 'Follows Master'
  $('#ix').textContent = !v
    ? 'Every version follows, except lines with their own wording.'
    : !k
      ? 'Highlighted lines belong to this version. The other lines follow Master.'
      : own
        ? 'Changes to Master won’t affect this line.'
        : `Edit it here and only ${v.name} changes.`
  b.hidden = !own
  b.onclick = () => {
    if (k) {
      delete v.own[k]
      draw()
      info(k)
      spans.find(e => key(e) === k)?.focus()
    }
  }
}
function draw(except?: Element) {
  const v = versions[now]
  $('.stage').dataset.tag = v?.tag ?? 'none'
  for (const b of $$('[data-v]')) b.setAttribute('aria-pressed', String(b.dataset.v === now))
  for (const e of spans) {
    const k = key(e)
    if (e !== except) e.textContent = read(now, k)
    e.classList.toggle('own', !!v && k in v.own)
  }
  for (const r of $$('[data-row]')) r.hidden = !!v?.hidden.includes(r.dataset.row as Key)
  for (const c of $$('[data-c]')) {
    const [id, k] = c.dataset.c!.split('.') as [string, Key],
      own = k in versions[id].own
    c.textContent = read(id, k)
    c.classList.toggle('own', own)
    if (own) c.dataset.tag = versions[id].tag
    else delete c.dataset.tag
  }
  for (const i of $$<HTMLTextAreaElement>('[data-m]')) if (i !== except) i.value = master[i.dataset.m as Key]
}
/* ---------- Motion ----------
   The hero shows the promise by doing it: one resume changes for three jobs, once, and stops the moment you take over. */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
  OUT = 'cubic-bezier(.16, 1, .3, 1)'
const play = (e: Element, frames: Keyframe[], ms: number, delay = 0) => {
  if (!calm) e.animate(frames, { duration: ms, delay, easing: OUT, fill: 'backwards' })
}
const list = $('.winside div'),
  glide = () => {
    const on = $('[data-v][aria-pressed=true]')
    for (const [k, n] of Object.entries({
      x: on.offsetLeft,
      y: on.offsetTop,
      w: on.offsetWidth,
      h: on.offsetHeight,
    }))
      list.style.setProperty(`--${k}`, `${n}px`)
  }
/** Changes version. New wording is stroked in like a highlighter, lines that stay slide to their new place. */
function wear(id: string) {
  if (id === now) return
  const lines = $$('.page > *, .page li'),
    top = new Map(
      lines.map(l => [
        l,
        l.hidden ? null : l.offsetTop - (l.parentElement!.matches('ul') ? l.parentElement!.offsetTop : 0),
      ]),
    ),
    said = new Map(spans.map(s => [s, s.textContent]))
  now = id
  draw()
  info()
  glide()
  for (const l of lines) {
    if (l.hidden) continue
    const a = top.get(l),
      b = l.offsetTop - (l.parentElement!.matches('ul') ? l.parentElement!.offsetTop : 0)
    if (a === null)
      play(
        l,
        [
          { opacity: 0, translate: '-8px 0' },
          { opacity: 1, translate: '0 0' },
        ],
        380,
        80,
      )
    else if (a !== b) play(l, [{ translate: `0 ${a! - b}px` }, { translate: '0 0' }], 380)
  }
  spans
    .filter(s => !s.closest('[hidden]') && s.classList.contains('own'))
    .forEach((s, n) => play(s, [{ backgroundSize: '0% 100%' }, { backgroundSize: '100% 100%' }], 560, n * 70))
}
/** Calls once, the first time most of something is on screen. */
const seen = (e: Element, f: () => void, part = 0.6) => {
  const o = new IntersectionObserver(
    x => {
      if (x.some(y => y.isIntersecting)) {
        o.disconnect()
        f()
      }
    },
    { threshold: part },
  )
  o.observe(e)
}
let mine = false
const tour: number[] = [],
  stage = $('.stage'),
  take = () => {
    mine = true
    tour.forEach(clearTimeout)
    $('.wininfo').setAttribute('aria-live', 'polite')
  }
for (const e of ['pointerenter', 'pointerdown', 'focusin'] as const)
  stage.addEventListener(e, take, { once: true })
if (!calm) {
  $('.wininfo').setAttribute('aria-live', 'off')
  seen(
    stage,
    () => {
      if (!mine)
        (['cafe', 'startup', 'studio'] as const).forEach((v, i) =>
          tour.push(
            window.setTimeout(
              () => {
                if (!mine) wear(v)
              },
              900 + i * 1700,
            ),
          ),
        )
    },
    0.35,
  )
}
for (const b of $$('[data-v]')) b.addEventListener('click', () => wear(b.dataset.v!))
/** A change in Master runs along the row to every version that follows it. Versions with their own wording stay as they are. */
const run = (k: string) =>
  $$(`[data-c$=".${k}"]:not(.own)`).forEach((c, i) =>
    c.animate(
      [
        { backgroundColor: 'transparent' },
        { backgroundColor: 'var(--brand-5)', color: 'var(--text)', offset: 0.2 },
        { backgroundColor: 'transparent' },
      ],
      { duration: 900, delay: calm ? 0 : i * 110, easing: OUT },
    ),
  ) // Colour only, so it stays for people who ask for less motion.
spans.forEach((e, i) => {
  e.setAttribute('contenteditable', 'plaintext-only')
  if (e.contentEditable !== 'plaintext-only') e.contentEditable = 'true'
  e.setAttribute('role', 'textbox')
  e.setAttribute(
    'aria-label',
    {
      name: 'Name',
      headline: 'Headline',
      contact: 'Contact',
      role: 'Role',
      b1: 'First point',
      b2: 'Second point',
      b3: 'Third point',
      p1: 'Project point',
    }[key(e)],
  )
  e.spellcheck = false
  e.addEventListener('focus', () => info(key(e)))
  e.addEventListener('keydown', k => {
    if (k.key === 'Enter') {
      k.preventDefault()
      const rest = [...spans.slice(i + 1), ...spans].find(x => !x.closest('[hidden]'))
      rest?.focus()
    }
    if (k.key === 'Escape') e.blur()
  })
  e.addEventListener('paste', p => {
    p.preventDefault()
    document.execCommand(
      'insertText',
      false,
      p.clipboardData?.getData('text/plain').replace(/\s+/g, ' ') ?? '',
    )
  })
  e.addEventListener('input', () => {
    const k = key(e),
      t = e.textContent ?? '',
      v = versions[now]
    if (!v) master[k] = t
    else if (t === master[k]) delete v.own[k]
    else v.own[k] = t
    draw(e)
    info(k)
  })
})
for (const i of $$<HTMLTextAreaElement>('[data-m]')) {
  i.addEventListener('input', () => {
    master[i.dataset.m as Key] = i.value = i.value.replace(/\n/g, ' ')
    draw(i)
    run(i.dataset.m!)
  })
  i.addEventListener('keydown', e => {
    if (e.key === 'Enter') e.preventDefault()
  })
}
$('.win').classList.add('live')
draw()
info() /** Room for the longest version, so switching never pushes the rest of the page around. */
const settle = () => {
  const page = $('.page'),
    was = now
  page.style.minHeight = ''
  const most = Math.max(
    ...['', ...Object.keys(versions)].map(v => {
      now = v
      draw()
      return page.offsetHeight
    }),
  )
  now = was
  draw()
  page.style.minHeight = `${most}px`
  glide()
}
let wide = innerWidth
settle()
document.fonts?.ready.then(settle)
addEventListener('resize', () => {
  if (innerWidth !== wide) {
    wide = innerWidth
    if (!stage.contains(document.activeElement)) settle()
    else glide()
  }
})

const mo = $<HTMLSelectElement>('#mo'),
  yr = $<HTMLSelectElement>('#yr'),
  today = new Date()
for (let y = today.getFullYear(); y > today.getFullYear() - 45; y--) yr.add(new Option(String(y)))
yr.value = String(today.getFullYear() - 5)
const count = () => {
  const m = Math.max(0, (today.getFullYear() - +yr.value) * 12 + today.getMonth() - mo.selectedIndex),
    n = Math.floor(m / 12)
  const out = $('#out'),
    words = `${n} ${n === 1 ? 'year' : 'years'}`
  if (out.textContent !== words) {
    out.textContent = words
    play(
      out,
      [
        { opacity: 0, translate: '0 .5em' },
        { opacity: 1, translate: '0 0' },
      ],
      320,
    )
  }
  $('#next').textContent = `Becomes ${n + 1} on 1 ${mo.value} ${+yr.value + n + 1}.`
}
mo.addEventListener('change', count)
yr.addEventListener('change', count)
count()

const fit = $<HTMLButtonElement>('#fit')
fit.addEventListener('click', () => {
  const on = $('.fitpage').classList.toggle('fits')
  fit.setAttribute('aria-pressed', String(on))
  fit.textContent = on ? 'Undo' : 'Fit to one page'
  $('#fits').textContent = on ? '1 page' : '2 pages'
})

/* The three sheets wait in one pile and are dealt when you reach them: the same words, three typefaces. */
const deck = $('.sheets'),
  sheets = $$('.sheets figure')
if (!calm && matchMedia('(min-width: 721px)').matches && deck.getBoundingClientRect().top > innerHeight) {
  const a = sheets[0].offsetLeft,
    pile = sheets.map((s, i) => `${a - s.offsetLeft + i * 14}px ${i * 8}px`)
  deck.classList.add('pile')
  sheets.forEach((s, i) => {
    s.style.translate = pile[i]
    s.style.zIndex = String(3 - i)
  })
  seen(
    deck,
    async () => {
      await Promise.all([...deck.querySelectorAll('img')].map(i => i.decode().catch(() => {})))
      deck.classList.remove('pile')
      sheets.forEach((s, i) => {
        s.style.translate = ''
        play(s, [{ translate: pile[i] }, { translate: '0 0' }], 700, i * 60)
      })
    },
    0.35,
  )
}
/* Press a key and see it go down on the page. */
const keys = $$('.kb kbd'),
  press = (k: Element) =>
    play(
      k,
      [
        { translate: '0 0' },
        {
          translate: '0 2px',
          boxShadow: '0 0 0 1px var(--brand-7)',
          background: 'var(--brand-3)',
          offset: 0.3,
        },
        { translate: '0 0' },
      ],
      320,
    )
addEventListener('keydown', e => {
  const n =
    { Control: 'Ctrl', Meta: 'Ctrl', ArrowUp: '↑' }[e.key] ??
    (e.key.length === 1 ? e.key.toUpperCase() : e.key)
  keys.filter(k => k.textContent === n).forEach(k => press(k))
})
