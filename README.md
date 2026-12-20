# Chess Memory

Memorize a chess position against the clock, then rebuild it from memory.

```bash
npm install
npm run dev          # start the app
npm test             # unit tests (comparison, generation, FEN)
npm run check:games  # validate the built-in game lines
```

## How it works

- **Modes**: levels 1 to 6 (more pieces each level; 4 to 6 use positions from real games), **Daily** (same position all day), **Custom** (set up a board or paste a FEN). All modes are always open.
- **Study time**: the timer pill next to the mode name. Saved per mode.
- **Rebuild**: drag pieces from the palette, or tap a palette piece and then tap squares. The eraser or a right-click removes pieces.
- **Result**: green = correct, red = wrong piece, blue = missing (shown faded), striped = extra piece. Accuracy = correct ÷ (pieces in the original + extra pieces).

Keyboard: `Space` reveals the position and ends the study phase early, `⌘/Ctrl + Enter` checks your board, `O` switches between your board and the original.

Everything runs in the browser. Only your mode and study times are saved, in localStorage.

## Stack

Vue 3 + Vite, [Chessground](https://github.com/lichess-org/chessground) (Lichess board and cburnett pieces, GPL-3.0), chess.js (replays the built-in game lines), @vueuse/core, Lucide icons.

## Layout

```
src/
  App.vue                 mode + study time, round lifecycle
  components/
    PracticeLayout.vue    single-screen layout (board fills the free space)
    TrainingSession.vue   ready → study → recall → result
    BoardEditor.vue       free placement on the board (Chessground + palette)
    ChessBoard.vue        Chessground wrapper
    ResultSummary.vue     score, counts, differences
    CustomSetup.vue, ModePicker.vue, StudyTimePicker.vue, PiecePalette.vue, PieceIcon.vue
  lib/                    compare, positions, daily, fen, rng, date
  data/                   levels, opening and game move lists
```
