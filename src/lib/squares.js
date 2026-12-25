const FILES = 'abcdefgh'

export const SQUARES = [...FILES].flatMap((f) => [1, 2, 3, 4, 5, 6, 7, 8].map((r) => f + r))

export function randomSquare(avoid) {
  let sq
  do sq = SQUARES[Math.floor(Math.random() * SQUARES.length)]
  while (sq === avoid)
  return sq
}

// the colour of a square: a1 is dark
export function toneOf(key) {
  return (FILES.indexOf(key[0]) + Number(key[1])) % 2 ? 'dark' : 'light'
}
