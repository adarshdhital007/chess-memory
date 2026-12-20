export const LEVELS = [
  { id: 1, name: 'Glimpse', pieces: [4, 5], source: 'random', studySeconds: 10, blurb: 'A handful of pieces. Learn the flow.' },
  { id: 2, name: 'Sketch', pieces: [6, 8], source: 'random', studySeconds: 15, blurb: 'Small scattered positions.' },
  { id: 3, name: 'Outline', pieces: [9, 12], source: 'random', studySeconds: 20, blurb: 'Random positions with no patterns to lean on.' },
  { id: 4, name: 'Endgame', pieces: [8, 16], source: 'games', studySeconds: 25, blurb: 'Late positions from famous games.' },
  { id: 5, name: 'Middlegame', pieces: [17, 25], source: 'games', studySeconds: 30, blurb: 'Busy, tactical boards from real play.' },
  { id: 6, name: 'Full Board', pieces: [26, 32], source: 'games', studySeconds: 40, blurb: 'Opening tabiyas with nearly every piece.' },
]

export function getLevel(id) {
  return LEVELS.find((l) => l.id === Number(id))
}
