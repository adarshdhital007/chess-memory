# Browser automation scripts

Small scripts that drive a **real browser** the way a person would: click squares, press keys, read the screen.
They were written while building the Play tab, and they are kept here to run again and to learn from.

```bash
node scripts/browser-tests/play.test.mjs              # the Play tab, end to end (builds the app first)
node scripts/browser-tests/play.test.mjs --no-build   # same, reusing the last build
node scripts/browser-tests/focus-outline.test.mjs     # the smallest one: start here
node scripts/browser-tests/elo-calibration.mjs --a elo=1900,ms=200 --b elo=1320,ms=200 --games 6
```

Needs Node 22 and a Chromium browser (Brave or Chrome; set `BROWSER_PATH=/path/to/browser` for another).
Each script opens its own window with an empty, throwaway profile, so nothing of yours is touched.

## How it works

Chromium can be started with `--remote-debugging-port`. It then answers **DevTools Protocol** commands sent as
JSON over a WebSocket: "navigate here", "run this JavaScript", "click at x, y", "press this key", "take a
screenshot". Everything below is that, wrapped in small helpers.

| File | What it does |
| --- | --- |
| `lib/browser.mjs` | `startApp()` builds the app, serves it with `vite preview` and opens the browser. `launchBrowser()` only opens a browser. |
| `lib/cdp.mjs` | `connect()` returns the helpers: `ev` (run JS in the page), `tap` and `move` (real mouse clicks on board squares), `key`, `waitUntil`, `freshStart`, `setPrefs`, `screenshot`. |
| `lib/check.mjs` | `check(name, ok)` prints PASS or FAIL; `done()` sets the exit code. |
| `play.test.mjs` | Premoves, the move judging (best, inaccuracy, mistake, blunder), the move list, looking back with the arrow keys, undo, and the Resign / New game button. |
| `coordinates.test.mjs` | Checks the Coordinates games list (seeded games, newest first, best marked). `--full` also plays a real 30 s game and checks it is saved. |
| `focus-outline.test.mjs` | Presses Tab and checks that no focus ring is drawn. |
| `elo-calibration.mjs` | Plays two Stockfish settings against each other and turns the score into an Elo difference. |

## Things worth knowing

- **Real clicks, not shortcuts.** `tap('e2')` sends a mouse press and release at the square's pixel position, so the
  board's own drag and click code runs, as it does for a person. Calling `element.click()` would skip that.
- **Settings are in `localStorage`.** `setPrefs({ playElo: 1350 })` edits the app's saved settings, then a reload applies them.
  `freshStart()` also clears the service worker and cache, so an old build never answers instead of the new one.
- **Wait for what you need, not for a fixed time.** `waitUntil("...Your move...")` polls the page. Fixed `sleep()`s are
  only used where nothing on the page shows when Stockfish is done.
- **Stockfish is not deterministic**, so the tests pick situations where the answer does not depend on its reply
  (for example 1.f3 e5 2.g4 is a blunder whatever Black plays next).
- **Try it by hand.** Start a browser with `--remote-debugging-port=9790`, then open `http://localhost:9790/json` to see the
  pages it offers. Each has a `webSocketDebuggerUrl` that `connect()` uses.
