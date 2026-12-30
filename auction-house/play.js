/* Auction House: full evenings, saved settings, running record and a review of each decision. */
{
const { fmt, signed, CHARS, IDS, art } = AH, app = document.getElementById('app');
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const SKILL = { easy: 0, normal: .4, hard: .85 };
const pref = { n: '10', rivals: '4', format: 'mixed', level: 'normal', speed: '170', hint: false, ...store.get('ahp-pref', {}) };
let G = store.get('ahp-game', null), T;
const stat = () => ({ games: 0, first: 0, total: 0, best: null, won: 0, cursed: 0, sound: 0, lots: 0, ...store.get('ahp-stats', {}) });
const opt = (k, label, o) => `<label for="ah-${k}">${label}<select id="ah-${k}" data-k="${k}">${o.map(([v, t]) => `<option value="${v}"${v === pref[k] ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
const fig = a => `<div class="fig">${a.map(([v, t]) => `<div><b>${v}</b>${t}</div>`).join('')}</div>`;

function setup() {
  if (T) T.reset();
  const s = stat();
  app.innerHTML = `${G ? `<div class="panel" style="margin-bottom:16px"><h2>An evening is still open</h2><p>You are at lot ${G.i + 1} of ${G.lots.length} with ${signed(G.cash.you)}.</p><button class="pri" id="ah-resume">Carry on</button></div>` : ''}
  <div class="panel"><h2>Set up an evening</h2><div class="set">
  ${opt('n', 'Length', [['6', '6 lots'], ['10', '10 lots'], ['15', '15 lots']])}${opt('rivals', 'Rivals', ['2', '3', '4', '5', '6'].map(v => [v, v + ' rivals']))}
  ${opt('format', 'Kind of auction', [['mixed', 'Sealed and open, in turn'], ['sealed', 'Sealed bids only'], ['open', 'Open auctions only']])}
  ${opt('level', 'Rivals’ skill', [['easy', 'Easy: they often overpay'], ['normal', 'Normal'], ['hard', 'Hard: they all leave room for error']])}
  ${opt('speed', 'Open auction speed', [['280', 'Slow'], ['170', 'Normal'], ['90', 'Fast']])}
  <label class="ck" for="ah-hint"><input type="checkbox" id="ah-hint"${pref.hint ? ' checked' : ''}>Always show my odds</label></div>
  <button class="pri" id="ah-start">Open the doors</button></div>
  ${s.games ? `<div class="sec"><h2>Your record</h2>${fig([[`${s.first} of ${s.games}`, 'evenings won'], [signed(s.total / s.games), 'average per evening'], [signed(s.best), 'best evening'], [s.won ? Math.round(100 * s.cursed / s.won) + '%' : 'None yet', s.won ? 'of your wins lost money' : 'lots won'], [Math.round(100 * s.sound / s.lots) + '%', 'sound decisions']])}</div>` : ''}
  <div class="sec panel"><h2>Who you may meet</h2><p class="mute">On Hard they keep these habits, but only faintly.</p><div class="cast">${IDS.map((k, i) => `<div>${art.face(k, i + 2)}<span><b>${CHARS[k].name}</b>${CHARS[k].about}</span></div>`).join('')}</div></div>
  <div class="sec panel"><h2>The rules in short</h2><p>Each lot has one true value, the same for everybody, between ${fmt(AH.LO)} and ${fmt(AH.HI)}. Everyone gets a different expert’s estimate, off by no more than the margin on the white sign. Any error within that margin is equally likely.</p><p><b>Sealed:</b> one secret bid each. The highest wins and pays it. <b>Open:</b> the price climbs until one bidder is left, who pays the price at that moment. Ties are settled by lot.</p><p>The winner makes the true value minus the price paid. You also get one second opinion for roughly every three lots. Save them for lots with a big margin.</p></div>`;
  app.querySelectorAll('select').forEach(x => x.onchange = () => { pref[x.dataset.k] = x.value; store.set('ahp-pref', pref); });
  const h = document.getElementById('ah-hint'); h.onchange = () => { pref.hint = h.checked; store.set('ahp-pref', pref); };
  document.getElementById('ah-start').onclick = () => { const n = +pref.n, e = AH.makeEvening({ n, rivals: +pref.rivals, format: pref.format }), cash = { you: 0 }; e.cast.forEach(k => cash[k] = 0); G = { lots: e.lots, cash, i: 0, calls: Math.floor(n / 3), skill: SKILL[pref.level], streaks: {}, log: [], coach: 0 }; play(); };
  if (G) document.getElementById('ah-resume').onclick = play;
  scrollTo(0, 0);
}
const board = () => { T.extra.innerHTML = `<div class="panel"><h3>Money so far</h3><table>${Object.entries(G.cash).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr class="${k === 'you' ? 'me' : ''}"><td>${k === 'you' ? 'You' : `${CHARS[k].name} <span class="mute">${CHARS[k].tag}</span>`}</td><td class="n ${v < 0 ? 'bad' : ''}">${signed(v)}</td></tr>`).join('')}</table></div>`; };
async function play() {
  app.innerHTML = '<div class="top"><span class="mute">Your game is saved after every lot.</span><button id="ah-leave">Leave</button></div><div id="table"></div>';
  document.getElementById('ah-leave').onclick = setup;
  T = AH.mount(document.getElementById('table'), { ms: +pref.speed }); window.__ahp = T;
  const n = G.lots.length; store.set('ahp-game', G);
  while (G.i < n) {
    T.streaks = { ...G.streaks }; board();
    const L = G.lots[G.i]; T.show(L, `Lot ${G.i + 1} of ${n}`);
    const r = await T.play(L, { skill: G.skill, ask: !pref.hint, hint: pref.hint, calls: G.calls, intro: `<p>${L.format === 'open' ? '<b>Open auction.</b> The price climbs until one bidder is left.' : '<b>Sealed bids.</b> One secret bid each. The highest wins and pays it.'}</p>` });
    const j = T.judge(r), c = T.coachResult(r);
    if (r.called) G.calls--; if (r.winner) G.cash[r.winner] += r.profit; G.coach += c; G.streaks = { ...T.streaks };
    G.log.push({ name: L.name, open: L.format === 'open', bid: r.bid || 0, best: L.format === 'open' ? r.advice : r.od.best, V: L.V, w: r.winner, price: r.price, profit: r.profit, good: j.good, text: j.text });
    G.i++; store.set('ahp-game', G); board();
    await T.say(`<p>${j.text}</p>`, [G.i < n ? 'Next lot' : 'Close the evening']);
  }
  finish();
}
function finish() {
  const g = G, me = g.cash.you, place = Object.values(g.cash).filter(v => v > me).length, n = g.log.length, won = g.log.filter(l => l.w === 'you'), cursed = won.filter(l => l.profit < 0).length, sound = g.log.filter(l => l.good).length, s = stat();
  s.games++; if (!place) s.first++; s.total += me; s.best = s.best == null ? me : Math.max(s.best, me); s.won += won.length; s.cursed += cursed; s.sound += sound; s.lots += n; store.set('ahp-stats', s);
  G = null; store.set('ahp-game', null);
  const over = g.log.filter(l => l.w && l.w !== 'you' && l.profit < 0).length;
  app.innerHTML = `<div class="panel"><h2>${place ? `You came ${['', 'second', 'third', 'fourth', 'fifth', 'sixth', 'last'][place]}` : 'You won the evening'}</h2>
  ${fig([[signed(me), 'your money'], [signed(g.coach), 'the coach, with your estimates'], [`${sound} of ${n}`, 'sound decisions'], [`${cursed} of ${won.length}`, 'of your wins lost money']])}
  <p>${won.length > n / 2 ? 'You won more than half the lots. That usually means bidding too close to your estimate.' : cursed > won.length / 2 && won.length ? 'Most of your wins lost money. Leave more room for error, above all on lots with a big margin.' : over ? `Rivals overpaid on ${over} ${over === 1 ? 'lot' : 'lots'} that you let go.` : 'Few mistakes in the room tonight. Small edges decide evenings like this.'} One evening is partly luck, so judge yourself on the sound decisions.</p>
  <div class="btns"><button class="pri" id="ah-again">Another evening</button></div></div>
  <div class="sec panel"><h2>Final standings</h2><table>${Object.entries(g.cash).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr class="${k === 'you' ? 'me' : ''}"><td>${k === 'you' ? 'You' : CHARS[k].name}</td><td class="n ${v < 0 ? 'bad' : ''}">${signed(v)}</td></tr>`).join('')}</table></div>
  <div class="sec panel"><h2>Lot by lot</h2><table class="rev"><thead><tr><th>Lot</th><th class="n">You</th><th class="n">Coach</th><th class="n">Worth</th><th>What happened</th></tr></thead><tbody>${g.log.map((l, i) => `<tr><td><b>${i + 1}. ${l.name}</b> <span class="mute">${l.open ? 'open' : 'sealed'}</span></td><td class="n" data-l="You">${l.bid ? fmt(l.bid) : 'no bid'}</td><td class="n" data-l="Coach">${fmt(l.best)}</td><td class="n" data-l="Worth">${fmt(l.V)}</td><td>${l.text}</td></tr>`).join('')}</tbody></table></div>`;
  document.getElementById('ah-again').onclick = setup; scrollTo(0, 0);
}
setup();
window.__ahg = { get G() { return G; } };
}
