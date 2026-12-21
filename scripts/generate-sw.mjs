import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const distDir = join(process.cwd(), 'dist')

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    return statSync(full).isDirectory() ? walk(full) : [full]
  })
}

const files = walk(distDir)
  .map((full) => relative(distDir, full).split('\\').join('/'))
  // the music is big, so it is fetched when played and not stored up front
  .filter((f) => f !== 'sw.js' && !f.startsWith('.') && !f.startsWith('audio/'))

const urls = ['/', ...files.map((f) => `/${f}`)]

// hash contents too, so an edited public file still ships a new cache
const hash = createHash('sha1')
for (const f of files) hash.update(f).update(readFileSync(join(distDir, f)))
const cacheName = `chess-memory-${hash.digest('hex').slice(0, 12)}`

const sw = `const CACHE = ${JSON.stringify(cacheName)}
const ASSETS = ${JSON.stringify(urls)}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      await cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' })))
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      await self.clients.claim()
    })(),
  )
})

// everything is precached, so the app opens instantly and works offline
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return

  event.respondWith(
    (async () => {
      // ignoreVary: module scripts send an Origin header that the cached copies' Vary: Origin would reject
      const cached = await caches.match(request, { ignoreSearch: true, ignoreVary: true })
      if (cached) return cached
      try {
        return await fetch(request)
      } catch {
        if (request.mode === 'navigate') return (await caches.match('/', { ignoreVary: true })) || Response.error()
        return Response.error()
      }
    })(),
  )
})
`

writeFileSync(join(distDir, 'sw.js'), sw)
console.log(`sw.js generated (${urls.length} files, ${cacheName})`)
