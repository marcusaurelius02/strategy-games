/* First Trick: "Play and learn". Five short rounds, each adding one idea.
   The coach speaks only when something happens at the table. FT.guide(element, { full: fn }) */
(function () {
'use strict';
const B = window.BR, FT = window.FT, { sym, LS, tile, DISP } = FT;
const NAME = ['North', 'East', 'South', 'West'], SUIT = ['clubs', 'diamonds', 'hearts', 'spades'];
const su = B.suitOf, rk = B.rankOf, card = c => `<b>${FT.cardHTML(c)}</b>`, S = s => `${SUIT[s]} ${sym(s)}`, SS = s => S(s)[0].toUpperCase() + S(s).slice(1);
const pick = a => a[Math.random() * a.length | 0];
const ROUNDS = ['Win a trick', 'Trumps', 'Two hands', 'Make a promise', 'Bidding'];
const WORDS = {
  trick: ['Trick', 'One card from each player, four in all. The best card wins it for that player\'s team.'],
  follow: ['Following suit', 'If you have the suit that was led, you must play it. If you have none, you may play anything.'],
  lead: ['Lead', 'The first card of a trick. It sets the suit for everyone. Whoever won the last trick leads next.'],
  discard: ['Discard', 'Throwing away a card of another suit because you have none of the suit led. It cannot win.'],
  trump: ['Trumps', 'The boss suit for this deal. Any trump beats any card of the other three suits.'],
  ruff: ['Ruff', 'Playing a trump because you have none of the suit led.'],
  declarer: ['Declarer', 'The player who plays both hands for their team and tries to make the target.'],
  dummy: ['Dummy', 'Declarer\'s partner. Their cards lie face up and declarer plays them.'],
  draw: ['Drawing trumps', 'Leading trumps to use up the opponents\' trumps, so they cannot ruff your winners.'],
  contract: ['Contract', 'The promise your team must keep: how many tricks, and which suit is trumps.'],
  six: ['The hidden six', 'Bridge counts a promise from six. So "2" means 6 + 2 = 8 tricks and "4" means 10.'],
  game: ['Game', 'A promise big enough to earn a large bonus: 3 in no trumps, 4 in hearts or spades, 5 in clubs or diamonds.'],
  points: ['Points', 'A quick strength count: ace 4, king 3, queen 2, jack 1. The whole pack has 40. The table counts them for you.'],
  bid: ['Bid', 'A promise that is also a message. It tells partner about your cards without showing them.'],
  pass: ['Pass', 'Saying nothing more. Three passes in a row after a bid end the bidding.'] };

/* Players who see only their own cards: used when nobody's hand is face up. */
function topCard(st, seat, c) { for (let r = rk(c) + 1; r < 13; r++) { const x = su(c) * 13 + r; if (!st.played.includes(x) && !st.hands[seat].includes(x)) return false; } return true; }
function blindCard(st, seat) {
  const legal = B.legalCards(st, seat), tr = st.trump, low = a => a.reduce((m, c) => rk(c) < rk(m) ? c : m);
  const plain = legal.filter(c => su(c) !== tr), n = s => st.hands[seat].filter(c => su(c) === s).length;
  if (!st.trick.length) {
    const top = plain.filter(c => topCard(st, seat, c));
    if (top.length) return top[0];
    return low(plain.length ? plain.filter(c => n(su(c)) === Math.max(...plain.map(x => n(su(x))))) : legal);
  }
  const w = B.curWinner(st.trick, tr), ours = B.side(w.seat) === B.side(seat), led = su(st.trick[0].c), last = st.trick.length === 3;
  const wins = legal.filter(c => takes(st, seat, c));
  if (su(legal[0]) !== led) return !ours && wins.length ? low(wins) : low(plain.length ? plain : legal);
  if (!wins.length || (ours && (last || rk(w.c) >= 11))) return low(legal);
  if (last) return low(wins);
  const top = wins.filter(c => topCard(st, seat, c));
  if (top.length) return low(top);
  return st.trick.length === 2 ? wins.reduce((m, c) => rk(c) > rk(m) ? c : m) : low(legal);
}
function takes(st, seat, c) { return B.curWinner(st.trick.concat([{ seat, c }]), st.trump).seat === seat; }
const best = (st, seat) => st.open ? B.chooseCard(st, seat).c : blindCard(st, seat);
function reason(st, seat, c) {
  const s = su(c), tr = st.trump;
  if (!st.trick.length) {
    if (s === tr) return 'It uses up their trumps, so they cannot steal your good cards later.';
    if (topCard(st, seat, c) || (st.open && B.isMaster(st, seat, c))) return `Nobody can play a higher ${SUIT[s].slice(0, -1)}.`;
    return 'Start with a small one and keep your big cards.';
  }
  const w = B.curWinner(st.trick, tr), ours = B.side(w.seat) === B.side(seat), led = su(st.trick[0].c);
  if (takes(st, seat, c)) return s === tr && led !== tr ? `You have no ${SUIT[led]}, so a trump can steal this.` : st.trick.length === 3 ? 'It is the cheapest card that wins.' : 'It beats everything played so far.';
  if (ours) return 'Your team is already winning this one, so save your big cards.';
  return B.legalCards(st, seat).some(x => takes(st, seat, x)) ? 'Partner still gets a turn, so save your big card.' : 'You cannot win this one, so lose your smallest card.';
}

function dealFrom(minRank, n) {
  const d = []; for (let c = 0; c < 52; c++) if (rk(c) >= minRank) d.push(c);
  for (let i = d.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [d[i], d[j]] = [d[j], d[i]]; }
  return [0, 1, 2, 3].map(i => B.sortHand(d.slice(i * n, i * n + n)));
}
function table(hands, trump, o) {
  return Object.assign(B.newPlay(hands, { lvl: o.need - 6, st: trump < 0 ? 4 : trump, dbl: 0, decl: 2 }), { n: hands[0].length, need: o.need, open: !!o.open, perSuit: o.perSuit || 13, turn: o.first });
}
function simulate(hands, trump, need, perSuit) { // tricks our side takes if everyone plays like the coach
  const st = table(hands, trump, { need, open: 1, perSuit, first: 3 });
  while (st.tricks.length < st.n) B.playCard(st, st.turn, B.chooseCard(st, st.turn).c);
  return st.won[0];
}
function search(make, tries) { let last; for (let i = 0; i < tries; i++) { const r = make(); if (r && r.ok) return r; if (r) last = r; } return last; }

// how a score is made up, in plain words
function sums(ct, won) {
  const sc = B.score(ct, won, false), each = ct.st < 2 ? 20 : 30, extra = won - ct.lvl - 6, n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
  if (!sc.made) return `Breaking the promise gives them <b>${-sc.pts}</b>: ${n(sc.down, 'trick')} short × 50.`;
  const val = k => Object.fromEntries(sc.parts)[k], trickPts = val('Tricks bid');
  return `<b>${sc.pts}</b> = ${trickPts} for the ${n(ct.lvl, 'promised trick')} above six (${ct.st === 4 ? '40 for the first, then 30 each' : each + ' each'}) + ${val('Game bonus') ? '300 large bonus, because that reached 100' : '50 small bonus'}${extra ? ` + ${val('Overtricks')} for ${n(extra, 'extra trick')}` : ''}.`;
}

FT.guide = function (root, opt) {
  let round = Math.min(4, Math.max(0, LS.get('ftg-round', 0) | 0)), run = 0, st = null, V = {}, waitCard = null, speed = 1;
  let words = LS.get('ftg-words', []).filter(w => WORDS[w]), done = LS.get('ftg-done', []);
  const STOP = {};
  root.innerHTML = `<div class="g"><div class="gsteps"></div><div class="gfelt">
    <div class="gtop"><span class="ggoal"></span><span class="gcount"></span></div>
    <div class="gseat seatn"></div><div class="gmid"><div class="gseat seatw"></div><div class="trick"></div><div class="gseat seate"></div></div>
    <div class="gsay" aria-live="polite"></div><div class="gseat seats"></div></div>
    <div class="gfoot"><button data-g="hint">What would you play?</button><button data-g="again">New cards</button></div>
    <div class="gfoot gwords"></div></div>`;
  const q = s => root.querySelector(s), say = q('.gsay');

  function draw() {
    q('.gsteps').innerHTML = ROUNDS.map((r, i) => `<button data-round="${i}" class="${done.includes(i) ? 'done' : ''}" aria-current="${i === round}">${r}</button>`).join('');
    q('.gwords').innerHTML = words.length ? '<span class="small mute">Words you have met (tap one):</span>' + words.map(w => `<button data-word="${w}">${WORDS[w][0]}</button>`).join('') : '';
    q('[data-g=hint]').disabled = !waitCard;
    if (!st) return;
    const legal = waitCard ? B.legalCards(st, waitCard.seat) : [];
    const fan = (s, cls) => { const h = DISP.flatMap(x => st.hands[s].filter(c => su(c) === x).sort((a, b) => b - a)), on = waitCard && waitCard.seat === s;
      return `<div class="fan" data-n="${h.length}">${h.map(c => tile(c, cls + (on ? ' can' : '') + (on && V.hint === c ? ' hint' : '') + (on && V.dim && !legal.includes(c) ? ' dim' : '') + (su(c) === st.trump ? ' tr' : ''), on ? '' : 'tabindex="-1"')).join('')}</div>`; };
    const tag = (s, t) => `<span class="tag ${st.turn === s && !V.over && !V.quiet ? 'turn' : ''}">${t}</span>`;
    const backs = s => `<div class="gbacks">${st.hands[s].map(() => '<i></i>').join('')}</div>`;
    q('.seatn').innerHTML = tag(0, V.showN ? 'North, your partner: you play these too' : 'North, your partner') + (V.showN ? fan(0, 'sm') : backs(0));
    q('.seatw').innerHTML = tag(3, 'West') + backs(3); q('.seate').innerHTML = tag(1, 'East') + backs(1);
    q('.seats').innerHTML = fan(2, '') + tag(2, 'You');
    const show = st.trick.length ? st.trick : V.last ? V.last.cards : [], win = !st.trick.length && V.last ? V.last.winner : -1;
    q('.trick').innerHTML = show.map(p => tile(p.c, 'p' + p.seat + (p.seat === win ? ' win' : '') + (su(p.c) === st.trump ? ' tr' : ''), 'tabindex="-1"')).join('');
    q('.ggoal').innerHTML = V.goal || ''; q('.gcount').textContent = V.quiet ? '' : `Tricks: you ${st.won[0]}, them ${st.won[1]}`;
    root.querySelector('.gfelt').classList.toggle('talk', !!V.quiet);
    fit();
  }
  function fit() {
    root.querySelectorAll('.fan').forEach(f => { const n = +f.dataset.n, c = f.querySelector('.card'); if (!c || !f.clientWidth) return;
      const w = c.offsetWidth; f.style.setProperty('--ov', Math.min(4, (f.clientWidth - w) / Math.max(1, n - 1) - w) + 'px'); });
  }
  new ResizeObserver(fit).observe(root);

  // the first time a word comes up it is explained; after that it is only named
  function word(w, first, later) {
    if (words.includes(w)) return later || '';
    words.push(w); LS.set('ftg-words', words);
    return `<p>${first} <span class="term">${WORDS[w][0]}</span></p>`;
  }
  const alive = id => { if (id !== run) throw STOP; };
  const pause = async (id, ms) => { await new Promise(r => setTimeout(r, ms * speed)); alive(id); };
  const p = t => /^\s*<p/.test(t) ? t : `<p>${t}</p>`;
  function tell(html) { say.innerHTML = html.map ? html.filter(Boolean).map(p).join('') : p(html); }
  function ask(id, html, opts) { // opts: [label, value] or { b, t, v }
    tell(html);
    const list = opts.some(o => o.b), el = document.createElement('div'); el.className = list ? 'gopts' : 'row';
    el.innerHTML = opts.map((o, i) => list ? `<button data-i="${i}"><b>${o.b}</b><span>${o.t}</span></button>` : `<button data-i="${i}" class="${i ? '' : 'pri'}">${o[0]}</button>`).join('');
    say.append(el); V.base = null;
    return new Promise((res, rej) => { el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (id !== run) return rej(STOP); const o = opts[+b.dataset.i]; res(list ? o.v : o[1]); }; });
  }
  const ok = (id, html, label) => ask(id, html, [[label || 'Go on', 1]]);

  function userCard(id, seat) { return new Promise(res => { waitCard = { seat, id, res }; V.hint = -1; V.dim = false; draw(); }).then(c => { alive(id); return c; }); }
  function tapped(c, el) {
    if (!waitCard) return;
    const { seat, res } = waitCard;
    if (!st.hands[seat].includes(c)) return;
    if (!B.legalCards(st, seat).includes(c)) {
      const led = su(st.trick[0].c), t = word('follow', 'This rule has a name:');
      V.dim = true; tell([`<span class="no">Not allowed.</span> ${SS(led)} were led and ${seat ? 'you still have some' : 'North still has some'}, so it must be one of the bright cards.`, t]);
      draw(); const x = root.querySelector(`.gfelt .fan [data-c="${c}"]`); x && x.classList.add('no'); return;
    }
    waitCard = null; res(c);
  }

  function beforeCard(seat) { // what is going on, in a line or two
    const who = seat ? 'you have' : 'North has', tr = st.trump;
    if (!st.trick.length) return [seat ? 'You go first. Put down any card you like.' : 'North won, so play first from North\'s cards. Any card is allowed.', V.trickNo > 1 ? word('lead', 'Playing the first card is called the') : ''];
    const led = su(st.trick[0].c), has = st.hands[seat].some(c => su(c) === led), w = B.curWinner(st.trick, tr), ours = B.side(w.seat) === 0;
    const now = `${ours ? 'Your team is' : NAME[w.seat] + ' is'} winning with ${card(w.c)}.`;
    if (has) return [`${now} ${SS(led)} were led and ${who} some, so play one.`];
    if (tr >= 0 && st.hands[seat].some(c => su(c) === tr)) return [`${now} ${SS(led)} were led and ${who} none. So any card is allowed, even a trump ${sym(tr)}.`];
    return [`${now} ${SS(led)} were led and ${who} none. So any card is allowed, but it cannot win.`, word('discard', 'Throwing one away like this is a')];
  }
  function afterCard(seat, c, before) { // one remark about your card, if there is something to learn
    const { w, legal, last, good } = before, tr = st.trump;
    if (!w) return '';
    const ours = B.side(w.seat) === 0, took = before.takes(c), led = before.led;
    if (took && su(c) === tr && led !== tr) return (ours ? 'You trumped your own partner\'s winner there. Usually let them have it.' : word('ruff', 'You stole that with a trump. That move is a', 'Nice ruff.'));
    if (last && took && ours) return `Partner was already winning with ${card(w.c)}. You could have kept your ${card(c)} for later.`;
    if (last && took && !ours && su(c) === su(good) && rk(good) < rk(c) - 1) return `${card(good)} would have been enough. Win as cheaply as you can.`;
    if (!took && !ours && last && legal.some(before.takes)) return `You could have won that with ${card(legal.filter(before.takes).reduce((m, x) => rk(x) < rk(m) ? x : m))}.`;
    if (!took && rk(c) >= 11 && su(c) === led && rk(good) < 9) return `Your ${card(c)} could not win there. Next time lose a small card.`;
    return '';
  }

  /* one deal, trick by trick */
  async function play(id, mine) {
    V.trickNo = 1; V.quiet = false;
    while (st.tricks.length < st.n) {
      let note = '';
      V.last = null;
      do {
        const s = st.turn;
        if (!mine.includes(s)) {
          tell(st.trick.length ? `${NAME[s]} is playing.` : `${NAME[s]} goes first this time.`); draw(); await pause(id, 750);
          B.playCard(st, s, best(st, s)); draw();
          if (V.onCard) { const f = V.onCard; V.onCard = null; await f(); draw(); }
          continue;
        }
        const extra = V.trickNo === 1 && V.first && !V.firstSaid ? V.first : ''; V.firstSaid = true;
        tell([extra].concat(beforeCard(s)));
        const b = { w: st.trick.length ? B.curWinner(st.trick, st.trump) : null, led: st.trick.length ? su(st.trick[0].c) : -1, legal: B.legalCards(st, s), last: st.trick.length === 3, good: best(st, s) };
        const before = st.trick.slice(); b.takes = c => B.curWinner(before.concat([{ seat: s, c }]), st.trump).seat === s;
        const c = await userCard(id, s);
        B.playCard(st, s, c); note = afterCard(s, c, b) || note; draw();
      } while (st.trick.length);
      const t = V.last = st.tricks[st.tricks.length - 1], wc = t.cards.find(x => x.seat === t.winner).c, led = su(t.cards[0].c), us = B.side(t.winner) === 0;
      draw();
      const why = su(wc) === st.trump && led !== st.trump ? `${card(wc)} is a trump, so it beats the ${SUIT[led]}.` : `${card(wc)} was the highest of the ${S(led)}.`;
      const drawn = us && led === st.trump && st.open && mine.includes(t.cards[0].seat) ? word('draw', 'Using up their trumps like this is called') : '';
      const left = st.n - st.tricks.length, lost = st.won[0] + left < st.need && !V.lostSaid, made = st.won[0] >= st.need && !V.madeSaid;
      if (lost) V.lostSaid = 1; if (made) V.madeSaid = 1;
      const news = made && left ? '<span class="yes">Target reached!</span> Extra tricks are a bonus.' : lost && left ? 'The target is out of reach now. Still, take what you can.' : '';
      await ok(id, [`<span class="${us ? 'yes' : 'no'}">${us ? (t.winner === 2 ? 'You win the trick.' : 'North wins it for your team.') : NAME[t.winner] + ' wins the trick.'}</span> ${why}`, word('trick', 'Four cards, one winner. That is a'), note || drawn, news], left ? 'Next' : 'See result');
      V.trickNo++;
    }
    V.over = true; draw();
  }
  async function finish(id, lines) {
    if (!done.includes(round)) { done.push(round); LS.set('ftg-done', done); }
    draw();
    const last = round === 4, a = await ask(id, lines, last ? [['Play a full game', 'full'], ['Another deal', 'again']] : [['Next: ' + ROUNDS[round + 1], 'next'], ['Play this round again', 'again']]);
    if (a === 'full') { opt.full(); start(round); } else start(a === 'next' ? round + 1 : round);
  }
  const result = extra => { const w = st.won[0], y = w >= st.need; return [`<span class="${y ? 'yes' : 'no'}">${y ? 'You did it.' : 'Just short this time.'}</span> Your team won ${w} of ${st.n} tricks. The target was ${st.need}.`].concat(extra); };
  // the lead comes first, then North's cards go face up
  function dummyDown(id) { V.onCard = async () => { V.showN = true; draw(); await ok(id, [word('dummy', 'North\'s cards now go face up, and you play them as well as your own. A face-up partner is the', 'North\'s cards go face up. You play both hands.'), word('declarer', 'You, the one in charge, are the')], 'Got it'); }; }

  const R = [
    async id => { // five cards each, ten to ace, no trumps
      const d = search(() => { const h = dealFrom(8, 5), L = B.lens(h[2]); return { h, ok: h[2].some(c => rk(c) === 12) && L.filter(x => x).length === 3 && Math.max(...L) <= 3 }; }, 500);
      st = table(d.h, -1, { need: 3, perSuit: 5, first: 2 }); V = { goal: 'Win 3 of the 5 tricks', first: 'You and North are a team against East and West. Everyone plays one card and the highest wins. Aces are the highest.' };
      await play(id, [2]);
      await finish(id, result('That is the heart of bridge: two teams fighting for tricks. Next, one suit gets special powers.'));
    },
    async id => { // seven cards, eight to ace; West leads a suit you do not have
      const tr = pick([2, 3]);
      const d = search(() => { const h = dealFrom(6, 7), L = B.lens(h[2]), v = [0, 1, 2, 3].find(s => s !== tr && !L[s]); return { h, v, ok: v != null && L[tr] >= 3 && L[tr] <= 4 && h[3].includes(v * 13 + 12) && B.lens(h[0])[v] > 0 && B.lens(h[1])[v] > 0 }; }, 6000);
      st = table(d.h, tr, { need: 4, perSuit: 7, first: 3 }); V = { goal: `Trumps ${sym(tr)} · win 4 of 7`, quiet: true }; draw();
      await ok(id, [word('trump', `In this deal ${S(tr)} are the boss suit. Even the smallest one beats any ace of another suit. A boss suit is called`, `${SS(tr)} are trumps. Any trump beats any other suit.`), 'One catch: you can only use one when you have none of the suit led.'], 'Play');
      if (d.ok) { V.quiet = false; B.playCard(st, 3, d.v * 13 + 12); tell('West goes first.'); draw(); await pause(id, 750); }
      await play(id, [2]);
      await finish(id, result('Trumps let a weak hand beat aces. So teams love having lots of one suit. Next, you get to run two hands at once.'));
    },
    async id => { // you are declarer
      const d = search(() => { const h = dealFrom(6, 7), tr = pick([2, 3]), L = B.lens(h[0])[tr] + B.lens(h[2])[tr]; if (L !== 5 || B.lens(h[2])[tr] < 3) return { h, tr }; const t = simulate(h, tr, 4, 7); return { h, tr, ok: t >= 4 && t <= 5 }; }, 1500);
      st = table(d.h, d.tr, { need: 4, open: 1, perSuit: 7, first: 3 }); V = { goal: `Trumps ${sym(d.tr)} · win 4 of 7` };
      dummyDown(id); await play(id, [0, 2]);
      await finish(id, result('One player per deal gets to run both hands like this. Who? The one who promises the most. That is next.'));
    },
    async id => { // full pack: choose trumps and how much to promise
      const d = search(() => { const h = B.deal(), a = B.lens(h[0]), b = B.lens(h[2]), pts = B.hcp(h[0]) + B.hcp(h[2]), tr = [3, 2].find(s => a[s] + b[s] >= 8 && b[s] >= 4); if (tr == null || pts < 21 || pts > 29) return null; if ([0, 1, 2, 3].some(s => s !== tr && a[s] + b[s] >= a[tr] + b[tr])) return null; const t = simulate(h, tr, 10); return { h, tr, pts, t, a, b, ok: t >= 8 && (t >= 10) === (pts >= 25) }; }, 4000);
      st = table(d.h, d.tr, { need: 8, open: 1, first: 3 }); V = { goal: 'Make a promise', quiet: true, showN: true }; draw();
      const n = s => d.a[s] + d.b[s], other = [0, 1, 2, 3].filter(s => s !== d.tr).sort((x, y) => n(y) - n(x))[0];
      let tr = d.tr;
      for (let first = true; ; first = false) {
        const c = await ask(id, first ? 'Now the full pack: 13 cards each. This once you can see North\'s hand before deciding. Which suit should be the boss?' : `Your team has only ${n(other)} ${S(other)} but ${n(d.tr)} ${S(d.tr)}. More trumps means more power. Try again.`, [d.tr, other].sort((x, y) => y - x).map(s => [`${SUIT[s][0].toUpperCase() + SUIT[s].slice(1)} ${sym(s)}`, s]));
        if (c === d.tr) break;
      }
      V.goal = `Trumps ${sym(tr)}`; draw();
      const big = await ask(id, [`Good, ${n(tr)} of the 13. Now promise how many tricks you will win.`, word('points', 'Aces, kings, queens and jacks are your strength. They count 4, 3, 2 and 1, and I add them up for you. These are'), `Your two hands have ${d.pts} of the 40 points. About 25 is usually enough for the bold one.`],
        [{ b: `2${sym(tr)}`, t: 'Safe: 8 tricks, small reward', v: 8 }, { b: `4${sym(tr)}`, t: 'Bold: 10 tricks, large bonus', v: 10 }]);
      st = table(d.h, tr, { need: big, open: 1, first: 3 }); V = { goal: `Your promise: ${big - 6}${sym(tr)} = ${big} tricks`, quiet: true, showN: true }; draw();
      await ok(id, [word('six', `Why is ${big} tricks called "${big - 6}"? Bridge takes the first six for granted and counts from there. Call it`, `${big - 6} means 6 + ${big - 6} = ${big} tricks.`), word('contract', 'Your promise is now the')], 'Play it');
      await play(id, [0, 2]);
      const sc = B.score(st.ct, st.won[0], false).pts, alt = { lvl: big === 8 ? 4 : 2, st: tr, dbl: 0, decl: 2 };
      await finish(id, result(['Your score: ' + sums(st.ct, st.won[0]), `With ${big === 8 ? 'the bold' : 'the safe'} promise: ` + sums(alt, st.won[0]), big === 10 && sc > 0 ? word('game', 'A promise that big is called a') : '']));
    },
    async id => { // the auction, uncontested
      const d = search(() => {
        const h = B.deal(), dealer = pick([0, 2]), auc = []; let s = dealer;
        if (B.hcp(h[0]) + B.hcp(h[2]) < 21) return null;
        while (!B.auctionOver(auc)) {
          const c = B.chooseCall(h[s], s, auc);
          if (auc.length > 12 || (c.b !== 'P' && !(c.rule && B.describe(c.s))) || (s === 2 && c.b !== 'P' && (B.hcp(h[2]) < (c.s.min || 0) || B.hcp(h[2]) > (c.s.max || 40))) || (B.side(s) ? c.b !== 'P' : /X|^2C|^2D|4N/.test(c.b))) return null;
          auc.push({ seat: s, b: c.b, s: c.s }); s = (s + 1) % 4;
        }
        const ct = B.contractOf(auc); if (!ct || ct.decl !== 2 || ct.lvl > 4 || auc.filter(a => a.seat === 0 && a.b !== 'P').length < 1) return null;
        return { h, dealer, ok: simulate(h, ct.st < 4 ? ct.st : -1, ct.lvl + 6) >= ct.lvl + 6 };
      }, 8000);
      st = table(d.h, -1, { need: 7, open: 1, first: 3 }); V = { goal: 'Bidding', quiet: true }; draw();
      const auc = [], f = B.feat(d.h[2]); let s = d.dealer;
      const quote = (b, m) => b === 'P' ? 'I have nothing more to add.' : `I have ${m}.`;
      const words5 = t => t.replace('balanced hand', 'an even spread of suits').replace(/(\d\+) (.)$/u, 'at least $1 $2').replace(/at least (\d)\+/, 'at least $1').replace(/[♣♦♥♠]/gu, x => sym(B.SYM.indexOf(x)));
      const lie = x => f.hcp < (x.min || 0) || f.hcp > (x.max || 40) || !!(x.L && x.L.some((n, i) => f.L[i] < n)) || !!(x.bal && !f.bal); // plainly untrue of your cards
      const mean = x => words5(B.describe(x.s) || '');
      await ok(id, ['Real bridge: North\'s cards are hidden, and you may not talk about them. So you two send messages by bidding.', word('bid', 'Each promise doubles as a message to partner. It is called a', 'Each bid is a promise and a message.'), word('points', 'Messages use strength: ace 4, king 3, queen 2, jack 1. I add them up for you. These are')], 'Start');
      let heard = 'You speak first.';
      while (!B.auctionOver(auc)) {
        const c = B.chooseCall(d.h[s], s, auc), m = mean(c);
        if (s !== 2) {
          if (s === 0) { heard = c.b === 'P' ? `North passes: "${auc.some(a => a.b !== 'P') ? 'I am happy to stop here' : 'I am not strong enough to start'}."` : `North bids <b>${FT.bidHTML(c.b)}</b>. The message: "I have ${m}."`; tell(heard); await pause(id, 700); }
          auc.push({ seat: s, b: c.b, s: c.s }); s = (s + 1) % 4; continue;
        }
        const info = `You hold <b>${f.hcp} points</b> and ${DISP.map(x => f.L[x] + sym(x)).join(' ')}.`;
        const legal = B.legalCalls(auc, 2), wrong = [];
        for (const r of B.rules(B.ctx(auc, 2))) if (r.b !== c.b && !/X|^2C/.test(r.b) && legal.includes(r.b) && lie(r.s) && B.describe(r.s) && !wrong.some(x => x.b === r.b)) wrong.push({ b: r.b, m: words5(B.describe(r.s)) });
        if (c.b !== 'P' && !wrong.some(x => x.b === 'P')) wrong.push({ b: 'P', m: '' });
        if (c.b === 'P' && !wrong.length) { const lb = B.lastBid(auc), up = legal.find(b => B.isCall(b) && B.bSt(b) === B.bSt(lb.b)); wrong.push({ b: up, m: 'much more than I have told you' }); }
        let opts = [c.b === 'P' ? { b: 'P', m: '' } : { b: c.b, m }].concat(wrong.sort(() => Math.random() - .5).slice(0, 2)), oops = '';
        const order = x => x.b === 'P' ? -1 : B.bRank(x.b); opts.sort((x, y) => order(x) - order(y));
        for (;;) {
          const v = await ask(id, [oops || heard, info + ' Which message is true for you?'], opts.map(o => ({ b: FT.bidHTML(o.b), t: `"${quote(o.b, o.m)}"`, v: o.b })));
          if (v === c.b) break;
          oops = v === 'P' ? '<span class="no">Too quiet.</span> You still have something useful to say.' : `<span class="no">That would mislead North.</span> It says "I have ${opts.find(o => o.b === v).m}", and that is not your hand.`;
          opts = opts.filter(o => o.b !== v);
        }
        const passWord = c.b === 'P' ? word('pass', 'Staying silent is called a') : '';
        await ok(id, [`<span class="yes">Yes.</span> ${c.b === 'P' ? 'Silence is a message too.' : `North now knows you have ${m}.`}`, passWord], 'Go on');
        auc.push({ seat: 2, b: c.b, s: c.s }); s = 3; heard = '';
      }
      const ct = B.contractOf(auc), need = ct.lvl + 6, tr = ct.st < 4 ? ct.st : -1;
      st = table(d.h, tr, { need, open: 1, first: 3 }); st.auc = auc; V = { goal: `Your promise: ${FT.bidHTML(ct.bid)} = ${need} tricks`, quiet: true }; draw();
      await ok(id, [`East and West stayed quiet, so your team's last bid stands: <b>${FT.bidHTML(ct.bid)}</b>, which is 6 + ${ct.lvl} = ${need} tricks, ${tr < 0 ? 'with no boss suit' : 'with ' + S(tr) + ' as trumps'}.`, tr < 0 ? 'You named no trumps first, so you play both hands.' : `You named ${SUIT[tr]} first, so you play both hands.`], 'Play it');
      dummyDown(id); await play(id, [0, 2]);
      await finish(id, result(['Your score: ' + sums(ct, st.won[0]), 'You have now played every part of bridge. The one thing left: in a full game, East and West bid too.']));
    }];
  async function start(r) {
    const id = ++run; round = r; LS.set('ftg-round', r); waitCard = null;
    try { await R[r](id); } catch (e) { if (e !== STOP) throw e; }
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.round != null) start(+b.dataset.round);
    else if (b.dataset.g === 'again') start(round);
    else if (b.dataset.word) { const w = WORDS[b.dataset.word], x = say.querySelector('.def') || say.insertBefore(document.createElement('p'), say.firstChild); x.className = 'def'; x.innerHTML = `<span class="term">${w[0]}</span> ${w[1]}`; say.scrollIntoView({ block: 'nearest' }); }
    else if (b.dataset.g === 'hint' && waitCard) { const c = best(st, waitCard.seat); V.hint = c; tell(`I would play ${card(c)}. ${reason(st, waitCard.seat, c)}`); draw(); }
    else if (b.dataset.c != null && b.classList.contains('can')) tapped(+b.dataset.c, b);
  });
  start(round);
  return { sums, start, set speed(v) { speed = v; }, get st() { return st; }, get V() { return V; }, get wait() { return waitCard; }, best: () => best(st, waitCard.seat) };
};
})();
