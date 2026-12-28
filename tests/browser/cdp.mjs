// A very small Chrome driver, so the browser tests need nothing but Chrome itself.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/** Where the dev server is. run.mjs starts one and sets this. */
export const BASE = process.env.BASE_URL || 'http://localhost:5317'

const CHROME = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].find(p => p && fs.existsSync(p))

/** Everything a run writes goes in one new folder in the system's temporary files. Nothing is ever deleted from here. */
const RUN = process.env.RUN_DIR || fs.mkdtempSync(path.join(os.tmpdir(), 'hatstand-test-'))
/** A folder for downloads and screenshots from one test file. */
export const output = name => {
  const dir = path.join(RUN, name)
  fs.mkdirSync(dir, { recursive: true })
  return dir
}
/** Waits until a file with this ending has been downloaded. */
export const saved = async (dir, ending) => {
  const there = () => fs.readdirSync(dir).some(f => f.endsWith(ending))
  for (let i = 0; i < 60 && !there(); i++) await nap(250)
  return there()
}
export const nap = ms => new Promise(r => setTimeout(r, ms))
export async function open() {
  if (!CHROME) throw new Error('Chrome was not found. Set CHROME_PATH to its location.')
  const prof = fs.mkdtempSync(path.join(RUN, 'chrome-'))
  const ch = spawn(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      `--user-data-dir=${prof}`,
      '--remote-debugging-port=0',
      ...(process.env.CI ? ['--no-sandbox'] : []),
      'about:blank',
    ],
    { stdio: 'ignore' },
  )
  // Chrome picks a free port and writes it here.
  const portFile = path.join(prof, 'DevToolsActivePort')
  let t
  for (let i = 0; i < 120 && !t; i++) {
    await nap(250)
    if (!fs.existsSync(portFile)) continue
    const port = fs.readFileSync(portFile, 'utf8').split('\n')[0]
    t = await fetch(`http://127.0.0.1:${port}/json`)
      .then(r => r.json())
      .then(l => l.find(x => x.type === 'page'))
      .catch(() => null)
  }
  if (!t) throw new Error('Chrome did not start.')
  const ws = new WebSocket(t.webSocketDebuggerUrl)
  await new Promise(r => (ws.onopen = r))
  let n = 0
  const wait = new Map(),
    errors = [],
    on = {}
  ws.onmessage = m => {
    const d = JSON.parse(m.data)
    on[d.method]?.(d.params)
    if (d.method === 'Runtime.exceptionThrown')
      errors.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text)
    if (wait.has(d.id)) {
      wait.get(d.id)(d.result ?? d.error)
      wait.delete(d.id)
    }
  }
  const cmd = (method, params = {}) =>
    new Promise(r => {
      const id = ++n
      wait.set(id, r)
      ws.send(JSON.stringify({ id, method, params }))
    })
  const ev = async e => {
    const r = await cmd('Runtime.evaluate', {
      expression: `(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];${e}})()`,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    })
    return r.exceptionDetails
      ? 'ERR ' + (r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
      : r.result?.value
  }
  await cmd('Page.enable')
  await cmd('Emulation.setFocusEmulationEnabled', { enabled: true })
  await cmd('Runtime.enable')
  const size = (w, h, s = 1, touch = false) =>
    Promise.all([
      cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: s, mobile: touch }),
      cmd('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: touch ? 5 : 1 }),
    ])
  const go = async (u, sel) => {
    await cmd('Page.navigate', { url: u })
    await nap(600)
    if (sel)
      for (let i = 0; i < 70; i++) {
        if (await ev(`return !!$(${JSON.stringify(sel)})`)) break
        await nap(250)
      }
  }
  const key = async (k, mod = 0) => {
    const c =
        { Enter: 13, Escape: 27, Tab: 9, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, ' ': 32 }[
          k
        ] ?? k.toUpperCase().charCodeAt(0),
      text = k === 'Enter' ? '\r' : k.length === 1 && !(mod & 3) ? k : undefined
    await cmd('Input.dispatchKeyEvent', {
      type: 'keyDown',
      key: k,
      code: k.length === 1 && /[a-z]/i.test(k) ? 'Key' + k.toUpperCase() : k,
      windowsVirtualKeyCode: c,
      modifiers: mod,
      text,
    })
    await cmd('Input.dispatchKeyEvent', { type: 'keyUp', key: k, windowsVirtualKeyCode: c, modifiers: mod })
    await nap(60)
  }
  const click = async (x, y) => {
    for (const type of ['mousePressed', 'mouseReleased'])
      await cmd('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
    await nap(120)
  }
  const shot = async clip =>
    Buffer.from(
      (
        await cmd('Page.captureScreenshot', {
          format: 'png',
          captureBeyondViewport: !!clip,
          ...(clip ? { clip: { scale: 1, ...clip } } : {}),
        })
      ).data,
      'base64',
    )
  return {
    on,
    cmd,
    ev,
    size,
    go,
    key,
    click,
    shot,
    errors,
    type: t => cmd('Input.insertText', { text: t }),
    end: async () => {
      await Promise.race([cmd('Browser.close'), nap(1000)])
      ws.close()
      ch.kill()
    },
  }
}
