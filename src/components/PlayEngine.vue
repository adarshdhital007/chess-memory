<script setup>
import { Swords, Flag, Undo2 } from '@lucide/vue'
import { onKeyStroke } from '@vueuse/core'
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { Chess } from 'chess.js'
import PracticeLayout from './PracticeLayout.vue'
import ChessBoard from './ChessBoard.vue'
import { prefs } from '../composables/usePrefs.js'
import { useStockfish } from '../composables/useStockfish.js'
import { levelOf } from '../lib/strength.js'

const THINK_MS = 1500
const PRE_EVAL_MS = 900 // looking at the position while you think, to know the best move
const POST_EVAL_MS = 500

const engine = useStockfish() // the opponent: limited by the Elo you pick
const analyst = useStockfish() // always full strength: finds the best moves and judges yours
const game = new Chess()
const board = ref(null)
const feedback = ref(null) // how your last move was: { san, kind, loss, bestSan, bestUci }
const tally = ref({ best: 0, inaccuracy: 0, mistake: 0, blunder: 0 })
let pre = null // { fen, promise }: the analysis of the position you're thinking about
const version = ref(0) // bumps after every move: chess.js isn't reactive
const me = ref('white')
const thinking = ref(false)
const loading = ref(true)
const failed = ref(false)
const resigned = ref(false)
let gameId = 0
let moveSeq = 0 // counts your moves: a judgement only counts for the move it was made for

const tick = () => version.value++
const meColor = computed(() => (me.value === 'white' ? 'w' : 'b'))

const fen = computed(() => (version.value, game.fen()))
const over = computed(() => (version.value, resigned.value || game.isGameOver()))

const lastMove = computed(() => {
  version.value
  const h = game.history({ verbose: true })
  const m = h[h.length - 1]
  return m ? [m.from, m.to] : undefined
})

const dests = computed(() => {
  version.value
  const map = new Map()
  if (over.value || thinking.value || game.turn() !== meColor.value) return map
  for (const m of game.moves({ verbose: true })) {
    if (!map.has(m.from)) map.set(m.from, [])
    map.get(m.from).push(m.to)
  }
  return map
})

const play = computed(() => {
  version.value
  return {
    color: over.value ? undefined : me.value,
    turnColor: game.turn() === 'w' ? 'white' : 'black',
    dests: dests.value,
    lastMove: lastMove.value,
    check: game.inCheck(),
  }
})

// after a slip, the move you should have played
// It belongs to the board right after your move, so it shows only there (and when you look back at it): once
// Stockfish has replied the position is a different one, and an arrow left over would look like advice for it.
const arrows = computed(() => {
  const f = feedback.value
  if (!f || f.kind === 'best' || f.kind === 'good' || !f.bestUci || f.ply !== displayPly.value) return []
  return [{ orig: f.bestUci.slice(0, 2), dest: f.bestUci.slice(2, 4), brush: 'green' }]
})

const result = computed(() => {
  version.value
  if (resigned.value) return { text: 'You resigned', outcome: 'loss' }
  if (game.isCheckmate()) return game.turn() === meColor.value ? { text: 'Checkmate. Stockfish wins', outcome: 'loss' } : { text: 'Checkmate. You win!', outcome: 'win' }
  if (game.isStalemate()) return { text: 'Stalemate', outcome: 'draw' }
  if (game.isThreefoldRepetition()) return { text: 'Draw by repetition', outcome: 'draw' }
  if (game.isInsufficientMaterial()) return { text: 'Draw, insufficient material', outcome: 'draw' }
  if (game.isDraw()) return { text: 'Draw', outcome: 'draw' }
  return null
})

const status = computed(() => {
  version.value
  if (result.value) return result.value.text
  if (failed.value) return 'Stockfish couldn’t start'
  if (loading.value) return 'Loading Stockfish…'
  if (thinking.value) return 'Stockfish is thinking…'
  return game.inCheck() ? 'Check! Your move' : 'Your move'
})

const moveCount = computed(() => (version.value, Math.ceil(game.history().length / 2)))
const started = computed(() => (version.value, game.history().length > 0))

// every move so far, as rows of White's and Black's: [{ n, w, b }]
const plies = computed(() => (version.value, game.history()))
const rows = computed(() => {
  const out = []
  for (let i = 0; i < plies.value.length; i += 2) out.push({ n: i / 2 + 1, w: plies.value[i], b: plies.value[i + 1] ?? null })
  return out
})
const lastPly = computed(() => plies.value.length - 1)

