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

- Press `Cmd/Ctrl+Shift+B` (or **View → Chess.com Analysis Board**) to jump to a chess.com board, then `Cmd/Ctrl+Shift+A` (or **View → Engine Analysis (Stockfish)**) to open the analysis window.
- The board reader follows the chess.com board automatically: piece placement, side to move, and board orientation are read from the rendered board, and a green arrow for Stockfish's best move is drawn directly over the chess.com board.
- `Cmd/Ctrl+Shift+F` (**View → Analyze FEN from Clipboard**) opens the analysis window with a FEN copied from your clipboard.
- In the analysis window you can also edit the FEN, play moves on the local board, and toggle **Follow chess.com board**, **Auto-analyze**, and **Arrow on chess.com**.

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
