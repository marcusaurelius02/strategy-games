/* First Trick bridge engine: dealing, a simple bidding system (the one the lessons teach),
   card-play heuristics for the computer players and the coach, and duplicate scoring.
   Cards are numbers 0..51: suit = c/13|0 (0 clubs, 1 diamonds, 2 hearts, 3 spades), rank = c%13 (0 is a 2, 12 is an ace).
   Seats: 0 North, 1 East, 2 South (you), 3 West. Bids are strings: "1C".."7N", "P", "X", "XX". */
(function (G) {
'use strict';
const SYM = ['♣', '♦', '♥', '♠', 'NT'], SL = 'CDHSN', RK = '23456789TJQKA';
const SEATS = ['N', 'E', 'S', 'W'], SEATN = ['North', 'East', 'South', 'West'];
const suitOf = c => c / 13 | 0, rankOf = c => c % 13;
const rankName = r => RK[r] === 'T' ? '10' : RK[r];
const cardName = c => rankName(rankOf(c)) + SYM[suitOf(c)];
const side = s => s % 2;
const nm = s => SYM[s];

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function sortHand(h) { return h.slice().sort((a, b) => b - a); }
function deal(r) {
  r = r || Math.random; const d = [...Array(52).keys()];
  for (let i = 51; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return [0, 1, 2, 3].map(i => sortHand(d.slice(i * 13, i * 13 + 13)));
}
const hcp = h => h.reduce((t, c) => t + Math.max(0, rankOf(c) - 8), 0);
const lens = h => { const L = [0, 0, 0, 0]; h.forEach(c => L[suitOf(c)]++); return L; };
function isBal(L) { const s = L.slice().sort((a, b) => b - a).join(''); return s === '4333' || s === '4432' || s === '5332'; }
const has = (h, s, r) => h.includes(s * 13 + r);
function stopper(h, s) {
  const L = lens(h)[s];
  return has(h, s, 12) || (has(h, s, 11) && L >= 2) || (has(h, s, 10) && L >= 3) || (has(h, s, 9) && L >= 4);
}
function shortPts(L, fit) { let p = 0; L.forEach((n, s) => { if (s !== fit) p += n === 0 ? 3 : n === 1 ? 2 : n === 2 ? 1 : 0; }); return p; }
function feat(h) {
  const L = lens(h), p = hcp(h);
  return { h, hcp: p, L, bal: isBal(L), lp: p + L.reduce((t, n) => t + Math.max(0, n - 4), 0), sp: s => p + shortPts(L, s), aces: [0, 1, 2, 3].filter(s => has(h, s, 12)).length,
    longest: [3, 2, 1, 0].reduce((b, s) => L[s] > L[b] ? s : b, 3) };
}

/* ---------- bids and auctions ---------- */
const isCall = b => /^\d/.test(b);
const bLvl = b => +b[0], bSt = b => SL.indexOf(b[1]);
const bRank = b => (bLvl(b) - 1) * 5 + bSt(b);
const bStr = r => (Math.floor(r / 5) + 1) + SL[r % 5];
const mk = (l, s) => l + SL[s];
function bidName(b) { if (b === 'P') return 'Pass'; if (b === 'X') return 'Double'; if (b === 'XX') return 'Redouble'; return b[0] + SYM[bSt(b)]; }
function lastBid(auc) { for (let i = auc.length - 1; i >= 0; i--) if (isCall(auc[i].b)) return auc[i]; return null; }
function legalCalls(auc, seat) {
  const lb = lastBid(auc), out = ['P'];
  for (let r = lb ? bRank(lb.b) + 1 : 0; r < 35; r++) out.push(bStr(r));
  const nonP = auc.filter(a => a.b !== 'P'), last = nonP[nonP.length - 1];
  if (last && side(last.seat) !== side(seat)) { if (isCall(last.b)) out.push('X'); else if (last.b === 'X') out.push('XX'); }
  return out;
}
function auctionOver(auc) {
  if (auc.length < 4) return false;
  const t = auc.slice(-3).every(a => a.b === 'P');
  return t && (auc.length >= 4) && (lastBid(auc) ? true : auc.length >= 4 && auc.slice(-4).every(a => a.b === 'P'));
}
function contractOf(auc) {
  const lb = lastBid(auc); if (!lb) return null;
  let dbl = 0; for (const a of auc.slice(auc.indexOf(lb) + 1)) { if (a.b === 'X') dbl = 1; if (a.b === 'XX') dbl = 2; }
  const st = bSt(lb.b), decl = auc.find(a => isCall(a.b) && side(a.seat) === side(lb.seat) && bSt(a.b) === st).seat;
  return { lvl: bLvl(lb.b), st, dbl, decl, bid: lb.b };
}
function contractName(ct) { if (!ct) return 'Passed out'; return ct.lvl + SYM[ct.st] + (ct.dbl === 1 ? ' doubled' : ct.dbl === 2 ? ' redoubled' : '') + ' by ' + SEATN[ct.decl]; }

/* What a seat has shown so far, from the public meanings of its calls. */
function know(auc, seat) {
  const k = { min: 0, max: 37, L: [0, 0, 0, 0], bal: false, aces: null };
  for (const a of auc) if (a.seat === seat && a.s) {
    const s = a.s;
    if (s.min != null) k.min = Math.max(k.min, s.min);
    if (s.max != null) k.max = Math.min(k.max, s.max);
    if (k.max < k.min) k.max = k.min + 2;
    if (s.L) s.L.forEach((n, i) => { if (n) k.L[i] = Math.max(k.L[i], n); });
    if (s.bal) k.bal = true;
    if (s.aces != null) k.aces = s.aces;
  }
  return k;
}
function rangeText(s) {
  if (s.min == null && s.max == null) return '';
  if (s.max == null || s.max >= 37) return s.min + '+ points';
  if (!s.min) return 'at most ' + s.max + ' points';
  return s.min + '–' + s.max + ' points';
}
function describe(s) {
  if (!s) return '';
  if (s.text) return s.text;
  const parts = []; const r = rangeText(s); if (r) parts.push(r);
  if (s.L) s.L.forEach((n, i) => { if (n) parts.push(n + '+ ' + nm(i)); });
  if (s.bal) parts.push('balanced hand');
  return parts.join(', ');
}

/* ---------- context of a call ---------- */
function ctx(auc, seat) {
  const pa = (seat + 2) % 4, lho = (seat + 1) % 4, rho = (seat + 3) % 4;
  const nonP = auc.filter(a => a.b !== 'P');
  const ours = nonP.filter(a => side(a.seat) === side(seat)), opp = nonP.filter(a => side(a.seat) !== side(seat));
  const mine = ours.filter(a => a.seat === seat), pas = ours.filter(a => a.seat === pa);
  const first = nonP.find(a => isCall(a.b));
  const lb = lastBid(auc);
  const c = { auc, seat, pa, lho, rho, ours, opp, mine, pas, first, lb, legal: new Set(legalCalls(auc, seat)),
    K: know(auc, pa), M: know(auc, seat), seq: ours.map(a => a.b).join('-'), last: auc[auc.length - 1] };
  c.paLast = pas[pas.length - 1]; c.myLast = mine[mine.length - 1];
  c.oursLast = lb && side(lb.seat) === side(seat);
  c.rhoActed = auc.length > 0 && auc[auc.length - 1].b !== 'P';
  if (!first) c.phase = 'open';
  else if (first.seat === pa) c.phase = !mine.length ? (opp.length ? 'respInt' : 'resp') : 'gen';
  else if (first.seat === seat) c.phase = mine.length === 1 && pas.length === 1 && !opp.length ? 'rebid' : 'gen';
  else c.phase = !ours.length ? 'over' : (!mine.length && pas.length === 1 ? 'adv' : 'gen');
  // forcing: partner's last call forces me to bid if the opponent on my right passed
  c.forced = !!(c.paLast && c.paLast.s && c.paLast.s.f && auc.length >= 2 && auc[auc.length - 1].b === 'P' && auc[auc.length - 2] === c.paLast);
  c.gf = ours.some(a => a.s && a.s.gf);
  return c;
}

/* ---------- the rule book ---------- */
// A rule: { b: bid, t: test(H), s: what it shows, w: coach's reason }.
function rules(c) {
  const R = [], add = (b, t, s, w) => R.push({ b, t, s, w });
  const fb = c.first && c.first.b;
  if (c.phase === 'open') {
    add('2C', H => H.hcp >= 22, { min: 22, f: 1, gf: 1, text: '22+ points, the strong opening (says nothing about clubs)' }, 'With 22 or more points open 2♣, the one strong opening. Partner must answer.');
    add('2N', H => H.bal && H.hcp >= 20 && H.hcp <= 21, { min: 20, max: 21, bal: 1 }, 'A balanced 20–21 opens 2NT.');
    add('1N', H => H.bal && H.hcp >= 15 && H.hcp <= 17, { min: 15, max: 17, bal: 1 }, 'A balanced 15–17 opens 1NT. It describes your hand in one bid.');
    add('1S', H => H.hcp >= 12 && H.L[3] >= 5 && H.L[3] >= H.L[2], { min: 12, max: 21, L: [0, 0, 0, 5] }, 'With 12+ points and five or more spades, open 1♠.');
    add('1H', H => H.hcp >= 12 && H.L[2] >= 5, { min: 12, max: 21, L: [0, 0, 5, 0] }, 'With 12+ points and five or more hearts, open 1♥.');
    add('1D', H => H.hcp >= 12 && (H.L[1] > H.L[0] || (H.L[1] === H.L[0] && H.L[1] >= 4)), { min: 12, max: 21, L: [0, 3, 0, 0] }, 'With 12+ points and no five-card major, open your longer minor. With four of each minor, open 1♦.');
    add('1C', H => H.hcp >= 12, { min: 12, max: 21, L: [3, 0, 0, 0] }, 'With 12+ points and no five-card major, open your longer minor. With three of each, open 1♣.');
    for (const s of [3, 2, 1]) add(mk(2, s), H => H.hcp >= 5 && H.hcp <= 10 && H.L[s] === 6, { min: 5, max: 10, L: [0, 0, 0, 0].map((x, i) => i === s ? 6 : 0) }, 'A weak two: six good cards in ' + nm(s) + ' and only 5–10 points. It makes life hard for the other side.');
    for (const s of [3, 2, 1, 0]) add(mk(3, s), H => H.hcp >= 5 && H.hcp <= 10 && H.L[s] >= 7, { min: 5, max: 10, L: [0, 0, 0, 0].map((x, i) => i === s ? 7 : 0) }, 'A pre-empt: seven cards in ' + nm(s) + ' and a weak hand. You take bidding space away from the opponents.');
    add('P', () => true, { max: 11, text: 'not enough to open (under 12 points)' }, 'Under 12 points and no long suit for a weak opening: pass.');
    return R;
  }
  const respPhase = c.phase === 'resp';
  if (respPhase) {
    if (fb === '1H' || fb === '1S') {
      const M = bSt(fb);
      add('P', H => H.hcp < 6, { max: 5 }, 'Under 6 points: pass, even with support. Game is unlikely.');
      add(mk(2, M), H => H.L[M] >= 3 && H.sp(M) <= 10, { min: 6, max: 10, L: lsup(M, 3) }, 'Three or more ' + nm(M) + ' and 6–10 points (counting shortness): raise to 2' + nm(M) + '.');
      add(mk(3, M), H => H.L[M] >= 3 && H.sp(M) <= 12, { min: 11, max: 12, L: lsup(M, 3) }, 'Support with 11–12: jump to 3' + nm(M) + ', an invitation to game.');
      add(mk(4, M), H => H.L[M] >= 3, { min: 13, max: 16, L: lsup(M, 3) }, 'Support and 13+ points: bid game in ' + nm(M) + ' straight away.');
      if (M === 2) add('1S', H => H.L[3] >= 4, { min: 6, L: [0, 0, 0, 4], f: 1 }, 'Show a four-card spade suit at the one level. A new suit by the responder is forcing.');
      add('1N', H => H.hcp <= 10, { min: 6, max: 10, text: '6–10 points, no fit' }, 'No fit and 6–10 points: 1NT.');
      add('2N', H => H.bal && H.hcp <= 12, { min: 11, max: 12, bal: 1 }, 'Balanced 11–12 and no fit: 2NT invites game.');
      add('3N', H => H.bal && H.hcp <= 15, { min: 13, max: 15, bal: 1 }, 'Balanced 13–15 and no fit: bid 3NT.');
      for (const s of [2, 1, 0]) if (s !== M) add(mk(2, s), H => H.L[s] >= (s === 2 ? 5 : 4) && H.L[s] === Math.max(...H.L.filter((x, i) => i !== M)), { min: 10, L: lsup(s, s === 2 ? 5 : 4), f: 1 }, 'With 10+ points show your own suit at the two level.');
    } else if (fb === '1C' || fb === '1D') {
      const m = bSt(fb);
      add('P', H => H.hcp < 6, { max: 5 }, 'Under 6 points: pass.');
      add('1S', H => H.L[3] >= 4 && H.L[3] > H.L[2], { min: 6, L: [0, 0, 0, 4], f: 1 }, 'Look for a major fit first: bid your four-card spade suit.');
      add('1H', H => H.L[2] >= 4, { min: 6, L: [0, 0, 4, 0], f: 1 }, 'Look for a major fit first: bid your four-card heart suit (with four of each major, hearts first).');
      add('1S', H => H.L[3] >= 4, { min: 6, L: [0, 0, 0, 4], f: 1 }, 'Look for a major fit first: bid spades.');
      if (m === 0) add('1D', H => H.L[1] >= 4, { min: 6, L: [0, 4, 0, 0], f: 1 }, 'No major to show: bid your diamonds at the one level.');
      add(mk(2, m), H => H.L[m] >= (m ? 4 : 5) && H.hcp <= 10, { min: 6, max: 10, L: lsup(m, m ? 4 : 5) }, 'Good support for partner\'s minor and 6–10: raise to 2' + nm(m) + '.');
      add(mk(3, m), H => H.L[m] >= (m ? 4 : 5) && H.hcp <= 12 && !H.bal, { min: 11, max: 12, L: lsup(m, m ? 4 : 5) }, 'Support and 11–12: jump to 3' + nm(m) + '.');
      add('1N', H => H.hcp <= 10, { min: 6, max: 10, text: '6–10 points, no four-card major' }, '6–10 points and no four-card major: 1NT.');
      add('2N', H => H.bal && H.hcp <= 12, { min: 11, max: 12, bal: 1 }, 'Balanced 11–12: 2NT invites game.');
      add('3N', H => H.bal && H.hcp <= 15, { min: 13, max: 15, bal: 1 }, 'Balanced 13–15: bid 3NT.');
      if (m === 1) add('2C', H => H.L[0] >= 4, { min: 10, L: [4, 0, 0, 0], f: 1 }, 'With 10+ points show your clubs at the two level.');
      add('3N', H => H.hcp <= 17, { min: 13, text: '13+ points, game in no trumps' }, 'Enough for game and no major fit: 3NT.');
    } else if (fb === '1N') {
      add('2C', H => H.hcp >= 8 && (H.L[2] === 4 || H.L[3] === 4) && H.L[2] < 5 && H.L[3] < 5, { min: 8, f: 1, text: 'Stayman: asks opener for a four-card major (8+ points)' }, 'Stayman: with 8+ points and a four-card major, bid 2♣ to ask partner for a major.');
      for (const s of [3, 2]) add(mk(4, s), H => H.L[s] >= 6 && H.hcp >= 10 && H.hcp <= 15, { min: 10, max: 15, L: lsup(s, 6) }, 'Six-card major and game values: bid game in it.');
      for (const s of [3, 2]) add(mk(3, s), H => H.L[s] >= 5 && H.hcp >= 10, { min: 10, L: lsup(s, 5), f: 1 }, 'Five-card major and game values: jump to 3' + nm(s) + '. Partner picks 4' + nm(s) + ' with three cards, else 3NT.');
      for (const s of [3, 2, 1]) add(mk(2, s), H => H.L[s] >= 5 && H.hcp <= 7, { max: 7, L: lsup(s, 5), stop: 1, text: '0–7 points and 5+ ' + nm(s) + ': partner should pass' }, 'Weak with a five-card suit: bid 2' + nm(s) + ' to play there. Partner passes.');
      add('P', H => H.hcp <= 7, { max: 7 }, 'With 0–7 points there is no game (15–17 + 7 is under 25): pass.');
      add('2N', H => H.hcp <= 9, { min: 8, max: 9, text: '8–9 points, invites 3NT' }, '8–9 points: 2NT invites partner to bid game with a maximum.');
      add('3N', H => H.hcp <= 17, { min: 10, max: 17, text: '10–17 points, game in no trumps' }, '10+ points opposite 15–17 makes 25: bid 3NT.');
      add('6N', H => H.bal, { min: 18, text: 'a slam' }, '18+ opposite 15–17 makes 33+: bid the slam.');
    } else if (fb === '2N') {
      for (const s of [3, 2]) add(mk(4, s), H => H.L[s] >= 6 && H.hcp >= 5 && H.hcp <= 10, { min: 5, max: 10, L: lsup(s, 6) }, 'Six-card major and 5+ points: game in your major.');
      add('P', H => H.hcp <= 4, { max: 4 }, 'Under 5 points: pass.');
      add('3N', H => H.hcp <= 11, { min: 5, max: 11 }, '5+ points opposite 20–21 makes 25: bid 3NT.');
      add('6N', () => true, { min: 12, text: 'a slam' }, '12+ opposite 20–21 makes 32+: slam.');
    } else if (fb === '2C') {
      add('2D', () => true, { text: 'waiting reply: says nothing about diamonds' }, 'After 2♣ you must answer. 2♦ is the waiting reply: it says "tell me more".');
    } else if (/^2[DHS]$/.test(fb)) {
      const s = bSt(fb);
      if (s > 1) add(mk(4, s), H => H.L[s] >= 3 && H.sp(s) >= 16, { min: 16, L: lsup(s, 3) }, 'Support and 16+ opposite a weak two: game.');
      add('3N', H => H.hcp >= 17 && H.bal, { min: 17, bal: 1 }, 'A strong balanced hand: 3NT.');
      add('P', () => true, { max: 15 }, 'Partner is weak (5–10). Without 16+ points, pass.');
    } else if (/^3[CDHS]$/.test(fb)) {
      const s = bSt(fb);
      if (s > 1) add(mk(4, s), H => H.L[s] >= 2 && H.hcp >= 16, { min: 16 }, 'With 16+ and a couple of trumps, raise the pre-empt to game.');
      add('3N', H => H.hcp >= 17 && s < 2 && H.bal, { min: 17 }, 'A strong balanced hand: try 3NT.');
      add('P', () => true, { max: 15 }, 'Partner has a weak hand with a long suit. Pass unless you are very strong.');
    }
    return R;
  }
  // after an opponent's action, responder's first call
  if (c.phase === 'respInt' && /^1[CDHS]$/.test(fb)) {
    const s0 = bSt(fb), ob = c.opp[c.opp.length - 1];
    if (ob.b === 'X') add('XX', H => H.hcp >= 10, { min: 10, text: '10+ points (after their double)' }, 'Their double is for takeout. With 10+ points redouble: our side has most of the points.');
    const lvlFor = s => { for (let l = 1; l <= 4; l++) if (c.legal.has(mk(l, s))) return l; return 9; };
    const rl = lvlFor(s0);
    if (s0 >= 2) {
      add(mk(rl, s0), H => H.L[s0] >= 3 && H.sp(s0) >= 6 && H.sp(s0) <= 10 && rl <= 3, { min: 6, max: 10, L: lsup(s0, 3) }, 'Support and 6–10 points: raise partner as cheaply as you can, even over their bid.');
      if (rl <= 3) add(mk(rl + 1, s0), H => H.L[s0] >= 3 && H.sp(s0) >= 11 && H.sp(s0) <= 12 && rl + 1 <= 3, { min: 11, max: 12, L: lsup(s0, 3) }, 'Support and 11–12: jump raise to invite game.');
      add(mk(4, s0), H => H.L[s0] >= 3 && H.sp(s0) >= 13 && c.legal.has(mk(4, s0)), { min: 13, L: lsup(s0, 3) }, 'Support and 13+: bid game.');
    }
    if (ob.b !== 'X') {
      const os = bSt(ob.b);
      if (os < 4) add('1N', H => H.hcp >= 6 && H.hcp <= 10 && stopper(H.h, os), { min: 6, max: 10, text: '6–10 points with a stopper in their suit' }, '6–10 points and a stopper (a sure trick) in their suit: 1NT.');
    }
    for (const s of [3, 2, 1, 0]) if (s !== s0) {
      if (c.legal.has(mk(1, s))) add(mk(1, s), H => H.hcp >= 6 && H.L[s] >= 4, { min: 6, L: lsup(s, 4), f: 1 }, 'Show your four-card suit at the one level.');
      else if (c.legal.has(mk(2, s))) add(mk(2, s), H => H.hcp >= 10 && H.L[s] >= 5, { min: 10, L: lsup(s, 5), f: 1 }, 'With 10+ and a five-card suit, bid it at the two level.');
    }
    if (s0 < 2) { const ml = lvlFor(s0); add(mk(ml, s0), H => H.L[s0] >= 4 && H.hcp >= 6 && H.hcp <= 10 && ml <= 3, { min: 6, max: 10, L: lsup(s0, 4) }, 'Support for partner\'s minor: raise.'); }
    add('3N', H => H.hcp >= 13 && H.bal && c.legal.has('3N') && (ob.b === 'X' || bSt(ob.b) === 4 || stopper(H.h, bSt(ob.b))), { min: 13, bal: 1 }, 'Game values, balanced, their suit stopped: 3NT.');
    add('P', () => true, { max: 10, text: 'nothing clear to bid' }, 'Nothing fits: pass for now. Partner gets another turn.');
    return R;
  }
  if (c.phase === 'rebid') {
    const s0 = bSt(fb), rb = c.paLast.b, rs = isCall(rb) ? bSt(rb) : -1, rl = isCall(rb) ? bLvl(rb) : 0;
    if (fb === '1N') {
      if (rb === '2C') {
        add('2H', H => H.L[2] >= 4, { L: [0, 0, 4, 0], text: 'four hearts (reply to Stayman)' }, 'Partner asked for a major: you have four hearts, so bid 2♥.');
        add('2S', H => H.L[3] >= 4, { L: [0, 0, 0, 4], text: 'four spades (reply to Stayman)' }, 'Partner asked for a major: you have four spades, so bid 2♠.');
        add('2D', () => true, { text: 'no four-card major (reply to Stayman)' }, 'No four-card major: bid 2♦, the "no" answer.');
      } else if (rb === '3H' || rb === '3S') {
        add(mk(4, rs), H => H.L[rs] >= 3, { L: lsup(rs, 3) }, 'Three-card support for partner\'s five-card major: 4' + nm(rs) + '.');
        add('3N', () => true, { L: lsup(rs, 0), text: 'only two cards in partner\'s major' }, 'Only two cards in partner\'s major: 3NT.');
      } else if (rb === '2N') {
        add('3N', H => H.hcp >= 16, { min: 16, max: 17 }, 'Maximum (16–17): accept the invitation.');
        add('P', () => true, { min: 15, max: 15 }, 'Minimum (15): decline the invitation.');
      } else if (/^2[DHS]$/.test(rb)) add('P', () => true, {}, 'Partner is signing off: pass.');
      return R;
    }
    if (fb === '2C' && rb === '2D') {
      add('2N', H => H.bal && H.hcp <= 24, { min: 22, max: 24, bal: 1 }, 'Balanced 22–24: 2NT.');
      add('3N', H => H.bal && H.hcp <= 27, { min: 25, max: 27, bal: 1 }, 'Balanced 25–27: 3NT.');
      for (const s of [3, 2]) add(mk(2, s), H => H.L[s] >= 5 && H.L[s] >= Math.max(...H.L), { L: lsup(s, 5), gf: 1, f: 1 }, 'Show your long suit. The partnership is now committed to game.');
      for (const s of [1, 0]) add(mk(3, s), H => H.L[s] >= 5, { L: lsup(s, 5), gf: 1, f: 1 }, 'Show your long suit.');
      add('2N', () => true, { min: 22, text: 'strong hand' }, 'Show the strong hand with 2NT.');
      return R;
    }
    if (!/^1[CDHS]$/.test(fb)) return R;
    const paSup = rs >= 0 && rs < 4 && rs !== s0;
    // after a raise of my suit
    if (rs === s0 && rl === 2) {
      add(mk(4, s0), H => H.lp >= 19 && s0 >= 2, { min: 19 }, '19+ opposite 6–10: bid game.');
      add('3N', H => H.lp >= 19 && s0 < 2 && H.bal, { min: 19 }, 'Strong opposite a minor raise: 3NT.');
      add(mk(3, s0), H => H.lp >= 16, { min: 16, max: 18 }, '16–18: invite game by bidding 3. Partner goes on with the top of the range.');
      add('P', () => true, { max: 15 }, 'Minimum (12–15) opposite 6–10: no game. Pass.');
    } else if (rs === s0 && rl === 3) {
      add(mk(4, s0), H => H.lp >= 14 && s0 >= 2, { min: 14 }, 'Partner invites with 11–12. With 14+ accept.');
      add('3N', H => H.lp >= 14 && s0 < 2, { min: 14 }, 'Accept with 3NT.');
      add('P', () => true, { max: 13 }, 'Minimum: decline the invitation and pass.');
    } else if (rb === '1N') {
      add('P', H => H.bal && H.hcp <= 14, { max: 14 }, 'Balanced minimum and partner has 6–10: pass.');
      add(mk(2, s0), H => H.L[s0] >= 6 && H.hcp <= 15, { max: 15, L: lsup(s0, 6) }, 'Six-card suit, minimum: rebid it at the two level.');
      add(mk(3, s0), H => H.L[s0] >= 6 && H.hcp >= 15 && H.hcp <= 18 && H.lp >= 16, { min: 16, max: 18, L: lsup(s0, 6) }, 'Six-card suit and 16–18: jump in it.');
      for (const s of [2, 1, 0]) if (s < s0) add(mk(2, s), H => H.L[s] >= 4, { max: 18, L: lsup(s, 4) }, 'Show a second suit, cheaper than your first.');
      add('2N', H => H.hcp >= 18 && H.bal, { min: 18, max: 19 }, '18–19 balanced: invite with 2NT.');
      add(mk(2, s0), H => H.L[s0] >= 5, { max: 15 }, 'Rebid your five-card suit.');
      add('P', () => true, {}, 'Nothing better: pass.');
    } else if (paSup && rl === 1) {
      if (rs >= 2) {
        add(mk(4, rs), H => H.L[rs] >= 4 && H.sp(rs) >= 19, { min: 19, L: lsup(rs, 4) }, 'Four-card support and 19+: jump to game.');
        add(mk(3, rs), H => H.L[rs] >= 4 && H.sp(rs) >= 16, { min: 16, max: 18, L: lsup(rs, 4) }, 'Four-card support and 16–18: jump raise to invite.');
        add(mk(2, rs), H => H.L[rs] >= 4, { max: 15, L: lsup(rs, 4) }, 'Four-card support and a minimum: raise to 2' + nm(rs) + '.');
      }
      if (rs < 3 && s0 < 3) add('1S', H => H.L[3] >= 4 && c.legal.has('1S'), { L: [0, 0, 0, 4], max: 18 }, 'Show your four spades at the one level.');
      if (rs < 2 && s0 < 2 && c.legal.has('1H')) add('1H', H => H.L[2] >= 4, { L: [0, 0, 4, 0], max: 18 }, 'Show your four hearts at the one level.');
      add('1N', H => H.bal && H.hcp <= 14, { min: 12, max: 14, bal: 1 }, 'Balanced 12–14: rebid 1NT.');
      add('2N', H => H.bal && H.hcp >= 18 && H.hcp <= 19, { min: 18, max: 19, bal: 1 }, 'Balanced 18–19: jump to 2NT.');
      add(mk(3, s0), H => H.L[s0] >= 6 && H.hcp >= 15 && H.hcp <= 18 && H.lp >= 16, { min: 16, max: 18, L: lsup(s0, 6) }, 'Six-card suit and 16–18: jump rebid.');
      add(mk(2, s0), H => H.L[s0] >= 6 && H.hcp <= 15, { max: 15, L: lsup(s0, 6) }, 'Six-card suit, minimum: rebid it.');
      for (const s of [2, 1, 0]) if (s < s0 && s !== rs && c.legal.has(mk(2, s))) add(mk(2, s), H => H.L[s] >= 4, { max: 18, L: lsup(s, 4) }, 'Show a second suit, cheaper than your first.');
      add(mk(2, s0), H => H.L[s0] >= 5, { max: 15 }, 'Rebid your five-card suit.');
      if (rs >= 0) add(mk(2, rs), H => H.L[rs] >= 3 && c.legal.has(mk(2, rs)), { max: 15, L: lsup(rs, 3) }, 'Raise partner with three cards: nothing else fits.');
      add('1N', H => H.hcp <= 14 && c.legal.has('1N'), { max: 14 }, 'Nothing else fits: 1NT.');
      add('2N', H => H.hcp >= 18, { min: 18 }, 'Strong: 2NT.');
    } else if (paSup && rl === 2) {
      add(mk(3, rs), H => H.L[rs] >= (rs >= 2 ? 3 : 4), { L: lsup(rs, rs >= 2 ? 3 : 4) }, 'Support partner\'s suit: raise.');
      add('2N', H => H.bal && H.hcp <= 14, { min: 12, max: 14, bal: 1 }, 'Balanced minimum: 2NT.');
      add(mk(2, s0), H => H.L[s0] >= 6 && c.legal.has(mk(2, s0)), { L: lsup(s0, 6) }, 'Rebid your long suit.');
      for (const s of [2, 1, 0]) if (s < s0 && s !== rs && c.legal.has(mk(2, s))) add(mk(2, s), H => H.L[s] >= 4, { L: lsup(s, 4) }, 'Show a second suit.');
      add('3N', H => H.bal && H.hcp >= 15, { min: 15, bal: 1 }, 'Balanced and more than a minimum: 3NT.');
      add(mk(c.legal.has(mk(2, s0)) ? 2 : 3, s0), H => H.L[s0] >= 5, {}, 'Rebid your five-card suit.');
    }
    return R;
  }
  if (c.phase === 'over' && /^[123][CDHS]$/.test(c.lb.b) && c.opp.length === 1 && bLvl(c.lb.b) > 1) {
    const os = bSt(c.lb.b), ol = bLvl(c.lb.b), unbid = [0, 1, 2, 3].filter(s => s !== os);
    add('X', H => (H.hcp >= 13 && H.L[os] <= 2 && unbid.every(s => H.L[s] >= 3)) || H.hcp >= 17, { min: 13, text: 'takeout double: 13+ points, asks partner to pick a suit' }, 'They opened with a weak (pre-emptive) bid. A takeout double with 13+ points and shortness in their suit asks partner to choose a suit.');
    if (ol === 2) add('2N', H => H.bal && H.hcp >= 15 && H.hcp <= 18 && stopper(H.h, os), { min: 15, max: 18, bal: 1 }, 'Balanced 15–18 with their suit stopped: 2NT.');
    if (ol === 3) add('3N', H => H.hcp >= 16 && stopper(H.h, os) && H.bal, { min: 16 }, 'A strong balanced hand with their suit stopped: 3NT.');
    for (const s of [3, 2, 1, 0]) if (s !== os) {
      let l = 1; while (!c.legal.has(mk(l, s))) l++;
      if (l <= 3) add(mk(l, s), H => H.L[s] >= (l === 3 ? 6 : 5) && H.hcp >= (l === 3 ? 13 : 11) && H.hcp <= 17 && goodSuit(H.h, s), { min: l === 3 ? 13 : 11, L: lsup(s, 5) }, 'Overcall their pre-empt: a good long suit and opening values.');
    }
    add('P', () => true, { text: 'no action over their weak opening' }, 'Nothing safe to say over their pre-empt: pass.');
    return R;
  }
  if (c.phase === 'over' && /^1[CDHS]$/.test(c.lb.b) && c.opp.length === 1) {
    const os = bSt(c.lb.b);
    const unbid = [0, 1, 2, 3].filter(s => s !== os);
    add('1N', H => H.bal && H.hcp >= 15 && H.hcp <= 18 && stopper(H.h, os), { min: 15, max: 18, bal: 1 }, 'Balanced 15–18 with a stopper in their suit: overcall 1NT.');
    add('X', H => (H.hcp >= 12 && H.L[os] <= 2 && unbid.every(s => H.L[s] >= 3)) || H.hcp >= 18, { min: 12, L: [0, 0, 0, 0].map((x, i) => i !== os && i >= 2 ? 3 : 0), text: 'takeout double: 12+ points, short in their suit, asks partner to pick a suit' }, 'A takeout double: 12+ points, short in their suit and support for the others. Partner must pick a suit.');
    for (const s of [3, 2, 1, 0]) if (s !== os) {
      const l = c.legal.has(mk(1, s)) ? 1 : 2;
      add(mk(l, s), H => H.L[s] >= 5 && H.L[s] >= Math.max(...unbid.map(x => H.L[x])) && (l === 1 ? H.hcp >= 8 && H.hcp <= 16 : H.hcp >= 11 && H.hcp <= 16 && goodSuit(H.h, s)), { min: l === 1 ? 8 : 11, max: 16, L: lsup(s, 5) }, l === 1 ? 'An overcall: five or more cards and 8–16 points.' : 'A two-level overcall needs a good five-card suit and 11–16 points.');
    }
    add('P', () => true, { text: 'no overcall' }, 'Nothing to say over their opening: pass.');
    return R;
  }
  if (c.phase === 'adv') {
    const pb = c.paLast.b;
    if (pb === 'X' && !c.rhoActed) {
      const os = bSt(c.opp[0].b);
      const opts = [3, 2, 1, 0].filter(s => s !== os);
      const best = H => opts.reduce((b, s) => (H.L[s] + (s >= 2 ? 0.5 : 0)) > (H.L[b] + (b >= 2 ? 0.5 : 0)) ? s : b, opts[0]);
      add('1N', H => H.hcp >= 6 && H.hcp <= 10 && stopper(H.h, os) && H.bal && c.legal.has('1N') && H.L[2] < 4 && H.L[3] < 4, { min: 6, max: 10, text: '6–10 with their suit stopped' }, 'Balanced 6–10 with a stopper in their suit and no four-card major: 1NT.');
      for (const s of opts) {
        let l = 1; while (!c.legal.has(mk(l, s))) l++;
        add(mk(Math.min(4, s >= 2 ? 4 : 5), s), H => best(H) === s && H.hcp >= 12 && H.L[s] >= 4 && s >= 2, { min: 12, L: lsup(s, 4) }, 'Partner\'s double shows 12+: with 12+ yourself and four of a major, bid game.');
        add(mk(l + 1, s), H => best(H) === s && H.hcp >= 9 && H.hcp <= 11 && l + 1 <= 3, { min: 9, max: 11, L: lsup(s, 4) }, 'With 9–11 points jump in your best suit to show values.');
        add(mk(l, s), H => best(H) === s, { max: 8, L: lsup(s, 3), text: 'your best suit (0–8 points)' }, 'Partner\'s takeout double asks you to pick a suit, even with no points. Bid your longest (prefer a major).');
      }
      return R;
    }
    if (isCall(pb)) {
      const ps = bSt(pb);
      if (ps < 4) {
        let l = 1; while (!c.legal.has(mk(l, ps)) && l < 7) l++;
        if (ps >= 2) add(mk(4, ps), H => H.L[ps] >= 3 && H.sp(ps) >= 13 && c.legal.has(mk(4, ps)), { min: 13, L: lsup(ps, 3) }, 'Support for partner\'s overcall and 13+: game.');
        add(mk(l + 1, ps), H => H.L[ps] >= 3 && H.sp(ps) >= 11 && H.sp(ps) <= 12 && l + 1 <= 3, { min: 11, max: 12, L: lsup(ps, 3) }, 'Support and 11–12: jump raise.');
        add(mk(l, ps), H => H.L[ps] >= 3 && H.sp(ps) >= 7 && l <= 3, { min: 7, max: 10, L: lsup(ps, 3) }, 'Three-card support and 7–10: raise partner\'s overcall.');
        const os = bSt(c.opp[0].b);
        if (c.legal.has('1N')) add('1N', H => H.hcp >= 8 && H.hcp <= 11 && os < 4 && stopper(H.h, os), { min: 8, max: 11 }, '8–11 with a stopper in their suit: 1NT.');
        for (const s of [3, 2, 1, 0]) if (s !== ps && s !== os) {
          let k = 1; while (!c.legal.has(mk(k, s)) && k < 7) k++;
          add(mk(k, s), H => H.L[s] >= 5 && H.hcp >= (k === 1 ? 8 : 11) && k <= 2, { min: k === 1 ? 8 : 11, L: lsup(s, 5) }, 'A good five-card suit of your own and enough points: bid it.');
        }
        add('P', () => true, { text: 'no support, not much to add' }, 'Nothing useful to add: pass.');
      }
    }
    return R;
  }
  // gen phase: special conventional sequences when the opponents are silent
  if (!c.opp.length) {
    if (c.seq === '1N-2C-2D' || c.seq === '1N-2C-2H' || c.seq === '1N-2C-2S') {
      const r = c.seq.slice(-2), rs2 = bSt(r);
      if (rs2 >= 2) {
        add(mk(4, rs2), H => H.L[rs2] >= 4 && H.hcp >= 10, { min: 10, L: lsup(rs2, 4) }, 'You found a 4-4 major fit and have 10+: bid game in it.');
        add(mk(3, rs2), H => H.L[rs2] >= 4, { min: 8, max: 9, L: lsup(rs2, 4) }, 'Major fit and 8–9: invite with 3' + nm(rs2) + '.');
      }
      add('3N', H => H.hcp >= 10, { min: 10, text: 'no major fit, game values' }, 'No major fit and 10+: 3NT.');
      add('2N', () => true, { min: 8, max: 9, text: 'no major fit, 8–9 points' }, 'No major fit and 8–9: invite with 2NT.');
      return R;
    }
    if (/^1N-2C-2[HS]-3[HS]$/.test(c.seq) || /^1N-2C-2[DHS]-2N$/.test(c.seq)) {
      const last = c.paLast.b, ls = bSt(last);
      if (last === '2N' && c.seq.includes('2H') ) add('4S', H => H.L[3] >= 4 && H.hcp >= 16, { min: 16 }, 'Partner showed four spades too: game in spades with a maximum.');
      if (last === '2N' && c.seq.includes('2H')) add('3S', H => H.L[3] >= 4, { max: 15 }, 'Partner has four spades: play in spades.');
      if (ls < 4) add(mk(4, ls), H => H.hcp >= 16, { min: 16 }, 'Accept the invitation with 16–17.');
      if (last === '2N') add('3N', H => H.hcp >= 16, { min: 16 }, 'Accept with a maximum.');
      add('P', () => true, { max: 15 }, 'Minimum: decline.');
      return R;
    }
  }
  // Blackwood
  if (c.paLast && c.paLast.s && c.paLast.s.ask && !c.rhoActed && c.paLast === c.auc[c.auc.length - 2]) {
    const resp = ['5C', '5D', '5H', '5S'];
    for (let n = 0; n <= 4; n++) add(resp[n % 4], H => H.aces === n, { aces: n, text: (n % 4 === 0 ? '0 or 4' : n) + ' aces (reply to Blackwood)' }, 'Reply to Blackwood by counting aces: 5♣ 0 or 4, 5♦ 1, 5♥ 2, 5♠ 3.');
    return R;
  }
  return R;
}
function lsup(s, n) { const L = [0, 0, 0, 0]; L[s] = n; return L; }
function goodSuit(h, s) { const top = [12, 11, 10, 9, 8].filter(r => has(h, s, r)).length; return lens(h)[s] >= 6 || top >= 2; }

/* ---------- general judgment for every other call ---------- */
function generic(H, c) {
  const K = c.K, me = c.M;
  const pass = (w, s) => ({ b: 'P', w, s: s || {} });
  if (!c.ours.length) return pass('The opponents are bidding and you have nothing safe to add: pass.');
  if (c.paLast && c.paLast.s && c.paLast.s.stop && !c.rhoActed) return pass('Partner chose the contract: pass.');
  // I asked with Blackwood and partner answered
  if (c.myLast && c.myLast.s && c.myLast.s.ask && K.aces != null) {
    let pa = K.aces; if (pa === 0 && H.aces === 0) pa = 4; if (pa === 4 && H.aces > 0) pa = 0;
    const tot = pa + H.aces, fit = c.myLast.s.fit;
    const est = H.hcp + shortPts(H.L, fit) + K.min;
    if (tot <= 2) return choose(mk(5, fit), 'Two aces are missing: stop at the five level.', {});
    if (tot === 4 && H.hcp + K.min >= 37) return choose(mk(7, fit), 'All four aces and a huge combined total: bid the grand slam.', {});
    return choose(mk(6, fit), 'Only one ace (at most) is missing: bid the small slam.', {});
  }
  function choose(b, w, s) {
    if (c.legal.has(b)) return { b, w, s: s || {} };
    if (c.oursLast) return pass('We already hold the contract: pass.');
    return pass('Bidding on would be too high: pass.');
  }
  const known = K.max - K.min <= 4 || K.max >= 37 && K.min >= 20;
  const pMid = K.max >= 37 ? K.min + 2 : (K.min + K.max) / 2;
  // find a fit
  let fit = -1;
  for (const s of [3, 2, 1, 0]) if (H.L[s] + K.L[s] >= 8 && (fit < 0 || (s >= 2 && fit < 2) || ((fit < 2) === (s < 2) && H.L[s] + K.L[s] > H.L[fit] + K.L[fit]))) fit = s;
  const opSuits = new Set(c.opp.filter(a => isCall(a.b)).map(a => bSt(a.b)).filter(s => s < 4));
  const ntOk = [...opSuits].every(s => stopper(H.h, s));
  const iSupport = fit >= 0 && K.L[fit] >= H.L[fit];
  const pts = H.hcp + (fit >= 0 && iSupport ? shortPts(H.L, fit) : fit >= 0 ? Math.max(0, H.L[fit] - 5) : 0);
  const est = pts + pMid, low = pts + K.min;
  let strain;
  if (fit >= 2) strain = fit;
  else if ((K.bal || H.bal) && ntOk) strain = 4;
  else if (fit >= 0) strain = (est >= 25 && est < 29 && ntOk && !H.L.some(n => n === 0)) ? 4 : fit;
  else if (H.L[H.longest] >= 6) strain = H.longest;
  else if (ntOk) strain = 4;
  else strain = -1;
  const gameL = st => st === 4 ? 3 : st >= 2 ? 4 : 5;
  let target;
  const contested = c.opp.some(a => isCall(a.b));
  const gameNeed = strain >= 0 && strain < 2 ? 28 : 25;
  if ((low >= 33 || est >= 34) && !contested) target = 'slam';
  else if (est >= gameNeed || c.gf) target = 'game';
  else if (strain >= 0 && strain < 2 && est >= 25 && !contested) target = 'part';
  else if (est >= 23 && !known && me.max - me.min > 5) target = 'invite';
  else target = 'part';
  const cur = c.lb, curOurs = c.oursLast, curSt = bSt(cur.b), curL = bLvl(cur.b);
  const s = { min: Math.max(me.min, 0) };
  if (strain < 0) {
    // no clear strain yet: describe more if strong, else settle
    if (target !== 'part' || c.forced) {
      for (const t of [3, 2, 1, 0]) if (H.L[t] >= 4 && !opSuits.has(t) && me.L[t] < 4 && K.L[t] < 3) {
        let l = 1; while (!c.legal.has(mk(l, t)) && l < 5) l++;
        if (l <= gameL(4) + (t > 1 ? 0 : 1) && c.legal.has(mk(l, t))) return { b: mk(l, t), w: 'No fit yet and enough for game: show another suit to keep looking.', s: { L: lsup(t, 4) } };
      }
      const pst = c.paLast && isCall(c.paLast.b) ? bSt(c.paLast.b) : -1;
      if (pst >= 0 && pst < 4 && H.L[pst] >= 2) return choose(mk(Math.max(curL + (curSt >= pst ? 1 : 0), 1), pst), 'Go back to partner\'s suit: you have some support.', {});
      const l = curL + (curSt >= 4 ? 1 : 0);
      return choose(mk(Math.min(l, 3), 4), 'Settle in no trumps.', { text: 'no clear fit' });
    }
    if (curOurs) return pass('No fit found and not enough for game: pass partner\'s bid.');
    return pass('No fit and not enough to compete: pass.');
  }
  let want;
  if (target === 'slam') {
    if (strain < 4 && !c.ours.some(a => a.s && a.s.ask) && c.legal.has('4N') && fit >= 0) return { b: '4N', w: 'Slam is possible (about 33+ points together). Bid 4NT, Blackwood, to ask partner how many aces they hold.', s: { ask: 1, fit: strain, text: 'Blackwood: how many aces do you have?' } };
    want = 6;
  } else if (target === 'game') want = gameL(strain);
  else if (target === 'invite') want = gameL(strain) - 1;
  else want = 0;
  if (curOurs && curSt === strain && curL >= want && !c.forced) return pass(curL >= gameL(strain) ? 'We have reached the right level: pass.' : 'This contract is high enough for our points: pass.');
  if (want === 0) {
    // part score
    if (curOurs && !c.forced) {
      if (curSt === strain || fit < 0 || H.L[curSt] + K.L[curSt] >= 7 || curSt === 4) return pass('Part score: our points are not enough for game, so pass.');
    }
    if (!curOurs && (strain === 4 || fit < 0 || est < 18)) return pass('No fit and no extra strength: let them play it.');
    let l = 1; while (!c.legal.has(mk(l, strain)) && l < 8) l++;
    const tot = fit >= 0 ? H.L[fit] + K.L[fit] : 7;
    const cap = curOurs ? 2 : (tot >= 9 ? 3 : 2);
    if (l <= cap || c.forced && l <= 3) return { b: mk(l, strain), w: curOurs ? 'Move to the denomination where we fit best.' : 'Compete: with a fit, it pays to bid again rather than let them play.', s: strain < 4 ? { L: lsup(strain, Math.max(3, 8 - K.L[strain])) } : {} };
    if (!curOurs && est >= 23 && curL >= 2 && c.legal.has('X') && cur.b !== 'X') return { b: 'X', w: 'They are too high for their points: double to punish them.', s: { text: 'penalty double' } };
    return pass('Bidding on would be too high for a part score: pass.');
  }
  const b = mk(Math.max(want, 1), strain);
  if (c.legal.has(b)) return { b, w: target === 'slam' ? 'Bid the slam.' : target === 'game' ? 'Our combined points add up to about ' + Math.round(est) + ': enough for game.' : 'Combined points around ' + Math.round(est) + ': invite game.', s: strain < 4 && fit >= 0 ? { L: lsup(strain, Math.max(3, 8 - K.L[strain])) } : {} };
  if (curOurs && !c.forced) return pass('We already hold the contract: pass.');
  // the wanted level is already passed: go one higher only for game in a fit
  let l = 1; while (!c.legal.has(mk(l, strain)) && l < 8) l++;
  if (l <= gameL(strain) && target === 'game') return { b: mk(l, strain), w: 'Bid on to game.', s: {} };
  if (c.forced) { let k = 1; while (!c.legal.has(mk(k, 4)) && k < 8) k++; return choose(mk(k, 4), 'Partner\'s bid forces you to bid again.', {}); }
  if (!curOurs && est >= 23 && c.legal.has('X')) return { b: 'X', w: 'They have outbid us with fewer points: double.', s: { text: 'penalty double' } };
  return pass('Too high: pass.');
}

function chooseCall(hand, seat, auc) {
  const c = ctx(auc, seat), H = feat(hand);
  // never bid forever
  if (c.mine.length >= 6) return { b: 'P', w: 'Time to stop.', s: {} };
  for (const r of rules(c)) if (c.legal.has(r.b) && r.t(H)) {
    if (r.b === 'P' && c.forced) continue;
    return { b: r.b, w: r.w, s: r.s, rule: 1 };
  }
  const g = generic(H, c);
  if (g.b === 'P' && c.forced) { let k = 1; while (!c.legal.has(mk(k, 4)) && k < 8) k++; const fb2 = mk(k, 4); if (c.legal.has(fb2) && k <= 4) return { b: fb2, w: 'Partner\'s bid is forcing, so you must bid. No trumps is the cheapest sensible call.', s: {} }; }
  return g;
}
/* What a call shows, as an opponent or partner would read it. */
function meaning(auc, seat, b) {
  const c = ctx(auc, seat);
  for (const r of rules(c)) if (r.b === b && c.legal.has(b)) return { s: r.s, text: describe(r.s) };
  // generic reading
  const s = {};
  if (b === 'P') return { s, text: c.phase === 'open' ? 'under 12 points' : 'nothing more to say' };
  if (b === 'X') return { s, text: 'double: their contract looks wrong to this player' };
  if (b === 'XX') return { s, text: 'redouble: confident the contract makes' };
  const st = bSt(b), lv = bLvl(b);
  if (st < 4) {
    if (c.K.L[st] >= 3) { s.L = lsup(st, Math.max(2, 8 - c.K.L[st])); return { s, text: 'support for partner\'s ' + nm(st) }; }
    s.L = lsup(st, c.phase === 'over' ? 5 : 4);
    if (c.phase === 'open') { s.min = 12; } if (c.phase === 'resp') s.min = 6; if (c.phase === 'over') s.min = 8;
    return { s, text: (s.L[st]) + '+ ' + nm(st) + (lv >= 4 ? ', aiming for game' : '') };
  }
  return { s, text: lv >= 3 ? 'wants to play in no trumps at game' : 'no trumps, a fairly balanced hand' };
}

/* ---------- card play ---------- */
function newPlay(hands, ct) {
  return { hands: hands.map(h => sortHand(h)), orig: hands.map(h => sortHand(h)), ct, trump: ct.st < 4 ? ct.st : -1, decl: ct.decl, dummy: (ct.decl + 2) % 4,
    turn: (ct.decl + 1) % 4, trick: [], tricks: [], won: [0, 0], played: [], voids: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]] };
}
function legalCards(st, seat) {
  const h = st.hands[seat];
  if (!st.trick.length) return h.slice();
  const led = suitOf(st.trick[0].c), f = h.filter(c => suitOf(c) === led);
  return f.length ? f : h.slice();
}
function beats(a, b, led, tr) { // does a beat b?
  const sa = suitOf(a), sb = suitOf(b);
  if (sa === sb) return rankOf(a) > rankOf(b);
  if (sa === tr) return true;
  if (sb === tr) return false;
  return false;
}
function curWinner(trick, tr) {
  let w = trick[0]; const led = suitOf(w.c);
  for (const p of trick.slice(1)) if (beats(p.c, w.c, led, tr)) w = p;
  return w;
}
function playCard(st, seat, c) {
  const h = st.hands[seat], i = h.indexOf(c); if (i < 0 || st.turn !== seat) throw new Error('bad card');
  if (st.trick.length && suitOf(c) !== suitOf(st.trick[0].c)) st.voids[seat][suitOf(st.trick[0].c)] = 1;
  h.splice(i, 1); st.trick.push({ seat, c }); st.played.push(c);
  if (st.trick.length === 4) {
    const w = curWinner(st.trick, st.trump);
    st.tricks.push({ cards: st.trick.slice(), winner: w.seat, lead: st.trick[0].seat });
    st.won[side(w.seat)]++; st.trick = []; st.turn = w.seat; return w.seat;
  }
  st.turn = (seat + 1) % 4; return -1;
}
const dummyShown = st => st.played.length > 0;
// cards this seat can see apart from its own: dummy (after the lead); declarer's hand if this seat is dummy
function ourSide(st, seat) {
  const decSide = side(seat) === side(st.decl);
  if (decSide) return st.hands[st.decl].concat(st.hands[st.dummy]);
  return st.hands[seat].slice();
}
function isMaster(st, seat, c) {
  const s = suitOf(c), r = rankOf(c), ours = new Set(ourSide(st, seat));
  for (let k = r + 1; k < 13; k++) { const x = s * 13 + k; if (!st.played.includes(x) && !ours.has(x)) return false; }
  return true;
}
function bySuit(h) { const o = [[], [], [], []]; h.forEach(c => o[suitOf(c)].push(c)); o.forEach(a => a.sort((x, y) => x - y)); return o; }
const lowest = a => a.reduce((m, c) => rankOf(c) < rankOf(m) ? c : m);
const highest = a => a.reduce((m, c) => rankOf(c) > rankOf(m) ? c : m);
// lowest card that is equal to the given card (touching through played cards)
function lowEq(st, seat, c) {
  const s = suitOf(c), h = st.hands[seat]; let r = rankOf(c);
  while (r > 0) { const x = s * 13 + r - 1; if (h.includes(x) || st.played.includes(x)) { if (h.includes(x)) c = x; r--; } else break; }
  return c;
}
function trumpsOut(st, seat) { // trumps the opponents may still hold (declarer's view)
  if (st.trump < 0) return 0;
  const ours = ourSide(st, seat).filter(c => suitOf(c) === st.trump).length;
  const played = st.played.filter(c => suitOf(c) === st.trump).length;
  return (st.perSuit || 13) - ours - played; // perSuit: shorter packs in the teaching rounds
}
function partnerOf(s) { return (s + 2) % 4; }

function chooseCard(st, seat) {
  const legal = legalCards(st, seat), tr = st.trump, h = st.hands[seat];
  if (legal.length === 1) return { c: legal[0], w: 'Your only legal card.' };
  const decSide = side(seat) === side(st.decl);
  if (!st.trick.length) return decSide ? declLead(st, seat) : defLead(st, seat);
  const led = suitOf(st.trick[0].c), pos = st.trick.length + 1; // 2,3,4
  const w = curWinner(st.trick, tr), pWin = side(w.seat) === side(seat);
  const canFollow = h.some(c => suitOf(c) === led);
  const nextSeat = (seat + 1) % 4, nextVisible = pos < 4 && (nextSeat === st.dummy && dummyShown(st) || (decSide && (nextSeat === st.decl || nextSeat === st.dummy)));
  const nextHand = nextVisible ? st.hands[nextSeat] : null;
  const winners = legal.filter(c => beats(c, w.c, led, tr));
  const cheapestWinner = winners.length ? winners.reduce((m, c) => (suitOf(c) === tr && suitOf(m) !== tr) ? m : (suitOf(m) === tr && suitOf(c) !== tr) ? c : rankOf(c) < rankOf(m) ? c : m) : null;
  if (canFollow) {
    const low = lowest(legal);
    if (pos === 4) {
      if (pWin) return { c: low, w: 'Partner is already winning this trick: play low.' };
      if (cheapestWinner) return { c: cheapestWinner, w: 'Last to play: win as cheaply as possible.' };
      return { c: low, w: 'You cannot win this trick: play your lowest card.' };
    }
    if (pos === 3) {
      if (pWin) {
        const safe = isMaster(st, seat, w.c) && side(w.seat) === side(seat) && (!nextHand || !nextHand.some(x => beats(x, w.c, led, tr))) || (nextHand && !nextHand.some(x => beats(x, w.c, led, tr)));
        if (safe) return { c: low, w: 'Partner\'s card will win: play low.' };
      }
      if (nextHand) {
        const nextBest = nextHand.filter(x => suitOf(x) === led);
        const need = nextBest.length ? highest(nextBest) : null;
        const sure = winners.filter(c => !need || beats(c, need, led, tr)).sort((a, b) => rankOf(a) - rankOf(b));
        if (sure.length) return { c: sure[0], w: 'Play just high enough to beat both the card so far and the next hand\'s best.' };
        if (cheapestWinner && !pWin) return { c: cheapestWinner, w: 'Play the cheapest card that wins for now.' };
        return { c: low, w: 'You cannot beat the next hand: play low.' };
      }
      if (pWin && !decSide && rankOf(w.c) >= 11) return { c: low, w: 'Partner\'s high card is doing the job: play low.' };
      if (cheapestWinner && decSide) {
        const fin = finesseCard(st, seat, winners);
        if (fin) return { c: fin, w: 'A finesse: play the lower card. If the missing honour is with the opponent who just played low, this card wins.' };
        const mast = winners.filter(c => isMaster(st, seat, c)).sort((a, b) => rankOf(a) - rankOf(b));
        if (mast.length) return { c: mast[0], w: 'Win with a sure winner.' };
      }
      if (cheapestWinner) {
        const top = decSide ? cheapestWinner : lowEq(st, seat, highest(winners));
        return { c: top, w: decSide ? 'Play the cheapest card that wins.' : 'Third hand high: play high to win the trick or force out a high card (lowest of touching cards).' };
      }
      return { c: low, w: 'You cannot win: play low.' };
    }
    // second hand
    if (nextHand) {
      const nb = nextHand.filter(x => suitOf(x) === led), need = nb.length ? highest(nb) : null;
      const sure = winners.filter(c => !need || beats(c, need, led, tr)).sort((a, b) => rankOf(a) - rankOf(b));
      if (sure.length && (rankOf(w.c) >= 9 || !decSide)) return { c: sure[0], w: 'Your card beats everything the next hand holds: take the trick.' };
      if (rankOf(w.c) >= 9 && cheapestWinner && need && rankOf(need) < rankOf(cheapestWinner)) return { c: cheapestWinner, w: 'Cover an honour with an honour.' };
    } else if (rankOf(w.c) >= 9 && winners.length && rankOf(st.trick[0].c) >= 9 && !decSide) {
      return { c: lowEq(st, seat, winners.sort((a, b) => rankOf(a) - rankOf(b))[0]), w: 'Cover an honour with an honour: it can promote a card for your side.' };
    }
    const mast = winners.filter(c => isMaster(st, seat, c));
    if (decSide && mast.length && st.tricks.length >= 1) return { c: lowEq(st, seat, mast[0]), w: 'Win with a top card while you can.' };
    return { c: low, w: 'Second hand low: keep your high cards for later.' };
  }
  // cannot follow
  const trumps = legal.filter(c => suitOf(c) === tr);
  const pSure = pWin && (pos === 4 || isMaster(st, seat, w.c) && suitOf(w.c) !== tr && !(nextHand && nextHand.some(x => beats(x, w.c, led, tr))) || (nextHand && !nextHand.some(x => beats(x, w.c, led, tr))));
  if (!pSure && trumps.length) {
    const wins = trumps.filter(c => beats(c, w.c, led, tr)).sort((a, b) => rankOf(a) - rankOf(b));
    if (wins.length) return { c: wins[0], w: 'You have no ' + nm(led) + ': ruff (trump) to win the trick, as cheaply as possible.' };
  }
  return { c: discard(st, seat, legal), w: pSure ? 'Partner is winning: throw away a card you do not need.' : 'You cannot win: throw away your least useful card.' };
}
// with A-Q (king missing) after the opponent on the right played low, play the queen
function sureTricks(st, seat) {
  const ours = new Set(ourSide(st, seat)), h = st.hands[seat], ph = st.hands[partnerOf(seat)]; let n = 0;
  for (let s = 0; s < 4; s++) {
    let k = 0; for (let r = 12; r >= 0; r--) { const x = s * 13 + r; if (st.played.includes(x)) continue; if (ours.has(x)) k++; else break; }
    n += Math.min(k, Math.max(h.filter(c => suitOf(c) === s).length, ph.filter(c => suitOf(c) === s).length));
  }
  return n;
}
function finesseCard(st, seat, winners) {
  const mast = winners.filter(c => isMaster(st, seat, c) && suitOf(c) === suitOf(st.trick[0].c)).sort((a, b) => rankOf(a) - rankOf(b));
  if (!mast.length || st.trick.length !== 2) return null;
  const top = mast[0], s = suitOf(top), h = st.hands[seat], ours = new Set(ourSide(st, seat));
  const below = winners.filter(c => suitOf(c) === s && rankOf(c) < rankOf(top)).sort((a, b) => rankOf(b) - rankOf(a));
  if (!below.length) return null;
  const g = below[0]; let gaps = 0;
  for (let r = rankOf(g) + 1; r < rankOf(top); r++) { const x = s * 13 + r; if (!st.played.includes(x) && !ours.has(x)) gaps++; }
  return gaps === 1 && rankOf(g) >= 8 ? g : null;
}
function discard(st, seat, legal) {
  const tr = st.trump, bs = bySuit(legal);
  let best = null, bestScore = 1e9;
  for (const c of legal) {
    const s = suitOf(c);
    let score = rankOf(c) * 2 + (s === tr ? 60 : 0) + (isMaster(st, seat, c) ? 40 : 0) + (bs[s].length <= 1 ? 6 : 0) - bs[s].length;
    if (score < bestScore) { bestScore = score; best = c; }
  }
  return best;
}
function defLead(st, seat) {
  const h = st.hands[seat], bs = bySuit(h), tr = st.trump, pa = partnerOf(seat);
  const auc = st.auc || [];
  const paSuits = auc.filter(a => a.seat === pa && isCall(a.b) && bSt(a.b) < 4).map(a => bSt(a.b));
  const oppSuits = new Set(auc.filter(a => side(a.seat) === side(st.decl) && isCall(a.b) && bSt(a.b) < 4).map(a => bSt(a.b)));
  const first = !st.tricks.length;
  // continue partner's lead or our earlier suit
  if (!first) {
    const pLed = st.tricks.filter(t => t.lead === pa).map(t => suitOf(t.cards[0].c)).filter(s => s !== tr && bs[s].length);
    if (pLed.length) { const s = pLed[pLed.length - 1]; return { c: bs[s].length <= 2 ? highest(bs[s]) : lowest(bs[s]), w: 'Return partner\'s suit: they led it because they want it.' }; }
    for (let s = 0; s < 4; s++) for (const c of bs[s]) if (isMaster(st, seat, c) && s !== tr && !(st.voids[st.decl][s] || (dummyShown(st) && !st.hands[st.dummy].some(x => suitOf(x) === s))) || (isMaster(st, seat, c) && s !== tr && tr < 0)) return { c: lowEq(st, seat, c), w: 'Cash a sure winner.' };
    const mine = st.tricks.filter(t => t.lead === seat).map(t => suitOf(t.cards[0].c)).filter(s => bs[s].length && s !== tr);
    if (mine.length && tr < 0) { const s = mine[0]; return { c: lowest(bs[s]), w: 'Keep leading your long suit to set up winners.' }; }
  }
  if (paSuits.length) { const s = paSuits[paSuits.length - 1]; if (bs[s].length) return { c: bs[s].length <= 2 || has(h, s, 12) && tr >= 0 ? highest(bs[s]) : lowest(bs[s]), w: 'Lead partner\'s suit: they bid it, so it is probably your side\'s best.' }; }
  // top of a sequence
  for (const s of [3, 2, 1, 0]) {
    if (s === tr || !bs[s].length) continue;
    const top = bs[s].slice().reverse();
    if (top.length >= 2 && rankOf(top[0]) >= 9 && rankOf(top[0]) - rankOf(top[1]) === 1 && (tr >= 0 || top.length >= 3 && rankOf(top[1]) - rankOf(top[2]) === 1 || rankOf(top[0]) === 12)) return { c: top[0], w: 'Lead the top of a sequence of honours, such as K from K-Q.' };
  }
  if (tr >= 0) {
    for (const s of [0, 1, 2, 3]) if (s !== tr && bs[s].length === 1 && bs[tr].length >= 1 && bs[tr].length <= 3 && first) return { c: bs[s][0], w: 'A singleton lead: you may get to ruff later.' };
    const cand = [0, 1, 2, 3].filter(s => s !== tr && bs[s].length && !oppSuits.has(s) && !has(h, s, 12));
    if (cand.length) { const s = cand.reduce((b, x) => bs[x].length > bs[b].length ? x : b); const a = bs[s]; return { c: a.length <= 3 && !a.some(c => rankOf(c) >= 9) ? highest(a) : lowest(a), w: 'Lead a suit they did not bid. Never lead away from an ace against a trump contract.' }; }
  }
  // no trumps: fourth best of the longest suit
  const cand = [0, 1, 2, 3].filter(s => bs[s].length && s !== tr).sort((a, b) => (bs[b].length - (oppSuits.has(b) ? 2 : 0)) - (bs[a].length - (oppSuits.has(a) ? 2 : 0)));
  const s = cand.length ? cand[0] : suitOf(h[0]), a = bs[s].length ? bs[s] : h;
  const c = a.length >= 4 ? a[a.length - 4] : (a.some(x => rankOf(x) >= 9) ? lowest(a) : highest(a));
  return { c, w: tr < 0 ? 'Against no trumps, lead your longest suit (fourth card from the top) to set up winners.' : 'Lead a safe card.' };
}
function declLead(st, seat) {
  const h = st.hands[seat], ph = st.hands[partnerOf(seat)], bs = bySuit(h), pbs = bySuit(ph), tr = st.trump;
  const need = st.ct.lvl + 6 - st.won[side(seat)];
  const master = c => isMaster(st, seat, c);
  // 1. draw trumps
  if (tr >= 0) {
    const out = trumpsOut(st, seat), ourT = bs[tr].length + pbs[tr].length;
    // ruff a loser in the short trump hand first if that hand is short in a suit
    if (out > 0) {
      for (let s = 0; s < 4; s++) if (s !== tr && bs[s].length && !pbs[s].length && pbs[tr].length && pbs[tr].length < bs[tr].length && !master(highest(bs[s])) && pbs[tr].length >= 1 && st.tricks.length < 6)
        return { c: lowest(bs[s]), w: 'Ruff a loser: lead a card the short trump hand can trump.' };
      if (ourT > out && (bs[tr].length)) {
        const t = bs[tr].slice().reverse(), m = t.find(master);
        if (m) return { c: lowEq(st, seat, m), w: 'Draw trumps first, so the opponents cannot ruff your winners.' };
        if (pbs[tr].some(master)) return { c: lowest(bs[tr]), w: 'Draw trumps: lead low toward the high trump in the other hand.' };
        return { c: lowest(bs[tr]), w: 'Draw trumps: lead them to clear the opponents\' trumps.' };
      }
    }
  }
  // 2. not enough sure tricks: set up a suit first, while we still control the others
  const sure = sureTricks(st, seat);
  if (sure < need && (tr < 0 || trumpsOut(st, seat) === 0)) {
    let best = -1, bestV = -1;
    for (let s = 0; s < 4; s++) {
      if (s === tr || !bs[s].length) continue;
      const all = bs[s].concat(pbs[s]), len = Math.max(bs[s].length, pbs[s].length);
      const missingAbove = c => { let m = 0; for (let r = rankOf(c) + 1; r < 13; r++) { const x = s * 13 + r; if (!st.played.includes(x) && !all.includes(x)) m++; } return m; };
      const hon = all.filter(c => rankOf(c) >= 8 && missingAbove(c) >= 1 && missingAbove(c) <= 2);
      if (!hon.length) continue;
      const v = len * 2 + all.length - Math.min(...hon.map(missingAbove)) * 2;
      if (len >= 3 && v > bestV) { bestV = v; best = s; }
    }
    if (best >= 0) {
      const s = best, myHon = bs[s].filter(c => rankOf(c) >= 8 && !isMaster(st, seat, c));
      if (myHon.length && bs[s].length <= pbs[s].length + 1) return { c: lowEq(st, seat, highest(myHon)), w: 'Not enough sure tricks yet: lead a high card to drive out the opponents\' winner and set up the rest of the suit.' };
      if (pbs[s].some(c => rankOf(c) >= 8)) return { c: lowest(bs[s]), w: 'Lead low toward the high cards in the other hand to set up the suit.' };
      return { c: lowest(bs[s]), w: 'Give up a trick in your long suit now, so the small cards win later.' };
    }
  }
  // 3. cash winners: the suit with the most sure tricks first, high card from the short side first
  const suitSure = t => { const ours = new Set(ourSide(st, seat)); let k = 0; for (let r = 12; r >= 0; r--) { const x = t * 13 + r; if (st.played.includes(x)) continue; if (ours.has(x)) k++; else break; } return Math.min(k, Math.max(bs[t].length, pbs[t].length)); };
  const cashOrder = [0, 1, 2, 3].filter(t => suitSure(t) > 0).sort((x, y) => suitSure(y) - suitSure(x));
  for (const s of cashOrder) {
    if (tr >= 0 && s !== tr && trumpsOut(st, seat) > 0 && (st.voids[(st.decl + 1) % 4][s] || st.voids[(st.decl + 3) % 4][s])) continue;
    const mm = bs[s].filter(master), pm = pbs[s].filter(master);
    if (mm.length && (bs[s].length <= pbs[s].length || !pm.length)) return { c: lowEq(st, seat, mm[mm.length - 1]), w: 'Cash a sure winner. Play the high card from the shorter hand first, so you do not block the suit.' };
    if (pm.length && bs[s].length) return { c: lowest(bs[s]), w: 'Lead low to the winner in the other hand.' };
    if (pm.length && !bs[s].length) {
      for (const t of [0, 1, 2, 3]) if (t !== s && bs[t].length && pbs[t].some(master) && !bs[t].some(master)) return { c: lowest(bs[t]), w: 'Cross to the other hand, where your winners are waiting.' };
    }
  }
  // 4. finesse toward a tenace (A-Q, K-J) in the other hand
  for (let s = 3; s >= 0; s--) {
    if (!bs[s].length || s === tr && trumpsOut(st, seat) === 0) continue;
    const p = pbs[s].map(rankOf);
    for (let r = 12; r >= 10; r--) if (p.includes(r) && p.includes(r - 2) && !p.includes(r - 1) && !st.played.includes(s * 13 + r - 1) && !bs[s].map(rankOf).includes(r - 1))
      return { c: lowest(bs[s]), w: 'A finesse: lead low toward the ' + rankName(r) + '-' + rankName(r - 2) + '. If the missing card sits on your left, the ' + rankName(r - 2) + ' wins.' };
  }
  // 5. set up the longest suit
  const ord = [0, 1, 2, 3].filter(s => bs[s].length && s !== tr).sort((a, b) => (bs[b].length + pbs[b].length) - (bs[a].length + pbs[a].length));
  if (ord.length) { const s = ord[0]; return { c: lowest(bs[s]), w: 'Set up your longest suit: once the opponents\' high cards are gone, the small ones win.' }; }
  return { c: lowest(h), w: 'Lead a low card.' };
}

/* ---------- scoring (duplicate) ---------- */
const VUL = ['-', 'NS', 'EW', 'All', 'NS', 'EW', 'All', '-', 'EW', 'All', '-', 'NS', 'All', '-', 'NS', 'EW'];
function boardInfo(n) { const v = VUL[(n - 1) % 16]; return { dealer: (n - 1) % 4, vul: v, vulNS: v === 'NS' || v === 'All', vulEW: v === 'EW' || v === 'All' }; }
function score(ct, tricks, vul) { // returns score for the declaring side and a breakdown
  if (!ct) return { pts: 0, parts: [] };
  const need = ct.lvl + 6, m = [1, 2, 4][ct.dbl], parts = [];
  if (tricks >= need) {
    const per = ct.st < 2 ? 20 : 30;
    let ts = (ct.st === 4 ? 40 + 30 * (ct.lvl - 1) : per * ct.lvl) * m; parts.push(['Tricks bid', ts]);
    let p = ts;
    if (ts >= 100) { const g = vul ? 500 : 300; p += g; parts.push(['Game bonus', g]); } else { p += 50; parts.push(['Part-score bonus', 50]); }
    if (ct.lvl === 6) { const b = vul ? 750 : 500; p += b; parts.push(['Small slam', b]); }
    if (ct.lvl === 7) { const b = vul ? 1500 : 1000; p += b; parts.push(['Grand slam', b]); }
    const over = tricks - need;
    if (over) { const o = ct.dbl ? over * (vul ? 200 : 100) * (ct.dbl === 2 ? 2 : 1) : over * (ct.st === 4 ? 30 : per); p += o; parts.push(['Overtricks', o]); }
    if (ct.dbl) { const ins = ct.dbl === 2 ? 100 : 50; p += ins; parts.push(['For making it doubled', ins]); }
    return { pts: p, parts, made: true };
  }
  const down = need - tricks; let p = 0;
  if (!ct.dbl) p = down * (vul ? 100 : 50);
  else for (let i = 1; i <= down; i++) p += (vul ? (i === 1 ? 200 : 300) : (i === 1 ? 100 : i <= 3 ? 200 : 300)) * (ct.dbl === 2 ? 2 : 1);
  parts.push([down + ' down', -p]);
  return { pts: -p, parts, made: false, down };
}
// Top tricks: sure winners in a suit between two hands
function topTricks(h1, h2, s) {
  const a = h1.filter(c => suitOf(c) === s).map(rankOf), b = h2.filter(c => suitOf(c) === s).map(rankOf);
  const all = new Set(a.concat(b)); let n = 0;
  for (let r = 12; r >= 0 && all.has(r); r--) n++;
  return Math.min(n, Math.max(a.length, b.length));
}

G.BR = { rules, SYM, SL, RK, SEATS, SEATN, suitOf, rankOf, rankName, cardName, side, rng, deal, sortHand, hcp, lens, isBal, feat, stopper,
  bidName, isCall, bSt, bLvl, bRank, legalCalls, auctionOver, contractOf, contractName, lastBid, know, describe, chooseCall, meaning, ctx,
  newPlay, legalCards, playCard, chooseCard, curWinner, isMaster, boardInfo, score, topTricks, shortPts };
})(typeof window !== 'undefined' ? window : globalThis);
