// Longer journeys: files, reloading, several resumes and phones.
import fs from 'node:fs'
import { BASE, nap, open, output, saved } from './cdp.mjs'
const out = output('journeys'),
  b = await open(),
  B = BASE
let bad = 0
const ok = (n, v, note = '') => {
  if (v !== true) bad++
  console.log(v === true ? 'ok  ' : 'FAIL', n, note)
}
const T = s => b.ev(`return $(${JSON.stringify(s)})?.innerText ?? ''`),
  st = e => b.ev(`const {useApp}=await import('/src/store.ts');const s=useApp.getState();return ${e}`)
await b.cmd('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: out })
await b.size(1440, 900)
await b.go(B + '/app/?start=example', '.paper .svg svg')
ok('example opens on a version', (await st('s.active')) === 'studio')
await b.ev(`$('[data-hit=experience]').click()`)
await nap(300)
await b.ev(`$('[data-k="moss-b1.text"]').focus()`)
const n = () => b.ev(`return $$('.editing .bl').length`),
  n0 = await n()
await b.key('End')
await b.key('Enter')
await nap(300)
ok('Enter makes a bullet', (await n()) === n0 + 1)
await b.type('A new point')
await nap(300)
await b.key('ArrowUp', 1)
await nap(300)
ok('Alt+Up moves it', (await b.ev(`return $$('.editing .bl')[0].innerText`)).includes('A new point'))
await b.key('ArrowDown', 1)
await nap(200)
await b.key('End')
await b.key('Enter')
await nap(200)
const e0 = await b.ev(`return $$('.editing [data-k$=".left"]').length`)
await b.key('Enter')
await nap(400)
ok('Enter again makes an entry', (await b.ev(`return $$('.editing [data-k$=".left"]').length`)) === e0 + 1)
await b.key('z', 2)
await b.key('z', 2)
await b.key('Escape')
await nap(400)
await b.ev(
  `const d=new DataTransfer();d.setData('text/plain','two\\nlines');const h=$('[data-hit=header]');h.click();await W(300);const e=$('[data-k="header.location"]');e.focus();getSelection().selectAllChildren(e);e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))`,
)
await nap(200)
ok('paste joins lines as plain text', (await T('[data-k="header.location"]')).includes('two lines'))
await b.key('Escape')
// Exports
for (const [label, ext] of [
  ['LaTeX', '.tex'],
  ['Backup', '.json'],
]) {
  await b.ev(`$$('.tools .btn').find(x=>/Export/.test(x.innerText)).click()`)
  await nap(250)
  await b.ev(`$$('.files button').find(x=>x.innerText.includes('${label}')).click()`)
  ok(`${label} file is saved`, await saved(out, ext), await T('.pop h2'))
  await b.key('Escape')
  await nap(200)
}
// The backup reads back
const j = fs.readdirSync(out).find(f => f.endsWith('.json')),
  d = JSON.parse(fs.readFileSync(`${out}/${j}`, 'utf8'))
ok('backup holds every version', d.variants.length === 3)
// Reload, then the start screen
await b.ev(`$$('.side .line')[2].click()`)
await nap(600)
await b.go(B + '/app/', '.paper .svg svg')
ok('reload opens the same version', (await st('s.active')) === 'cafe')
await b.ev(`$('.home').click()`)
await nap(300)
await b.ev(`$$('.pick').find(x=>x.innerText.startsWith('Plain')).click()`)
await nap(900)
await b.ev(`$('[data-hit=header]').click()`)
await nap(300)
await b.ev(`$('[data-k="header.name"]').focus()`)
await b.key('a', 2)
await b.type('Second One')
await b.key('Escape')
await nap(500)
await b.ev(`$('.home').click()`)
await nap(300)
ok(
  'earlier resume is kept beside the new one',
  /Juno Park[\s\S]*|Second One/.test(await T('.sheets')) &&
    (await b.ev(`return JSON.parse(localStorage['hatstand-shelf']).length`)) === 2,
)
await b.ev(
  `$$('.sheets')[0].querySelectorAll('.pick').forEach(x=>{if(x.innerText.startsWith('Juno'))x.click()})`,
)
await nap(900)
ok('and opens where it was left', (await st('s.active')) === 'cafe')
// Phone
await b.go('about:blank')
await b.size(390, 844, 1, true)
await b.go(B + '/app/?demo=studio', '.paper .svg svg')
ok('phone: no editing', await b.ev(`$('.hit')?.click();await W(200);return !$('.editing')`))
await b.ev(`$('.versions').focus()`)
await b.key('Enter')
await nap(250)
await b.ev(`$$('[role=menuitemradio]').find(x=>/Startup/.test(x.innerText)).click()`)
await nap(500)
ok('phone: switches version', (await st('s.active')) === 'startup')
await b.go(B + '/', '.live')
ok('phone: landing offers the laptop first or a way back', /Send to my laptop/.test(await T('.cta')))
console.log('page errors:', b.errors.length ? b.errors : 'none', '| failed:', bad)
await b.end()
process.exitCode = bad || b.errors.length ? 1 : 0
