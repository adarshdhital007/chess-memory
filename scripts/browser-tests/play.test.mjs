// End-to-end check of the Play tab, in a real browser: premoves, the move judging, the move list,
// looking back through the game, undo, and the Resign / New game button.
//
//   node scripts/browser-tests/play.test.mjs          (builds the app first)
//   node scripts/browser-tests/play.test.mjs --no-build
//
// Needs a Chromium browser (Brave or Chrome). It opens its own window with an empty profile.
import { startApp } from './lib/browser.mjs'
import { connect } from './lib/cdp.mjs'
import { check, done } from './lib/check.mjs'

const app = await startApp({ build: !process.argv.includes('--no-build') })
const page = await connect(app.debugPort)
const wait = page.sleep

const savedPgn = async () => ((await page.prefs()).playGame?.pgn ?? '').split('\n').pop()
// the move list as plain text: "1 e4 e5 2 Nf3 Nc6"
const moveList = () => page.ev(`[...document.querySelectorAll('.moves .num, .moves .s')].map(e => e.innerText.trim()).filter(Boolean).join(' ')`)
const ready = () => page.waitUntil(`document.querySelector('.status')?.innerText.includes('Your move')`)
const buttons = () => page.ev(`[...document.querySelectorAll('.actions .btn:not(.menu-btn)')].map(b => b.getAttribute('aria-label')).join(' | ')`)

try {
  // ---------- a game as White, premove ----------
  await page.freshStart(app.url + '/chess', { mode: 'play', playColor: 'white', playElo: 1350, playGame: null })
  await ready()
  check('the buttons before a game', (await buttons()) === 'Undo | New game', await buttons())

  await page.move('e2', 'e4')
  await wait(200)
  await page.move('g1', 'f3') // Stockfish is thinking, so this is a premove
  const premoveShown = await page.ev(`document.querySelectorAll('square.current-premove').length`)
  check('a premove shows while Stockfish thinks', premoveShown > 0, `${premoveShown} squares`)
  await wait(3500)
  check('the premove is played when Stockfish answers', /2\. Nf3/.test(await savedPgn()), await savedPgn())
  check('the button is Resign once the game started', (await buttons()) === 'Undo | Resign', await buttons())
  check('the move list shows both sides', /^1 e4 \S+ 2 Nf3/.test(await moveList()), await moveList())

  // ---------- looking back ----------
  const live = await page.text('.mv.cur')
  await page.key('ArrowLeft')
  check('← steps back one move', (await page.text('.mv.cur')) !== live)
  const before = await moveList()
  await page.move('a2', 'a4') // not allowed while looking back
  await wait(300)
  check('no move can be made while looking back', (await moveList()) === before)
  await page.key('ArrowUp')
  check('↑ goes to the start', (await page.text('.mv.cur')) === null)
  await page.ev(`[...document.querySelectorAll('.mv')].find(b => b.querySelector('.s')?.innerText === 'e4').click()`)
  await wait(300)
  check('clicking a move shows it', (await page.text('.mv.cur .s')) === 'e4')
  await page.key('ArrowDown')
  check('↓ returns to the live game', (await page.text('.mv.cur')) === live)

  // ---------- undo ----------
  await wait(2500) // let Stockfish finish its reply
  const movesBefore = (await moveList()).split(' ').length
  await page.ev(`document.querySelector('.actions [aria-label=\"Undo\"]').click()`)
  await wait(500)
  check('Undo takes moves back', (await moveList()).split(' ').length < movesBefore, await moveList())

  // ---------- resign ----------
  await page.ev(`document.querySelector('.actions [aria-label=\"Resign\"]').click()`)
  await wait(200)
  check('the first tap only asks', !/You resigned/.test(await page.text('.status')) && /Resign\?/.test(await page.text('.actions .btn.danger')), await page.text('.actions .btn.danger'))
  await page.ev(`document.querySelector('.actions [aria-label=\"Confirm resign\"]').click()`)
  await wait(400)
  check('resigning ends the game', /You resigned/.test(await page.text('.status')), await page.text('.status'))
  check('the button is New game again', /New game/.test(await buttons()), await buttons())

  // ---------- the move judging: 1.f3 e5 2.g4?? is a blunder whatever Stockfish plays next ----------
  await page.setPrefs({ playGame: { pgn: '1. f3 e5', me: 'white' } })
  await page.goto(app.url + '/chess?v=' + Date.now())
  await ready()
  await page.move('g2', 'g4')
  await wait(3500)
  const fb = await page.text('.fb')
  check('2.g4 is called a blunder', /Blunder/.test(fb ?? ''), fb)

  // ---------- the best-move arrow belongs to the position after your move ----------
  const arrowCount = () => page.ev(`document.querySelectorAll('svg.cg-shapes line').length`)
  await wait(3500) // Stockfish has replied to 2.g4
  check('no arrow once the position has moved on', (await arrowCount()) === 0, `${await arrowCount()} arrows`)
  check('but the verdict stays', /Blunder/.test((await page.text('.fb')) ?? ''))
  await page.ev(`[...document.querySelectorAll('.mv')].find(b => b.innerText === 'g4').click()`)
  await wait(400)
  check('looking back at your move shows the arrow again', (await arrowCount()) > 0, `${await arrowCount()} arrows`)
  await page.key('ArrowRight')
  check('and stepping on takes it away', (await arrowCount()) === 0)

  // ---------- fast moves: a judgement only counts for its own move ----------
  await page.setPrefs({ playGame: { pgn: '1. e4 e5', me: 'white' } })
  await page.goto(app.url + '/chess?v=' + Date.now())
  await ready()
  await page.move('d1', 'h5')
  await wait(150)
  await page.move('b1', 'c3') // a premove, played the moment Stockfish answers
  await wait(6500)
  const fast = await page.text('.fb')
  check('the verdict is for the last move, not an earlier one', /Nc3/.test(fast ?? ''), fast)

  // ---------- New game while Stockfish is thinking ----------
  await page.setPrefs({ playColor: 'black', playGame: null })
  await page.goto(app.url + '/chess?v=' + Date.now())
  await page.waitUntil(`!!document.querySelector('.actions [aria-label="New game"]')`) // before Stockfish has moved
  await page.ev(`document.querySelector('.actions [aria-label=\"New game\"]').click()`)
  await wait(4000)
  const status = await page.text('.status')
  check('a new game right then still plays on', !/couldn.t start/.test(status) && (await moveList()).length > 0, `${status} / ${await moveList()}`)

  // ---------- no focus outlines ----------
  await page.key('Tab')
  const outline = await page.ev(`getComputedStyle(document.activeElement).outlineStyle`)
  check('a focused element has no outline', outline === 'none', outline)
} finally {
  page.close()
  app.stop()
}
done()
