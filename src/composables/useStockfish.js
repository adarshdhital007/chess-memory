// Stockfish 19 (lite, single-threaded WebAssembly) in a worker, from public/stockfish/, so it works offline.
const ENGINE_URL = '/stockfish/stockfish-19-lite-single.js'

export function useStockfish() {
  let worker = null
  let readyPromise = null
  let onBest = null
  let outstanding = 0 // searches started and not yet answered: a stopped search still answers, late
  let score = null // the engine's last evaluation of the position it's searching: { type: 'cp' | 'mate', value }

  function start() {
    if (readyPromise) return readyPromise
    readyPromise = new Promise((resolve, reject) => {
      worker = new Worker(ENGINE_URL)
      worker.onmessage = (e) => {
        const line = String(e.data)
        if (line === 'readyok') resolve()
        else if (line.startsWith('info') && !line.includes('bound')) {
          const m = / score (cp|mate) (-?\d+)/.exec(line)
          if (m) score = { type: m[1], value: Number(m[2]) }
        } else if (line.startsWith('bestmove')) {
          // the answer of a search that was stopped comes after the next one was started: it isn't the next one's
          outstanding = Math.max(0, outstanding - 1)
          if (outstanding > 0) return
          const done = onBest
          onBest = null
          const uci = line.split(' ')[1]
          done?.(uci && uci !== '(none)' ? uci : null)
        }
      }
      worker.onerror = (e) => reject(e)
      for (const c of ['uci', 'setoption name Skill Level value 20', 'setoption name Hash value 32', 'isready']) worker.postMessage(c)
    })
    return readyPromise
  }

  // the best move in UCI (e2e4, e7e8q) for this position, after thinking for ms.
  // level: from lib/strength.js. 'max' is full strength, a number limits it to about that Elo
  async function bestMove(fen, ms = 1500, level = { id: 'max' }) {
    await start()
    return new Promise((resolve) => {
      onBest = resolve
      if (level.id === 'max') worker.postMessage('setoption name UCI_LimitStrength value false')
      else {
        worker.postMessage('setoption name UCI_LimitStrength value true')
        worker.postMessage(`setoption name UCI_Elo value ${level.id}`)
      }
      worker.postMessage(`position fen ${fen}`)
      outstanding++
      worker.postMessage(`go movetime ${ms}`)
    })
  }

  // full-strength analysis: { best, score } for the side to move. Searches run one after another.
  let chain = Promise.resolve()
  let running = null // the position being searched now
  const queued = new Set() // positions waiting for their turn
  const hurried = new Set() // those of them whose answer is wanted now
  function evaluate(fen, ms = 700) {
    const run = async () => {
      await start()
      queued.delete(fen)
      return new Promise((resolve) => {
        score = null
        running = fen
        onBest = (best) => {
          running = null
          resolve({ best, score })
        }
        worker.postMessage('setoption name UCI_LimitStrength value false')
        worker.postMessage(`position fen ${fen}`)
        outstanding++
        worker.postMessage(`go movetime ${hurried.delete(fen) ? 120 : ms}`)
      })
    }
    queued.add(fen)
    const p = chain.then(run, run)
    chain = p.catch(() => {})
    return p
  }

  // wants the answer for this position now: ends its search early, or shortens it if it hasn't begun.
  // It never cuts short a search of some other position.
  function hurry(fen) {
    if (running === fen) worker?.postMessage('stop')
    else if (queued.has(fen)) hurried.add(fen)
  }

  function newGame() {
    worker?.postMessage('stop')
    // whoever is waiting for the stopped search gets "no answer" at once, so nothing stays stuck behind it
    const waiting = onBest
    onBest = null
    waiting?.(null)
    running = null
    queued.clear()
    hurried.clear()
    worker?.postMessage('ucinewgame')
  }

  function stop() {
    worker?.terminate()
    worker = null
    readyPromise = null
    onBest = null
  }

  return { start, bestMove, evaluate, hurry, newGame, stop }
}
