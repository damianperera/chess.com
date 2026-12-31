const { app, BrowserWindow, Menu, shell } = require('electron');

const APP_URL = 'https://www.chess.com/';

let win = null;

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

  Menu.setApplicationMenu(null);

  // Allow normal HTTP(S) popups (e.g. OAuth sign-in), but hand other protocols to the OS.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) return { action: 'allow' };
    shell.openExternal(url);
    return { action: 'deny' };
  });

  win.loadURL(APP_URL);
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
