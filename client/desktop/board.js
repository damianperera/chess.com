const { validateFen } = require('chess.js');

const READ_BOARD_SCRIPT = `(() => {
  const board = [...document.querySelectorAll('wc-chess-board, chess-board, #board, [class*="chessboard"]')]
    .find((el) => {
      const r = el.getBoundingClientRect();
      return r.width >= 200 && r.height >= 200 && Math.abs(r.width - r.height) < 40;
    });
  if (!board) return null;

  const grid = Array.from({ length: 8 }, () => Array(8).fill(null));
  let pieceCount = 0;
  for (const el of board.querySelectorAll('.piece, [class*="square-"]')) {
    const cls = typeof el.className === 'string' ? el.className : '';
    const sq = cls.match(/\\bsquare-([1-8])([1-8])\\b/);
    const pc = cls.match(/\\b([wb][kqrbnp])\\b/);
    if (!sq || !pc) continue;
    const file = Number(sq[1]) - 1;
    const rank = Number(sq[2]);
    grid[8 - rank][file] = pc[1];
    pieceCount++;
  }
  if (pieceCount === 0) {
    for (const el of board.querySelectorAll('[data-square][data-piece]')) {
      const sq = el.getAttribute('data-square');
      const pc = el.getAttribute('data-piece');
      if (!/^[a-h][1-8]$/.test(sq) || !/^[wb][kqrbnp]$/.test(pc)) continue;
      grid[8 - Number(sq[1])][sq.charCodeAt(0) - 97] = pc;
      pieceCount++;
    }
  }
  if (pieceCount === 0) return null;

  const coords = [...board.querySelectorAll('svg.coordinates text')]
    .map((t) => ({ text: t.textContent.trim(), y: Number(t.getAttribute('y')) }));
  const ranks = coords.filter((c) => /^[1-8]$/.test(c.text)).sort((a, b) => a.y - b.y);
  const flipped = ranks.length >= 2 && ranks[0].text === '1';

  let turn = board.getAttribute('data-turn');
  if (turn !== 'w' && turn !== 'b') turn = null;

  const highlights = [...new Set([...board.querySelectorAll('.highlight')]
    .map((el) => {
      const m = (typeof el.className === 'string' ? el.className : '').match(/\\bsquare-([1-8])([1-8])\\b/);
      return m ? 'abcdefgh'[Number(m[1]) - 1] + m[2] : null;
    })
    .filter(Boolean))];

  const has = (sq) => grid[8 - Number(sq[1])][sq.charCodeAt(0) - 97];
  let castling = '';
  if (has('e1') === 'wk') castling += (has('h1') === 'wr' ? 'K' : '') + (has('a1') === 'wr' ? 'Q' : '');
  if (has('e8') === 'bk') castling += (has('h8') === 'br' ? 'k' : '') + (has('a8') === 'br' ? 'q' : '');

  const placement = grid.map((row) => {
    let out = '';
    let empty = 0;
    for (const cell of row) {
      if (!cell) empty++;
      else {
        if (empty) out += empty;
        empty = 0;
        out += cell[0] === 'w' ? cell[1].toUpperCase() : cell[1];
      }
    }
    if (empty) out += empty;
    return out;
  }).join('/');

  return { placement, castling: castling || '-', turn, flipped, highlights };
})()`;

const ARROW_SCRIPT = `(({ from, to, flipped, color, width, opacity }) => {
  document.querySelectorAll('svg#sf-bestmove-arrow').forEach((e) => e.remove());
  const board = [...document.querySelectorAll('wc-chess-board, chess-board, #board, [class*="chessboard"]')]
    .find((el) => {
      const r = el.getBoundingClientRect();
      return r.width >= 200 && r.height >= 200 && Math.abs(r.width - r.height) < 40;
    });
  if (!board || !/^[a-h][1-8]$/.test(from) || !/^[a-h][1-8]$/.test(to)) return false;

  const center = (sq) => {
    let f = sq.charCodeAt(0) - 97;
    let r = 8 - Number(sq[1]);
    if (flipped) { f = 7 - f; r = 7 - r; }
    return { x: f * 12.5 + 6.25, y: r * 12.5 + 6.25 };
  };
  const a = center(from);
  const b = center(to);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const inset = Math.min(3.2, len * 0.2);
  const start = { x: a.x + ux * inset, y: a.y + uy * inset };
  const end = { x: b.x - ux * inset, y: b.y - uy * inset };
  const head = Math.min(5.5, len * 0.35);
  const wing = 3.2;
  const base = { x: end.x - ux * head, y: end.y - uy * head };
  const px = -uy;
  const py = ux;
  const points = [
    end.x + ',' + end.y,
    (base.x + px * wing) + ',' + (base.y + py * wing),
    (base.x - px * wing) + ',' + (base.y - py * wing)
  ].join(' ');

  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('id', 'sf-bestmove-arrow');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6));';

  const line = document.createElementNS(ns, 'line');
  line.setAttribute('x1', start.x);
  line.setAttribute('y1', start.y);
  line.setAttribute('x2', (base.x + ux * 1.5).toString());
  line.setAttribute('y2', (base.y + uy * 1.5).toString());
  line.setAttribute('stroke', color || '#81b64c');
  line.setAttribute('stroke-width', String(width || 2.8));
  line.setAttribute('stroke-linecap', 'round');
  line.setAttribute('opacity', String(opacity ?? 0.9));

  const arrowhead = document.createElementNS(ns, 'polygon');
  arrowhead.setAttribute('points', points);
  arrowhead.setAttribute('fill', color || '#81b64c');
  arrowhead.setAttribute('opacity', String(Math.min(1, (opacity ?? 0.9) + 0.05)));

  svg.append(line, arrowhead);
  if (getComputedStyle(board).position === 'static') board.style.position = 'relative';
  board.appendChild(svg);
  return true;
})`;

