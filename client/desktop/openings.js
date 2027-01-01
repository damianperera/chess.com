const { Chess } = require('chess.js');

// Each line is the exact move sequence (from the starting position) whose next move
// is suggested while the live board matches a position in the line.
const RAW = [
  ['A01', "Nimzo-Larsen Attack", '1. b3'],
  ['A02', "Bird's Opening", '1. f4'],
  ['A04', 'Réti Opening', '1. Nf3'],
  ['A10', 'English Opening', '1. c4'],
  ['A20', "English: King's English", '1. c4 e5'],
  ['A40', "Queen's Pawn Game", '1. d4'],
  ['A45', 'Indian Defense', '1. d4 Nf6'],
  ['A50', 'Indian Game', '1. d4 Nf6 2. c4'],
  ['B00', "King's Pawn Game", '1. e4'],
  ['B01', 'Scandinavian Defense', '1. e4 d5 2. exd5 Qxd5'],
  ['B06', 'Modern Defense', '1. e4 g6 2. d4 Bg7'],
  ['B10', 'Caro-Kann Defense', '1. e4 c6 2. d4 d5'],
  ['B12', 'Caro-Kann: Advance', '1. e4 c6 2. d4 d5 3. e5'],
  ['B13', 'Caro-Kann: Exchange', '1. e4 c6 2. d4 d5 3. exd5 cxd5'],
  ['B12', 'Alien Gambit ★', '1. e4 c6 2. d4 d5 3. Nd2 dxe4 4. Nxe4 Nf6 5. Ng5 h6 6. Nxf7 Kxf7 7. Nf3'],
  ['B20', 'Sicilian Defense', '1. e4 c5 2. Nf3'],
  ['B30', 'Sicilian: Rossolimo', '1. e4 c5 2. Nf3 Nc6 3. Bb5'],
  ['B40', 'Sicilian: Open', '1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4'],
  ['B50', 'Sicilian: Closed', '1. e4 c5 2. Nf3 d6 3. Nc3 Nf6 4. g3'],
  ['B70', 'Sicilian: Dragon', '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6'],
  ['B90', 'Sicilian: Najdorf', '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6'],
  ['C00', 'French Defense', '1. e4 e6 2. d4 d5'],
  ['C02', 'French: Advance', '1. e4 e6 2. d4 d5 3. e5'],
  ['C03', 'French: Tarrasch', '1. e4 e6 2. d4 d5 3. Nd2'],
  ['C10', 'French: Classical', '1. e4 e6 2. d4 d5 3. Nc3 Nf6'],
  ['C20', "King's Pawn Game", '1. e4 e5 2. Nf3'],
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
];

function stripNumbers(line) {
  return line.replace(/\d+\.(?:\.\.)?\s*/g, '').trim().split(/\s+/);
}

const core = (fen) => fen.split(' ').slice(0, 3).join(' '); // placement + turn + castling

const OPENINGS = RAW.map(([eco, name, line], index) => {
  const sans = stripNumbers(line);
  const game = new Chess();
  const plies = [];
  let fen = game.fen();
  for (const san of sans) {
    const move = game.move(san);
    if (!move) break;
    plies.push({ fenBefore: fen, uci: move.lan, san: move.san, ply: plies.length + 1 });
    fen = game.fen();
  }
  return { id: `${eco}-${index}`, eco, name, line, sans, plies, finalFen: fen };
});

function getBookMove(opening, fen) {
  if (!opening || !fen) return null;
  const key = core(fen);
  return opening.plies.find((p) => core(p.fenBefore) === key) || null;
}

function getOpening(id) {
  return OPENINGS.find((o) => o.id === id) || null;
}

module.exports = { OPENINGS, getOpening, getBookMove };
