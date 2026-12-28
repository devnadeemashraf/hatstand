// Small things every page needs: know a returning visitor, and get phone visitors to their laptop.
const small = matchMedia('(max-width: 820px) and (pointer: coarse)').matches
let known = false
try {
  known = (JSON.parse(localStorage.getItem('hatstand-shelf') ?? '[]') as unknown[]).length > 0
} catch {
  /* No storage, so nobody to welcome back. */
}
/** Changes the words and keeps the arrow. */
const label = (a: Element, words: string) => {
  ;(a.querySelector('span') ?? a).textContent = words
}
const starts = document.querySelectorAll<HTMLAnchorElement>('[data-start]')
if (known) starts.forEach(a => label(a, 'Back to my resume'))
// A phone cannot edit, so the honest first step there is a look around, or the link sent to a laptop.
else if (small) {
  document.querySelector('.nav .btn')?.classList.remove('dark')
  starts.forEach(a => {
    label(a, 'Open the example')
    a.href = '/app/?start=example'
  })
  document.querySelectorAll('[data-example]').forEach(a => a.remove())
  document.querySelectorAll('.cta').forEach(c => c.classList.add('phone'))
}
if (small)
  document.querySelectorAll<HTMLButtonElement>('[data-send]').forEach(b => {
    b.hidden = false
    const words = b.textContent
    b.addEventListener('click', async () => {
      const url = location.origin + '/'
      try {
        if (navigator.share)
          return await navigator.share({ title: 'Hatstand', text: 'One resume, tailored to every job', url })
        await navigator.clipboard.writeText(url)
        b.textContent = 'Link copied'
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
        b.textContent = url.replace(/^https?:\/\/|\/$/g, '')
      }
      setTimeout(() => {
        b.textContent = words
      }, 4000)
    })
  })
