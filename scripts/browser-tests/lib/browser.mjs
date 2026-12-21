// Starting things: the built app on a local port, and a real browser that a script can steer.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = resolve(fileURLToPath(new URL('../../..', import.meta.url)))

// first one that exists; BROWSER_PATH=/path/to/chrome overrides the list
const CANDIDATES = [
  process.env.BROWSER_PATH,
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean)

export function findBrowser() {
  const found = CANDIDATES.find((p) => existsSync(p))
  if (!found) throw new Error('No Chromium browser found. Set BROWSER_PATH to one.')
  return found
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function waitFor(fn, what, timeoutMs = 20000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      if (await fn()) return
    } catch {
      /* not up yet */
    }
    await sleep(200)
  }
  throw new Error(`Timed out waiting for ${what}`)
}

// A throwaway browser: its own empty profile (so nothing of yours is touched), with the
// remote-debugging port open. Returns { debugPort, stop }.
export async function launchBrowser({ url, debugPort = 9790, width = 1200, height = 900 }) {
  const profile = mkdtempSync(join(tmpdir(), 'chess-browser-'))
  const child = spawn(
    findBrowser(),
    [
      `--user-data-dir=${profile}`,
      `--remote-debugging-port=${debugPort}`,
      '--no-first-run',
      '--no-default-browser-check',
      `--window-size=${width},${height}`,
      url,
    ],
    { stdio: 'ignore' },
  )
  await waitFor(async () => (await (await fetch(`http://localhost:${debugPort}/json`)).json()).some((t) => t.type === 'page'), 'the browser')
  return {
    debugPort,
    stop() {
      child.kill()
      // the browser may still be writing into its profile as it exits: retry, and don't fail the run over a temp folder
      try {
        rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 })
      } catch {
        /* the system clears its temp folder later */
      }
    },
  }
}

// Builds the app (unless build:false), serves dist/ with `vite preview`, opens the browser on it.
export async function startApp({ port = 4734, debugPort = 9790, build = true } = {}) {
  if (build) {
    const r = spawnSync('npx', ['vite', 'build'], { cwd: ROOT, stdio: 'ignore' })
    if (r.status !== 0) throw new Error('vite build failed')
  }
  const server = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
  const url = `http://localhost:${port}/`
  await waitFor(async () => (await fetch(url)).ok, 'vite preview')
  const browser = await launchBrowser({ url, debugPort })
  return {
    url,
    debugPort,
    stop() {
      browser.stop()
      server.kill()
    },
  }
}
