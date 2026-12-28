// What happens when things go wrong, and the less common paths.
import fs from 'node:fs'
import { BASE, nap, open, output } from './cdp.mjs'
const out = output('branches'),
  b = await open(),
  B = BASE
let bad = 0
process.on('uncaughtException', e => {
  console.log('STOPPED', e.message)
  b.end().finally(() => process.exit(1))
})
const ok = (n, v, note = '') => {
  if (v !== true) bad++
  console.log(v === true ? 'ok  ' : 'FAIL', n, v === true ? note : `${v} ${note}`)
}
const T = s => b.ev(`return $(${JSON.stringify(s)})?.innerText ?? ''`),
  st = e => b.ev(`const {useApp}=await import('/src/store.ts');const s=useApp.getState();return ${e}`)
const btn = (sel, re) =>
  b.ev(
    `const x=$$(${JSON.stringify(sel)}).find(x=>${re}.test(x.innerText||x.getAttribute('aria-label')));if(!x)return 'none';x.click();return true`,
  )
await b.cmd('Network.enable')
await b.size(1440, 900)
// Engine fails, then works
const { identifier } = await b.cmd('Page.addScriptToEvaluateOnNewDocument', {
  source: `const f=window.fetch;window.__block=true;window.fetch=(u,...a)=>window.__block&&/web_compiler_bg[^?]*\.wasm/.test(String(u?.url??u))?Promise.reject(new TypeError("blocked")):f(u,...a)`,
})
await b.go(B + '/app/', '.notice')
ok('engine failure is explained', /engine didn’t load/.test(await T('.notice')))
await b.cmd('Page.removeScriptToEvaluateOnNewDocument', { identifier })
await b.ev(`window.__block=false`)
await b.ev(`$('.notice .link').click()`)
let up = false
for (let i = 0; i < 40 && !up; i++) {
  await nap(250)
  up = await b.ev(`return !!$('.thumb svg')`)
}
ok('Try again recovers', up)
// Wrong file, right file
const file = async (name, text) => {
  await b.ev(
    `const d=new DataTransfer();d.items.add(new File([${JSON.stringify(text)}],${JSON.stringify(name)}));const i=$('input[type=file]');i.files=d.files;i.dispatchEvent(new Event('change',{bubbles:true}))`,
  )
  await nap(500)
}
await file('x.json', '{"a":1}')
ok('wrong file is explained', /isn’t a Hatstand backup/.test(await T('.notice')))
const doc = await b.ev(`return JSON.stringify((await import('/src/data/demo.ts')).demo)`)
await file('backup.json', doc)
await nap(800)
ok('backup opens with its versions', (await st('s.doc?.variants.length')) === 3)
ok('and is kept at once', (await b.ev(`return localStorage['hatstand-shelf']??''`)).includes('Juno Park'))
// Version menu: duplicate, delete, undo
await b.ev(`$$('.side .line')[1].click()`)
await nap(300)
await b.ev(`$('.on .more').focus()`)
await b.key('Enter')
await nap(250)
ok(
  'duplicate',
  (await btn('[role=menuitem]', '/Duplicate/')) && (await nap(200), await st('s.doc.variants.length')) === 4,
)
await b.ev(`$('.on .more').focus()`)
await b.key('Enter')
await nap(250)
await btn('[role=menuitem]', '/Delete/')
await nap(200)
ok('delete', (await st('s.doc.variants.length')) === 3)
await btn('.toast button', '/Undo/')
await nap(200)
ok('undo delete', (await st('s.doc.variants.length')) === 4)
// Apply to all, Keep this one
await b.ev(`$$('.side .line')[1].click()`)
await nap(300)
await b.ev(`$('[data-hit=header]').click()`)
await nap(300)
await b.ev(`$('[data-k="header.contact"]').focus()`)
await b.key('a', 2)
await b.type('one@example.com')
await nap(200)
await btn('.inspector .btn', '/Apply to all/')
await nap(200)
ok('Apply to all changes Master', (await st('s.doc.content.contact')) === 'one@example.com')
await b.key('Escape')
await b.ev(`$$('.side .line')[0].click()`)
await nap(300)
await b.ev(`$('[data-hit=header]').click()`)
await nap(300)
await b.ev(`$('[data-k="header.headline"]').focus()`)
await b.key('a', 2)
await b.type('Changed in master')
await b.key('Escape')
await b.ev(`$$('.side .line')[1].click()`)
await nap(300)
await b.ev(`$('[data-hit=header]').click()`)
await nap(300)
await b.ev(`$('[data-k="header.headline"]').focus()`)
await nap(150)
await btn('.inspector .btn', '/Keep this one/')
await nap(200)
ok('Keep this one clears the notice', await b.ev(`return !$$('.side .line')[1].querySelector('small')`))
await b.key('Escape')
// Formula with a mistake, link, paste
await b.ev(`$('[data-hit]:nth-of-type(1)')`)
await b.ev(`const h=$$('[data-hit]')[1];h.click()`)
await nap(300)
await b.ev(`$('.editing [data-k$=".text"]').focus()`)
await b.key('End')
await b.type(' ')
await b.key('=')
await nap(300)
await b.ev(`$('#formula').focus()`)
await b.type('nope(2')
await nap(150)
ok(
  'formula mistake is explained and cannot be inserted',
  await b.ev(`return $('#formula-note').classList.contains('problem')&&$('.smart .solid').disabled`),
  await T('#formula-note'),
)
await b.key('Escape')
await b.key('Escape')
// Too long, then fit; hopeless, then advice
await b.ev(
  `const {useApp}=await import('/src/store.ts');window.__d=structuredClone(useApp.getState().doc);const d=structuredClone(window.__d);const e=d.content.sections.flatMap(s=>s.blocks).find(x=>x.kind==='entry');for(let i=0;i<24;i++)e.bullets.push({id:'z'+i,text:'Another line of real work number '+i});useApp.setState({doc:d})`,
)
await nap(900)
ok('says it is two pages', /2 pages/.test(await T('.length')))
await btn('.length .btn', '/Fit/')
for (let i = 0; i < 40 && !/1 page/.test(await T('.length')); i++) await nap(250)
ok('Fit to one page fits', /1 page/.test(await T('.length')), await T('.toast'))
await b.ev(
  `const {useApp}=await import('/src/store.ts');const d=structuredClone(useApp.getState().doc);const e=d.content.sections.flatMap(s=>s.blocks).find(x=>x.kind==='entry');for(let i=0;i<90;i++)e.bullets.push({id:'y'+i,text:'Far too much '+i});useApp.setState({doc:d})`,
)
await nap(900)
await btn('.length .btn', '/Fit/')
let adv = ''
for (let i = 0; i < 60 && !/too much/.test(adv); i++) {
  await nap(300)
  adv = await T('.toast')
}
ok('hopeless length gives advice', /too much for one page/.test(adv))
// Other tab, save failure, closing mid-word
await b.ev(
  `const s=JSON.parse(localStorage['hatstand-shelf']);s[0].at=Date.now()+9e5;s[0].doc.content.name='From other tab';localStorage['hatstand-shelf']=JSON.stringify(s);dispatchEvent(new StorageEvent('storage',{key:'hatstand-shelf'}))`,
)
await nap(200)
ok('other tab is announced', /another tab/.test(await T('.toast')))
await btn('.toast button', '/Use that/')
await nap(300)
ok('and can be used', (await st('s.doc.content.name')) === 'From other tab')
await b.ev(`$('[data-hit=header]').click()`)
await nap(300)
await b.ev(`$('[data-k="header.name"]').focus()`)
await b.key('a', 2)
await b.type('Mid wor')
await b.ev(`dispatchEvent(new Event('pagehide'))`)
ok(
  'closing mid-word keeps every letter',
  (await b.ev(`return localStorage['hatstand-shelf']`)).includes('Mid wor'),
)
await b.ev(`Storage.prototype.setItem=()=>{throw new Error('full')}`)
await b.type('d')
await nap(500)
ok(
  'save failure shows',
  /Not saving/.test(await T('.status')) && /won’t let Hatstand save/.test(await T('.toast')),
)
fs.writeFileSync(out + '/b-notsaving.png', await b.shot())
ok(
  'and closing asks first',
  await b.ev(
    `const e=new Event('beforeunload',{cancelable:true});dispatchEvent(e);return e.defaultPrevented`,
  ),
)
// Blank page
await b.size(1440, 900)
const c = await b.ev(
  `const s=await import('/src/store.ts');const t=await import('/src/data/templates.ts');s.load(t.fromTemplate('empty'));await W(900);return true`,
)
fs.writeFileSync(out + '/b-blank.png', await b.shot())
ok(
  'blank page invites a first step',
  /Add your name|Add a section/.test(await b.ev('return document.body.innerText')) && c,
)
await b.ev("(await import('/src/store.ts')).useApp.setState({safe:true})")
// Order, named add buttons, length outside the inspector
await b.go(B + '/app/?demo=studio', '.paper .svg svg')
const outline = () => b.ev("return $$('.side nav')[1].innerText")
ok('order difference is shown', /Order differs from Master/.test(await T('.side')))
await btn('.differs .link', '/Match/')
await nap(200)
const o = await outline()
ok('Match restores the order', o.indexOf('Experience') < o.indexOf('Projects') && !(await T('.differs')))
const count = s => b.ev('return $$(' + JSON.stringify(s) + ').length')
await b.ev("$('[data-hit=experience]').click()")
await nap(300)
await b.ev('$(\'[data-k="moss-b1.text"]\').focus()')
await nap(100)
const n0 = await count('.editing .bl')
await btn('.adds .btn', '/Add bullet/')
await nap(400)
ok('Add bullet', (await count('.editing .bl')) === n0 + 1)
ok(
  'with the caret in it',
  await b.ev("return document.activeElement.textContent===''&&!!document.activeElement.dataset.k"),
)
const e0 = await count('.editing [data-k$=".left"]')
await btn('.adds .btn', '/Add entry/')
await nap(400)
ok('Add entry', (await count('.editing [data-k$=".left"]')) === e0 + 1)
await b.key('Escape')
await b.ev('$(\'[aria-label="Hide inspector"]\').click()')
await nap(200)
ok('length moves to the bar', /1 page/.test(await T('.pages')))
await b.ev("$('.pages').click()")
await nap(200)
ok('and opens the inspector', await b.ev("return !!$('.inspector')&&!$('.pages')"))
// Skip link and focus order
await b.go(B + '/app/?demo=studio', '.paper .svg svg')
await b.key('Tab')
ok('first Tab is the skip link', await b.ev(`return document.activeElement.className==='skip'`))
await b.key('Enter')
await b.key('Tab')
ok(
  'which lands on the page',
  await b.ev(`return !!document.activeElement.closest('#page')`),
  await b.ev(`return document.activeElement.getAttribute('aria-label')`),
)
let ringless = []
for (let i = 0; i < 24; i++) {
  await b.key('Tab')
  const r = await b.ev(
    `const e=document.activeElement,s=getComputedStyle(e);return e===document.body||s.outlineStyle!=='none'||s.boxShadow!=='none'||e.matches('.hit')?'':e.outerHTML.slice(0,70)`,
  )
  if (r) ringless.push(r)
}
ok('every stop shows focus', !ringless.length, ringless.join(' | '))
console.log('page errors:', b.errors.length ? b.errors : 'none', '| failed:', bad)
await b.end()
process.exitCode = bad || b.errors.length ? 1 : 0
