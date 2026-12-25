import { Resvg } from '@resvg/resvg-js'
import fs from 'node:fs'
import path from 'node:path'

const publicDir = path.resolve(process.cwd(), 'public')
fs.mkdirSync(publicDir, { recursive: true })

const BG = '#0e1118'
const LIGHT = '#dfe3d4'
const DARK = '#3d7a67'

// 2x2 board on a full-bleed square, `fill` is the share of the canvas it covers
function board(x, y, size) {
  const cell = size / 2
  const r = cell * 0.14
  const sq = (cx, cy, color) =>
    `<rect x="${x + cx * cell}" y="${y + cy * cell}" width="${cell}" height="${cell}" rx="${r}" fill="${color}"/>`
  return sq(0, 0, LIGHT) + sq(1, 0, DARK) + sq(0, 1, DARK) + sq(1, 1, LIGHT)
}

function icon(size, fill) {
  const s = size * fill
  const o = (size - s) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" fill="${BG}"/>${board(o, o, s)}</svg>`
}

function splash(w, h) {
  const s = Math.round(Math.min(w, h) * 0.26)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${BG}"/>${board((w - s) / 2, h * 0.46 - s / 2, s)}</svg>`
}

function write(name, svg) {
  fs.writeFileSync(path.join(publicDir, name), new Resvg(svg).render().asPng())
}

write('apple-touch-icon.png', icon(180, 0.62))
write('pwa-192x192.png', icon(192, 0.62))
write('pwa-512x512.png', icon(512, 0.62))
// maskable: content stays inside the 80% safe circle
write('pwa-maskable-512x512.png', icon(512, 0.5))

// portrait iPhone sizes, must match the media queries in index.html
const SPLASH = [
  [1320, 2868],
  [1206, 2622],
  [1290, 2796],
  [1179, 2556],
  [1284, 2778],
  [1170, 2532],
  [1242, 2688],
  [1125, 2436],
  [828, 1792],
  [750, 1334],
]
for (const [w, h] of SPLASH) write(`splash-${w}x${h}.png`, splash(w, h))

console.log(`generated icons and ${SPLASH.length} splash screens in public/`)
