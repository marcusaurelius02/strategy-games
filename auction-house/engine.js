/* Auction House: rules, rivals and coach arithmetic. No page code in here.
   Money is counted in thousands of rupees: 84 means ₹84,000.
   Every lot has one true value V, the same for everybody. Each bidder's expert
   gives an estimate drawn evenly from V-m to V+m, where m is the margin of error. */
window.AH = (() => {
const LO = 50, HI = 150;
const rnd = Math.random, ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = a => a[Math.floor(rnd() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* off(): how far below their estimate they bid, as a share of m, in a sealed auction.
   open(): the price at which they leave an open auction. j is a -1..1 mood for the lot. */
const mid = (x, drops) => drops.length ? (x + drops[0]) / 2 : x;
const CHARS = {
  esha:   { name: 'Esha',   tag: 'Eager',      about: 'Trusts the expert and bids nearly the full estimate.',
            off: j => .1 + .15 * j, open: (x, m) => x + .1 * m },
  hari:   { name: 'Hari',   tag: 'Hot-headed', about: 'Hates losing. Bids higher after every lot that gets away.',
            off: (j, s) => .55 + .1 * j - .2 * Math.min(4, s), open: (x, m, j, d, n, s) => x + (-.3 + .15 * Math.min(4, s)) * m },
  farah:  { name: 'Farah',  tag: 'Follower',   about: 'In an open auction, stays in while plenty of others do.',
            off: j => .4 + .15 * j, open: (x, m, j, d, n) => x + (-.35 + .17 * n) * m },
  nikhil: { name: 'Nikhil', tag: 'New',        about: 'Hard to predict. Sometimes careful, sometimes wild.',
            off: j => .5 + .55 * j, open: (x, m, j) => x + .4 * j * m },
  dev:    { name: 'Dev',    tag: 'Dealer',     about: 'A professional. Always leaves room for error.',
            off: j => .92 + .06 * j, open: (x, m, j, d) => mid(x, d) },
  cyrus:  { name: 'Cyrus',  tag: 'Careful',    about: 'Bids low and rarely wins. Rarely loses money either.',
            off: j => 1.2 + .1 * j, open: (x, m, j, d) => mid(x, d) - .3 * m }
};
const IDS = Object.keys(CHARS);
/* skill 0..1 pulls every rival towards the dealer's habits */
const sealedBid = (id, x, m, j, skill, streak) => {
  const f = CHARS[id].off(j, streak || 0), b = Math.round(x - (f + (.92 - f) * skill) * m);
  return b < 5 ? 0 : b;
};
const openLimit = (id, x, m, j, skill, streak, drops, others) => {
  const a = CHARS[id].open(x, m, j, drops, others, streak || 0);
  return a + (mid(x, drops) - a) * skill;
};

const LOTS = [
  ['chest', 'Locked sea chest'], ['clock', 'Grandfather clock'], ['vase', 'Painted palace vase'], ['gramophone', 'Brass-horn gramophone'],
  ['carpet', 'Rolled-up carpet'], ['painting', 'Unsigned river painting'], ['telescope', 'Ship captain’s telescope'], ['casket', 'Sealed jewel box'],
  ['chest', 'Trunk from an old haveli'], ['clock', 'Clock that has stopped'], ['vase', 'Vase with a hairline crack'], ['gramophone', 'Gramophone from a film set'],
  ['carpet', 'Carpet nobody has unrolled'], ['painting', 'Painting found in an attic'], ['telescope', 'Telescope with a crest'], ['casket', 'Jewel box with no key']
];
const est = (V, m) => ri(V - m, V + m);
/* spec may fix any part: V, m, mine, rivals:[[id, estimate, mood]] */
function makeLot(o) {
  const V = o.V ?? ri(LO, HI), m = o.m ?? pick([10, 20, 20, 30]);
  const [art, name] = o.item || pick(LOTS);
  const rivals = (o.rivals || o.room.map(id => [id])).map(([id, x, j]) => ({ id, x: x ?? est(V, m), j: j ?? rnd() * 2 - 1 }));
  return { V, m, art, name, format: o.format || 'sealed', mine: [o.mine ?? est(V, m)], second: o.second ?? est(V, m), rivals, tie: rnd() };
}
/* evening of n lots; rivals come and go so the crowd changes */
function makeEvening({ n, rivals, format }) {
  const items = shuffle(LOTS.slice(0, 8)).concat(shuffle(LOTS.slice(8)));
  const cast = shuffle(IDS).slice(0, rivals);
  return { cast, lots: Array.from({ length: n }, (_, i) => makeLot({
    item: items[i % items.length], room: shuffle(cast).slice(0, ri(Math.max(2, rivals - 2), rivals)),
    format: format === 'mixed' ? (i % 2 ? 'open' : 'sealed') : format })) };
}

/* where the true value can be, given what you have been told */
function span(ests, m) { return [Math.max(LO, Math.max(...ests) - m), Math.min(HI, Math.min(...ests) + m)]; }
const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
const guess = ests => mean([Math.min(...ests), Math.max(...ests)]);

/* Sealed coach: imagine the lot thousands of times, given your estimates and this
   room's habits, and record what each possible bid would have done. */
function odds(lot, ests, skill, streaks, N = 4000) {
  const [a, b] = span(ests, lot.m), lo = Math.max(1, Math.round(a - lot.m * 1.5)), hi = Math.round(b) + 1;
  const win = new Float64Array(hi - lo + 1), sum = new Float64Array(hi - lo + 1);
  for (let k = 0; k < N; k++) {
    const V = ri(a, b); let top = 0;
    for (const r of lot.rivals) top = Math.max(top, sealedBid(r.id, est(V, lot.m), lot.m, rnd() * 2 - 1, skill, streaks[r.id]));
    for (let p = Math.max(lo, top); p <= hi; p++) { const w = p === top ? .5 : 1; win[p - lo] += w; sum[p - lo] += w * (V - p); }
  }
  let best = lo; const ev = p => sum[clamp(p, lo, hi) - lo] / N;
  for (let p = lo; p <= hi; p++) if (ev(p) > ev(best) + 1e-9) best = p;
  return { lo, hi, best, bestEv: ev(best), ev, chance: p => p < lo ? 0 : win[clamp(p, lo, hi) - lo] / N,
    ifWin: p => { const i = clamp(p, lo, hi) - lo; return win[i] ? sum[i] / win[i] + (p > hi ? hi - p : 0) : 0; } };
}
/* Open coach: the first person to leave had about the lowest estimate, you may have
   the highest, and the truth is most likely halfway between. */
const openAdvice = (ests, m, drops) => {
  const [a, b] = span(ests, m), g = guess(ests);
  return Math.round(clamp(drops.length ? (g + drops[0]) / 2 : g, a, b));
};

/* results. bids: {id: amount}; 0 or missing means no bid */
function settleSealed(lot, bids) {
  const top = Math.max(0, ...Object.values(bids));
  if (!top) return { winner: null, price: 0, bids };
  const w = Object.keys(bids).filter(k => bids[k] === top);
  return { winner: w[Math.floor(lot.tie * w.length)], price: top, bids };
}
const rivalBids = (lot, skill, streaks) => Object.fromEntries(lot.rivals.map(r => [r.id, sealedBid(r.id, r.x, lot.m, r.j, skill, streaks[r.id])]));

/* Open auction, one price step at a time. youStay(price, state) is asked by the caller. */
function openGame(lot, skill, streaks, ests) {
  const start = Math.max(5, Math.round(guess(ests) - 2.6 * lot.m));
  const g = { price: start, start, active: lot.rivals.map(r => r.id).concat('you'), drops: [], out: {}, done: false, winner: null };
  const finish = w => { g.done = true; g.winner = w; };
  const leave = ids => {
    g.active = g.active.filter(k => !ids.includes(k));
    for (const k of ids) { g.out[k] = g.price; g.drops.push(g.price); }
    if (g.active.length === 1) finish(g.active[0]);
    else if (!g.active.length) { const w = ids[Math.floor(lot.tie * ids.length)]; delete g.out[w]; finish(w); }
  };
  g.dropYou = () => { if (!g.done && g.active.includes('you')) leave(['you']); };
  /* who leaves at this price? one at a time, lowest limit first, so each can react to the last */
  g.settle = () => {
    if (g.done) return null;
    const c = lot.rivals.filter(r => g.active.includes(r.id))
      .map(r => [openLimit(r.id, r.x, lot.m, r.j, skill, streaks[r.id], g.drops, g.active.length - 1), r.id]).filter(q => q[0] < g.price).sort((p, q) => p[0] - q[0]);
    if (!c.length) return null;
    leave([c[0][1]]); return c[0][1];
  };
  g.tick = () => { if (!g.done) g.price++; };
  return g;
}

const fmt = v => (v < 0 ? '−' : '') + '₹' + (Math.abs(Math.round(v)) * 1000).toLocaleString('en-IN');
const signed = v => (Math.round(v) > 0 ? '+' : '') + fmt(v);
return { LO, HI, CHARS, IDS, LOTS, rnd, ri, pick, shuffle, clamp, est, makeLot, makeEvening, span, guess, odds, openAdvice, sealedBid, rivalBids, settleSealed, openGame, fmt, signed, mean };
})();
