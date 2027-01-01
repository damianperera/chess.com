# Chess.com Desktop App (CE)
[![release](https://github.com/damianperera/chess.com/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/damianperera/chess.com/actions/workflows/build.yml)

![screenshot](assets/screenshot.jpg)

## Installation
### macOS
1. Download the correct file for your platform
 - **Intel**: [Chess.com-macOS-x64.tar.gz](https://github.com/damianperera/chess.com/releases/latest/download/Chess.com-macOS-x64.tar.gz)
 - **Apple Silicon**: [Chess.com-macOS-arm64.tar.gz](https://github.com/damianperera/chess.com/releases/latest/download/Chess.com-macOS-arm64.tar.gz)
2. Extract it
3. Rename the extracted file to `Chess.com`
4. Drag and drop the file to your `Applications` directory
5. Open the `Terminal` app and execute the following:
  ```sh
  $ xattr -cr /Applications/Chess.com.app
  ```
### Windows
1. Download the correct file for your platform
 - 32 bit (x32): `Unsupported`
 - 64 bit (x64): [Chess.com-Windows-x64.tar.gz](https://github.com/damianperera/chess.com/releases/latest/download/Chess.com-Windows-x64.tar.gz)
2. Open the `Chess.com.exe` file within the extracted folder

## Stockfish engine analysis
The app bundles [Stockfish 19 Lite WASM](https://github.com/nmrugg/stockfish.js) for offline local analysis.

- A compact **Stockfish panel** is always shown in the bottom-left corner of the main window; press **`~`** (backtick/tilde) to hide or show it. It displays the evaluation, search depth, best move, PV, and a green best-move arrow drawn directly on the chess.com board — no extra window or shortcut needed.
- **Opening selector**: choose from 50+ ECO openings to analyze that opening's position, or leave it on **Auto-detect (live board)** to show the opening recognized from the current game's moves. **Resume live board** returns to following the game.
- **Customization** (⚙ button in the panel, saved between runs): search depth, arrow color/width/opacity, panel corner and width, text scale, and toggles for auto-analysis, the arrow, eval, and PV.
- Press `Cmd/Ctrl+Shift+B` (or **View → Chess.com Analysis Board**) to jump to a board if you're on the homepage.
- Toggle **View → Auto-analyze Best Move** and **View → Show Best-Move Arrow** from the menu as well.
- **View → Engine Analysis Window (Stockfish)** opens an optional detailed panel (eval bar, PV, FEN input, local board); `Cmd/Ctrl+Shift+F` (**Analyze FEN from Clipboard**) opens it with a copied FEN.

Castling rights and en-passant targets are inferred from the visible pieces (chess.com does not expose them in the DOM), so those edge cases may be inaccurate during analysis.

The bundled Stockfish engine is licensed under GPL-3.0; see `client/desktop/licenses/STOCKFISH-GPL-3.0.txt`.

## Development
Requires Node.js 22.12.0 or newer.

```sh
cd client/desktop
npm ci
npm start              # launch the app
npm run build          # package for the current platform
npm run build:analysis # regenerate analysis/vendor/chess.js after upgrading chess.js
```