// ---- Looking back through the game: click a move, or press the arrow keys ----
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const viewPly = ref(null) // the move being looked at (-1 is before the first), null is the live game
const reviewing = computed(() => viewPly.value !== null)
const displayPly = computed(() => viewPly.value ?? lastPly.value)
const verbose = computed(() => (version.value, game.history({ verbose: true })))
const shownFen = computed(() => (!reviewing.value ? fen.value : viewPly.value < 0 ? START_FEN : verbose.value[viewPly.value].after))
const boardPlay = computed(() => {
  if (!reviewing.value) return play.value
  const m = verbose.value[viewPly.value]
  // nothing can be moved while looking back
  return { color: undefined, turnColor: 'white', dests: new Map(), lastMove: m ? [m.from, m.to] : undefined, check: false }
})
const metaText = computed(() => (reviewing.value ? 'Looking back · → to return' : `You play ${me.value} · move ${moveCount.value}`))

function goTo(i) {
  viewPly.value = i >= lastPly.value ? null : Math.max(-1, i)
}
const step = (d) => goTo(displayPly.value + d)
onKeyStroke('ArrowLeft', (e) => (e.preventDefault(), step(-1)))
onKeyStroke('ArrowRight', (e) => (e.preventDefault(), step(1)))
onKeyStroke(['ArrowUp', 'Home'], (e) => (e.preventDefault(), goTo(-1)))
onKeyStroke(['ArrowDown', 'End'], (e) => (e.preventDefault(), goTo(lastPly.value)))

const movesEl = ref(null)
// keep the move you're on in view: the newest one while playing, the chosen one while looking back
watch([plies, viewPly], async () => {
  await nextTick()
  movesEl.value?.querySelector('.cur')?.scrollIntoView({ block: 'nearest' })
})

// ---- Judging your moves, as Lichess does: by how much your chance of winning dropped ----

// the engine's score for the side to move, as a 0 to 100 chance of winning (Lichess's curve, scores capped at 10 pawns)
function winPercent(score) {
  const cp = score.type === 'mate' ? (score.value > 0 ? 1000 : -1000) : Math.max(-1000, Math.min(1000, score.value))
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1)
}

// drops of 5, 10 and 15 points: inaccuracy, mistake, blunder
function judge(loss) {
  if (loss >= 15) return 'blunder'
  if (loss >= 10) return 'mistake'
  if (loss >= 5) return 'inaccuracy'
  return 'good'
}

const LABEL = { best: 'Best move', good: 'Good move', inaccuracy: 'Inaccuracy', mistake: 'Mistake', blunder: 'Blunder' }

function startPreEval() {
  if (over.value || game.turn() !== meColor.value) return
  const f = game.fen()
  pre = { fen: f, promise: analyst.evaluate(f, PRE_EVAL_MS).catch(() => null) }
}

async function assess(preFen, move) {
  const id = gameId
  const seq = moveSeq
  const ply = game.history().length - 1 // your move's place in the game
  // the position right after your move: Stockfish may reply before the judging is done
  const afterFen = game.fen()
  const mated = game.isCheckmate()
  const ended = game.isGameOver()
  const entry = pre?.fen === preFen ? pre : { fen: preFen, promise: analyst.evaluate(preFen, PRE_EVAL_MS).catch(() => null) }
  analyst.hurry(preFen) // don't wait out the whole search
  const before = await entry.promise
  if (id !== gameId || seq !== moveSeq || !before) return
  const after = ended ? null : await analyst.evaluate(afterFen, POST_EVAL_MS).catch(() => null)
  if (id !== gameId || seq !== moveSeq) return // a new game, an undo or your next move came meanwhile

  const played = move.from + move.to + (move.promotion ?? '')
  const isBest = !!before.best && played.slice(0, 4) === before.best.slice(0, 4)
  let loss = 0
  if (!mated) {
    if (!before.score || !after?.score) return
    // after your move it's their turn, so their chance flips into yours
    loss = Math.max(0, winPercent(before.score) - (100 - winPercent(after.score)))
  }
  const kind = isBest || mated ? 'best' : judge(loss)
  let bestSan = null
  if (before.best && !isBest) {
    try {
      bestSan = new Chess(preFen).move({ from: before.best.slice(0, 2), to: before.best.slice(2, 4), promotion: before.best[4] ?? 'q' }).san
    } catch {
      bestSan = null
    }
  }
  feedback.value = { san: move.san, kind, loss: Math.round(loss), bestSan, bestUci: isBest ? null : before.best, ply }
  if (kind !== 'good') tally.value[kind]++
}

