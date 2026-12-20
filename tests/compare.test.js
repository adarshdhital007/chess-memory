import { test } from 'node:test'
import assert from 'node:assert/strict'
import { comparePositions } from '../src/lib/compare.js'
import { generatePosition } from '../src/lib/positions.js'
import { countPieces, validateBoardFen } from '../src/lib/fen.js'
import { LEVELS } from '../src/data/levels.js'
import { getDailyChallenge } from '../src/lib/daily.js'

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR'

test('identical positions are perfect', () => {
  const r = comparePositions(START, START)
  assert.equal(r.accuracy, 100)
  assert.equal(r.perfect, true)
  assert.deepEqual(r.counts, { correct: 32, incorrect: 0, missing: 0, extra: 0 })
})

test('classifies missing, wrong, extra', () => {
  // original: K e1, k e8, Q d1. attempt: K e1, k e8 missing, N d1 wrong, P a2 extra
  const r = comparePositions('4k3/8/8/8/8/8/8/3QK3', '8/8/8/8/8/8/P7/3NK3')
  assert.deepEqual(r.counts, { correct: 1, incorrect: 1, missing: 1, extra: 1 })
  assert.equal(r.accuracy, 25) // 1 / (3 + 1)
  assert.equal(r.perfect, false)
})

test('empty attempt scores 0', () => {
  assert.equal(comparePositions(START, '8/8/8/8/8/8/8/8').accuracy, 0)
})

test('generated positions respect level piece ranges and are deterministic', () => {
  for (const level of LEVELS) {
    for (let seed = 1; seed <= 50; seed++) {
      const { fen } = generatePosition(level, seed)
      const n = countPieces(fen)
      assert.ok(n >= level.pieces[0] && n <= level.pieces[1], `level ${level.id} seed ${seed}: ${n}`)
      assert.equal(generatePosition(level, seed).fen, fen)
    }
  }
})

test('daily challenge is stable for a date', () => {
  assert.equal(getDailyChallenge('2026-12-20').fen, getDailyChallenge('2026-12-20').fen)
  assert.notEqual(getDailyChallenge('2026-12-20').fen, getDailyChallenge('2026-12-21').fen)
})

test('FEN validation', () => {
  assert.equal(validateBoardFen(START + ' w KQkq - 0 1'), null)
  assert.ok(validateBoardFen('8/8/8'))
  assert.ok(validateBoardFen('9/8/8/8/8/8/8/8'))
  assert.ok(validateBoardFen('8/8/8/8/8/8/8/8'))
})
