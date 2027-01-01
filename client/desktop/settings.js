const fs = require('fs');
const path = require('path');

const DEFAULTS = {
  depth: 16,
  showArrow: true,
  autoAnalyze: true,
  arrowColor: '#81b64c',
  arrowWidth: 2.8,
  arrowOpacity: 0.9,
  corner: 'bottom-left',
  width: 300,
  fontScale: 1,
  showEval: true,
  showPv: true,
};

const NUMERIC = new Set(['depth', 'arrowWidth', 'arrowOpacity', 'width', 'fontScale']);
const BOOLEAN = new Set(['showArrow', 'autoAnalyze', 'showEval', 'showPv']);

function sanitize(patch) {
  const clean = {};
  for (const [key, value] of Object.entries(patch || {})) {
    if (!(key in DEFAULTS)) continue;
    if (NUMERIC.has(key)) {
      const n = Number(value);
      if (Number.isFinite(n)) clean[key] = n;
    } else if (BOOLEAN.has(key)) {
      clean[key] = !!value;
    } else if (key === 'arrowColor') {
      if (/^#[0-9a-f]{6}$/i.test(value)) clean[key] = value;
    } else if (key === 'corner') {
      if (['bottom-left', 'bottom-right', 'top-left', 'top-right'].includes(value)) clean[key] = value;
    }
  }
  return clean;
}

function load(userDataDir) {
  try {
    const raw = fs.readFileSync(path.join(userDataDir, 'stockfish-settings.json'), 'utf8');
    return { ...DEFAULTS, ...sanitize(JSON.parse(raw)) };
  } catch {
    return { ...DEFAULTS };
  }
}

function save(userDataDir, settings) {
  try {
    fs.mkdirSync(userDataDir, { recursive: true });
    fs.writeFileSync(path.join(userDataDir, 'stockfish-settings.json'), JSON.stringify(settings, null, 2));
  } catch {
    // Non-fatal: settings still apply for this session.
  }
}

module.exports = { DEFAULTS, sanitize, load, save };
