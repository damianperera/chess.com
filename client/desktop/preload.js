const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  const listener = (_event, value) => callback(value);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('chessDesktop', {
  engine: {
    start: () => ipcRenderer.invoke('engine:start'),
    send: (command) => ipcRenderer.invoke('engine:command', command),
    stop: () => ipcRenderer.invoke('engine:stop'),
    onLine: (callback) => subscribe('engine:line', callback),
  },
  board: {
    current: () => ipcRenderer.invoke('board:current'),
    setArrow: (enabled) => ipcRenderer.invoke('board:set-arrow', enabled),
    onUpdate: (callback) => subscribe('board:update', callback),
    onBestMove: (callback) => subscribe('bestmove', callback),
  },
});
