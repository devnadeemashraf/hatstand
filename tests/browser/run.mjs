// Starts the dev server and runs every browser test against it, side by side.
// One file only: npm run test:browser -- editing
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createServer } from 'vite'

const names = process.argv.slice(2)
const files = names.length ? names : ['editing', 'branches', 'journeys', 'a11y', 'production']

const RUN_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'hatstand-test-'))
const SITE_DIR = path.join(RUN_DIR, 'site')

if (files.includes('production')) {
  const args = ['node_modules/vite/bin/vite.js', 'build', '--outDir', SITE_DIR, '--logLevel', 'error']
  const build = spawnSync(process.execPath, args, { stdio: 'inherit' })
  if (build.status) process.exit(1)
}

const server = await createServer({ server: { port: 0 }, logLevel: 'silent' })
await server.listen()
const BASE_URL = `http://localhost:${server.httpServer.address().port}`

const run = name =>
  new Promise(done => {
    let text = ''
    const env = { ...process.env, BASE_URL, RUN_DIR, SITE_DIR }
    const child = spawn(process.execPath, [`tests/browser/${name}.mjs`], { env })
    const limit = setTimeout(() => child.kill(), 180_000)
    for (const stream of [child.stdout, child.stderr]) stream.on('data', x => (text += x))
    child.on('close', code => {
      clearTimeout(limit)
      console.log(`\n${name}\n${text.trimEnd()}`)
      done(code === 0)
    })
  })

// CI machines are small, so only two Chromes run there at once.
const queue = [...files]
const passed = new Map()
const worker = async () => {
  for (let name = queue.shift(); name; name = queue.shift()) passed.set(name, await run(name))
}
await Promise.all(Array.from({ length: process.env.CI ? 2 : files.length }, worker))
await server.close()
const failed = files.filter(name => !passed.get(name))
console.log(failed.length ? `\nFailed: ${failed.join(', ')}` : '\nEverything passed.')
console.log(`Files and screenshots: ${RUN_DIR}`)
process.exit(failed.length ? 1 : 0)
