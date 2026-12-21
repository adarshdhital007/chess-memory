// The Coordinates tab keeps every finished game. This checks the list with games seeded into localStorage, and
// (with --full) plays one real 30-second game and checks that it was saved.
//
//   node scripts/browser-tests/coordinates.test.mjs
//   node scripts/browser-tests/coordinates.test.mjs --full     (takes about 40 seconds)
import { startApp } from './lib/browser.mjs'
import { connect } from './lib/cdp.mjs'
import { check, done } from './lib/check.mjs'

const app = await startApp({ build: !process.argv.includes('--no-build') })
const page = await connect(app.debugPort)
const wait = page.sleep

const now = Date.now()
const seeded = [
  { t: now - 3600_000, side: 'white', score: 18, misses: 2, acc: 90 },
  { t: now - 7200_000, side: 'black', score: 25, misses: 1, acc: 96 },
  { t: now - 86400_000, side: 'white', score: 24, misses: 3, acc: 89 },
  { t: now - 90000_000, side: 'white', score: 12, misses: 5, acc: 71 },
]

try {
  await page.freshStart(app.url, { mode: 'coords', coordsColor: 'white', coordsGames: seeded })
  const rows = await page.ev(`[...document.querySelectorAll('.game')].map(r => r.innerText.replace(/\\s+/g, ' ').trim())`)
  check('every kept game is listed', rows.length === 4, `${rows.length} rows`)
  check('newest first', /^18 White/.test(rows[0] ?? ''), rows[0])
  check('the count shows', /4/.test(await page.text('.games-head')), await page.text('.games-head'))
  const tops = await page.ev(`[...document.querySelectorAll('.g-score.top')].map(e => e.innerText).join(',')`)
  check("each side's best game is marked", tops === '25,24', tops)

  if (process.argv.includes('--full')) {
    await page.clickText('.btn', 'Start')
    const t0 = Date.now()
    let tapped = 0
    while (Date.now() - t0 < 33000) {
      const target = await page.ev(`document.querySelector('.t-now')?.innerText ?? null`)
      if (target) {
        await page.tap(target) // the board shows the square asked for; a real click on it
        tapped++
      } else await wait(300)
    }
    const games = (await page.prefs()).coordsGames
    check('the game just played is saved', games.length === 5, `${games.length} games`)
    check('with its score and side', games[0]?.score > 0 && games[0]?.side === 'white', JSON.stringify(games[0]))
    check('and shown at the top of the list', (await page.ev(`document.querySelectorAll('.game').length`)) === 5, `tapped ${tapped} squares`)
  }
} finally {
  page.close()
  app.stop()
}
done()
