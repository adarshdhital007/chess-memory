# Chess Memory

Memorize a chess position against the clock, then rebuild it from memory. Also drills board coordinates. Works offline and installs on an iPhone as an app.

```bash
npm install
npm run dev          # start the app
npm run build        # production build in dist/, includes the service worker
npm run assets       # regenerate icons and splash screens in public/
npm test             # unit tests (comparison, generation, FEN)
npm run check:games  # validate the built-in game lines
npm run test:browser # drives Play (only at /chess) in a real browser (see scripts/browser-tests/README.md)
```

## How it works

- **Memory**: levels 1 to 6, picked by their stacks (more pieces each level; 4 to 6 use positions from real games), **Your own** (set up a board or paste a FEN). All modes are always open.
- **Rebuild**: tap a palette piece, then tap squares to place it (tap again to remove), or drag pieces onto the board. Right-click removes a piece. **Redo** restarts the same position, **Clear** empties the board.
- **Result**: every mistake is a coral square: a wrong piece, a pale one that was forgotten, or stripes for one too many. The rest of the board stays as it is. Accuracy = correct / (pieces in the original + extra pieces).
- **Coordinates**: find the named square in 30 seconds as white, black or random. Best scores are kept per side.

Keyboard: `Space` reveals and ends the study phase early, `Cmd/Ctrl + Enter` checks your board, `O` flips between your board and the original, `Esc` stops a coordinate run.

On phones the settings (mode, level, study time, side) live in a bottom sheet, and the level can also be picked under the board. Drag it down to close it.

Everything runs in the browser. Preferences and best scores are saved in localStorage.

## Install on iPhone

Safari only installs offline apps from an HTTPS address (or localhost), so deploy `dist/` somewhere first, for example Vercel or Netlify Drop.

1. Open the HTTPS address in **Safari**, not Chrome.
2. Tap Share, then **Add to Home Screen**, then Add.
3. Open the app once while online so it can cache itself.
4. After that it opens and runs with no connection at all.

The service worker (`scripts/generate-sw.mjs`) precaches every built file and is regenerated on each build. A new deploy is picked up the next time the app opens online, and shows after one more launch.

## Stack

Vue 3 + Vite, [Chessground](https://github.com/lichess-org/chessground) (Lichess board and cburnett pieces, GPL-3.0), chess.js (replays the built-in game lines), @vueuse/core, Lucide icons. The board is drawn in CSS. Archivo and Martian Mono (SIL OFL 1.1) are in `src/assets/fonts/`, so they work offline too.

## Layout

```
src/
  App.vue                 mode, study time, round lifecycle
  components/
    PracticeLayout.vue    single-screen layout, phone bottom sheet
    TrainingSession.vue   ready, study, recall, result
    CoordinateTrainer.vue find-the-square drill
    BoardEditor.vue       free placement on the board
    ChessBoard.vue        Chessground wrapper
    PiecePalette.vue      pieces plus Redo and Clear
    ResultSummary.vue, DiffList.vue
    AppHeader.vue         tabs, and the settings of the mode
    MemorySettings.vue    LevelTitle, LevelBars, StudyTimePicker
    PieceIcon.vue, PieceTiles.vue  pieces on small squares of the board
    SideToggle.vue, CustomSetup.vue
  lib/                    compare, positions, fen, rng, squares
  data/                   levels, opening and game move lists
scripts/                  generate-sw, generate-pwa-assets, check-games
```
