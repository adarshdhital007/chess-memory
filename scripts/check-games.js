// validates every san line in games.js and reports pool coverage per level
import { Chess } from 'chess.js'
import { OPENINGS, FAMOUS_GAMES } from '../src/data/games.js'
import { LEVELS } from '../src/data/levels.js'
import { getGamePool } from '../src/lib/positions.js'

let failed = false
for (const game of [...OPENINGS, ...FAMOUS_GAMES]) {
  const chess = new Chess()
  const sans = game.moves.trim().split(/\s+/)
  for (const [i, san] of sans.entries()) {
    try {
      chess.move(san)
    } catch {
      console.error(`✗ ${game.name}: illegal move #${i + 1} "${san}"`)
      failed = true
      break
    }
  }
}
if (failed) process.exit(1)

const pool = getGamePool()
console.log(`✓ all lines legal, ${pool.length} unique positions`)
for (const l of LEVELS.filter((l) => l.source === 'games')) {
  const n = pool.filter((p) => p.count >= l.pieces[0] && p.count <= l.pieces[1]).length
  console.log(`  level ${l.id} (${l.pieces.join('-')} pieces): ${n} positions`)
}
