// Plays two Stockfish settings against each other, to see how far apart they really are.
// Useful for answering "is a level near its label?" with games instead of a guess.
//
//   node scripts/browser-tests/elo-calibration.mjs --a elo=1900,ms=200 --b elo=1320,ms=200 --games 6
//
// --a / --b: elo=N limits the strength (1320 to 3190); no elo means full strength. ms=N is thinking time per move.
// Few games and short moves make a rough answer: with 6 games, the true gap can be a few hundred points off.
//
// How it works: this script serves the project folder, opens a small page in a real browser, and the page
// runs the games with two Stockfish workers and chess.js. Node only starts it and reads the result.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { ROOT, launchBrowser } from './lib/browser.mjs'
import { connect } from './lib/cdp.mjs'

// ---- arguments: --a elo=1900,ms=200 ----
function readSetting(name, fallback) {
  const i = process.argv.indexOf(`--${name}`)
  if (i === -1) return fallback
  return Object.fromEntries(process.argv[i + 1].split(',').map((kv) => kv.split('=')).map(([k, v]) => [k, Number(v)]))
}
const arg = (name, fallback) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : fallback)
const A = { ms: 200, ...readSetting('a', { elo: 1900 }) }
const B = { ms: 200, ...readSetting('b', { elo: 1320 }) }
const GAMES = Number(arg('games', 6))

// ---- the page that plays the games ----
const PAGE = `<!doctype html><meta charset=utf-8><body>calibration<script type=module>
import { Chess } from '/node_modules/chess.js/dist/esm/chess.js'

function engine() {
  const worker = new Worker('/public/stockfish/stockfish-19-lite-single.js')
  let resolve = null
  worker.onmessage = (e) => {
    const line = String(e.data)
    if (line === 'readyok') resolve?.()
    if (line.startsWith('bestmove')) { const r = resolve; resolve = null; r(line.split(' ')[1]) }
  }
  const send = (m) => worker.postMessage(m)
  const next = () => new Promise((r) => (resolve = r))
  return {
    worker,
    async ready() { const p = next(); send('uci'); send('isready'); await p },
    async move(fen, cfg) {
      const p = next()
      if (cfg.elo) { send('setoption name UCI_LimitStrength value true'); send('setoption name UCI_Elo value ' + cfg.elo) }
      else send('setoption name UCI_LimitStrength value false')
      send('position fen ' + fen)
      send('go movetime ' + cfg.ms)
      return p
    },
  }
}

window.play = async (a, b, games) => {
  const ea = engine(), eb = engine()
  await ea.ready(); await eb.ready()
  let score = 0
  const results = []
  for (let g = 0; g < games; g++) {
    const aIsWhite = g % 2 === 0 // swap colours every game
    const chess = new Chess()
    while (!chess.isGameOver() && chess.history().length < 300) {
      const aToMove = (chess.turn() === 'w') === aIsWhite
      const uci = aToMove ? await ea.move(chess.fen(), a) : await eb.move(chess.fen(), b)
      try { chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] ?? 'q' }) } catch { break }
    }
    let r = 0.5 // a draw, or a game cut off at 300 half-moves
    if (chess.isCheckmate()) r = ((chess.turn() === 'w') === aIsWhite) ? 0 : 1 // the side to move was mated
    score += r
    results.push(r)
  }
  ea.worker.terminate(); eb.worker.terminate()
  return { score, results }
}
</script>`

// ---- a tiny static server for the project folder ----
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.html': 'text/html', '.json': 'application/json' }
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname
  if (path === '/calibration.html') return res.writeHead(200, { 'content-type': 'text/html' }).end(PAGE)
  let body
  let type = 'application/octet-stream'
  try {
    const file = join(ROOT, normalize(path))
    if (!file.startsWith(ROOT)) throw new Error('outside the project')
    body = await readFile(file)
    type = TYPES[extname(file)] ?? type
  } catch {
    return res.writeHead(404).end()
  }
  res.writeHead(200, { 'content-type': type }).end(body)
})
await new Promise((r) => server.listen(4799, r))

const browser = await launchBrowser({ url: 'http://localhost:4799/calibration.html', debugPort: 9791, width: 600, height: 400 })
const page = await connect(browser.debugPort)
try {
  console.log(`A ${JSON.stringify(A)}  vs  B ${JSON.stringify(B)}  over ${GAMES} games...`)
  const { score, results } = await page.ev(`window.play(${JSON.stringify(A)}, ${JSON.stringify(B)}, ${GAMES})`)
  const share = score / GAMES
  // the Elo formula: expected score = 1 / (1 + 10^(-diff / 400)); turn it around, keeping away from 0% and 100%
  const clamped = Math.min(0.97, Math.max(0.03, share))
  const diff = Math.round(400 * Math.log10(clamped / (1 - clamped)))
  console.log(`A scored ${score} of ${GAMES} (${results.join(' ')})`)
  console.log(`That is about ${diff >= 0 ? '+' : ''}${diff} Elo for A against B`)
} finally {
  page.close()
  browser.stop()
  server.close()
}
