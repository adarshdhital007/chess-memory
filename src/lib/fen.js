import { read, write } from '@lichess-org/chessground/fen'

export const EMPTY_FEN = '8/8/8/8/8/8/8/8'
export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR'

const FEN_CHARS = /^[prnbqkPRNBQK1-8/]+$/

export function boardFen(fen) {
  return (fen || '').trim().split(/\s+/)[0] || EMPTY_FEN
}

export function fenToPieces(fen) {
  return read(boardFen(fen))
}

export function piecesToFen(pieces) {
  return write(pieces)
}

export function countPieces(fen) {
  return fenToPieces(fen).size
}

// returns an error message, or null when valid
export function validateBoardFen(input) {
  const fen = boardFen(input)
  if (!FEN_CHARS.test(fen)) return 'Only piece letters, digits 1-8 and "/" are allowed.'
  const ranks = fen.split('/')
  if (ranks.length !== 8) return 'A position needs exactly 8 ranks separated by "/".'
  for (const [i, rank] of ranks.entries()) {
    let files = 0
    for (const ch of rank) files += /\d/.test(ch) ? Number(ch) : 1
    if (files !== 8) return `Rank ${8 - i} describes ${files} squares instead of 8.`
  }
  if (fenToPieces(fen).size === 0) return 'The position has no pieces.'
  return null
}
