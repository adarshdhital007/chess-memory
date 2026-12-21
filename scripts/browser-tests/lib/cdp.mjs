// A small client for the Chrome DevTools Protocol, which is how a script steers a real browser:
// it sends JSON commands over a WebSocket and reads the answers. Node 22 has fetch and WebSocket built in.
import { writeFileSync } from 'node:fs'
import { sleep } from './browser.mjs'

export async function connect(debugPort = 9790) {
  const targets = await (await fetch(`http://localhost:${debugPort}/json`)).json()
  const page = targets.find((t) => t.type === 'page')
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((resolve) => (ws.onopen = resolve))

  let nextId = 0
  const waiting = new Map()
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data)
    if (d.id !== undefined) {
      waiting.get(d.id)?.(d.result)
      waiting.delete(d.id)
    }
  }

  // one command: call('Page.navigate', { url })
  const call = (method, params = {}) =>
    new Promise((resolve) => {
      const id = ++nextId
      waiting.set(id, resolve)
      ws.send(JSON.stringify({ id, method, params }))
    })

  // run JavaScript inside the page and get the value back
  async function ev(expression) {
    const r = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result?.value
  }

  await call('Page.enable')
  await call('Page.bringToFront')
  await call('Emulation.setFocusEmulationEnabled', { enabled: true }) // a background window still counts as focused

  const KEYS = { ArrowLeft: 37, ArrowRight: 39, ArrowUp: 38, ArrowDown: 40, Tab: 9, Enter: 13, Home: 36, End: 35 }

  const api = {
    call,
    ev,
    sleep,

    async goto(url) {
      await call('Page.navigate', { url })
      await sleep(1500)
    },

    // the app's saved settings live in localStorage; change some, then reload to apply them
    async setPrefs(patch) {
      await ev(`(()=>{ const k='chess-memory:prefs'; const p=JSON.parse(localStorage.getItem(k)||'{}'); Object.assign(p, ${JSON.stringify(patch)}); localStorage.setItem(k, JSON.stringify(p)); return 1 })()`)
    },
    prefs: () => ev(`JSON.parse(localStorage.getItem('chess-memory:prefs') || '{}')`),

    // a fresh start: no service worker or cache from an earlier build, then load the app
    async freshStart(url, prefs = {}) {
      await api.goto(url)
      await ev(`(async()=>{ for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); for (const k of await caches.keys()) await caches.delete(k); return 1 })()`)
      await api.setPrefs({ introSeen: true, ...prefs }) // the first-visit tour would sit on top of the page, so tests skip it
      await api.goto(url + '?v=' + Date.now())
      await sleep(4000) // the engines load
    },

    // wait until something is true in the page, e.g. waitUntil(`document.querySelector('.status')?.innerText.includes('Your move')`)
    async waitUntil(expression, timeoutMs = 15000) {
      const start = Date.now()
      while (Date.now() - start < timeoutMs) {
        if (await ev(expression).catch(() => false)) return true
        await sleep(200)
      }
      throw new Error(`Timed out waiting for: ${expression}`)
    },

    // the board square's middle, in page pixels (White at the bottom)
    squareCenter: (sq) =>
      ev(`(()=>{ const b=document.querySelector('cg-board').getBoundingClientRect(); const f='abcdefgh'.indexOf('${sq}'[0]); const r=+'${sq}'[1]; const s=b.width/8; return { x: b.left+(f+0.5)*s, y: b.top+(8-r+0.5)*s } })()`),

    // a real mouse click on a square
    async tap(sq) {
      const p = await api.squareCenter(sq)
      for (const type of ['mousePressed', 'mouseReleased']) {
        await call('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: 1 })
      }
      await sleep(350)
    },
    async move(from, to) {
      await api.tap(from)
      await api.tap(to)
    },

    async key(name) {
      for (const type of ['keyDown', 'keyUp']) await call('Input.dispatchKeyEvent', { type, key: name, code: name, windowsVirtualKeyCode: KEYS[name] })
      await sleep(450)
    },

    // click a button by its text, inside a CSS selector's scope
    clickText: (selector, text) => ev(`(()=>{ const b=[...document.querySelectorAll(${JSON.stringify(selector)})].find(e=>e.innerText.includes(${JSON.stringify(text)})); if(!b) return false; b.click(); return true })()`),
    text: (selector) => ev(`document.querySelector(${JSON.stringify(selector)})?.innerText.replace(/\\n/g,' | ') ?? null`),

    async screenshot(file) {
      const shot = await call('Page.captureScreenshot', { format: 'png' })
      writeFileSync(file, Buffer.from(shot.data, 'base64'))
    },
    close: () => ws.close(),
  }
  return api
}
