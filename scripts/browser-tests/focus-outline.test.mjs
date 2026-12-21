// A tiny, one-idea test, to read first: Tab to a button and check the browser draws no focus ring.
//
//   node scripts/browser-tests/focus-outline.test.mjs
import { startApp } from './lib/browser.mjs'
import { connect } from './lib/cdp.mjs'
import { check, done } from './lib/check.mjs'

const app = await startApp()
const page = await connect(app.debugPort)
try {
  await page.freshStart(app.url, { mode: '1' })
  for (let i = 0; i < 3; i++) await page.key('Tab')
  const info = await page.ev(`(() => { const a = document.activeElement; return { tag: a.tagName, outline: getComputedStyle(a).outlineStyle } })()`)
  check('the focused element is a control', ['BUTTON', 'INPUT'].includes(info.tag), info.tag)
  check('and it has no outline', info.outline === 'none', info.outline)
} finally {
  page.close()
  app.stop()
}
done()
