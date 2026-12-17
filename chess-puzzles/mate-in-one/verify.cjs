const { Chess } = require('chess.js'); // 0.10.3, same as the page
const d = require(process.argv[2]);
let bad = 0, n = 0;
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
  const mates = [];
  for (const m of c.moves({ verbose: true })) { c.move(m); if (c.in_checkmate()) mates.push(m.from + m.to + (m.promotion || '')); c.undo(); }
  const a = [...mates].sort().join(), b = [...p.sol].sort().join();
  if (a !== b) err('mate set mismatch ' + a + ' vs ' + b);
  if (new Set(mates.map(x => x.slice(0, 4))).size !== 1) err('not unique');
}
console.log('checked', n, 'problems', bad);