const CLEAR_ARROW_SCRIPT = `(() => {
  const count = document.querySelectorAll('svg#sf-bestmove-arrow').length;
  document.querySelectorAll('svg#sf-bestmove-arrow').forEach((e) => e.remove());
  return count;
})()`;

function fenToGrid(placement) {
  const grid = {};
  placement.split('/').forEach((row, rowIndex) => {
    const rank = 8 - rowIndex;
    let file = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) file += Number(ch);
      else grid['abcdefgh'[file] + rank] = ch, file++;
    }
  });
  return grid;
}

class BoardTracker {
  constructor(win, onChange) {
    this.win = win;
    this.onChange = onChange;
    this.lastFen = null;
    this.lastPlacement = null;
    this.lastTurn = null;
    this.flipped = false;
    this.bestMove = null;
    this.showArrow = true;
    this.arrowStyle = { color: '#81b64c', width: 2.8, opacity: 0.9 };
    this.busy = false;
    this.timer = null;
  }

  setArrowStyle(style) {
    this.arrowStyle = { ...this.arrowStyle, ...style };
    if (this.bestMove && this.showArrow) this.setBestMove(`${this.bestMove.from}${this.bestMove.to}`);
  }

  start() {
    this.timer = setInterval(() => this.poll(), 600);
    this.poll();
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  async poll() {
    if (this.busy || !this.win || this.win.isDestroyed() || this.win.webContents.isLoadingMainFrame()) return;
    this.busy = true;
    try {
      const state = await this.win.webContents.executeJavaScript(READ_BOARD_SCRIPT);
      if (!state || !state.placement) return;
      this.flipped = !!state.flipped;

      let turn = state.turn;
      if (!turn && this.lastPlacement) {
        // Infer side to move from the last move: the origin square (highlighted by
        // chess.com) was occupied before and is empty now; the mover's opponent plays next.
        const prev = fenToGrid(this.lastPlacement);
        const curr = fenToGrid(state.placement);
        const candidates = [...(state.highlights || [])];
        for (let rank = 1; rank <= 8; rank++) {
          for (const file of 'abcdefgh') {
            const sq = file + rank;
            if (prev[sq] !== curr[sq] && !candidates.includes(sq)) candidates.push(sq);
          }
        }
        const origin = candidates.find((sq) => prev[sq] && !curr[sq]);
        if (origin) turn = prev[origin] === prev[origin].toUpperCase() ? 'b' : 'w';
      }
      if (!turn) {
        turn = (this.lastPlacement === state.placement && this.lastTurn) ? this.lastTurn : 'w';
      }
      const fen = `${state.placement} ${turn} ${state.castling} - 0 1`;
      if (validateFen(fen).ok && fen !== this.lastFen) {
        this.lastFen = fen;
        this.lastPlacement = state.placement;
        this.lastTurn = turn;
        this.onChange({ fen, flipped: this.flipped });
      }
      if (this.showArrow && this.bestMove) {
        await this.drawArrow(this.bestMove);
      }
    } catch {
      // Ignore transient errors while chess.com navigates or reloads.
    } finally {
      this.busy = false;
    }
  }

  async setBestMove(uci) {
    this.bestMove = uci && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)
      ? { from: uci.slice(0, 2), to: uci.slice(2, 4) }
      : null;
    if (!this.showArrow || !this.bestMove || !this.win || this.win.isDestroyed()) return;
    try {
      await this.drawArrow(this.bestMove);
    } catch {
      // Page navigating.
    }
  }

  setShowArrow(enabled) {
    this.showArrow = !!enabled;
    if (!this.showArrow) this.clearArrow();
    else if (this.bestMove) this.setBestMove(`${this.bestMove.from}${this.bestMove.to}`);
  }

  drawArrow(move) {
    const payload = JSON.stringify({
      from: move.from,
      to: move.to,
      flipped: this.flipped,
      ...this.arrowStyle,
    });
    return this.win.webContents.executeJavaScript(`(${ARROW_SCRIPT})(${payload})`);
  }

  clearArrow() {
    if (!this.win || this.win.isDestroyed()) return;
    this.win.webContents.executeJavaScript(CLEAR_ARROW_SCRIPT).catch(() => {});
  }
}

module.exports = { BoardTracker };
