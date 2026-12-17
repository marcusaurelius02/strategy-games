const { Chess } = require('chess010'); // 0.10.3, same as the page
const d = require(require('path').resolve(process.argv[2]));
const mates = c => c.moves({ verbose: true }).filter(m => { c.move(m); const x = c.in_checkmate(); c.undo(); return x; });
let bad = 0, n = 0; const stats = {};
for (const lv in d) for (const side in d[lv]) for (const p of d[lv][side]) {
  n++;
  const c = new Chess();
  const v = c.validate_fen(p.fen); if (!v.valid) { bad++; console.log('invalid', p.fen, v.error); continue; }
  c.load(p.fen);
  const err = m => { bad++; console.log(lv, side, m, p.fen); };
  if (c.turn() !== side) err('wrong side');
  if (c.in_check()) err('stm in check');
  const flip = new Chess(); flip.load(p.fen.replace(/ [wb] /, side === 'w' ? ' b ' : ' w ')); if (flip.in_check()) err('opponent in check (illegal)');
  const pieces = p.fen.split(' ')[0]; const cnt = ch => pieces.split(ch).length - 1;
  if (cnt('K') !== 1 || cnt('k') !== 1 || cnt('P') > 8 || cnt('p') > 8) err('piece counts');
  if (/[pP]/.test(pieces.split('/')[0] + pieces.split('/')[7])) err('pawn on back rank');
  if (mates(c).length) err('has mate in 1');
  // full search: every first move that forces mate in 2
  const keys = [];
  for (const m of c.moves({ verbose: true })) {
    c.move(m);
    const rs = c.moves({ verbose: true });
    let ok = rs.length > 0 && !c.in_checkmate();
    if (ok) for (const r of rs) { c.move(r); const has = mates(c).length > 0; c.undo(); if (!has) { ok = false; break; } }
    c.undo();
    if (ok) keys.push(m.from + m.to + (m.promotion || ''));
  }
  // promotion duplicates collapse to from+to; compare on full strings
  const a = [...keys].sort().join(), b = [...p.sol].sort().join();
  if (a !== b) err('key set mismatch ' + a + ' vs ' + b);
  const k = lv + side; stats[k] = stats[k] || { quiet: 0, n: 0, keys2: 0 }; stats[k].n++; if (p.tags.includes('quiet')) stats[k].quiet++; if (keys.length > 1) stats[k].keys2++;
}
console.log('checked', n, 'problems', bad, JSON.stringify(stats));
