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
const { OverlayManager } = require('./overlay/manager');
const { load, save, sanitize } = require('./settings');
const { OPENINGS, getOpening, getBookMove } = require('./openings');

const APP_URL = 'https://www.chess.com/';
const FEN_PATTERN = /[rnbqkpRNBQKP1-8]{1,8}(?:\/[rnbqkpRNBQKP1-8]{1,8}){7} [wb] [KQkq-]{1,4} [a-h1-8-] \d+ \d+/;

let win = null;
let analysisWindow = null;
let boardTracker = null;
let overlay = null;
let settings = load(app.getPath('userData'));
let selectedOpening = null;
let lastAnalyzedFen = null;
const engine = new StockfishEngine();

engine.onLine((line) => {
  if (line.startsWith('bestmove ')) {
    const uci = line.split(/\s+/)[1];
    const onBook = selectedOpening && boardTracker && getBookMove(selectedOpening, boardTracker.lastFen);
    if (boardTracker && !onBook) boardTracker.setBestMove(uci);
    if (overlay) overlay.send('sf:bestmove', uci);
  }
  if (overlay) overlay.send('sf:line', line);
  if (analysisWindow && !analysisWindow.isDestroyed()) {
    analysisWindow.webContents.send('engine:line', line);
  }
});

function updateLiveAnalysis(fen) {
  if (!fen || !settings.autoAnalyze) return;
  const book = selectedOpening ? getBookMove(selectedOpening, fen) : null;
  if (book) {
    lastAnalyzedFen = fen;
    if (boardTracker) boardTracker.setBestMove(book.uci);
    if (overlay) overlay.send('sf:bookmove', {
      book: { uci: book.uci, san: book.san, ply: book.ply },
      opening: { eco: selectedOpening.eco, name: selectedOpening.name, line: selectedOpening.line },
    });
    return;
  }
  if (overlay) overlay.send('sf:bookmove', {
    book: null,
    offBook: !!selectedOpening,
    opening: selectedOpening ? { eco: selectedOpening.eco, name: selectedOpening.name } : null,
  });
  analyzeFen(fen);
}

async function analyzeFen(fen) {
  if (!settings.autoAnalyze || !fen || fen === lastAnalyzedFen) return;
  lastAnalyzedFen = fen;
  if (boardTracker) boardTracker.clearArrow();
  try {
    await engine.send('ucinewgame');
    await engine.send(`position fen ${fen}`);
    await engine.send(`go depth ${Math.round(settings.depth)}`);
  } catch {
    lastAnalyzedFen = null;
  }
}

function applySettings(patch) {
  const clean = sanitize(patch);
  settings = { ...settings, ...clean };
  save(app.getPath('userData'), settings);
  if (boardTracker) {
    boardTracker.setShowArrow(settings.showArrow);
    boardTracker.setArrowStyle({
      color: settings.arrowColor,
      width: settings.arrowWidth,
      opacity: settings.arrowOpacity,
    });
  }
  if (overlay) overlay.send('sf:settings-changed', settings);
  if ('depth' in clean || 'autoAnalyze' in clean) {
    lastAnalyzedFen = null;
    if (boardTracker && boardTracker.lastFen && settings.autoAnalyze) {
      updateLiveAnalysis(boardTracker.lastFen);
    }
  }
  const menu = Menu.getApplicationMenu();
  if (menu) {
    for (const [label, value] of [['Auto-analyze Best Move', settings.autoAnalyze], ['Show Best-Move Arrow', settings.showArrow]]) {
      const item = menu.items.flatMap((i) => i.submenu ? i.submenu.items : []).find((i) => i.label === label);
      if (item) item.checked = value;
    }
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1024,
    height: 720,
    title: 'Chess.com',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'main-preload.js'),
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

  overlay = new OverlayManager(win, __dirname);

  boardTracker = new BoardTracker(win, ({ fen, flipped }) => {
    updateLiveAnalysis(fen);
    overlay.ensure();
    if (overlay.present) overlay.send('sf:board', { fen, flipped });
    if (analysisWindow && !analysisWindow.isDestroyed()) {
      analysisWindow.webContents.send('board:update', { fen, flipped });
    }
  });
  boardTracker.setShowArrow(settings.showArrow);
  boardTracker.setArrowStyle({
    color: settings.arrowColor,
    width: settings.arrowWidth,
    opacity: settings.arrowOpacity,
  });
  boardTracker.start();

  win.loadURL(APP_URL);
  win.on('closed', () => {
    boardTracker.stop();
    boardTracker = null;
    overlay = null;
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
          label: 'Toggle Stockfish Panel (~)',
          click: () => overlay && overlay.toggle(),
        },
        {
          label: 'Auto-analyze Best Move',
          type: 'checkbox',
          checked: settings.autoAnalyze,
          click: (item) => applySettings({ autoAnalyze: item.checked }),
        },
        {
          label: 'Show Best-Move Arrow',
          type: 'checkbox',
          checked: settings.showArrow,
          click: (item) => applySettings({ showArrow: item.checked }),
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
ipcMain.handle('board:set-arrow', (_event, enabled) => applySettings({ showArrow: enabled }));

ipcMain.handle('sf:command', (_event, command) => engine.send(command));
ipcMain.handle('sf:stop', () => engine.stop());
ipcMain.handle('sf:settings:get', () => settings);
ipcMain.handle('sf:settings:set', (_event, patch) => applySettings(patch));
ipcMain.handle('sf:board-current', () => boardTracker ? { fen: boardTracker.lastFen, flipped: boardTracker.flipped } : null);
ipcMain.handle('sf:openings', () => OPENINGS.map(({ id, eco, name, line }) => ({ id, eco, name, line })));
ipcMain.handle('sf:opening-select', (_event, id) => {
  selectedOpening = id ? getOpening(id) : null;
  lastAnalyzedFen = null;
  if (boardTracker) {
    boardTracker.clearArrow();
    if (selectedOpening && boardTracker.lastFen) updateLiveAnalysis(boardTracker.lastFen);
    else if (!selectedOpening && boardTracker.lastFen) analyzeFen(boardTracker.lastFen);
  }
  if (overlay && !selectedOpening) {
    overlay.send('sf:bookmove', { book: null, offBook: false, opening: null });
  }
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
