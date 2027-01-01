// Windows GUI builds have no attached console; stdout/stderr writes can throw EPIPE.
if (process.platform === 'win32') {
  const ignore = () => true;
  process.stdout.write = ignore;
  process.stderr.write = ignore;
}

const { app, BrowserWindow, Menu, clipboard, ipcMain, shell } = require('electron');
const path = require('path');
const { validateFen } = require('chess.js');
const { StockfishEngine } = require('./engine');
const { BoardTracker } = require('./board');

const APP_URL = 'https://www.chess.com/';
const ANALYSIS_DEPTH = 16;
const FEN_PATTERN = /[rnbqkpRNBQKP1-8]{1,8}(?:\/[rnbqkpRNBQKP1-8]{1,8}){7} [wb] [KQkq-]{1,4} [a-h1-8-] \d+ \d+/;

let win = null;
let analysisWindow = null;
let boardTracker = null;
let autoAnalyze = true;
let lastAnalyzedFen = null;
const engine = new StockfishEngine();

engine.onLine((line) => {
  if (line.startsWith('bestmove ')) {
    const uci = line.split(/\s+/)[1];
    if (boardTracker) boardTracker.setBestMove(uci);
  }
  if (analysisWindow && !analysisWindow.isDestroyed()) {
    analysisWindow.webContents.send('engine:line', line);
  }
});

async function analyzeFen(fen) {
  if (!autoAnalyze || !fen || fen === lastAnalyzedFen) return;
  lastAnalyzedFen = fen;
  if (boardTracker) boardTracker.clearArrow();
  try {
    await engine.send('ucinewgame');
    await engine.send(`position fen ${fen}`);
    await engine.send(`go depth ${ANALYSIS_DEPTH}`);
  } catch {
    lastAnalyzedFen = null;
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1024,
    height: 720,
    title: 'Chess.com',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Allow normal HTTP(S) popups (e.g. OAuth sign-in), but hand other protocols to the OS.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) return { action: 'allow' };
    shell.openExternal(url);
    return { action: 'deny' };
  });

  win.loadURL(APP_URL);

  boardTracker = new BoardTracker(win, ({ fen, flipped }) => {
    analyzeFen(fen);
    if (analysisWindow && !analysisWindow.isDestroyed()) {
      analysisWindow.webContents.send('board:update', { fen, flipped });
    }
  });
  boardTracker.start();
  win.on('closed', () => {
    boardTracker.stop();
    boardTracker = null;
  });
}

function openAnalysisWindow(fen) {
  const query = fen ? { fen } : undefined;
  if (analysisWindow && !analysisWindow.isDestroyed()) {
    if (fen) analysisWindow.loadFile(path.join(__dirname, 'analysis', 'index.html'), { query });
    analysisWindow.focus();
    return;
  }

  analysisWindow = new BrowserWindow({
    width: 940,
    height: 640,
    title: 'Stockfish Analysis',
    backgroundColor: '#1b1d20',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  analysisWindow.loadFile(path.join(__dirname, 'analysis', 'index.html'), { query });
  analysisWindow.on('closed', () => { analysisWindow = null; });
}

function fenFromClipboard() {
  const match = clipboard.readText().match(FEN_PATTERN);
  return match && validateFen(match[0]).ok ? match[0] : null;
}

function buildMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'appMenu' },
    { role: 'fileMenu' },
    { role: 'editMenu' },
    {
      role: 'viewMenu',
      submenu: [
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        {
          label: 'Chess.com Analysis Board',
          accelerator: 'CmdOrCtrl+Shift+B',
          click: () => win.loadURL('https://www.chess.com/analysis'),
        },
        {
          label: 'Auto-analyze Best Move',
          type: 'checkbox',
          checked: true,
          click: (item) => {
            autoAnalyze = item.checked;
            lastAnalyzedFen = null;
            if (autoAnalyze) {
              if (boardTracker && boardTracker.lastFen) analyzeFen(boardTracker.lastFen);
            } else if (boardTracker) {
              boardTracker.setBestMove(null);
              boardTracker.clearArrow();
            }
          },
        },
        {
          label: 'Show Best-Move Arrow',
          type: 'checkbox',
          checked: true,
          click: (item) => {
            if (boardTracker) boardTracker.setShowArrow(item.checked);
          },
        },
        {
          label: 'Engine Analysis Window (Stockfish)',
          click: () => openAnalysisWindow(),
        },
        {
          label: 'Analyze FEN from Clipboard',
          accelerator: 'CmdOrCtrl+Shift+F',
          click: () => openAnalysisWindow(fenFromClipboard() || undefined),
        },
      ],
    },
    { role: 'windowMenu' },
  ]));
}

ipcMain.handle('engine:start', () => engine.start());
ipcMain.handle('engine:command', (_event, command) => engine.send(command));
ipcMain.handle('engine:stop', () => engine.stop());
ipcMain.handle('board:current', () => boardTracker ? { fen: boardTracker.lastFen, flipped: boardTracker.flipped } : null);
ipcMain.handle('board:set-arrow', (_event, enabled) => {
  if (boardTracker) boardTracker.setShowArrow(enabled);
});

app.whenReady().then(() => {
  buildMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => engine.terminate());

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
