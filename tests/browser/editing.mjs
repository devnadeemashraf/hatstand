// Writing, versions, style, export and the landing page.
import fs from 'node:fs'
import { BASE, nap, open, output, saved } from './cdp.mjs'
const out = output('editing'),
  b = await open(),
  B = BASE
let bad = 0
const ok = (n, v, note = '') => {
  if (!v) bad++
  console.log(v ? 'ok  ' : 'FAIL', n, note)
}
const T = s => b.ev(`return $(${JSON.stringify(s)})?.innerText`),
  st = e => b.ev(`const {useApp}=await import('/src/store.ts');const s=useApp.getState();return ${e}`)
await b.cmd('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: out })
await b.size(1440, 900)
// Start and write
await b.go(B + '/app/?start=classic', '.paper .svg svg')
await b.ev(`$('.hit').focus()`)
await b.key('Enter')
await nap(300)
ok(
  'Enter opens the first section with the caret in it',
  (await b.ev(`return document.activeElement.dataset.k`)) === 'header.name',
)
await b.key('a', 2)
await b.type('Test Person')
await nap(500)
ok('typing saves', (await b.ev(`return localStorage['hatstand-shelf']??''`)).includes('Test Person'))
await b.key('Escape')
await nap(200)
ok(
  'Esc finishes and returns focus to the section',
  (await b.ev(`return document.activeElement.dataset.hit`)) === 'header',
)
await b.key('ArrowDown')
await b.key('ArrowDown')
ok('arrows move between sections', (await b.ev(`return document.activeElement.dataset.hit`)) === 'experience')
// Undo in the bar, redo by key
await b.ev(`$('[aria-label=Undo]').click()`)
ok('undo', (await st('s.doc.content.name')) === 'Your Name')
await b.key('z', 10)
ok('redo by key', (await st('s.doc.content.name')) === 'Test Person')
// Add section menu, keyboard only
await b.ev(`$$('.tools .btn').find(x=>/Add section/.test(x.innerText)).focus()`)
await b.key('Enter')
await nap(200)
ok(
  'Add menu opens with an item focused',
  await b.ev(`return document.activeElement.getAttribute('role')==='menuitem'`),
)
await b.key('ArrowDown')
const pick = await b.ev('return document.activeElement.innerText')
await b.key('Enter')
await nap(500)
ok(
  'menu adds a section and puts the caret in it',
  await b.ev(`return !!document.activeElement.dataset.k`),
  pick,
)
await b.key('z', 2)
await b.key('Escape')
// Versions
await b.ev(`$$('.side .btn').find(x=>/New version/.test(x.innerText)).click()`)
await nap(150)
await b.type('Acme')
await b.key('Enter')
await nap(400)
ok(
  'first version appears with Master',
  (await b.ev(`return $$('.side nav:first-child .line').map(x=>x.innerText).join()`)) === 'Master,Acme',
)
await b.ev(`$$('.hit')[0].click()`)
await nap(400)
await b.ev(`$('[data-k="header.headline"]').focus()`)
await b.key('a', 2)
await b.type('Acme headline')
await nap(300)
ok('inspector says the line is only in this version', /Only in Acme/.test(await T('.inspector section')))
await b.key('Escape')
await b.ev(`$$('.side .line')[0].click()`)
await nap(300)
await b.ev(`$$('.hit')[0].click()`)
await nap(300)
await b.ev(`$('[data-k="header.headline"]').focus()`)
await b.key('a', 2)
await b.type('New master headline')
await b.key('Escape')
await nap(300)
ok('version shows one line to review', (await T('.line small'))?.startsWith('1'))
await b.ev(`$$('.side .line')[1].click()`)
await nap(400)
await b.ev(`$$('.tools .btn').find(x=>/Export/.test(x.innerText)).click()`)
await nap(300)
ok(
  'export lists what to check',
  /sample text/.test(await T('.checks')) && /changed in Master/.test(await T('.checks')),
  (await T('.checks'))?.replace(/\n/g, ' '),
)
await b.ev(`$$('.checks .link')[1].click()`)
await nap(500)
ok(
  'Review opens the line and offers the choice',
  /Use Master/.test(await T('.inspector')) &&
    (await b.ev('return document.activeElement.dataset.k')) === 'header.headline',
)
await b.ev(`$$('.inspector .btn')[0].click()`)
await nap(300)
ok('Use Master’s', (await st('Object.keys(s.doc.variants[0].text).length')) === 0)
await b.key('Escape')
// Version options menu: colour, rename
await b.ev(`$('.more').focus()`)
await b.key('Enter')
await nap(250)
await b.ev(`$$('[role=menuitemradio]').find(x=>x.innerText==='Plum').click()`)
await nap(200)
ok(
  'colour',
  (await st('s.doc.variants[0].tag')) === 'plum' && (await b.ev(`return $('.app').dataset.tag`)) === 'plum',
)
await b.ev(`$('.more').focus()`)
await b.key('Enter')
await nap(250)
await b.key('Enter')
await nap(300)
ok('rename focuses the name box', await b.ev(`return document.activeElement.matches('.namebox input')`))
await b.type('Globex')
await b.key('Enter')
await nap(200)
ok('renamed', (await st('s.doc.variants[0].name')) === 'Globex')
// Hide in a version, show again
await b.ev(`$('[data-hit=experience]').click()`)
await nap(300)
await b.ev(`$('[data-k="job1a.text"]').focus()`)
await nap(100)
await b.ev(`$('[aria-label="Hide in Globex"]').click()`)
await nap(400)
ok('hidden line is listed', /Hidden in Globex/.test(await T('.side')))
await b.key('Escape')
await b.ev(`$('[aria-label^="Show Start"]').click()`)
await nap(200)
ok('shown again', (await st('s.doc.variants[0].hidden.length')) === 0)
// Tabs by arrow key, style, sliders, values
await b.ev(`$$('[role=tab]')[0].focus()`)
await b.key('ArrowRight')
ok('arrow keys change inspector tab', (await st('s.tab')) === 'style')
await b.ev(`$('.range input').focus()`)
const z0 = await st('JSON.stringify(s.doc.variants[0].style.size??0)')
await b.key('ArrowRight')
ok('slider by keyboard', (await st('JSON.stringify(s.doc.variants[0].style.size)')) !== z0)
await b.ev(`$('[role=switch]').click()`)
await b.ev(`$$('.seg button')[4].click()`)
ok('paper', (await st('s.doc.variants[0].style.paper')) === 'us-letter')
await b.ev(`$$('.inspector .link')[0].click()`)
ok('match Master', (await st('Object.keys(s.doc.variants[0].style).length')) === 0)
await b.ev(`$$('[role=tab]')[1].focus()`)
await b.key('ArrowRight')
await nap(200)
await b.ev(`$('.addval input').focus()`)
await b.type('Team size')
await b.key('Tab')
await b.type('12')
await b.key('Enter')
await nap(300)
ok(
  'shared value',
  (await st('s.doc.shared.team_size')) === '12',
  await b.ev(`return document.activeElement.outerHTML.slice(0,80)+$('.vals')?.innerText`),
)
// Smart value and formatting
await b.ev(`$('[data-hit=summary]').click()`)
await nap(300)
await b.ev(`$('[data-k="sum.text"]').focus()`)
await b.key('End')
await b.type(' ')
await b.key('=')
await nap(300)
ok('= opens smart values', /Years since/.test((await T('.smart')) ?? ''))
await b.key('Escape')
await nap(200)
await b.key('a', 2)
await nap(200)
ok('format bar on selection', await b.ev(`return !!$('.fmt')`))
fs.writeFileSync(out + '/t-format.png', await b.shot())
await b.key('Escape')
// Palette and shortcuts
await b.key('k', 2)
await nap(300)
await b.type('bookish')
await b.key('Enter')
await nap(300)
ok('palette runs a command', /Libertinus/.test(await st('JSON.stringify(s.doc.variants[0].style)')))
await b.ev('document.activeElement.blur()')
await b.key('?')
await nap(300)
ok('shortcut sheet', /Keyboard shortcuts/.test((await T('.sheet')) ?? ''))
fs.writeFileSync(out + '/t-keys.png', await b.shot())
await b.key('Escape')
await nap(200)
ok('Esc closes it', !(await T('.sheet')))
// Export
await b.key('p', 2)
await saved(out, '.pdf')
await nap(500)
ok(
  'PDF exported with a clear next step',
  /Exported/.test((await T('.pop')) ?? '') && fs.readdirSync(out).some(f => f.endsWith('.pdf')),
  (await T('.pop'))?.replace(/\n+/g, ' | '),
)
fs.writeFileSync(out + '/t-done.png', await b.shot())
await b.ev(`$$('.pop .btn')[0].click()`)
await nap(300)
ok('New version from there', await b.ev(`return document.activeElement.matches('.namebox input')`))
await b.key('Escape')
// Leave and return
await b.ev(`$('.home').click()`)
await nap(500)
ok('kept resume listed', /Test Person/.test(await T('.sheets')))
await b.ev(`$('.drop').click()`)
await nap(150)
await b.ev(`$('.toast button').click()`)
await nap(150)
ok('remove, then undo', /Test Person/.test(await T('.sheets')))
// Panels in a narrow window
await b.size(780, 900)
await b.go(B + '/app/?demo=studio', '.paper .svg svg')
await b.ev(`$('[aria-label="Show versions"]').click()`)
await nap(200)
ok('narrow: versions slide over', (await b.ev(`return $('.side').getBoundingClientRect().width`)) === 240)
await b.ev(`$('[data-hit=experience]')?.click()`)
await nap(300)
ok('narrow: still editable', await b.ev(`return !!$('.editing')`))
fs.writeFileSync(out + '/t-narrow.png', await b.shot())
// Landing demo
await b.size(1440, 900)
await b.go(B + '/', '.live')
await b.ev(`$('[data-v=""]').click(); $('[data-f=contact]').focus()`)
await b.key('a', 2)
await b.type('new@example.com')
await nap(150)
ok(
  'landing: master edit reaches every version',
  await b.ev(
    `return ['studio','cafe','startup'].every(v=>$('[data-c="'+v+'.contact"]').textContent==='new@example.com')`,
  ),
)
await b.ev(`$('[data-v=cafe]').click(); $('[data-f=contact]').focus()`)
await b.key('a', 2)
await b.type('cafe@example.com')
ok(
  'landing: version edit stays there',
  await b.ev(
    `return $('[data-c="cafe.contact"]').textContent==='cafe@example.com'&&$('[data-c="studio.contact"]').textContent==='new@example.com'&&$('#it').textContent==='Only in Café manager'`,
  ),
)
await b.ev(`$('#ir').click()`)
ok('landing: use Master’s', await b.ev(`return $('[data-f=contact]').textContent==='new@example.com'`))
await b.ev(`$('#fit').click()`)
await nap(400)
ok(
  'landing: fit demo really fits',
  await b.ev(
    `const p=$('.fitpage').getBoundingClientRect(),l=$('.fitpage i:last-of-type').getBoundingClientRect();return l.bottom<p.bottom`,
  ),
)
await b.ev(`$('#yr').value='2016';$('#yr').dispatchEvent(new Event('change'))`)
ok('landing: years', (await T('#out')) === '10 years', await T('#next'))
ok('landing: returning visitor', /Back to my resume/.test(await T('.nav .btn')))
console.log('page errors:', b.errors.length ? b.errors : 'none', '| failed:', bad)
await b.end()
process.exitCode = bad || b.errors.length ? 1 : 0
