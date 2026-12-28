// The built site, served with the headers from render.yaml. Catches what only breaks once it is deployed.
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { nap, open, output } from './cdp.mjs'

const SITE = process.env.SITE_DIR || 'dist'
const TYPES = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  css: 'text/css',
  svg: 'image/svg+xml',
  png: 'image/png',
  webp: 'image/webp',
  woff2: 'font/woff2',
  wasm: 'application/wasm',
  xml: 'application/xml',
  txt: 'text/plain; charset=utf-8',
}
const blueprint = fs.readFileSync('render.yaml', 'utf8')
const rules = [...blueprint.matchAll(/- path: (.*)\r?\n\s+name: (.*)\r?\n\s+value: (.*)/g)].map(
  ([, where, name, value]) => ({
    where: where.trim().slice(0, -1),
    name: name.trim(),
    value: value.trim().replace(/^["']|["']$/g, ''),
  }),
)

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  for (const r of rules) if (url.startsWith(r.where)) res.setHeader(r.name, r.value)
  let file = path.join(SITE, url.endsWith('/') ? url + 'index.html' : url)
  let code = 200
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    file = path.join(SITE, '404.html')
    code = 404
  }
  res.writeHead(code, { 'content-type': TYPES[file.split('.').pop()] ?? 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})
await new Promise(done => server.listen(0, done))
const B = `http://localhost:${server.address().port}`

const out = output('production')
const b = await open()
const problems = []
let bad = 0
const ok = (name, value, note = '') => {
  if (value !== true) bad++
  console.log(value === true ? 'ok  ' : 'FAIL', name, value === true ? '' : note)
}
const text = () => b.ev('return document.body.innerText')
const hasPdf = () => fs.readdirSync(out).some(f => f.endsWith('.pdf'))
b.on['Runtime.consoleAPICalled'] = p => {
  if (p.type === 'error') problems.push(p.args.map(a => a.description ?? a.value).join(' '))
}
b.on['Log.entryAdded'] = p => {
  if (p.entry.level === 'error') problems.push(`${p.entry.text} ${p.entry.url ?? ''}`)
}
await b.cmd('Log.enable')
await b.cmd('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: out })
await b.size(1440, 900)

ok(
  'security headers were read from render.yaml',
  rules.some(r => r.name === 'Content-Security-Policy'),
)

// Search
const sitemap = await (await fetch(`${B}/sitemap.xml`)).text()
const pages = [...sitemap.matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)/g)].map(m => m[1])
ok('the sitemap lists the pages', pages.length >= 6)
for (const page of pages) {
  await b.go(B + page, 'h1')
  const s = JSON.parse(
    await b.ev(`
      const content = s => $(s)?.getAttribute('content') ?? ''
      return JSON.stringify({
        h1: $$('h1').length,
        title: document.title.length,
        description: content('meta[name=description]').length,
        canonical: new URL($('link[rel=canonical]').href).pathname === location.pathname,
        data: $$('script[type="application/ld+json"]').every(x => JSON.parse(x.textContent)),
        alt: $$('img').every(i => i.alt),
        filled: !document.documentElement.outerHTML.includes('{' + '{'),
      })`),
  )
  const good =
    s.h1 === 1 &&
    s.title <= 65 &&
    s.description > 70 &&
    s.description <= 175 &&
    s.canonical &&
    s.data &&
    s.alt
  ok(`${page} is ready for search`, good && s.filled, JSON.stringify(s))
}
ok('a missing page is a 404', (await fetch(`${B}/nope`)).status === 404)

// The editor
await b.go(`${B}/app/?start=example`, '.paper .svg svg')
ok('the page is drawn', await b.ev(`return !!$('.paper .svg svg')`))
await b.key('p', 2)
for (let i = 0; i < 30 && !hasPdf(); i++) await nap(250)
ok('a PDF is exported', hasPdf())
await b.ev(`$('.home').click()`)
await nap(900)
ok('a development resume is not offered', !(await text()).includes('Development only'))

// A backup made to do harm
const hostile = JSON.stringify({
  content: {
    name: 'Evil <img src=x onerror=window.__x=1>',
    headline: '[click me](javascript:window.__x=1) {=constructor}',
    sections: [
      {
        id: 's1',
        title: 'T',
        blocks: [{ id: 'b1', kind: 'text', text: '[a](data:text/html,x) [b](https://ok.example)' }],
      },
    ],
  },
  style: { paper: 'bogus', size: 1e9, accent: 'x' },
  variants: [{ id: 'v1', name: 'V', tag: 'orange"><script>' }],
})
await b.ev(`
  const d = new DataTransfer(), input = $('input[type=file]')
  d.items.add(new File([${JSON.stringify(hostile)}], 'backup.json'))
  input.files = d.files
  input.dispatchEvent(new Event('change', { bubbles: true }))`)
await nap(1500)
ok(
  'a hostile backup is drawn safely',
  await b.ev(
    `return !!$('.paper .svg svg') && !window.__x && !/javascript:|data:text/.test(document.body.innerHTML)`,
  ),
)
await b.ev(`$('[data-hit=header]').click()`)
await nap(400)
ok(
  'and stays safe while editing',
  await b.ev(`return !!$('.editing') && !window.__x && !/javascript:/.test($('.editing').innerHTML)`),
)
ok('nothing was blocked and nothing failed to load', !problems.length, problems.join('\n'))

// Saved work that got damaged
const damaged = JSON.stringify([
  {
    id: 'bad',
    at: Date.now(),
    active: null,
    doc: {
      content: { name: 'Broken', sections: [{ id: 'z', title: null }] },
      variants: [],
      style: {},
      shared: {},
      only: {},
    },
  },
  { id: 'junk', doc: { content: {} } },
])
await b.ev(`
  localStorage['hatstand-shelf'] = ${JSON.stringify(damaged)}
  localStorage['hatstand-open'] = 'bad'`)
await b.go(`${B}/404.html`, 'h1')
await b.ev(`
  localStorage['hatstand-shelf'] = ${JSON.stringify(damaged)}
  localStorage['hatstand-open'] = 'bad'`)
await b.go(`${B}/app/`, '.broken')
ok('damaged work is explained', (await text()).includes('Something went wrong'))
await b.ev(`$$('.broken button').find(x => x.innerText.includes('All resumes')).click()`)
await nap(2500)
ok(
  'and there is a way out, with the engine still running',
  await b.ev(
    `return document.body.innerText.includes('Your resumes') && !$('.notice') && $$('.thumb svg').length >= 4`,
  ),
  await text(),
)

console.log('page errors:', b.errors.length ? b.errors : 'none', '| failed:', bad)
await b.end()
server.close()
process.exitCode = bad ? 1 : 0
