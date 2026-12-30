/* The auction room on screen: one lot at a time. Shared by the guided game and the play page. */
AH.mount = (el, cfg = {}) => {
const { fmt, signed, CHARS, art } = AH;
const T = { ms: cfg.ms || 170, wait: 750, streaks: {} };
let tok = 0;
el.innerHTML = `<div class="house"><div class="left"><div class="stage"></div><div class="lower"></div></div>
<div class="side"><div class="coach" aria-live="polite"><div></div><div class="btns"></div></div><div class="act" hidden></div><div class="extra"></div></div></div>`;
const $ = s => el.querySelector(s), stage = $('.stage'), lower = $('.lower'), coach = $('.coach'), act = $('.act');
T.extra = $('.extra');
const never = new Promise(() => {});
const sleep = ms => { const t = tok; return new Promise(r => setTimeout(() => t === tok ? r() : 0, ms)); };
const nm = id => id === 'you' ? 'You' : CHARS[id].name;
T.name = nm;
T.reset = () => { tok++; act.hidden = true; T.say('', []); T.streaks = {}; };
T.clear = () => { lower.innerHTML = ''; };

/* coach speech. Resolves with the index of the button pressed. */
T.say = (html, labels = ['Next']) => {
  coach.firstChild.innerHTML = html; const b = coach.lastChild; b.innerHTML = '';
  coach.hidden = !html && !labels.length;
  if (!labels.length) return never;
  act.hidden = true;
  return new Promise(r => labels.forEach((l, i) => { const k = document.createElement('button'); k.textContent = l; if (!i) k.className = 'pri'; k.onclick = () => { b.innerHTML = ''; r(i); }; b.append(k); }));
};
const strip = html => { const p = stage.querySelector('.pr'); p.hidden = !html; p.innerHTML = html || ''; };
T.strip = strip;
T.show = (lot, label) => {
  stage.innerHTML = `${art.scene(lot.art)}<div class="ti"><span>${label || 'This lot'}</span><b>${lot.name}</b></div><div class="mg">Experts are off by up to<b>${fmt(lot.m)}</b></div><div class="pr" hidden></div>`;
  room(lot);
};
const room = lot => {
  lower.innerHTML = `<div class="room">${lot.rivals.map((r, i) => `<div class="who" data-id="${r.id}" title="${CHARS[r.id].about}">${art.face(r.id, i + 2)}<b>${nm(r.id)}</b>${CHARS[r.id].tag}<span class="bub"></span></div>`).join('')}</div>`;
};
const bub = (id, t, cls) => { const w = lower.querySelector(`[data-id="${id}"]`); if (w) { w.querySelector('.bub').textContent = t; if (cls) w.classList.add(cls); } };

/* what the bidder knows, in one line */
const know = (lot, ests) => { const [a, b] = AH.span(ests, lot.m); return `${ests.length > 1 ? `Your two experts say <b>${fmt(ests[0])}</b> and <b>${fmt(ests[1])}</b>.` : `Your expert says <b>${fmt(ests[0])}</b>.`} The true value is between ${fmt(a)} and ${fmt(b)}.`; };

/* play one lot. o: {skill, hint, ask, calls, intro, onDrop} */
T.play = async (lot, o = {}) => {
  o = { skill: 0, calls: 0, ...o };
  const ests = lot.mine.slice(), my = tok;
  if (o.intro) T.say(o.intro, []); else T.say('', []);
  const res = { lot, ests, skill: o.skill, streaks: { ...T.streaks }, called: false };
  act.hidden = false;
  if (lot.format === 'open') await playOpen(lot, o, res); else await playSealed(lot, o, res);
  if (my !== tok) return never;
  act.hidden = true;
  res.profit = res.winner ? lot.V - res.price : 0;
  res.mine = res.winner === 'you' ? res.profit : 0;
  for (const r of lot.rivals) T.streaks[r.id] = res.winner === r.id ? 0 : (T.streaks[r.id] || 0) + 1;
  await reveal(res);
  return res;
};

const playSealed = (lot, o, res) => new Promise(done => {
  const { ests } = res; let od = AH.odds(lot, ests, o.skill, res.streaks), v = o.start ?? ests[0], hint = !!o.hint;
  const min = Math.max(1, ests[0] - Math.round(lot.m * 2.2)), max = ests[0] + lot.m + 6;
  act.innerHTML = `<div class="es"></div><div class="big"></div><div class="rel"></div>
   <div class="sl"><button aria-label="₹1,000 less">−</button><input type="range" id="ah-bid" min="${min}" max="${max}" aria-label="Your bid, in thousands of rupees"><button aria-label="₹1,000 more">+</button></div>
   <div class="odds"></div><div class="btns"><button class="pri">Hand in this bid</button><button>Don’t bid</button>${o.ask ? '<button class="ask">Ask the coach</button>' : ''}<button class="call"></button></div>`;
  const q = s => act.querySelector(s), inp = q('input'), [less, more] = act.querySelectorAll('.sl button'), [go, pass] = act.querySelectorAll('.btns button'), call = q('.call');
  const draw = () => {
    const b = AH.span(ests, lot.m)[1], g = Math.round(AH.guess(ests)), d = v - g, who = ests.length > 1 ? 'the middle of your two estimates' : 'your estimate';
    inp.value = v; inp.setAttribute('aria-valuetext', fmt(v)); q('.es').innerHTML = know(lot, ests); q('.big').textContent = fmt(v);
    q('.rel').textContent = v >= b ? 'It can’t be worth more than this, so winning can’t make money.' : d ? `${fmt(Math.abs(d))} ${d < 0 ? 'below' : 'above'} ${who}` : `Exactly ${who}`;
    q('.odds').hidden = !hint;
    if (hint) { const c = od.chance(v), w = od.ifWin(v); q('.odds').innerHTML = `<div>Chance to win<b>${c < .005 ? 'almost none' : Math.round(c * 100) + '%'}</b></div><div>If you win, on average<b>${c < .005 ? 'n/a' : signed(w)}</b></div>`; }
    call.hidden = !(o.calls > 0 && ests.length < 2); call.textContent = `Second opinion (${o.calls} left)`;
  };
  const set = n => { v = AH.clamp(n, min, max); draw(); };
  less.onclick = () => set(v - 1); more.onclick = () => set(v + 1); inp.oninput = () => set(+inp.value);
  call.onclick = () => { ests.push(lot.second); res.called = true; od = AH.odds(lot, ests, o.skill, res.streaks); draw(); };
  if (o.ask) q('.ask').onclick = () => { hint = true; draw(); T.say(`<p>I would bid about <b>${fmt(od.best)}</b>. ${od.bestEv < .3 ? 'There is little money to be made in this room, so I don’t mind losing it.' : 'That keeps enough room for error if my expert is too hopeful.'}</p><p class="mute">Move the bid and watch the two numbers above the buttons.</p>`, []); act.hidden = false; };
  const end = async b => {
    [...act.querySelectorAll('button,input')].forEach(x => x.disabled = true);
    const r = AH.settleSealed(lot, { ...AH.rivalBids(lot, o.skill, res.streaks), you: b });
    lot.rivals.forEach(k => bub(k.id, r.bids[k.id] ? 'Bid handed in' : 'No bid'));
    strip('Opening the bids…'); await sleep(T.wait);
    Object.assign(res, r, { bid: b, od }); done();
  };
  go.onclick = () => end(v); pass.onclick = () => end(0); draw();
});

const playOpen = async (lot, o, res) => {
  const { ests } = res; let g = AH.openGame(lot, o.skill, res.streaks, ests), paused = true, hint = !!o.hint, wake = null;
  act.innerHTML = `<div class="es"></div><div class="rel"></div><div class="btns" style="margin-top:10px"><button class="pri">Start the bidding</button><button class="pause" hidden>Pause</button>${o.ask ? '<button class="ask">Ask the coach</button>' : ''}<button class="call"></button></div>`;
  const q = s => act.querySelector(s), main = q('.pri'), pz = q('.pause'), call = q('.call');
  let started = false;
  const inn = () => g.active.includes('you');
  const draw = () => {
    q('.es').innerHTML = know(lot, ests);
    strip(started ? `${g.done ? 'Sold at' : 'Price now'} <b>${fmt(g.price)}</b>` : 'Open auction: the price climbs until one bidder is left');
    const a = AH.openAdvice(ests, lot.m, g.drops);
    q('.rel').textContent = hint && inn() ? (g.drops.length ? `Halfway between the first to leave and your estimate: ${fmt(a)}` : 'Nobody has left yet, so your estimate is all you have') : inn() ? '' : 'You are out. Watch the rest.';
    call.hidden = started || !(o.calls > 0 && ests.length < 2); call.textContent = `Second opinion (${o.calls} left)`;
    if (started) main.textContent = 'Drop out'; main.hidden = started && !inn(); pz.hidden = !started || g.done || !inn();
    pz.textContent = paused ? 'Carry on' : 'Pause';
  };
  const go = () => { paused = false; draw(); if (wake) { const w = wake; wake = null; w(); } };
  call.onclick = () => { ests.push(lot.second); res.called = true; g = AH.openGame(lot, o.skill, res.streaks, ests); draw(); };
  pz.onclick = () => { if (paused) go(); else { paused = true; draw(); } };
  main.onclick = () => { if (!started) { started = true; lot.rivals.forEach(r => bub(r.id, 'In')); go(); } else if (!g.done) { res.leftAt = g.price; res.advice = AH.openAdvice(ests, lot.m, g.drops); g.dropYou(); go(); } };
  if (o.ask) q('.ask').onclick = () => { hint = true; draw(); };
  draw();
  T._open = () => g;
  while (!g.done) {
    if (paused) await new Promise(r => wake = r);
    if (g.done) break;
    const id = g.settle();
    if (id) {
      bub(id, `Out at ${fmt(g.price)}`, 'out'); draw();
      if (g.done) break;
      if (inn()) { if (o.onDrop) { paused = true; draw(); act.hidden = true; await o.onDrop(id, g); act.hidden = false; go(); } else await sleep(T.wait); }
      continue;
    }
    await sleep(inn() ? T.ms : T.ms / 6);
    if (paused || g.done) continue;
    g.tick(); draw();
  }
  draw(); await sleep(T.wait);
  Object.assign(res, { winner: g.winner, price: g.price, bids: { ...g.out, [g.winner]: g.price }, bid: g.winner === 'you' ? g.price : res.leftAt, drops: g.drops });
  if (g.winner === 'you') res.advice = AH.openAdvice(ests, lot.m, g.drops);
};

const reveal = async res => {
  const { lot } = res, w = res.winner;
  if (w) bub(w, 'Sold!', 'win');
  strip(w ? `Sold to ${w === 'you' ? 'you' : nm(w)} for <b>${fmt(res.price)}</b>` : 'Nobody bid');
  await sleep(T.wait * 1.3);
  strip(w ? `Paid ${fmt(res.price)}, worth ${fmt(lot.V)}: <b>${signed(res.profit)}</b> for ${w === 'you' ? 'you' : nm(w)}` : `Nobody bid. It was worth <b>${fmt(lot.V)}</b>`);
  chart(res);
};
/* every bidder on one line: hollow ring = expert's estimate, diamond = bid, yellow line = truth */
const chart = res => {
  const { lot } = res, rows = lot.rivals.map(r => ({ id: r.id, e: [r.x], b: res.bids[r.id] || 0 })).concat({ id: 'you', e: res.ests, b: res.bids.you || 0 }).sort((p, q) => q.b - p.b);
  const all = [lot.V, ...rows.flatMap(r => r.b ? [...r.e, r.b] : r.e)], a = Math.min(...all) - 3, z = Math.max(...all) + 3, x = v => (100 * (v - a) / (z - a)).toFixed(1) + '%';
  const open = lot.format === 'open';
  lower.innerHTML = `<div class="chart"><div class="plot"><div class="pl"><i style="left:${x(lot.V)}"></i><span style="left:clamp(${lot.V < (a + z) / 2 ? '50px' : '0px'},${x(lot.V)},calc(100% - 75px))">Worth ${fmt(lot.V)}</span></div>
  ${rows.map(r => { const m = [...r.e, ...(r.b ? [r.b] : [])], l = Math.min(...m), h = Math.max(...m); return `<div class="rw ${r.id === res.winner ? 'w' : ''}"><div><b>${nm(r.id)}</b>${r.b ? `${open ? (r.id === res.winner ? 'paid' : 'left at') : 'bid'} ${fmt(r.b)}` : 'no bid'}</div><div class="tr"><u style="left:${x(l)};width:calc(${x(h)} - ${x(l)})"></u>${r.e.map(e => `<em style="left:${x(e)}"></em>`).join('')}${r.b ? `<s style="left:${x(r.b)}"></s>` : ''}</div></div>`; }).join('')}</div>
  <div class="key"><span><span class="tr"><em></em></span>what the expert said</span><span><span class="tr"><s></s></span>${open ? 'price when they left or won' : 'what they bid'}</span></div></div>`;
};

/* Was it a good decision? Kept apart from whether it was a good result. */
T.judge = res => {
  const { lot, bid, winner: w, profit, od } = res, won = w === 'you';
  const theirs = !w ? 'Nobody bid.' : profit < 0 ? `${nm(w)} won it and lost ${fmt(-profit)} on it. Not winning this one was the good result.` : profit > 0 ? `${nm(w)} won it and made ${fmt(profit)}.` : `${nm(w)} won it and broke even.`;
  let good, t;
  if (lot.format === 'open') {
    const gap = (bid ?? 0) - res.advice; good = won ? gap <= 3 : gap >= -Math.max(5, lot.m * .4) && gap <= 3;
    if (won) t = profit >= 0 ? (gap > 3 ? `You made ${fmt(profit)}, but you stayed past the halfway price of ${fmt(res.advice)}. That was luck.` : `You made ${fmt(profit)}, and you never went past the halfway price. Well judged.`)
      : gap > 3 ? `You lost ${fmt(-profit)}. The others leaving was telling you something. Halfway was ${fmt(res.advice)}, and you paid ${fmt(res.price)}.` : `You lost ${fmt(-profit)}, but you stayed within the halfway price. Good decision, bad luck.`;
    else t = `${theirs} ${gap > 3 ? `You stayed past the halfway price of ${fmt(res.advice)}, and got away with it.` : good ? 'You left at a sensible price.' : `You left early. Up to about ${fmt(res.advice)} was reasonable.`}`;
    return { good, text: t };
  }
  const ev = bid ? od.ev(bid) : 0, miss = od.bestEv - ev; good = miss < Math.max(.5, od.bestEv * .4);
  if (!bid) { good = od.bestEv < .6; return { good, text: `${theirs} Sitting out is always allowed and costs nothing.${good ? '' : ` A bid near ${fmt(od.best)} was worth a try, though.`}` }; }
  if (won) t = profit >= 0 ? (ev < -.3 ? `You made ${fmt(profit)}, but this was a lucky one. The same bid, made again and again, loses money.` : profit ? `You made ${fmt(profit)}. You left room for error, so it paid.` : 'You broke even.')
    : ev < -.3 ? `You lost ${fmt(-profit)}. You won because your expert was too hopeful. About ${fmt(od.best)} would have left enough room.` : `You lost ${fmt(-profit)}, but the bid itself was sensible. Good decision, bad luck. Do the same next time.`;
  else t = `${theirs} ${good ? 'Your bid was sensible.' : bid > od.best ? `Your bid was risky too. About ${fmt(od.best)} was safer.` : `You could have gone up to about ${fmt(od.best)}.`}`;
  return { good, text: t };
};
/* the same lot with the coach in your chair */
T.coachResult = res => {
  const { lot, ests, skill, streaks } = res; let w, p;
  if (lot.format === 'open') { const g = AH.openGame(lot, skill, streaks, ests); while (!g.done) { if (g.settle()) continue; if (g.active.includes('you') && g.price >= AH.openAdvice(ests, lot.m, g.drops)) { g.dropYou(); continue; } g.tick(); } w = g.winner; p = g.price; }
  else { const r = AH.settleSealed(lot, { ...AH.rivalBids(lot, skill, streaks), you: res.od.bestEv > 0 ? res.od.best : 0 }); w = r.winner; p = r.price; }
  return w === 'you' ? lot.V - p : 0;
};
return T;
};
