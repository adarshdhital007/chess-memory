import { Chess } from 'chess.js'
import { OPENINGS, FAMOUS_GAMES } from '../data/games.js'
import { createRng, randInt, pick } from './rng.js'
import { boardFen, countPieces, piecesToFen } from './fen.js'

const FILES = 'abcdefgh'
const MIN_PLY = 8 // earlier positions are too close to the start

let gamePool = null

export function getGamePool() {
  if (gamePool) return gamePool
  const seen = new Set()
  gamePool = []
  for (const game of [...OPENINGS, ...FAMOUS_GAMES]) {
    const chess = new Chess()
    const sans = game.moves.trim().split(/\s+/)
    for (const [ply, san] of sans.entries()) {
      chess.move(san) // throws on illegal moves, see scripts/check-games.js
      if (ply + 1 < MIN_PLY) continue
      const fen = boardFen(chess.fen())
      if (seen.has(fen)) continue
      seen.add(fen)
      gamePool.push({
        fen,
        count: countPieces(fen),
        label: `${game.name}, after ${Math.floor(ply / 2) + 1}${ply % 2 === 0 ? '.' : '...'} ${san}`,
      })
    }
  }
  return gamePool
}

// weighted bag that roughly mirrors real material
const ROLE_WEIGHTS = [
  ['pawn', 8],
  ['knight', 2],
  ['bishop', 2],
  ['rook', 2],
  ['queen', 1],
]
const ROLE_LIMITS = { pawn: 8, knight: 2, bishop: 2, rook: 2, queen: 1 }

function weightedRole(rng) {
  const total = ROLE_WEIGHTS.reduce((s, [, w]) => s + w, 0)
  let r = rng() * total
  for (const [role, w] of ROLE_WEIGHTS) {
    if ((r -= w) < 0) return role
  }
  return 'pawn'
}

const sq = (file, rank) => FILES[file] + (rank + 1)

// both kings (never adjacent), no pawns on back ranks, standard piece limits
export function randomPosition(count, rng) {
  const pieces = new Map()
  const free = () => {
    for (let tries = 0; tries < 500; tries++) {
      const key = sq(randInt(rng, 0, 7), randInt(rng, 0, 7))
      if (!pieces.has(key)) return key
    }
    return null
  }

  const wk = free()
  pieces.set(wk, { role: 'king', color: 'white' })
  let bk
  do {
    bk = free()
  } while (Math.abs(FILES.indexOf(bk[0]) - FILES.indexOf(wk[0])) <= 1 && Math.abs(bk[1] - wk[1]) <= 1)
  pieces.set(bk, { role: 'king', color: 'black' })

  const used = { white: {}, black: {} }
  let guard = 0
  while (pieces.size < count && guard++ < 1000) {
    const color = rng() < 0.5 ? 'white' : 'black'
    const role = weightedRole(rng)
    if ((used[color][role] || 0) >= ROLE_LIMITS[role]) continue
    const key = role === 'pawn' ? sq(randInt(rng, 0, 7), randInt(rng, 1, 6)) : free()
    if (!key || pieces.has(key)) continue
    pieces.set(key, { role, color })
    used[color][role] = (used[color][role] || 0) + 1
  }
  return piecesToFen(pieces)
}

// deterministic per seed, which keeps the daily position stable
export function generatePosition(level, seed) {
  const rng = createRng(seed)
  const [min, max] = level.pieces

  if (level.source === 'games') {
    const candidates = getGamePool().filter((p) => p.count >= min && p.count <= max)
    if (candidates.length) {
      const p = pick(rng, candidates)
      return { fen: p.fen, label: p.label }
    }
  }
  return { fen: randomPosition(randInt(rng, min, max), rng), label: 'Random position' }
}
