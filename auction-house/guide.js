/* Auction House: the guided game. Six short rounds. Words are explained when they first come up. */
{
const { fmt, signed } = AH, el = document.getElementById('table'), T = AH.mount(el);
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
let done = store.get('ahg-done', []), met = store.get('ahg-words', []), cur = 0;
const nav = document.getElementById('rounds'), words = document.getElementById('words');
const WORDS = {
  lot: ['Lot', 'one thing for sale in an auction.'], estimate: ['Estimate', 'your expert’s guess at what a lot is worth.'],
  sealed: ['Sealed bid', 'everyone writes one secret number. Highest wins and pays it.'],
  curse: ['Winner’s curse', 'the winner is usually the one whose guess was most too high, so winners tend to overpay.'],
  shade: ['Shading your bid', 'bidding below your estimate on purpose, to leave room for error.'],
  margin: ['Margin of error', 'the furthest an expert can be off, up or down.'],
  open: ['Open auction', 'the price climbs in public. The last one still in wins.'], second: ['Second opinion', 'asking another expert. Two guesses narrow down the truth.']
};
const drawWords = () => { words.innerHTML = met.length ? met.map(k => `<p><b>${WORDS[k][0]}</b>: ${WORDS[k][1]}</p>`).join('') : '<p class="mute">Nothing yet. Words land here as they come up in the game.</p>'; };
const word = k => { if (!met.includes(k)) { met.push(k); store.set('ahg-words', met); drawWords(); } return `<mark>${WORDS[k][0].toLowerCase()}</mark>`; };
const p = (...a) => a.map(s => `<p>${s}</p>`).join('');
const lot = o => AH.makeLot(o);
const sum = (label, v) => { T.extra.innerHTML = `<div class="panel">${label}: <b class="${v < 0 ? 'bad' : 'good'}">${signed(v)}</b></div>`; };

const R = [
{ t: 'Highest bid wins', async go() {
  const A = lot({ V: 80, m: 20, mine: 96, item: ['chest', 'Locked sea chest'], rivals: [['esha', 86, 0], ['nikhil', 71, 0], ['cyrus', 78, 0]] });
  T.show(A, 'Lot 1 of 2');
  await T.say(p(`Welcome. This locked chest is for sale. One thing for sale is called a ${word('lot')}.`, 'Nobody here knows what is inside, or what it is worth. Not even the seller.'));
  await T.say(p(`Everybody brought an expert. Yours looked it over and says <b>${fmt(96)}</b>. That is your ${word('estimate')}.`, 'Experts here can be wrong by up to ₹20,000, too high or too low. The other three each asked a different expert, and you can’t see their answers.'));
  await T.say(p(`This is a ${word('sealed')} auction. The highest bid wins and pays that amount. Then the chest is opened and sold for what it is really worth. The winner keeps the difference, or loses it.`) +
    '<div class="rules"><div><b class="good">Allowed</b>Any amount you like, or no bid at all.</div><div><b class="bad">Not allowed</b>Changing your bid later, or seeing the others’ bids first.</div></div>', ['I’m ready to bid']);
  const a = await T.play(A, { intro: p('What will you bid? Go with your gut. There is no real money here.') });
  await T.say(a.winner === 'you'
    ? p(`You won the chest, and it <b>lost you ${fmt(-a.profit)}</b>.`, 'Look at the picture. The rings show what each expert said. Yours was the furthest to the right: the most hopeful one in the room. That is why you won.')
    : p(`${T.name(a.winner)} won the chest and <b>lost ${fmt(-a.profit)}</b>.`, `Look at the picture. The rings show what each expert said. Nobody was willing to pay more than ${T.name(a.winner)}, and that was still too much. You kept your money.`), ['Next lot']);
  const B = lot({ V: 104, m: 20, mine: 98, item: ['gramophone', 'Brass-horn gramophone'], rivals: [['esha', 119, 0], ['nikhil', 101, 0], ['cyrus', 111, 0]] });
  T.show(B, 'Lot 2 of 2');
  const b = await T.play(B, { intro: p('Same rules, new lot, and a new estimate. What will you bid this time?') });
  await T.say(b.winner === 'you'
    ? p(`You won again and lost ${fmt(-b.profit)}. To beat Esha you had to go above almost everything the experts said.`)
    : p(`Esha won and lost ${fmt(-b.profit)}. Esha’s expert was the most hopeful this time, so Esha bid the most.`), ['Is that always true?']);
  await T.say(p('I picked those two lots on purpose, to show you something. The question is whether it happens with ordinary lots too. The next round lets you check.'), ['Finish round 1']);
} },
{ t: 'Why winning hurts', async go() {
  T.show(lot({ V: 100, m: 20, item: ['vase', 'Painted palace vase'], rivals: [['esha'], ['farah'], ['nikhil']] }), 'A test room');
  const N = 4, M = 20;
  const run = off => { const out = []; for (let i = 0; i < 400; i++) { const V = AH.ri(60, 140); out.push(V - (Math.max(...Array.from({ length: N }, () => AH.est(V, M))) - off)); } return out; };
  const show = (r, off) => { const bad = r.filter(v => v < 0).length, avg = AH.mean(r);
    T.extra.innerHTML = `<div class="panel"><p><b>${bad} of 400</b> winners lost money</p><div class="dots" role="img" aria-label="${bad} losing wins out of 400">${r.slice().sort((a, b) => a - b).map(v => `<i class="${v < 0 ? 'l' : ''}"></i>`).join('')}</div><p>Average for the winner: <b class="${avg < 0 ? 'bad' : 'good'}">${signedK(avg)}</b>${off ? `, when everyone bids ${fmt(off)} below` : ''}</p></div>`; return avg; };
  await T.say(p('Now you run the auction house. Four bidders, random lots, no tricks.', 'Each one simply bids what their expert says. That sounds fair, doesn’t it? Let’s hold 400 auctions.'), ['Hold 400 auctions']);
  show(run(0), 0);
  await T.say(p(`Nearly every winner lost money, though the experts are right on average.`, `The reason: with four guesses, some are too high and some too low. The highest guess wins, and the highest guess is usually <b>too</b> high. This is called the ${word('curse')}.`), ['How do I avoid it?']);
  let off = 4, avg = -9, tries = 0;
  while (true) {
    T.say(p('Bid less than your expert says. But how much less? Set how far <b>everyone</b> goes below their estimate, and find about where winners stop losing.') +
      `<div class="sl2"><input type="range" id="ah-off" min="0" max="20" step="1" value="${off}" aria-label="Amount below estimate, in thousands"><b id="ah-offv">${fmt(off)} below</b></div>${tries ? `<p>${avg < -1 ? 'Winners still lose on average. Go lower.' : 'Winners make good money now. You could go a little closer to the estimate.'}</p>` : ''}`, []);
    const i = document.getElementById('ah-off'); i.oninput = () => { off = +i.value; document.getElementById('ah-offv').textContent = fmt(off) + ' below'; };
    await new Promise(r => { const b = document.createElement('button'); b.className = 'pri'; b.textContent = 'Hold 400 auctions'; b.onclick = r; el.querySelector('.coach .btns').append(b); });
    avg = show(run(off), off); tries++;
    if (off >= 11 && off <= 14) break;
  }
  await T.say(p(`That’s about it. Going ${fmt(off)} below is roughly where the winner stops losing. To actually <b>make</b> money, go a bit lower still.`, `Bidding below your estimate on purpose is called ${word('shade')}. It isn’t being stingy. It is allowing for the fact that, if you win, your expert was probably too hopeful.`), ['Finish round 2']);
} },
{ t: 'Leave room for error', async go() {
  let tot = 0; const rooms = [['esha', 'nikhil', 'dev'], ['esha', 'cyrus', 'farah'], ['nikhil', 'dev', 'farah'], ['esha', 'dev', 'nikhil']];
  sum('Your money this round', 0);
  for (let i = 0; i < 4; i++) {
    const L = lot({ m: 20, room: rooms[i] }); T.show(L, `Lot ${i + 1} of 4`);
    if (!i) await T.say(p('Four random lots. Your goal is to finish at zero or better. Nothing in this house is worth less than ₹50,000 or more than ₹1,50,000.', 'You now get two helpers: your <b>chance to win</b>, and what you’d make <b>on average if you win</b>. Slide your bid and watch them pull against each other.'), ['Start']);
    const r = await T.play(L, { hint: true, intro: p(i ? 'Next one. A higher bid wins more often but earns less.' : 'Find a bid where you can still win, and where winning is good news.') });
    tot += r.mine; sum('Your money this round', tot);
    await T.say(p(T.judge(r).text), [i < 3 ? 'Next lot' : 'How did I do?']);
  }
  await T.say(p(`You finished at <b>${signed(tot)}</b>.`, tot >= 0 ? 'Goal met. Notice how often you didn’t win. That is normal: someone who wins every lot is paying too much.' : 'A few lots are mostly luck, so don’t read too much into it. What counts is whether “if you win, on average” was above zero when you bid.'), ['Finish round 3']);
} },
{ t: 'Crowds and foggy lots', async go() {
  const big = lot({ m: 20, room: AH.IDS, item: ['clock', 'Grandfather clock'] });
  T.show(big, 'A full room');
  const c = await T.say(p('Six rivals today instead of three. Everyone has their own expert.', 'In which room is the <b>winner’s</b> guess likely to be further off?'), ['The full room', 'The quiet room']);
  await T.say(p(`${c === 0 ? 'Yes.' : 'It’s the full room, actually.'} The more people guess, the more extreme the highest guess gets. So a crowd is a reason to be <b>more</b> careful, even though it feels like a reason to bid higher.`), ['Let me try']);
  let r = await T.play(big, { hint: true, intro: p('Seven bidders with you. See how small your chances are, and what winning would cost.') });
  await T.say(p(T.judge(r).text), ['Next']);
  const sure = lot({ m: 10, room: ['esha', 'dev', 'farah'], item: ['telescope', 'Ship captain’s telescope'] });
  T.show(sure, 'An easy one to judge');
  await T.say(p(`Look at the white sign at the top. On this telescope, experts are off by ₹10,000 at most. That is the ${word('margin')}. It changes from lot to lot.`), ['Bid on it']);
  r = await T.play(sure, { hint: true, intro: p('A small margin of error. You can bid closer to your estimate here.') });
  await T.say(p(T.judge(r).text), ['Next']);
  const fog = lot({ m: 30, room: ['esha', 'dev', 'farah'], item: ['carpet', 'Carpet nobody has unrolled'] });
  T.show(fog, 'A hard one to judge');
  r = await T.play(fog, { hint: true, intro: p('Same rivals, but now experts can be off by ₹30,000. How much lower will you go?') });
  await T.say(p(T.judge(r).text, 'A handy rule: go below your estimate by about the full margin of error. The foggier the lot, the lower you bid.'), ['Finish round 4']);
} },
{ t: 'The price climbs', async go() {
  T.streaks = {};
  const L = lot({ V: 88, m: 20, mine: 100, format: 'open', item: ['painting', 'Unsigned river painting'], rivals: [['cyrus', 76, 0], ['nikhil', 84, 0], ['esha', 104, 0]] });
  T.show(L, 'Lot 1 of 3');
  await T.say(p(`This one is an ${word('open')}. The price climbs on its own. Stay in as long as you like.`) +
    '<div class="rules"><div><b class="good">Allowed</b>Dropping out at any moment. You then pay nothing.</div><div><b class="bad">Not allowed</b>Coming back in after you have dropped out.</div></div>', ['Got it']);
  let first = true;
  const teach = async (id, g) => {
    if (!first) return; first = false;
    const a = AH.openAdvice([100], 20, g.drops);
    await T.say(p(`${T.name(id)} just left at ${fmt(g.price)}. That is a clue: their expert probably said something near that.`, `Yours said ${fmt(100)}. The best guess at the truth is about <b>halfway</b> between the first to leave and you: around ${fmt(a)}. A good place to stop.`), ['Carry on']);
  };
  let r = await T.play(L, { hint: true, onDrop: teach, intro: p('Press start. Watch who leaves, and when.') });
  await T.say(p(T.judge(r).text, 'In an open auction the others tell you what they think, by leaving. In a sealed one you find out too late.'), ['Two more']);
  for (let i = 0; i < 2; i++) {
    const K = lot({ m: 20, format: 'open', room: i ? ['farah', 'dev', 'hari'] : ['cyrus', 'esha', 'farah'] }); T.show(K, `Lot ${i + 2} of 3`);
    r = await T.play(K, { hint: true, intro: p(i ? 'Last one. Hari is hot-headed. Don’t get dragged along.' : 'Farah is a follower and stays in while others do. A crowd staying in is not proof that a thing is worth it.') });
    await T.say(p(T.judge(r).text), [i ? 'Finish round 5' : 'Next lot']);
  }
} },
{ t: 'A whole evening', async go() {
  const ev = AH.makeEvening({ n: 6, rivals: 4, format: 'mixed' }), cash = { you: 0 }; ev.cast.forEach(k => cash[k] = 0); let calls = 2, good = 0;
  T.streaks = {};
  const board = () => T.extra.innerHTML = `<div class="panel"><h3>Money so far</h3><table>${Object.entries(cash).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr class="${k === 'you' ? 'me' : ''}"><td>${T.name(k)}</td><td class="n ${v < 0 ? 'bad' : ''}">${signed(v)}</td></tr>`).join('')}</table></div>`;
  board(); T.show(ev.lots[0], 'Lot 1 of 6');
  await T.say(p('Six lots, sealed and open, and the rivals come and go. Whoever ends with the most money wins.', `Two new helpers. <b>Ask the coach</b> whenever you like. And twice this evening you can get a ${word('second')}. Save those for lots with a big margin of error.`), ['Open the doors']);
  for (let i = 0; i < 6; i++) {
    const L = ev.lots[i]; T.show(L, `Lot ${i + 1} of 6`);
    const r = await T.play(L, { ask: true, calls, intro: p(L.format === 'open' ? 'An open auction. The first one to leave is your best clue.' : `A sealed bid, with ${L.rivals.length} rivals.`) });
    if (r.called) calls--; if (r.winner) cash[r.winner] += r.profit; board();
    const j = T.judge(r); good += j.good; await T.say(p(j.text), [i < 5 ? 'Next lot' : 'Close the evening']);
  }
  const order = Object.entries(cash).sort((a, b) => b[1] - a[1]), place = order.filter(q => q[1] > cash.you).length + 1;
  await T.say(p(`You finished <b>${['first', 'second', 'third', 'fourth', 'last'][place - 1]}</b> with ${signed(cash.you)}, and ${good} of your 6 decisions were sound.`, 'The second number says more about you. Money over six lots is partly luck.'), ['One last thing']);
  await T.say(p('You already know this game from investing. A share or a flat has a value nobody is sure of, and the buyer who wins is often the most hopeful one. The same goes for a company that outbids everyone in a takeover.', 'So before a purchase, it helps to ask: <b>if I get this, what does it say that nobody else would pay more?</b>'), ['Finish']);
} }
];
const signedK = v => (v < 0 ? '−₹' : '+₹') + (Math.round(Math.abs(v) * 10) * 100).toLocaleString('en-IN');

const drawNav = () => { nav.innerHTML = R.map((r, i) => `<button data-i="${i}" aria-label="Round ${i + 1}: ${r.t}${done.includes(i) ? ', done' : ''}" aria-current="${i === cur}"><span>${done.includes(i) ? '✓' : i + 1}</span>${r.t}</button>`).join(''); nav.querySelectorAll('button').forEach(b => b.onclick = () => start(+b.dataset.i)); };
async function start(i) {
  cur = i; T.reset(); T.extra.innerHTML = ''; T.clear(); drawNav();
  await R[i].go();
  if (!done.includes(i)) { done.push(i); store.set('ahg-done', done); }
  drawNav();
  const last = i === R.length - 1;
  if (last) { await T.say(p('That’s all six rounds. The other page has full evenings with more rivals, harder opponents and a running record.') + `<p><a href="${document.querySelector('.playlink').href}"><b>Go and play a full evening</b></a></p>`, ['Play this round again']); start(i); }
  else { const c = await T.say(p(`Round ${i + 1} done.`, `Next: <b>${R[i + 1].t}</b>.`), ['Next round', 'Play this one again']); start(c ? i : i + 1); }
}
drawWords();
start(Math.max(0, [0, 1, 2, 3, 4, 5].find(i => !done.includes(i)) ?? 0));
window.__ah = { T, start, R };
}
