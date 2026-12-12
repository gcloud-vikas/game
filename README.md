# Game Box

An offline, ad-free Android app with many games in one place. It saves nothing: no levels, accounts or leaderboards, and every launch starts fresh.

## Get the APK
Every push to `main` builds a new APK with GitHub Actions. To install it, open the latest release (**Releases → latest → GameBox.apk**) on your phone and download the APK.

## Games (batch 1)
- **Board:** XO, Chess, Ludo, Nines, 16 Soldiers, Pallanguzhi, Chowka Bhara
- **Cards:** Solitaire, Spider, Color Clash (Uno-style)
- **Puzzle:** Mahjong, 2048, Sudoku, Minesweeper, Shikaku, Cryptogram, Water Sort, Nut Sort, Block Master, Candy Match
- **Arcade:** Bubble Blast

Board and card games support vs Bot and pass-and-play on one phone.

## Layout
- `www/js/core.js`: menu, screens and helpers
- `www/js/games/*.js`: one file per game, each calling `App.register({...})`
- The `android/` project is generated in CI by Capacitor and isn't committed

Graphics and sounds are drawn in code, so the APK stays small.
