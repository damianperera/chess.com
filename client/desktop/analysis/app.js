(() => {
  const { Chess, DEFAULT_POSITION, validateFen } = window.ChessJS;
  const { engine, board } = window.chessDesktop;
  const GLYPHS = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟', K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙' };
  const FILES = 'abcdefgh';

  const el = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const initialFen = params.get('fen') || DEFAULT_POSITION;

  let startFen = initialFen;
  let game = new Chess(initialFen);
  let selected = null;
  let flipped = false;
  let analyzing = false;
  let lastBestMoveUci = null;

  function setMessage(text) {
    el('message').textContent = text || '';
  }

  function parseFen(fen) {
    const placement = fen.split(' ')[0];
    const board = {};
    placement.split('/').forEach((row, rowIndex) => {
      const rank = 8 - rowIndex;
      let file = 0;
      for (const ch of row) {
        if (/\d/.test(ch)) file += Number(ch);
        else board[FILES[file] + rank] = ch, file++;
      }
    });
    return board;
  }

  function formatMoves(baseFen, sans) {
    const start = new Chess(baseFen);
    const startNo = start.moveNumber();
    const whiteFirst = start.turn() === 'w';
    const parts = [];
    sans.forEach((san, i) => {
      const isWhite = whiteFirst ? i % 2 === 0 : i % 2 === 1;
      const moveNo = startNo + Math.floor((i + (whiteFirst ? 0 : 1)) / 2);
      if (isWhite) parts.push(`${moveNo}. ${san}`);
      else parts.push(i === 0 ? `${moveNo}... ${san}` : san);
    });
    return parts.join(' ') || '–';
  }

  function pvToSan(pv) {
    const tokens = pv.split(/\s+/).filter(Boolean);
    const temp = new Chess(game.fen());
    const sans = [];
    for (const uci of tokens) {
      if (uci.length < 4) break;
      try {
        const move = temp.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
        if (!move) break;
        sans.push(move.san);
      } catch {
        break;
      }
    }
    return sans.length ? formatMoves(game.fen(), sans) : pv;
  }

  function renderMoves() {
    el('moves').textContent = formatMoves(startFen, game.history());
  }

  function renderBoard() {
    const board = parseFen(game.fen());
    const legal = selected ? game.moves({ square: selected, verbose: true }) : [];
    const targets = new Set(legal.map((m) => m.to));
    const container = el('board');
    container.textContent = '';

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const rank = flipped ? row : 7 - row;
        const file = flipped ? 7 - col : col;
        const square = FILES[file] + (rank + 1);
        const piece = board[square];
        const cell = document.createElement('div');
        cell.className = `square ${(rank + file) % 2 === 1 ? 'light' : 'dark'}`;
        cell.dataset.square = square;

        if (piece) {
          cell.textContent = GLYPHS[piece];
          cell.classList.add(piece === piece.toUpperCase() ? 'piece-w' : 'piece-b');
        }
        if (selected === square) cell.classList.add('selected');
        if (targets.has(square)) cell.classList.add('target');
        if (col === 0) {
          const coord = document.createElement('span');
          coord.className = 'coord rank';
          coord.textContent = rank + 1;
          cell.appendChild(coord);
        }
        if (row === 7) {
          const coord = document.createElement('span');
          coord.className = 'coord file';
          coord.textContent = FILES[file];
          cell.appendChild(coord);
        }
        container.appendChild(cell);
      }
    }
    if (lastBestMoveUci) drawLocalArrow(lastBestMoveUci);
  }

  function clearAnalysis() {
    lastBestMoveUci = null;
    document.querySelectorAll('svg#sf-bestmove-arrow').forEach((e) => e.remove());
    el('stat-depth').textContent = '–';
    el('stat-nodes').textContent = '–';
    el('stat-nps').textContent = '–';
    el('stat-time').textContent = '–';
    el('pv').textContent = 'Press Analyze to evaluate this position.';
    el('bestmove').textContent = '';
    el('eval-fill').style.height = '50%';
    el('eval-label').textContent = '';
  }

  function updateEval(type, rawValue) {
    const whiteValue = game.turn() === 'w' ? rawValue : -rawValue;
    let fillPercent = 50;
    let label = '';
    if (type === 'mate') {
      fillPercent = whiteValue > 0 ? 100 : 0;
      label = whiteValue > 0 ? `M${Math.abs(whiteValue)}` : `-M${Math.abs(whiteValue)}`;
    } else {
      fillPercent = 100 / (1 + Math.pow(10, -whiteValue / 400));
      label = (whiteValue > 0 ? '+' : '') + (whiteValue / 100).toFixed(2);
    }
    el('eval-fill').style.height = `${fillPercent.toFixed(1)}%`;
    el('eval-label').textContent = label;
  }

  function handleLine(line) {
    if (line.startsWith('id name ')) {
      el('engine-status').textContent = line.slice('id name '.length);
      el('engine-status').classList.add('ready');
    }

    if (line.startsWith('info ') && line.includes(' score ')) {
      const score = line.match(/score (cp|mate) (-?\d+)/);
      if (!score) return;
      updateEval(score[1], Number(score[2]));
      const val = (re, fallback) => {
        const m = line.match(re);
        return m ? m[1] : fallback;
      };
      el('stat-depth').textContent = val(/depth (\d+)/, '–');
      el('stat-nodes').textContent = Number(val(/nodes (\d+)/, '0')).toLocaleString();
      el('stat-nps').textContent = Number(val(/nps (\d+)/, '0')).toLocaleString();
      const time = Number(val(/time (\d+)/, '0'));
      el('stat-time').textContent = time ? `${(time / 1000).toFixed(1)}s` : '–';
      const pv = line.match(/\bpv (.+)$/);
      if (pv) el('pv').textContent = pvToSan(pv[1]);
    }

    if (line.startsWith('bestmove ')) {
      const move = line.split(/\s+/)[1];
      lastBestMoveUci = move && move !== '(none)' ? move : null;
      el('bestmove').textContent = lastBestMoveUci ? `Best move: ${lastBestMoveUci}` : '';
      drawLocalArrow(lastBestMoveUci);
      setAnalyzing(false);
    }
  }

  function drawLocalArrow(uci) {
    document.querySelectorAll('svg#sf-bestmove-arrow').forEach((e) => e.remove());
    if (!uci || !/^[a-h][1-8][a-h][1-8]/.test(uci)) return;
    const center = (sq) => {
      let f = sq.charCodeAt(0) - 97;
      let r = 8 - Number(sq[1]);
      if (flipped) { f = 7 - f; r = 7 - r; }
      return { x: f * 12.5 + 6.25, y: r * 12.5 + 6.25 };
    };
    const a = center(uci.slice(0, 2));
    const b = center(uci.slice(2, 4));
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const start = { x: a.x + ux * 3.2, y: a.y + uy * 3.2 };
    const end = { x: b.x - ux * 3.2, y: b.y - uy * 3.2 };
    const base = { x: end.x - ux * 5.5, y: end.y - uy * 5.5 };
    const px = -uy * 3.2;
    const py = ux * 3.2;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('id', 'sf-bestmove-arrow');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:10;filter:drop-shadow(0 1px 2px rgba(0,0,0,.5));';
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', start.x);
    line.setAttribute('y1', start.y);
    line.setAttribute('x2', (base.x + ux * 1.5).toString());
    line.setAttribute('y2', (base.y + uy * 1.5).toString());
    line.setAttribute('stroke', '#81b64c');
    line.setAttribute('stroke-width', '2.8');
    line.setAttribute('stroke-linecap', 'round');
    line.setAttribute('opacity', '0.9');
    const head = document.createElementNS(ns, 'polygon');
    head.setAttribute('points', [end, { x: base.x + px, y: base.y + py }, { x: base.x - px, y: base.y - py }].map((p) => `${p.x},${p.y}`).join(' '));
    head.setAttribute('fill', '#81b64c');
    head.setAttribute('opacity', '0.95');
    svg.append(line, head);
    const container = el('board');
    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    container.appendChild(svg);
  }

  function setAnalyzing(active) {
    analyzing = active;
    el('analyze').textContent = active ? 'Analyzing…' : 'Analyze';
    el('stop').disabled = !active;
  }

  async function startAnalysis() {
    const mode = el('limit-mode').value;
    const raw = Number(el('limit-value').value);
    const value = Number.isFinite(raw) && raw > 0 ? raw : 16;
    let go = 'go';
    if (mode === 'depth') go += ` depth ${Math.min(100, Math.round(value))}`;
    else if (mode === 'movetime') go += ` movetime ${Math.min(60000, Math.round(value))}`;
    else go = 'go infinite';

    try {
      setAnalyzing(true);
      await engine.send(`position fen ${game.fen()}`);
      await engine.send(go);
      setMessage('');
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function stopAnalysis() {
    setAnalyzing(false);
    try {
      await engine.stop();
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function loadFen(fen) {
    const trimmed = (fen || '').trim();
    const check = validateFen(trimmed);
    if (!check.ok) {
      setMessage(`Invalid FEN: ${check.error}`);
      return;
    }
    await stopAnalysis();
    game = new Chess(trimmed);
    startFen = trimmed;
    selected = null;
    clearAnalysis();
    el('fen').value = trimmed;
    renderBoard();
    renderMoves();
    setMessage('');
    try {
      await engine.send('ucinewgame');
      await engine.send(`position fen ${trimmed}`);
    } catch (err) {
      setMessage(err.message);
    }
  }

  el('board').addEventListener('click', (event) => {
    const cell = event.target.closest('.square');
    if (!cell) return;
    const square = cell.dataset.square;
    const board = parseFen(game.fen());

    if (selected) {
      const moves = game.moves({ square: selected, verbose: true }).filter((m) => m.to === square);
      if (moves.length) {
        const promotion = moves[0].promotion ? 'q' : undefined;
        try {
          game.move({ from: selected, to: square, promotion });
          el('fen').value = game.fen();
          renderMoves();
          clearAnalysis();
          if (analyzing) startAnalysis();
        } catch (err) {
          setMessage(err.message);
        }
        selected = null;
        renderBoard();
        return;
      }
    }

    const piece = board[square];
    if (piece && (game.turn() === 'w' ? piece === piece.toUpperCase() : piece === piece.toLowerCase())) {
      selected = selected === square ? null : square;
    } else {
      selected = null;
    }
    renderBoard();
  });

  el('analyze').addEventListener('click', () => {
    if (analyzing) stopAnalysis();
    else startAnalysis();
  });
  el('stop').addEventListener('click', stopAnalysis);
  el('load-fen').addEventListener('click', () => loadFen(el('fen').value));
  el('reset').addEventListener('click', () => loadFen(DEFAULT_POSITION));
  el('flip').addEventListener('click', () => {
    flipped = !flipped;
    renderBoard();
  });
  el('limit-mode').addEventListener('change', () => {
    el('limit-value').disabled = el('limit-mode').value === 'infinite';
  });

  el('chess-arrow').addEventListener('change', () => board.setArrow(el('chess-arrow').checked));

  board.onUpdate(async ({ fen, flipped: boardFlipped }) => {
    if (!el('follow-board').checked || !fen) return;
    flipped = !!boardFlipped;
    if (fen !== game.fen()) await loadFen(fen);
    if (el('auto-analyze').checked && !analyzing) startAnalysis();
  });

  board.onBestMove((uci) => {
    lastBestMoveUci = uci && uci !== '(none)' ? uci : null;
    el('bestmove').textContent = lastBestMoveUci ? `Best move: ${lastBestMoveUci}` : '';
    drawLocalArrow(lastBestMoveUci);
  });

  engine.onLine(handleLine);
  (async () => {
    try {
      await engine.start();
    } catch (err) {
      setMessage(`Engine failed to start: ${err.message}`);
    }
    const current = await board.current().catch(() => null);
    const follow = el('follow-board').checked && current && current.fen;
    const fen = follow ? current.fen : initialFen;
    flipped = follow ? !!current.flipped : false;
    await loadFen(fen);
    if (follow && el('auto-analyze').checked) startAnalysis();
  })();
})();
