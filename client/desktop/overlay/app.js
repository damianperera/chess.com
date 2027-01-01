(() => {
  if (document.getElementById('sf-overlay')) return;
  const { Chess } = window.ChessJS;
  const sf = window.sfDesktop;
  if (!sf) return;

  const OPENINGS = [
    ['A01', "Nimzo-Larsen Attack", '1. b3'],
    ['A02', "Bird's Opening", '1. f4'],
    ['A04', 'Réti Opening', '1. Nf3'],
    ['A10', 'English Opening', '1. c4'],
    ['A20', "English: King's English", '1. c4 e5'],
    ['A40', "Queen's Pawn Game", '1. d4'],
    ['A45', 'Indian Defense', '1. d4 Nf6'],
    ['A50', 'Indian Game', '1. d4 Nf6 2. c4'],
    ['B00', "King's Pawn Game", '1. e4'],
    ['B01', 'Scandinavian Defense', '1. e4 d5'],
    ['B06', 'Modern Defense', '1. e4 g6'],
    ['B10', 'Caro-Kann Defense', '1. e4 c6'],
    ['B12', 'Caro-Kann: Advance', '1. e4 c6 2. d4 d5 3. e5'],
    ['B13', 'Caro-Kann: Exchange', '1. e4 c6 2. d4 d5 3. exd5 cxd5'],
    ['B20', 'Sicilian Defense', '1. e4 c5'],
    ['B30', 'Sicilian: Rossolimo', '1. e4 c5 2. Nf3 Nc6 3. Bb5'],
    ['B40', 'Sicilian: Open', '1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4'],
    ['B50', 'Sicilian: Closed', '1. e4 c5 2. Nf3 d6 3. Nc3 Nf6 4. g3'],
    ['B70', 'Sicilian: Dragon', '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6'],
    ['B90', 'Sicilian: Najdorf', '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6'],
    ['C00', 'French Defense', '1. e4 e6'],
    ['C02', 'French: Advance', '1. e4 e6 2. d4 d5 3. e5'],
    ['C03', 'French: Tarrasch', '1. e4 e6 2. d4 d5 3. Nd2'],
    ['C10', 'French: Classical', '1. e4 e6 2. d4 d5 3. Nc3 Nf6'],
    ['C20', "King's Pawn Game", '1. e4 e5'],
    ['C21', 'Center Game', '1. e4 e5 2. d4 exd4 3. Qxd4'],
    ['C23', "Bishop's Opening", '1. e4 e5 2. Bc4'],
    ['C25', 'Vienna Game', '1. e4 e5 2. Nc3'],
    ['C30', "King's Gambit", '1. e4 e5 2. f4'],
    ['C40', "King's Knight Opening", '1. e4 e5 2. Nf3'],
    ['C41', 'Philidor Defense', '1. e4 e5 2. Nf3 d6'],
    ['C42', 'Petrov Defense', '1. e4 e5 2. Nf3 Nf6'],
    ['C46', 'Three Knights Game', '1. e4 e5 2. Nf3 Nc6 3. Nc3'],
    ['C47', 'Four Knights Game', '1. e4 e5 2. Nf3 Nc6 3. Nc3 Nf6'],
    ['C50', 'Italian Game', '1. e4 e5 2. Nf3 Nc6 3. Bc4'],
    ['C51', 'Italian: Evans Gambit', '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4'],
    ['C55', 'Italian: Two Knights', '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6'],
    ['C60', 'Ruy Lopez', '1. e4 e5 2. Nf3 Nc6 3. Bb5'],
    ['C65', 'Ruy Lopez: Berlin', '1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6'],
    ['C70', 'Ruy Lopez: Morphy', '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6'],
    ['C80', 'Ruy Lopez: Open', '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Nxe4'],
    ['C88', 'Ruy Lopez: Closed', '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7'],
    ['D00', "Queen's Pawn Game", '1. d4 d5'],
    ['D02', 'London System', '1. d4 d5 2. Nf3 Nf6 3. Bf4'],
    ['D06', "Queen's Gambit", '1. d4 d5 2. c4'],
    ['D10', 'Slav Defense', '1. d4 d5 2. c4 c6'],
    ['D20', "Queen's Gambit Accepted", '1. d4 d5 2. c4 dxc4'],
    ['D30', "Queen's Gambit Declined", '1. d4 d5 2. c4 e6'],
    ['D35', 'QGD: Exchange', '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. cxd5 exd5'],
    ['D80', 'Grünfeld Defense', '1. d4 Nf6 2. c4 g6 3. Nc3 d5'],
    ['E00', 'Catalan Opening', '1. d4 Nf6 2. c4 e6 3. g3'],
    ['E12', "Queen's Indian Defense", '1. d4 Nf6 2. c4 e6 3. Nf3 b6'],
    ['E20', 'Nimzo-Indian Defense', '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4'],
    ['E60', "King's Indian Defense", '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7'],
    ['E70', "King's Indian: Classical", '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O'],
    ['E90', "King's Indian: Classical (5...c5)", '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 c5'],
  ].map(([eco, name, line]) => ({
    eco,
    name,
    line,
    sans: line.replace(/\d+\.(?:\.\.)?\s*/g, '').trim().split(/\s+/),
    fen: (() => {
      const g = new Chess();
      for (const san of line.replace(/\d+\.(?:\.\.)?\s*/g, '').trim().split(/\s+/)) {
        try { g.move(san); } catch { break; }
      }
      return g.fen();
    })(),
  }));

  document.head.insertAdjacentHTML('beforeend', '<style id="sf-overlay-style"></style>');
  document.getElementById('sf-overlay-style').textContent = window.sfOverlayCss || '';
  document.body.appendChild(document.createElement('div')).innerHTML = window.sfOverlayHtml || '';
  const overlay = document.getElementById('sf-overlay');
  if (!overlay) return;

  const el = (id) => document.getElementById(id);
  const select = el('sf-opening');
  select.innerHTML = '<option value="">Auto-detect (live board)</option>' +
    OPENINGS.map((o) => `<option value="${o.eco}">${o.eco} · ${o.name}</option>`).join('');

  let settings = { depth: 16, showArrow: true, autoAnalyze: true, arrowColor: '#81b64c', arrowWidth: 2.8, arrowOpacity: 0.9, corner: 'bottom-left', width: 300, fontScale: 1, showEval: true, showPv: true };
  let currentFen = null;
  let prevChess = null;
  let historySans = [];
  let openingMode = false;
  let selectedOpening = null;

  const core = (fen) => fen.split(' ').slice(0, 4).join(' ');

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
    for (const o of OPENINGS) {
      if (historySans.length < o.sans.length) continue;
      if (o.sans.every((san, i) => historySans[i] === san)) {
        if (!best || o.sans.length > best.sans.length) best = o;
      }
    }
    return best;
  }

  function renderOpeningInfo() {
    const box = el('sf-opening-info');
    if (selectedOpening) {
      box.innerHTML = `<b>${selectedOpening.eco} · ${selectedOpening.name}</b>: ${selectedOpening.line}<span class="sf-resume" id="sf-resume">Resume live board</span>`;
      el('sf-resume').addEventListener('click', () => { select.value = ''; select.dispatchEvent(new Event('change')); });
    } else {
      const detected = detectOpening();
      box.textContent = detected
        ? `Detected: ${detected.eco} · ${detected.name}${historySans.length ? ' (' + historySans.join(' ') + ')' : ''}`
        : 'Opening: not yet recognized';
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
    el('sf-mode').textContent = openingMode ? 'OPENING' : '';
  }

  function analyzePosition(fen) {
    if (!fen) return;
    sf.send('ucinewgame');
    sf.send(`position fen ${fen}`);
    sf.send(`go depth ${settings.depth}`);
  }

  function handleLine(line) {
    if (line.startsWith('info ') && line.includes(' score ')) {
      const score = line.match(/score (cp|mate) (-?\d+)/);
      if (score) {
        const turn = (selectedOpening ? selectedOpening.fen : currentFen || '').split(' ')[1] || 'w';
        const whiteVal = (turn === 'w' ? 1 : -1) * Number(score[2]);
        el('sf-eval').textContent = score[1] === 'mate'
          ? (whiteVal > 0 ? 'M' : '-M') + Math.abs(whiteVal)
          : (whiteVal > 0 ? '+' : '') + (whiteVal / 100).toFixed(2);
      }
      const depth = line.match(/depth (\d+)/);
      if (depth) el('sf-depth').textContent = 'depth ' + depth[1];
      const pv = line.match(/\bpv (.+)$/);
      if (pv) el('sf-pv').textContent = pvToSan(pv[1], selectedOpening ? selectedOpening.fen : currentFen);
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
    if (!openingMode) renderOpeningInfo();
  }

  select.addEventListener('change', () => {
    const entry = OPENINGS.find((o) => o.eco === select.value);
    selectedOpening = entry || null;
    openingMode = !!entry;
    el('sf-mode').textContent = openingMode ? 'OPENING' : '';
    sf.setOpeningMode(openingMode);
    if (entry) {
      analyzePosition(entry.fen);
      renderOpeningInfo();
    } else {
      renderOpeningInfo();
      if (currentFen && settings.autoAnalyze) analyzePosition(currentFen);
    }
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
  sf.onSettings(applySettings);
  sf.getSettings().then(applySettings);
  sf.currentBoard().then(handleBoard);
  window.sfToggleOverlay = () => overlay.classList.toggle('sf-hidden');
})();
