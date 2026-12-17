import { Chess } from 'chess.js';
let seed = +process.argv[3] || 12345;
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

const hasMate1 = c => c.moves().some(s => s.endsWith('#'));
function orderReplies(rs) { return rs.sort((a, b) => score(b) - score(a)); function score(m) { return (m.piece === 'k' ? 3 : 0) + (m.captured ? 2 : 0) + (m.san.includes('+') ? 1 : 0); } }
// returns null if m forces mate in 2, else the refuting reply (or 'stalemate'/'mate1')
function refuteKey(c, m) {
  c.move(m);
  try {
    if (c.isCheckmate()) return 'mate1';
    const rs = c.moves({ verbose: true });
    if (!rs.length) return 'stalemate';
    for (const r of orderReplies(rs)) { c.move(r); const ok = hasMate1(c); c.undo(); if (!ok) return r; }
    return null;
  } finally { c.undo(); }
}
const VALS = VAL;
function analyse2(fen) {
  let c; try { c = new Chess(fen); } catch { return null; }
  const stm = c.turn(), opp = stm === 'w' ? 'b' : 'w';
  const rows = fen.split(' ')[0].split('/');
  if (/[pP]/.test(rows[0]) || /[pP]/.test(rows[7])) return null;
  if (c.inCheck()) return null;
  let c2; try { c2 = new Chess(fen.replace(/ [wb] /, ' ' + opp + ' ')); } catch { return null; }
  if (c2.inCheck() || c2.moves().length < 3) return null;
  const moves = c.moves({ verbose: true });
  if (moves.some(m => m.san.endsWith('#'))) return null;
  const keys = [];
  for (const m of moves) { if (refuteKey(c, m) === null) keys.push(m); if (keys.length > 2) return null; }
  if (!keys.length) return null;
  const k = keys[0];
  c.move(k);
  const replies = c.moves({ verbose: true });
  const check = c.inCheck();
  // does attacker threaten mate if it were their move again (null move)?
  c.undo();
  const attackedBy = c.attackers(k.to, opp).filter(s => c.get(s).type !== 'k');
  const sacrifice = attackedBy.length > 0 && VALS[k.piece] > (k.captured ? VALS[k.captured] : 0);
  let mat = { w: 0, b: 0 }, n = 0;
  for (const p of c.board().flat()) if (p) { mat[p.color] += VALS[p.type]; n++; }
  const checks = moves.filter(m => m.san.includes('+')).length;
  return { fen, stm, keys: keys.map(x => x.from + x.to + (x.promotion || '')), san: k.san, piece: k.piece, check, capture: !!k.captured, sacrifice, promotion: !!k.promotion, replies: replies.length, legal: moves.length, checks, n, matDiff: mat[stm] - mat[opp], defMat: mat[opp] };
}
function accept(level, a) {
  if (!a) return false;
  if (level === 'basic') return a.n >= 6 && a.n <= 12 && a.check && a.replies <= 4 && a.keys.length <= 2;
  if (level === 'hard') return a.n >= 10 && a.n <= 20 && a.keys.length === 1 && a.replies >= 2 && a.matDiff <= 8 && a.defMat >= 6 && (!a.check || a.sacrifice || ['n', 'b', 'p'].includes(a.piece) || a.replies >= 4);
  if (level === 'vhard') return a.n >= 14 && a.keys.length === 1 && a.matDiff <= 5 && a.defMat >= 10 && a.legal >= 22 && ((!a.check && a.replies >= 6) || (a.sacrifice && a.replies >= 2 && !a.capture));
}
const level = process.argv[2], want = +process.argv[4] || 40, limit = +process.argv[5] || 3e5;
const out = { w: [], b: [] }; const seen = new Set(); const t0 = Date.now();
for (const stm of (process.argv[6] || 'wb').split('')) {
  let tries = 0, an = 0; const pc = {};
  while (out[stm].length < want && tries < limit) {
    tries++;
    const B = build(level);
    const a = analyse2(toFen(B, stm)); if (a) an++;
    if (!accept(level, a)) continue;
    if ((pc[a.piece] || 0) >= want * (level === 'basic' ? 0.6 : 0.45)) continue;
    const key = a.fen.split(' ')[0]; if (seen.has(key)) continue; seen.add(key);
    pc[a.piece] = (pc[a.piece] || 0) + 1; out[stm].push(a);
  }
  console.error(level, stm, out[stm].length, 'tries', tries, 'm2', an, ((Date.now() - t0) / 1000) + 's', JSON.stringify(pc));
}
process.stdout.write(JSON.stringify(out));
