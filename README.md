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

- **Memory**: levels 1 to 6, each with a piece as its sign, from a pawn for the easiest to the king for the hardest (4 to 6 use positions from real games), and **Your own** (set up a board or paste a FEN). All modes are always open.
- **The table beside the board**: one row for each kind of piece with the squares it stands on, white on the left and black on the right. It stays in the same place while you look, while you rebuild, and in the result.
- **Rebuild**: tap a piece in the table, then tap squares to place it (tap again to remove), or drag pieces onto the board. Right-click removes a piece. **Redo** restarts the same position, **Clear** empties the board.
- **Result**: every mistake is a coral square: a wrong piece, an empty one for a forgotten piece, or stripes for one too many. The rest of the board stays as it is. In the table a missed square is coral, and one that you added is crossed out. Accuracy = correct / (pieces in the original + extra pieces).
- **Coordinates**: find the named square in 30 seconds as white, black or random. Best scores are kept per side.

Keyboard: `Space` reveals and ends the study phase early, `Cmd/Ctrl + Enter` checks your board, `O` flips between your board and the original, `Esc` stops a coordinate run.

The one sign for what is picked is a short green line under it: the tab, the level, the piece in hand, the board that is shown.

On phones the board goes from edge to edge. The settings (mode, level, study time, side) live in a bottom sheet, and the level can also be picked under the board. Drag the sheet down to close it.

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
    PracticeLayout.vue    one card with the board and the panel, phone bottom sheet
    TrainingSession.vue   ready, study, recall, result
    CoordinateTrainer.vue find-the-square drill
    BoardEditor.vue       free placement on the board
    ChessBoard.vue        Chessground wrapper
    PieceTable.vue        the pieces and their squares: look, rebuild and result
    PiecePalette.vue      that table to pick from, or a grid of pieces on phones
    PieceIcon.vue         one piece, with a thin line round it
    ResultSummary.vue, DiffList.vue, EditButtons.vue
    AppHeader.vue         tabs, and the settings of the mode
    MemorySettings.vue    LevelList, StudyTimePicker
    LevelGrid.vue         the levels under the board on phones
    SideToggle.vue, CustomSetup.vue
  lib/                    compare, positions, fen, rng, squares
  data/                   levels, opening and game move lists
scripts/                  generate-sw, generate-pwa-assets, check-games
```