function save() {
  prefs.value.playGame = { pgn: game.pgn(), me: me.value }
}

function record() {
  if (result.value) prefs.value.playGame = null // the game is over: nothing to resume
}

async function engineMove() {
  if (over.value || game.turn() === meColor.value) return
  const id = gameId
  thinking.value = true
  tick()
  try {
    const uci = await engine.bestMove(game.fen(), THINK_MS, levelOf(prefs.value.playElo))
    if (id !== gameId || !uci) return
    game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] ?? 'q' })
  } catch {
    failed.value = true
  } finally {
    if (id === gameId) {
      thinking.value = false
      loading.value = false
      tick()
      save()
      if (over.value) record()
      else startPreEval()
    }
  }
}

// your move, from the board (or a premove that has just become legal); a pawn that reaches the end becomes a queen
function onMove(from, to) {
  const preFen = game.fen()
  let move
  try {
    move = game.move({ from, to, promotion: 'q' })
  } catch {
    tick()
    return
  }
  feedback.value = null
  moveSeq++
  tick()
  save()
  assess(preFen, move)
  if (over.value) record()
  else engineMove()
}

// Takes back your last move, and Stockfish's reply to it (or its search, if it's still thinking).
const canUndo = computed(() => {
  version.value
  return !over.value && !loading.value && game.history().length > 0 && !(game.history().length === 1 && meColor.value === 'b')
})

function undo() {
  if (!canUndo.value) return
  gameId++ // the answer to the move being taken back, and its judgement, are dropped
  if (thinking.value) {
    engine.newGame()
    thinking.value = false
  }
  board.value?.cancelPremove()
  viewPly.value = null
  // back to a position where it's your move
  game.undo()
  if (game.turn() !== meColor.value) game.undo()
  feedback.value = null
  tick()
  save()
  startPreEval()
}

function pickSide() {
  const pick = prefs.value.playColor
  return pick === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : pick
}

function newGame() {
  gameId++
  engine.newGame()
  analyst.newGame()
  board.value?.cancelPremove()
  viewPly.value = null
  game.reset()
  resigned.value = false
  thinking.value = false
  feedback.value = null
  tally.value = { best: 0, inaccuracy: 0, mistake: 0, blunder: 0 }
  me.value = pickSide()
  tick()
  save()
  startPreEval()
  engineMove()
}

function resign() {
  if (over.value) return
  resigned.value = true
  tick()
  record()
}

onMounted(async () => {
  const saved = prefs.value.playGame
  if (saved?.pgn !== undefined) {
    try {
      game.loadPgn(saved.pgn)
      me.value = saved.me
    } catch {
      game.reset()
    }
  } else {
    me.value = pickSide()
  }
  tick()
  try {
    await Promise.all([engine.start(), analyst.start()])
    loading.value = false
  } catch {
    failed.value = true
  }
  tick()
  startPreEval()
  engineMove()
})
onBeforeUnmount(() => {
  engine.stop()
  analyst.stop()
})
</script>

