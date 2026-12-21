import { useLocalStorage } from '@vueuse/core'

export const prefs = useLocalStorage(
  'chess-memory:prefs',
  {
    mode: '1',
    lastMemoryMode: '1',
    study: {},
    customFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR',
    coordsColor: 'white',
    coordsBest: {},
    coordsGames: [],
    playColor: 'random',
    playElo: 'max',
    playGame: null,
    playStats: {},
    introSeen: false,
    coordsHintSeen: false,
    musicOn: false,
  },
  { mergeDefaults: true },
)
