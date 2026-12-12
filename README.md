# Game Box

An offline, ad-free Android app with many games in one place. It saves nothing: no levels, accounts or leaderboards, and every launch starts fresh.

## Get the APK
Every push to `main` builds a new APK with GitHub Actions. To install it, open the latest release (**Releases → latest → GameBox.apk**) on your phone and download the APK.

## Games
- **Board:** XO, Chess, Ludo, Nines (mahjong tiles), Snake & Ladder, Morris, 16 Soldiers, Pallanguzhi, Chowka Bhara
- **Cards:** Solitaire, Spider, Color Clash (Uno-style)
- **Puzzle:** Mahjong, 2048, Sudoku, Minesweeper, Shikaku, Cryptogram, Water Sort, Nut Sort, Block Master, Candy Match, Arrow Escape
- **Arcade:** Bubble Blast, Brick Breaker, Hill Racer (jeep, bike, monster truck), Mini Golf (9 holes), Snake

💡 Hints are in Solitaire, Spider, Chess, Sudoku, Minesweeper, Water/Nut Sort, Candy Match, Mahjong, Cryptogram and Arrow Escape.

## Layout
- `www/js/core.js`: menu, screens and helpers
- `www/js/games/*.js`: one file per game, each calling `App.register({...})`
- The `android/` project is generated in CI by Capacitor and isn't committed

Graphics and sounds are drawn in code, so the APK stays small.
