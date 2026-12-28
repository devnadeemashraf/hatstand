// Measures text contrast, target sizes and accessible names on every screen.
import { BASE, nap, open } from './cdp.mjs'
const b = await open(),
  B = BASE
let bad = 0
const audit = `
const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
const rgb = c => { cv.clearRect(0,0,1,1); cv.fillStyle = c; cv.fillRect(0,0,1,1); const d = cv.getImageData(0,0,1,1).data; return [d[0], d[1], d[2], d[3] / 255] }
const lum = c => { const f = c.slice(0,3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126*f[0] + .7152*f[1] + .0722*f[2] }
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x,y) + .05) / (Math.min(x,y) + .05) }
const bg = e => { const st = []; for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c[3] > 0) { st.push(c); if (c[3] === 1) break } } let o = [255,255,255]; for (const c of st.reverse()) o = o.map((v, i) => v * (1 - c[3]) + c[i] * c[3]); return o }
const low = new Set(), small = new Set(), noname = new Set()
for (const e of $$('body *')) {
  const r = e.getBoundingClientRect(); if (!r.width || !r.height || e.closest('[hidden],.svg,.thumb,.sr,.skip,[aria-hidden=true]')) continue
  const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.opacity === '0') continue
  if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && !e.closest(':disabled,[aria-disabled=true]')) { const q = ratio(rgb(s.color), bg(e)), px = parseFloat(s.fontSize), big = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700); if (q < (big ? 3 : 4.5)) low.add(q.toFixed(2) + ' ' + (e.className?.baseVal ?? e.className) + ' "' + e.textContent.trim().slice(0,24) + '"') }
  if (e.matches('button,a,input,select,summary,[role=tab]') && e.checkVisibility()) { if ((r.width < 24 || r.height < 24) && !e.closest('p,li:not(.foot li),td') && !e.closest('label')) small.add(Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + e.outerHTML.slice(0,50)); if (!(e.innerText || e.querySelector('img[alt]') || e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.labels?.length || e.placeholder)) noname.add(e.outerHTML.slice(0,80)) }
}
return JSON.stringify({ low: [...low], small: [...small], noname: [...noname], h1: $$('h1').length })`
await b.size(1440, 900)
const pages = [
  ['home', '/', '.live'],
  ['guide', '/latex-resume/', 'h1'],
  ['guide2', '/tailor-your-resume/', 'h1'],
  ['guide3', '/resume-templates/', 'h1'],
  ['guide4', '/ats-friendly-resume/', 'h1'],
  ['guide5', '/open-source-resume-builder/', 'h1'],
  ['404', '/404.html', 'h1'],
  ['start', '/app/', '.thumb svg'],
  ['editor', '/app/?demo=studio', '.paper .svg svg'],
  ['editing', '/app/?demo=cafe&edit=experience', '.editing', `$('[data-k="moss.subleft"]').focus()`],
  ['style', '/app/?demo=studio&panel=style', '.looks'],
  ['values', '/app/?demo=&panel=values', '.vals'],
  ['export', '/app/?demo=&panel=export', '.files'],
  ['palette', '/app/?demo=&panel=palette', '.palette li'],
  ['keys', '/app/?demo=&panel=keys', '.sheet'],
]
for (const [n, u, s, act] of pages) {
  await b.go(B + u, s)
  await nap(400)
  if (act) {
    await b.ev(act)
    await nap(200)
  }
  let wrong = []
  // A slow machine may still be drawing, so a problem has to be there three times in a row.
  for (let i = 0; i < 3; i++) {
    const r = JSON.parse(await b.ev(audit))
    wrong = [
      ...r.low.map(x => 'low contrast: ' + x),
      ...r.small.map(x => 'small target: ' + x),
      ...r.noname.map(x => 'no name: ' + x),
      ...(r.h1 === 1 ? [] : [`${r.h1} h1 headings`]),
    ]
    if (!wrong.length) break
    await nap(1000)
  }
  if (wrong.length) bad++
  console.log(wrong.length ? 'FAIL' : 'ok  ', n, wrong.join(' | '))
}
console.log('page errors:', b.errors.length ? b.errors : 'none', '| failed:', bad)
await b.end()
process.exitCode = bad || b.errors.length ? 1 : 0