<template>
  <PracticeLayout :fill-min="96">
    <template #header><slot name="header" /></template>

    <template #board>
      <ChessBoard ref="board" :fen="shownFen" :orientation="me" :coordinates="true" :play="boardPlay" :arrows="arrows" @move="onMove" />
    </template>

    <div class="status" :class="result?.outcome" aria-live="polite">
      <span class="dot" :class="{ busy: thinking || loading }" />
      <span>{{ status }}</span>
      <span class="meta">{{ metaText }}</span>
    </div>

    <div v-if="feedback" class="fb" :class="feedback.kind" aria-live="polite">
      <span class="tag">{{ LABEL[feedback.kind] }}</span>
      <span class="san">{{ feedback.san }}</span>
      <span v-if="feedback.bestSan" class="alt">Best was <b>{{ feedback.bestSan }}</b> <i v-if="feedback.loss">(−{{ feedback.loss }}%)</i></span>
    </div>

    <template #fill>
      <p v-if="tally.best || tally.inaccuracy || tally.mistake || tally.blunder" class="tally">
        This game: {{ tally.best }} best · {{ tally.inaccuracy }} inaccuracies · {{ tally.mistake }} mistakes · {{ tally.blunder }} blunders
      </p>
      <div ref="movesEl" class="moves" aria-label="Moves">
        <p v-if="!rows.length" class="empty">No moves yet</p>
        <div v-for="r in rows" :key="r.n" class="mv-row">
          <span class="num">{{ r.n }}</span>
          <button class="mv" :class="{ cur: displayPly === (r.n - 1) * 2 }" @click="goTo((r.n - 1) * 2)">{{ r.w }}</button>
          <button v-if="r.b" class="mv" :class="{ cur: displayPly === (r.n - 1) * 2 + 1 }" @click="goTo((r.n - 1) * 2 + 1)">{{ r.b }}</button>
          <span v-else />
        </div>
      </div>
    </template>

    <template #actions>
      <button v-if="!over" class="btn" :disabled="!canUndo" title="Take back your last move" @click="undo"><Undo2 :size="16" /> Undo</button>
      <!-- one button: Resign while a game is going, New game before it starts and once it's over -->
      <button v-if="started && !over" class="btn primary" :disabled="loading || failed" @click="resign"><Flag :size="16" /> Resign</button>
      <button v-else class="btn primary" @click="newGame"><Swords :size="16" /> New game</button>
    </template>
  </PracticeLayout>
</template>

<style scoped>
.status {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-weight: 650;
}
.status.win {
  color: var(--accent);
}
.meta {
  margin-left: auto;
  font-weight: 500;
  font-size: 0.85rem;
  color: var(--text-dim);
  text-transform: none;
}
.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent);
}
.dot.busy {
  animation: pulse 0.9s ease-in-out infinite;
}
@keyframes pulse {
  50% {
    opacity: 0.25;
  }
}
/* how your last move was */
.fb {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 6px 8px;
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  background: var(--surface-1);
  font-size: 0.9rem;
}
.tag {
  padding: 1px 8px;
  border-radius: 99px;
  font-size: 0.74rem;
  font-weight: 750;
  background: var(--surface-3);
}
.san {
  font-weight: 750;
}
.alt {
  flex-basis: 100%;
  color: var(--text-dim);
  font-size: 0.82rem;
}
.alt b {
  color: var(--text);
}
.alt i {
  font-style: normal;
}
.fb.best .tag {
  background: #4bbf73;
  color: #0b2a15;
}
.fb.good .tag {
  background: #7fb069;
  color: #10240a;
}
.fb.inaccuracy .tag {
  background: #e6c34c;
  color: #3a2d00;
}
.fb.mistake .tag {
  background: #e8924a;
  color: #3a1d00;
}
.fb.blunder .tag {
  background: #e5594f;
  color: #3a0a07;
}
/* the move list, as on Lichess: number, White's move, Black's move */
.moves {
  flex: 1 1 0;
  min-height: 0;
  margin-top: 12px;
  padding: 6px;
  overflow-y: auto;
  border-radius: 14px;
  background: var(--surface-1);
  font-variant-numeric: tabular-nums;
  scrollbar-width: thin;
}
.empty {
  margin: 0;
  padding: 18px 12px;
  color: var(--text-dim);
  font-size: 0.88rem;
  text-align: center;
}
.mv-row {
  display: grid;
  grid-template-columns: 2.4rem 1fr 1fr;
  align-items: center;
  gap: 4px;
  padding: 2px 4px;
  border-radius: 10px;
}
.mv-row:nth-child(odd) {
  background: rgb(255 255 255 / 0.035);
}
.num {
  color: var(--text-dim);
  font-size: 0.82rem;
  font-weight: 600;
  text-align: center;
}
.mv {
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 0.95rem;
  font-weight: 650;
  text-align: left;
  cursor: pointer;
  transition: background 0.12s;
}
.mv:hover:not(.cur) {
  background: var(--surface-3);
}
.mv.cur {
  background: var(--accent);
  color: var(--accent-ink);
}
.tally {
  margin: 0 4px;
  font-size: 0.78rem;
  color: var(--text-dim);
}

</style>
