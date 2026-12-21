// How strong Stockfish plays. 'max' is full strength. A number uses Stockfish's own Elo limit (UCI_Elo),
// which runs from 1320 up to 3190, so nothing weaker is offered.
export const LEVELS = [
  { id: 1350, name: 'Beginner' },
  { id: 1600, name: 'Casual' },
  { id: 1900, name: 'Club' },
  { id: 2200, name: 'Expert' },
  { id: 2500, name: 'Master' },
  { id: 2800, name: 'Grandmaster' },
  { id: 3100, name: 'Super GM' },
  { id: 'max', name: 'Maximum' },
]

export const levelOf = (id) => LEVELS.find((l) => l.id === id) ?? LEVELS[LEVELS.length - 1]
