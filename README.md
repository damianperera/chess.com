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

## Development
Requires Node.js 22.12.0 or newer.

```sh
cd client/desktop
npm ci
npm start       # launch the app
npm run build   # package for the current platform
```
