import { Chess } from 'chess.js';
let seed = 12345;
const rnd = () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = a => a[Math.floor(rnd() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const sq = (f, r) => 'abcdefgh'[f] + (r + 1);

function build(level) {
  // white-attacker frame; board[r][f]
  const B = Array.from({ length: 8 }, () => Array(8).fill(null));
  const free = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8 && !B[r][f];
  const put = (f, r, p) => { if (!free(f, r)) return false; B[r][f] = p; return true; };
  // defender king
  let kr = rnd() < 0.65 ? 7 : rnd() < 0.6 ? 6 : ri(3, 5);
  if (level === 'basic' && kr < 6) kr = 7;
  const kf = rnd() < 0.6 ? pick([0, 1, 2, 5, 6, 7]) : ri(0, 7);
  put(kf, kr, 'k');
  // shield pawns
  for (let df = -1; df <= 1; df++) {
    const f = kf + df; if (f < 0 || f > 7) continue;
    const prob = level === 'basic' ? 0.55 : 0.75;
    if (rnd() < prob) { const r = kr >= 6 ? (rnd() < 0.7 ? 6 : 5) : kr - 1; if (r >= 1 && r <= 6) put(f, r, 'p'); }
  }
  // attacker king
  let wk; do { wk = [ri(0, 7), rnd() < 0.8 ? 0 : 1]; } while (!free(...wk) || (Math.abs(wk[0] - kf) <= 1 && Math.abs(wk[1] - kr) <= 1));
  put(wk[0], wk[1], 'K');
  const cfg = {
    basic: { ap: [1, 2], dp: [0, 1], awp: [0, 3], dwp: [0, 2], aSet: ['Q', 'R', 'R', 'B', 'N'], dSet: ['r', 'b', 'n', 'q'] },
    hard: { ap: [2, 4], dp: [2, 4], awp: [2, 5], dwp: [1, 4], aSet: ['Q', 'R', 'R', 'B', 'B', 'N', 'N'], dSet: ['q', 'r', 'r', 'b', 'b', 'n', 'n'] },
    vhard: { ap: [3, 5], dp: [3, 6], awp: [3, 7], dwp: [2, 5], aSet: ['Q', 'R', 'R', 'B', 'B', 'N', 'N'], dSet: ['q', 'r', 'r', 'b', 'b', 'n', 'n'] },
  }[level];
  // attacker white pawns
  const shieldFiles = new Set();
  for (let i = 0, n = ri(...cfg.awp); i < n; i++) {
    for (let t = 0; t < 10; t++) { const f = ri(0, 7), r = rnd() < 0.08 ? 6 : ri(1, 5); if (put(f, r, 'P')) break; }
  }
  for (let i = 0, n = ri(...cfg.dwp); i < n; i++) {
    for (let t = 0; t < 10; t++) { const f = ri(0, 7), r = rnd() < 0.08 ? 1 : ri(2, 6); if (put(f, r, 'p')) break; }
  }
  const aPieces = shuffle([...cfg.aSet]).slice(0, ri(...cfg.ap));
  const dPieces = shuffle([...cfg.dSet]).slice(0, ri(...cfg.dp));
  for (const p of aPieces) {
    for (let t = 0; t < 20; t++) {
      let f, r;
      if (rnd() < 0.6) { f = kf + ri(-3, 3); r = kr + ri(-4, 1); } else { f = ri(0, 7); r = ri(0, 7); }
      if (put(f, r, p)) break;
    }
  }
  for (const p of dPieces) {
    for (let t = 0; t < 20; t++) {
      let f, r;
      if (rnd() < 0.5) { f = kf + ri(-2, 2); r = kr + ri(-2, 0); } else { f = ri(0, 7); r = ri(2, 7); }
      if (put(f, r, p)) break;
    }
  }
  return B;
}

function toFen(B, stm) {
  // stm 'w': as is. 'b': mirror ranks and swap colours
  const rows = [];
  for (let rr = 7; rr >= 0; rr--) {
    const r = stm === 'w' ? rr : 7 - rr;
    let s = '', e = 0;
    for (let f = 0; f < 8; f++) {
      let p = B[r][f];
      if (p && stm === 'b') p = p === p.toUpperCase() ? p.toLowerCase() : p.toUpperCase();
      if (!p) { e++; continue; }
      if (e) { s += e; e = 0; } s += p;
    }
    if (e) s += e; rows.push(s);
  }
  return rows.join('/') + ` ${stm} - - 0 1`;
}

function analyse(fen) {
  let c; try { c = new Chess(fen); } catch { return null; }
  const stm = c.turn();
  // pawns on back ranks
  const rows = fen.split(' ')[0].split('/');
  if (/[pP]/.test(rows[0]) || /[pP]/.test(rows[7])) return null;
  // opponent must not be in check
  const flip = fen.replace(/ [wb] /, stm === 'w' ? ' b ' : ' w ');
  let c2; try { c2 = new Chess(flip); } catch { return null; }
  if (c2.inCheck()) return null;
  if (c.inCheck()) return null;
  // defender must have moves if it were their turn (not a frozen position)
  if (c2.moves().length < 3) return null;
  const moves = c.moves({ verbose: true });
  const mates = [], checks = [];
  for (const m of moves) {
    c.move(m);
    if (c.isCheckmate()) mates.push(m); else if (c.inCheck()) checks.push(m);
    c.undo();
  }
  const mateSquares = new Set(mates.map(m => m.from + m.to));
  if (mateSquares.size !== 1) return null;
  const m = mates[0];
  // only promotion variants may duplicate; keep them all as accepted answers
  const opp = stm === 'w' ? 'b' : 'w';
  const tags = [];
  const defenders = c.attackers(m.to, opp).filter(s2 => c.get(s2).type !== 'k');
  const sacrifice = defenders.length > 0 && (VAL[m.piece] > (m.captured ? VAL[m.captured] : 0));
  if (sacrifice) tags.push('sacrifice');
  // discovered: does the moved piece itself attack the king?
  c.move(m);
  const kingSq = c.board().flat().find(p => p && p.type === 'k' && p.color === opp).square;
  const attackers = c.attackers(kingSq, stm);
  c.undo();
  const discovered = !attackers.includes(m.to) || attackers.length > 1;
  if (attackers.length > 1) tags.push('double check'); else if (!attackers.includes(m.to)) tags.push('discovered check');
  if (m.promotion) tags.push(mates.length === 1 && m.promotion !== 'q' ? 'underpromotion' : 'promotion');
  if (m.captured) tags.push('capture');
  const krank = +kingSq[1];
  if ((opp === 'b' && krank === 8 || opp === 'w' && krank === 1) && (m.piece === 'r' || m.piece === 'q') && m.to[1] === kingSq[1]) tags.push('back rank');
  // smothered: knight mate, all king neighbours occupied by own pieces
  if (m.piece === 'n' && !discovered) {
    c.move(m);
    const kf = kingSq.charCodeAt(0) - 97, kr = +kingSq[1] - 1; let smo = true;
    for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
      if (!df && !dr) continue; const f = kf + df, r = kr + dr; if (f < 0 || f > 7 || r < 0 || r > 7) continue;
      const p = c.get(sq(f, r)); if (!p || p.color !== opp) smo = false;
    }
    c.undo(); if (smo) tags.push('smothered');
  }
  // material
  let mat = { w: 0, b: 0 }, n = 0;
  for (const p of c.board().flat()) if (p) { mat[p.color] += VAL[p.type]; n++; }
  return { fen, stm, sol: mates.map(x => x.from + x.to + (x.promotion || '')), san: m.san, piece: m.piece, checks: checks.length, legal: moves.length, n, tags, sacrifice, discovered, matDiff: mat[stm] - mat[opp], defMat: mat[opp] };
}

function accept(level, a) {
  if (!a) return false;
  const special = a.sacrifice || a.discovered || a.tags.includes('underpromotion') || a.tags.includes('smothered') || a.piece === 'p';
  if (level === 'basic') return a.n >= 6 && a.n <= 11 && a.checks <= 3 && ['q', 'r'].includes(a.piece) && !a.discovered && !a.sacrifice && !a.promotion;
  const tricky = a.discovered || a.tags.includes('underpromotion') || a.tags.includes('smothered') || a.piece === 'p' || (a.sacrifice && a.piece !== 'q') || (a.piece === 'q' && !a.tags.includes('capture') && a.sacrifice);
  if (level === 'hard') return a.n >= 11 && a.n <= 20 && a.checks >= 3 && a.matDiff <= 6 && a.defMat >= 10 && (special || a.piece === 'n' || a.piece === 'b' || a.checks >= 6);
  if (level === 'vhard') return a.n >= 17 && a.checks >= 6 && a.matDiff <= 3 && a.defMat >= 16 && tricky && a.legal >= 25;
}

const out = { basic: { w: [], b: [] }, hard: { w: [], b: [] }, vhard: { w: [], b: [] } };
const want = 30;
const seen = new Set();
for (const level of ['basic', 'hard', 'vhard']) for (const stm of ['w', 'b']) {
  let tries = 0;
  const pieceCount = {};
  while (out[level][stm].length < want && tries < 4e6) {
    tries++;
    const a = analyse(toFen(build(level), stm));
    if (!accept(level, a)) continue;
    // variety: cap the share of a single mating piece type
    pieceCount[a.piece] = (pieceCount[a.piece] || 0);
    if (pieceCount[a.piece] >= want * (level === 'basic' ? 0.6 : 0.4)) continue;
    const key = a.fen.split(' ')[0]; if (seen.has(key)) continue; seen.add(key);
    pieceCount[a.piece]++;
    out[level][stm].push(a);
  }
  console.error(level, stm, out[level][stm].length, 'tries', tries, JSON.stringify(pieceCount));
}
process.stdout.write(JSON.stringify(out));
