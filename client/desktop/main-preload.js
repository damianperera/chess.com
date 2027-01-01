const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  const listener = (_event, value) => callback(value);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('sfDesktop', {
  onLine: (cb) => subscribe('sf:line', cb),
  onBoard: (cb) => subscribe('sf:board', cb),
  onBestMove: (cb) => subscribe('sf:bestmove', cb),
  onSettings: (cb) => subscribe('sf:settings-changed', cb),
  send: (command) => ipcRenderer.invoke('sf:command', command),
  stop: () => ipcRenderer.invoke('sf:stop'),
  getSettings: () => ipcRenderer.invoke('sf:settings:get'),
  setSettings: (patch) => ipcRenderer.invoke('sf:settings:set', patch),
  currentBoard: () => ipcRenderer.invoke('sf:board-current'),
  setOpeningMode: (active) => ipcRenderer.invoke('sf:opening-mode', active),
});
