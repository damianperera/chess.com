const fs = require('fs');
const path = require('path');

function safeInject(webContents, script) {
  if (!webContents || webContents.isDestroyed()) return Promise.resolve();
  return webContents.executeJavaScript(script).catch(() => {});
}

class OverlayManager {
  constructor(win, rootDir) {
    this.win = win;
    this.present = false;
    const read = (rel) => fs.readFileSync(path.join(rootDir, rel), 'utf8');
    this.chessLib = JSON.stringify(read(path.join('analysis', 'vendor', 'chess.js')));
    this.css = JSON.stringify(read(path.join('overlay', 'styles.css')));
    this.html = JSON.stringify(read(path.join('overlay', 'index.html')));
    this.app = JSON.stringify(read(path.join('overlay', 'app.js')));

    this.injectScript = `(() => {
      if (document.getElementById('sf-overlay')) return true;
      if (!document.body || !window.sfDesktop) return false;
      if (!window.ChessJS) { (0, eval)(${this.chessLib}); }
      window.sfOverlayCss = ${this.css};
      window.sfOverlayHtml = ${this.html};
      (0, eval)(${this.app});
      return !!document.getElementById('sf-overlay');
    })()`;

    win.webContents.on('did-finish-load', () => this.ensure());
    win.webContents.on('did-navigate-in-page', () => setTimeout(() => this.ensure(), 400));
    win.webContents.on('before-input-event', (event, input) => {
      if (input.type !== 'keyDown' || event.defaultPrevented) return;
      if (input.key === '~' || input.key === '`' || input.code === 'Backquote') {
        event.preventDefault();
        this.toggle();
      }
    });
  }

  ensure() {
    return safeInject(this.win.webContents, this.injectScript).then((ok) => {
      this.present = !!ok;
      return this.present;
    });
  }

  toggle() {
    return safeInject(this.win.webContents, `(() => {
      if (window.sfToggleOverlay) return window.sfToggleOverlay();
      return false;
    })()`);
  }

  send(channel, value) {
    if (this.win && !this.win.isDestroyed()) {
      this.win.webContents.send(channel, value);
    }
  }
}

module.exports = { OverlayManager };
