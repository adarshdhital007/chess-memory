import { getLevel } from '../data/levels.js'
import { generatePosition } from './positions.js'
import { hashString } from './rng.js'
import { todayKey } from './date.js'

// gentle on monday, hardest at the weekend. index = getDay(), 0 is sunday
const LEVEL_BY_WEEKDAY = [5, 2, 3, 4, 4, 5, 6]

export function getDailyChallenge(dateKey = todayKey()) {
  const [y, m, d] = dateKey.split('-').map(Number)
  const level = getLevel(LEVEL_BY_WEEKDAY[new Date(y, m - 1, d).getDay()])
  const { fen, label } = generatePosition(level, hashString(`chess-memory:${dateKey}`))
  return { dateKey, level, fen, label, studySeconds: level.studySeconds }
}
