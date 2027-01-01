(() => {
  if (document.getElementById('sf-overlay')) return;
  const { Chess } = window.ChessJS;
  const sf = window.sfDesktop;
  if (!sf) return;

  document.head.insertAdjacentHTML('beforeend', '<style id="sf-overlay-style"></style>');
  document.getElementById('sf-overlay-style').textContent = window.sfOverlayCss || '';
  const host = document.createElement('div');
  host.innerHTML = window.sfOverlayHtml || '';
  document.body.appendChild(host);
  const overlay = document.getElementById('sf-overlay');
  if (!overlay) return;

  const el = (id) => document.getElementById(id);
  const select = el('sf-opening');
  const core = (fen) => fen.split(' ').slice(0, 4).join(' ');
  let openings = [];
  let settings = { depth: 16, showArrow: true, autoAnalyze: true, arrowColor: '#81b64c', arrowWidth: 2.8, arrowOpacity: 0.9, corner: 'bottom-left', width: 300, fontScale: 1, showEval: true, showPv: true };
  let currentFen = null;
  let prevChess = null;
  let historySans = [];
  let selectedOpening = null;
  let bookMode = false;

  function pvToSan(pv, fen) {
    try {
      const g = new Chess(fen);
      const sans = [];
      for (const uci of pv.split(/\s+/)) {
        if (uci.length < 4) break;
        const m = g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
        if (!m) break;
        sans.push(m.san);
      }
      return sans.join(' ');
    } catch { return pv; }
  }

  function detectOpening() {
    let best = null;
    for (const o of openings) {
      if (historySans.length < o.sans.length) continue;
      if (o.sans.every((san, i) => historySans[i] === san)) {
        if (!best || o.sans.length > best.sans.length) best = o;
      }
    }
    return best;
  }

  function renderInfo() {
    const box = el('sf-opening-info');
    if (selectedOpening) {
      box.innerHTML = `<b>${selectedOpening.eco} · ${selectedOpening.name}</b>: ${selectedOpening.line}`;
    } else {
      const detected = detectOpening();
      box.textContent = detected
        ? `Detected: ${detected.eco} · ${detected.name}${historySans.length ? ' (' + historySans.join(' ') + ')' : ''}`
        : 'Detected: not yet recognized';
    }
  }

  function applySettings(next) {
    settings = { ...settings, ...next };
    overlay.classList.remove('sf-corner-bottom-left', 'sf-corner-bottom-right', 'sf-corner-top-left', 'sf-corner-top-right');
    overlay.classList.add('sf-corner-' + settings.corner);
    overlay.style.width = settings.width + 'px';
    overlay.style.fontSize = settings.fontScale + 'em';
    el('sf-metrics').style.display = settings.showEval ? 'flex' : 'none';
    el('sf-pv').style.display = settings.showPv ? 'block' : 'none';
    el('sf-depth-range').value = settings.depth;
    el('sf-depth-val').textContent = settings.depth;
    el('sf-color').value = settings.arrowColor;
    el('sf-width-range').value = settings.arrowWidth;
    el('sf-width-val').textContent = Number(settings.arrowWidth).toFixed(1);
    el('sf-opacity-range').value = settings.arrowOpacity;
    el('sf-opacity-val').textContent = Number(settings.arrowOpacity).toFixed(2);
    el('sf-corner').value = settings.corner;
    el('sf-panel-range').value = settings.width;
    el('sf-width-panel-val').textContent = settings.width;
    el('sf-scale-range').value = settings.fontScale;
    el('sf-scale-val').textContent = Number(settings.fontScale).toFixed(2);
    el('sf-auto').checked = settings.autoAnalyze;
    el('sf-arrow').checked = settings.showArrow;
    el('sf-show-eval').checked = settings.showEval;
    el('sf-show-pv').checked = settings.showPv;
  }

  function handleLine(line) {
    if (bookMode) return;
    if (line.startsWith('info ') && line.includes(' score ')) {
      const score = line.match(/score (cp|mate) (-?\d+)/);
      if (score) {
        const turn = (currentFen || '').split(' ')[1] || 'w';
        const whiteVal = (turn === 'w' ? 1 : -1) * Number(score[2]);
        el('sf-eval').textContent = score[1] === 'mate'
          ? (whiteVal > 0 ? 'M' : '-M') + Math.abs(whiteVal)
          : (whiteVal > 0 ? '+' : '') + (whiteVal / 100).toFixed(2);
      }
      const depth = line.match(/depth (\d+)/);
      if (depth) el('sf-depth').textContent = 'depth ' + depth[1];
      const pv = line.match(/\bpv (.+)$/);
      if (pv) el('sf-pv').textContent = pvToSan(pv[1], currentFen);
    }
    if (line.startsWith('bestmove ')) {
      const move = line.split(/\s+/)[1];
      el('sf-best').textContent = move && move !== '(none)' ? 'best ' + move : '';
    }
  }

  function handleBoard({ fen }) {
    if (!fen) return;
    const changed = fen !== currentFen;
    currentFen = fen;
    if (changed) {
      if (prevChess && core(prevChess.fen()) === core(fen)) {
        const move = prevChess.moves({ verbose: true }).find((m) => core(m.after) === core(fen));
        if (move) {
          prevChess.move(move);
          historySans.push(move.san);
        }
      } else {
        prevChess = new Chess(fen);
        historySans = [];
      }
    }
    renderInfo();
  }

  function handleBookMove({ book, offBook, opening }) {
    bookMode = !!book;
    el('sf-mode').textContent = book ? 'BOOK' : (offBook ? 'ENGINE' : '');
    if (book) {
      el('sf-eval').textContent = 'BOOK';
      el('sf-depth').textContent = `ply ${book.ply}`;
      el('sf-best').textContent = `play ${book.san}`;
      el('sf-pv').textContent = `${opening ? opening.name + ': ' : ''}${opening ? opening.line : ''}`;
    } else {
      el('sf-eval').textContent = '…';
      el('sf-depth').textContent = 'depth –';
      el('sf-best').textContent = '';
      el('sf-pv').textContent = offBook ? 'Off book — Stockfish best moves' : 'Waiting for board…';
    }
  }

  select.addEventListener('change', () => {
    selectedOpening = openings.find((o) => o.id === select.value) || null;
    sf.selectOpening(selectedOpening ? selectedOpening.id : null);
    renderInfo();
  });

  el('sf-settings-btn').addEventListener('click', () => {
    const panel = el('sf-settings');
    panel.hidden = !panel.hidden;
  });
  el('sf-hide-btn').addEventListener('click', () => overlay.classList.add('sf-hidden'));

  const bindRange = (id, key, transform = Number) => {
    el(id).addEventListener('input', (e) => {
      const patch = { [key]: transform(e.target.value) };
      applySettings(patch);
      sf.setSettings(patch);
    });
  };
  bindRange('sf-depth-range', 'depth', (v) => Math.round(Number(v)));
  bindRange('sf-width-range', 'arrowWidth');
  bindRange('sf-opacity-range', 'arrowOpacity');
  bindRange('sf-panel-range', 'width', (v) => Math.round(Number(v)));
  bindRange('sf-scale-range', 'fontScale');
  el('sf-color').addEventListener('input', (e) => { const p = { arrowColor: e.target.value }; applySettings(p); sf.setSettings(p); });
  el('sf-corner').addEventListener('change', (e) => { const p = { corner: e.target.value }; applySettings(p); sf.setSettings(p); });
  for (const [id, key] of [['sf-auto', 'autoAnalyze'], ['sf-arrow', 'showArrow'], ['sf-show-eval', 'showEval'], ['sf-show-pv', 'showPv']]) {
    el(id).addEventListener('change', (e) => { const p = { [key]: e.target.checked }; applySettings(p); sf.setSettings(p); });
  }

  sf.onLine(handleLine);
  sf.onBoard(handleBoard);
  sf.onBookMove(handleBookMove);
  sf.onSettings(applySettings);
  sf.getSettings().then(applySettings);
  sf.currentBoard().then(handleBoard);
  sf.getOpenings().then((list) => {
    openings = list.map((o) => ({ ...o, sans: o.line.replace(/\d+\.(?:\.\.)?\s*/g, '').trim().split(/\s+/) }));
    select.innerHTML = '<option value="">Auto (Stockfish best moves)</option>' +
      openings.map((o) => `<option value="${o.id}">${o.eco} · ${o.name}</option>`).join('');
    renderInfo();
  });
  window.sfToggleOverlay = () => overlay.classList.toggle('sf-hidden');
})();
