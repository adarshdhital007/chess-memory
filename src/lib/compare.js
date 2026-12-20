import { fenToPieces } from './fen.js'

export const STATUS = {
  correct: 'correct', // right piece, right square
  incorrect: 'incorrect', // different piece than expected
  missing: 'missing', // expected a piece, square is empty
  extra: 'extra', // piece on a square that should be empty
}

const same = (a, b) => a.role === b.role && a.color === b.color

// accuracy = correct / (original pieces + extra), so every mistake costs points
export function comparePositions(originalFen, attemptFen) {
  const original = fenToPieces(originalFen)
  const attempt = fenToPieces(attemptFen)
  const squares = []

  for (const [key, expected] of original) {
    const actual = attempt.get(key)
    const status = !actual ? STATUS.missing : same(expected, actual) ? STATUS.correct : STATUS.incorrect
    squares.push({ key, expected, actual, status })
  }
  for (const [key, actual] of attempt) {
    if (!original.has(key)) squares.push({ key, expected: undefined, actual, status: STATUS.extra })
  }

  const counts = { correct: 0, incorrect: 0, missing: 0, extra: 0 }
  for (const s of squares) counts[s.status]++

  const denominator = original.size + counts.extra
  const accuracy = denominator ? Math.round((counts.correct / denominator) * 1000) / 10 : 0

  return { squares, counts, total: original.size, accuracy, perfect: counts.correct === original.size && counts.extra === 0 }
}
