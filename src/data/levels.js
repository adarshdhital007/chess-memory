// each level has a piece as its sign, from a pawn for the easiest to the king for the hardest
export const LEVELS = [
  { id: 1, name: 'Glimpse', role: 'pawn', pieces: [4, 5], source: 'random', studySeconds: 10, blurb: 'Just enough to learn the flow.' },
  { id: 2, name: 'Sketch', role: 'knight', pieces: [6, 8], source: 'random', studySeconds: 15, blurb: 'Small scattered positions.' },
  { id: 3, name: 'Outline', role: 'bishop', pieces: [9, 12], source: 'random', studySeconds: 20, blurb: 'Random positions with no patterns to lean on.' },
  { id: 4, name: 'Endgame', role: 'rook', pieces: [8, 16], source: 'games', studySeconds: 25, blurb: 'Late positions from famous games.' },
  { id: 5, name: 'Middlegame', role: 'queen', pieces: [17, 25], source: 'games', studySeconds: 30, blurb: 'Busy, tactical boards from real play.' },
  { id: 6, name: 'Full Board', role: 'king', pieces: [26, 32], source: 'games', studySeconds: 40, blurb: 'Opening tabiyas with nearly every piece.' },
]

export function getLevel(id) {
  return LEVELS.find((l) => l.id === Number(id))
}
