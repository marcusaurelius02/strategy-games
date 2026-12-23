/* First Trick: the card table used by both pages. FT.mount(element, options) builds one table.
   options: { mode: 'practise' | 'play', key: localStorage prefix, playUrl, onBoard(result) } */
(function () {
'use strict';
const B = window.BR, FT = window.FT = window.FT || {};
const DISP = [3, 2, 0, 1]; // show spades, hearts, clubs, diamonds: colours alternate
const NAMES = ['North', 'East', 'South', 'West'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LS = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const sym = s => `<span class="sym s${s}">${B.SYM[s]}</span>`;
const bidHTML = b => b === 'P' ? 'Pass' : b === 'X' ? '<span class="bad">X</span>' : b === 'XX' ? 'XX' : b[0] + (B.bSt(b) === 4 ? 'NT' : sym(B.bSt(b)));
const cardHTML = c => `${B.rankName(B.rankOf(c))}${sym(B.suitOf(c))}`;
FT.sym = sym; FT.bidHTML = bidHTML; FT.cardHTML = cardHTML; FT.esc = esc; FT.LS = LS; FT.DISP = DISP;
function tile(c, cls, attrs) { const s = B.suitOf(c); return `<button class="card s${s} ${cls || ''}" data-c="${c}" ${attrs || ''} aria-label="${esc(B.rankName(B.rankOf(c)) + ' of ' + ['clubs', 'diamonds', 'hearts', 'spades'][s])}"><b>${B.rankName(B.rankOf(c))}</b><i>${B.SYM[s]}</i></button>`; }
const SUITN = ['clubs', 'diamonds', 'hearts', 'spades'];
// who won a trick and why, in plain words
function trickWhy(t, trump) {
  const wc = t.cards.find(p => p.seat === t.winner).c, led = B.suitOf(t.cards[0].c), ws = B.suitOf(wc);
  if (ws !== trump || led === trump) return `${cardHTML(wc)} was the highest ${ws === trump ? 'trump' : SUITN[led].slice(0, -1)}`;
  const n = t.cards.filter(p => B.suitOf(p.c) === trump).length;
  return n > 1 ? `${cardHTML(wc)} was the highest trump` : `${cardHTML(wc)} is a trump, so it beats every ${SUITN[led].slice(0, -1)}`;
}
FT.trickWhy = trickWhy;
function rowsHTML(h) { return `<div class="rows">${DISP.map(s => `<div>${sym(s)} ${h.filter(c => B.suitOf(c) === s).sort((a, b) => b - a).map(c => B.rankName(B.rankOf(c))).join(' ') || '–'}</div>`).join('')}</div>`; }
FT.rowsHTML = rowsHTML; FT.tile = tile;
function sorted(h) { return DISP.flatMap(s => h.filter(c => B.suitOf(c) === s).sort((a, b) => b - a)); }

FT.mount = function (root, opt) {
  const practise = opt.mode === 'practise';
  const P = Object.assign({ coach: practise, showAll: false, speed: 1, deals: practise ? 'ours' : 'random' }, LS.get(opt.key + '-pref', {}));
  if (practise) P.coach = true;
  const ST = LS.get(opt.key + '-stats', { boards: 0, total: 0, declared: 0, made: 0, defended: 0, beat: 0, agreeB: 0, bids: 0, agreeC: 0, cards: 0 });
  let G = null, timer = 0, undo = [], selLvl = 0, pickedCall = -1;
  const savePref = () => LS.set(opt.key + '-pref', P);
  root.innerHTML = `
  <div class="toolbar">
    ${practise ? '' : `<label class="sw"><input type="checkbox" id="${opt.key}-coach"> Coach hints</label>`}
    <label class="sw"><input type="checkbox" id="${opt.key}-all"> Show all cards</label>
    ${practise ? '' : `<label class="sw">Deals <select id="${opt.key}-deals"><option value="random">Random</option><option value="ours">More good cards for us</option></select></label>
    <label class="sw">Speed <select id="${opt.key}-speed"><option value="2">Relaxed</option><option value="1">Normal</option><option value="0.4">Quick</option></select></label>`}
    <button data-a="undo" class="small">Take back</button>
    <button data-a="new" class="small">New deal</button>
  </div>
  <div class="game">
    <div>
      <div class="felt">
        <div class="trumpb" hidden></div>
        <div class="seat n" data-seat="0"></div><div class="seat w" data-seat="3"></div>
        <div class="center"></div>
        <div class="seat e" data-seat="1"></div><div class="seat s" data-seat="2"></div>
      </div>
      <div class="panel actbar" style="margin-top:14px"></div>
    </div>
    <div class="side">
      <div class="panel auction"><h3 style="margin-top:0">The auction</h3><div class="atab"></div><div class="meaning mute">Tap any call to see what it means.</div></div>
      <div class="panel coach" ${P.coach ? '' : 'hidden'}><h3>Coach</h3><div class="cbody mute">The coach explains each decision here.</div></div>
      <div class="panel"><h3 style="margin-top:0">What happened</h3><div class="log"></div></div>
      ${practise ? '' : '<div class="panel scorep"></div>'}
    </div>
  </div>`;
  const q = s => root.querySelector(s);
  const felt = q('.felt'), act = q('.actbar'), coachP = q('.coach'), cbody = q('.cbody'), logEl = q('.log');
  const chk = (id, key, after) => { const e = document.getElementById(id); if (!e) return; e.checked = !!P[key]; e.onchange = () => { P[key] = e.checked; savePref(); after && after(); render(); }; };
  chk(opt.key + '-coach', 'coach', () => { coachP.hidden = !P.coach; });
  chk(opt.key + '-all', 'showAll');
  const sel = (id, key, num) => { const e = document.getElementById(id); if (!e) return; e.value = String(P[key]); e.onchange = () => { P[key] = num ? +e.value : e.value; savePref(); }; };
  sel(opt.key + '-deals', 'deals'); sel(opt.key + '-speed', 'speed', 1);
  const delay = ms => ms * (P.speed || 1);
  function log(html) { G.log.push(html); }
  function snap() { undo.push(JSON.stringify(G)); if (undo.length > 40) undo.shift(); }
  function persist() { try { window.claude?.hot?.snapshot?.(() => ({ G, ST })); } catch (e) { } }

  function newBoard(again) {
    clearTimeout(timer); undo = []; selLvl = 0; pickedCall = -1;
    const board = again ? G.board : (G ? G.board + 1 : LS.get(opt.key + '-board', 0) + 1);
    LS.set(opt.key + '-board', board);
    const info = B.boardInfo(board);
    let hands;
    if (again) hands = G.hands.map(h => h.slice());
    else {
      for (let i = 0; i < 60; i++) { hands = B.deal(); if (P.deals !== 'ours') break; const ns = B.hcp(hands[0]) + B.hcp(hands[2]); if (ns >= 23 && B.hcp(hands[2]) >= 10) break; }
    }
    G = { board, dealer: info.dealer, vul: info, hands, auc: [], phase: 'bid', st: null, ct: null, log: [], fb: null, last: null, agreeB: 0, bids: 0, agreeC: 0, cards: 0, result: null, auto: false };
    log(`<b>Board ${board}.</b> ${NAMES[G.dealer]} deals. ${info.vul === '-' ? 'Nobody is' : info.vul === 'All' ? 'Both sides are' : (info.vul === 'NS' ? 'You and North are' : 'East and West are')} vulnerable.`);
    render(); step();
  }
  const turnSeat = () => G.phase === 'bid' ? (G.dealer + G.auc.length) % 4 : G.st ? G.st.turn : -1;
  const userSeats = () => G.ct && B.side(G.ct.decl) === 0 ? [0, 2] : [2];
  const isUser = s => !G.auto && (G.phase === 'bid' ? s === 2 : userSeats().includes(s));

  function step() {
    clearTimeout(timer); persist();
    if (G.phase === 'bid') {
      if (B.auctionOver(G.auc)) return endAuction();
      const s = turnSeat();
      if (s === 2) { render(); return; }
      timer = setTimeout(() => { aiCall(s); step(); }, delay(practise ? 900 : 650));
      render(); return;
    }
    if (G.phase === 'play') {
      if (G.st.tricks.length === 13) return endPlay();
      const s = G.st.turn;
      if (isUser(s)) { render(); return; }
      const wait = G.st.trick.length === 0 && G.st.tricks.length ? 1300 : 700;
      timer = setTimeout(() => { aiCard(s); step(); }, delay(wait));
      render();
    }
  }
  function callMeaning(seat, b, ch) {
    if (ch && ch.rule) return B.describe(ch.s) || B.meaning(G.auc, seat, b).text;
    return B.meaning(G.auc, seat, b).text;
  }
  function aiCall(s) {
    const ch = B.chooseCall(G.hands[s], s, G.auc);
    const m = callMeaning(s, ch.b, ch);
    const s2 = ch.rule ? ch.s : Object.assign({}, B.meaning(G.auc, s, ch.b).s, ch.s);
    G.auc.push({ seat: s, b: ch.b, s: s2, m });
    log(`${NAMES[s]}: <b>${bidHTML(ch.b)}</b>${m ? ' <span class="mute">(' + esc(m) + ')</span>' : ''}`);
  }
  function userCall(b) {
    if (G.phase !== 'bid' || turnSeat() !== 2) return;
    snap();
    const coach = B.chooseCall(G.hands[2], 2, G.auc), mm = B.meaning(G.auc, 2, b);
    G.bids++; const ok = coach.b === b; if (ok) G.agreeB++;
    G.fb = { ok, html: ok ? `You bid <b>${bidHTML(b)}</b>. The coach agrees: ${esc(coach.w)}` : `You bid <b>${bidHTML(b)}</b>. The coach would bid <b>${bidHTML(coach.b)}</b>: ${esc(coach.w)}` };
    G.auc.push({ seat: 2, b, s: mm.s, m: mm.text });
    log(`You: <b>${bidHTML(b)}</b>${mm.text ? ' <span class="mute">(' + esc(mm.text) + ')</span>' : ''}`);
    selLvl = 0; step();
  }
  function endAuction() {
    const ct = B.contractOf(G.auc); G.ct = ct;
    if (!ct) { log('Everyone passed. The board is thrown in: nobody scores.'); G.phase = 'done'; G.result = { passed: true, ns: 0 }; finish(); return; }
    G.st = B.newPlay(G.hands, ct); G.st.auc = G.auc; G.phase = 'play';
    const ds = B.side(ct.decl) === 0;
    log(`Contract: <b>${ct.lvl}${ct.st === 4 ? 'NT' : sym(ct.st)}${ct.dbl ? (ct.dbl === 1 ? ' doubled' : ' redoubled') : ''}</b> by ${NAMES[ct.decl]}. ${ds ? (ct.decl === 2 ? 'You are declarer: you play your cards and North\'s (the dummy).' : 'North is declarer, but you play both hands, North\'s and yours.') : 'You and North defend: you need ' + (8 - ct.lvl) + ' tricks to beat it.'} ${NAMES[(ct.decl + 1) % 4]} leads.`);
    G.fb = null; step();
  }
  function aiCard(s) {
    const ch = B.chooseCard(G.st, s); doCard(s, ch.c, ch.w);
  }
  function doCard(s, c, why) {
    const st = G.st, first = !st.played.length;
    const w = B.playCard(st, s, c);
    if (first) log(`${NAMES[s]} leads ${cardHTML(c)}${practise && why ? ' <span class="mute">(' + esc(why) + ')</span>' : ''}. The dummy (${NAMES[st.dummy]}) goes face up.`);
    if (w >= 0) { G.last = st.tricks[st.tricks.length - 1]; log(`Trick ${st.tricks.length}: ${G.last.cards.map(p => NAMES[p.seat][0] + ' ' + cardHTML(p.c)).join(', ')}. <b>${NAMES[w]}</b> wins: ${trickWhy(G.last, st.trump)}.`); }
    else G.last = null;
  }
  function userCard(c) {
    const s = G.st.turn; if (G.phase !== 'play' || !isUser(s)) return;
    if (!B.legalCards(G.st, s).includes(c)) return;
    snap();
    const coach = B.chooseCard(G.st, s), ok = coach.c === c || equivalent(coach.c, c, s);
    G.cards++; if (ok) G.agreeC++;
    G.fb = { ok, html: ok ? `${cardHTML(c)}: good. ${esc(coach.w)}` : `You played ${cardHTML(c)}. The coach would play <b>${cardHTML(coach.c)}</b>: ${esc(coach.w)}` };
    doCard(s, c); step();
  }
  // two cards are equal if every card between them is played or in the same hand
  function equivalent(a, b, s) {
    if (B.suitOf(a) !== B.suitOf(b)) return false;
    const h = G.st.hands[s], su = B.suitOf(a), lo = Math.min(B.rankOf(a), B.rankOf(b)), hi = Math.max(B.rankOf(a), B.rankOf(b));
    for (let r = lo + 1; r < hi; r++) { const x = su * 13 + r; if (!h.includes(x) && !G.st.played.includes(x)) return false; }
    return true;
  }
  function endPlay() {
    const ct = G.ct, ds = B.side(ct.decl), tk = G.st.won[ds], vul = ds === 0 ? G.vul.vulNS : G.vul.vulEW;
    const sc = B.score(ct, tk, vul), ns = ds === 0 ? sc.pts : -sc.pts;
    G.phase = 'done'; G.result = { tk, sc, ns, made: sc.made };
    log(`<b>${sc.made ? 'Made' : 'Down ' + sc.down}</b>: ${tk} tricks. ${ns >= 0 ? 'You score +' + ns : 'They score +' + (-ns)}.`);
    finish();
  }
  function finish() {
    ST.boards++; if (G.result && !G.result.passed) {
      ST.total += G.result.ns;
      if (B.side(G.ct.decl) === 0) { ST.declared++; if (G.result.made) ST.made++; } else { ST.defended++; if (!G.result.made) ST.beat++; }
    }
    ST.agreeB += G.agreeB; ST.bids += G.bids; ST.agreeC += G.agreeC; ST.cards += G.cards;
    LS.set(opt.key + '-stats', ST);
    const H = LS.get(opt.key + '-hist', []); H.unshift({ b: G.board, ct: G.ct ? B.contractName(G.ct) : 'Passed out', tk: G.result.tk, ns: G.result.ns }); LS.set(opt.key + '-hist', H.slice(0, 30));
    undo = []; render(); persist(); opt.onBoard && opt.onBoard(G);
  }

  /* ---------- rendering ---------- */
  function visible(s) {
    if (s === 2 || P.showAll || G.phase === 'done') return true;
    if (G.phase === 'play') { if (G.st.played.length && s === G.st.dummy) return true; if (userSeats().includes(s)) return true; }
    return false;
  }
  function seatHTML(s) {
    const st = G.st, hand = G.phase === 'bid' || !st ? G.hands[s] : (G.phase === 'done' ? G.hands[s] : st.hands[s]);
    const turn = G.phase !== 'done' && turnSeat() === s;
    const vul = (B.side(s) === 0 ? G.vul.vulNS : G.vul.vulEW);
    let role = s === 2 ? 'You' : s === 0 ? 'North, partner' : NAMES[s];
    if (G.ct && G.phase !== 'bid') { if (s === G.ct.decl) role += ' · declarer'; else if (s === (G.ct.decl + 2) % 4) role += ' · dummy'; }
    const tag = `<span class="tag ${turn ? 'turn' : ''}">${esc(role)}${s === G.dealer && G.phase === 'bid' ? ' <span class="dl">dealer</span>' : ''}${vul ? ' <span class="vul">vul</span>' : ''}</span>`;
    if (!visible(s)) return tag + `<div class="backs">${hand.length} cards</div>`;
    if (s === 0 || s === 2) {
      const mine = G.phase === 'play' && isUser(s) && st.turn === s;
      const legal = mine ? B.legalCards(st, s) : [];
      let hint = -1; if (mine && P.coach) { const ch = B.chooseCard(st, s); hint = ch.c; }
      const cards = sorted(hand);
      const sz = s === 2 ? '' : 'sm';
      return (s === 0 ? tag : '') + `<div class="fan" data-n="${cards.length}">${cards.map(c => tile(c, (sz + (mine ? (legal.includes(c) ? ' can' : ' dim') : '') + (c === hint ? ' hint' : '') + isTr(c)).trim(), mine && legal.includes(c) ? '' : 'tabindex="-1"')).join('')}</div>` + (s === 2 ? tag : '');
    }
    return tag + rowsHTML(hand);
  }
  const isTr = c => G.st && G.st.trump === B.suitOf(c) ? ' tr' : '';
  function trumpHTML() {
    const t = G.st.trump;
    return t < 0 ? '<b>No trumps</b><small>Highest card of the suit led wins</small>' : `<b>Trumps: <span class="chip">${sym(t)}</span> ${SUITN[t]}</b><small>Gold-edged cards. They beat every other suit.</small>`;
  }
  function centerHTML() {
    let h = '';
    if (G.phase === 'bid') {
      h += `<div class="ctinfo"><big>Bidding</big>${G.auc.length ? 'Last call: ' + NAMES[G.auc[G.auc.length - 1].seat] + ' ' + bidHTML(G.auc[G.auc.length - 1].b) : NAMES[G.dealer] + ' bids first'}</div>`;
      return h;
    }
    if (!G.st) return `<div class="ctinfo"><big>Passed out</big>No one opened. Deal again.</div>`;
    const show = G.st.trick.length ? G.st.trick : (G.last ? G.last.cards : []);
    const win = !G.st.trick.length && G.last ? G.last.winner : -1;
    h += `<div class="trick">${show.map(p => tile(p.c, 'p' + p.seat + (p.seat === win ? ' win' : '') + isTr(p.c), 'tabindex="-1"')).join('')}</div>`;
    if (win >= 0) h += `<div class="twhy"><b>${win === 2 ? 'You win' : NAMES[win] + ' wins'}.</b> ${trickWhy(G.last, G.st.trump)}.</div>`;
    const ct = G.ct, need = ct.lvl + 6, ds = B.side(ct.decl);
    h += `<div class="ctinfo"><big>${ct.lvl}${ct.st === 4 ? 'NT' : B.SYM[ct.st]}${ct.dbl ? (ct.dbl === 1 ? ' X' : ' XX') : ''} by ${NAMES[ct.decl]}</big>${ds === 0 ? 'You' : 'They'} need ${need} · tricks: you ${G.st.won[0]}, them ${G.st.won[1]}</div>`;
    return h;
  }
  function auctionHTML() {
    const cols = [3, 0, 1, 2]; // W N E S
    const cells = []; for (let i = 0; i < (G.dealer + 1) % 4; i++) cells.push('');
    // dealer column offset: column index of dealer in W N E S order
    const off = cols.indexOf(G.dealer); cells.length = 0; for (let i = 0; i < off; i++) cells.push('<td></td>');
    G.auc.forEach((a, i) => cells.push(`<td class="${a.seat === 2 ? 'you' : ''}"><button data-call="${i}" aria-pressed="${i === pickedCall}">${bidHTML(a.b)}</button></td>`));
    if (G.phase === 'bid') cells.push('<td>?</td>');
    let rows = ''; for (let i = 0; i < cells.length; i += 4) rows += '<tr>' + cells.slice(i, i + 4).join('') + '</tr>';
    return `<table><thead><tr>${cols.map(c => `<th>${c === 2 ? 'You' : NAMES[c]}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
  }
  function bboxHTML(coach) {
    const legal = new Set(B.legalCalls(G.auc, 2));
    const lb = B.lastBid(G.auc), minR = lb ? B.bRank(lb.b) + 1 : 0;
    const glow = b => P.coach && coach && coach.b === b ? ' glow' : '';
    const lvlGlow = l => P.coach && coach && B.isCall(coach.b) && +coach.b[0] === l && !selLvl ? ' glow' : '';
    let h = `<div class="bbox"><div class="lvls">${[1, 2, 3, 4, 5, 6, 7].map(l => `<button data-lvl="${l}" aria-pressed="${selLvl === l}" ${(l * 5 - 1) < minR ? 'disabled' : ''} class="${lvlGlow(l)}">${l}</button>`).join('')}</div>`;
    if (selLvl) h += `<div class="strs">${[0, 1, 2, 3, 4].map(s => { const b = selLvl + B.SL[s]; return `<button data-bid="${b}" ${legal.has(b) ? '' : 'disabled'} class="${glow(b)}">${selLvl}${s === 4 ? 'NT' : sym(s)}</button>`; }).join('')}</div>`;
    else h += `<div class="mute small">Pick a level, then a suit. Level 1 means 7 tricks, level 4 means 10.</div>`;
    h += `<div class="calls"><button class="pass${glow('P')}" data-bid="P">Pass</button><button class="x${glow('X')}" data-bid="X" ${legal.has('X') ? '' : 'disabled'}>Double</button><button class="xx${glow('XX')}" data-bid="XX" ${legal.has('XX') ? '' : 'disabled'}>Redouble</button></div></div>`;
    return h;
  }
  function render() {
    if (!G) return;
    felt.querySelectorAll('.seat').forEach(el => { el.innerHTML = seatHTML(+el.dataset.seat); });
    q('.center').innerHTML = centerHTML();
    const tb = q('.trumpb'); tb.hidden = !G.st; if (G.st) tb.innerHTML = trumpHTML();
    fitFans();
    q('.atab').innerHTML = auctionHTML();
    if (pickedCall >= 0 && G.auc[pickedCall]) { const a = G.auc[pickedCall]; q('.meaning').innerHTML = `<b>${a.seat === 2 ? 'You' : NAMES[a.seat]}: ${bidHTML(a.b)}</b>. ${esc(a.m || 'no special meaning')}`; }
    // action bar
    const s = turnSeat();
    let coachHTML = '';
    if (G.phase === 'bid') {
      if (s === 2) {
        const coach = B.chooseCall(G.hands[2], 2, G.auc), f = B.feat(G.hands[2]);
        act.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:8px"><b>Your call.</b><span class="mute small">You hold ${f.hcp} points: ${DISP.map(x => f.L[x] + sym(x)).join(' ')}</span></div>` + bboxHTML(coach) + (P.coach ? '' : `<div class="row" style="margin-top:8px"><button data-a="hint" class="small">Ask the coach</button></div>`);
        coachHTML = P.coach ? `<p><b>Coach suggests ${bidHTML(coach.b)}.</b> ${esc(coach.w)}</p>` : '';
      } else act.innerHTML = `<div class="mute">${NAMES[s]} is thinking…</div>`;
    } else if (G.phase === 'play') {
      const st = G.st;
      if (isUser(s)) {
        const ch = B.chooseCard(st, s);
        act.innerHTML = `<div class="row" style="justify-content:space-between"><b>${s === 2 ? 'Your card' : 'Play a card from North (dummy)'}.</b>${!st.trick.length ? '<span class="mute small">You are on lead: any card.</span>' : '<span class="mute small">Follow suit if you can.</span>'}</div>` +
          `<div class="row" style="margin-top:8px">${P.coach ? '' : '<button data-a="hint" class="small">Ask the coach</button>'}${practise ? '' : '<button data-a="auto" class="small">Play the rest for me</button>'}</div>`;
        coachHTML = P.coach ? `<p><b>Coach suggests ${cardHTML(ch.c)}.</b> ${esc(ch.w)}</p>` + (practise ? planHTML(s) : '') : '';
      } else act.innerHTML = `<div class="mute">${NAMES[s]} is playing…</div>`;
    } else if (G.phase === 'done') act.innerHTML = resultHTML();
    if (G.fb) coachHTML = `<div class="fb ${G.fb.ok ? 'ok' : 'no'}">${G.fb.html}</div>` + coachHTML;
    if (P.coach) cbody.innerHTML = coachHTML || '<span class="mute">Waiting for the others.</span>';
    else if (G.hint) cbody.innerHTML = G.hint;
    coachP.hidden = !(P.coach || G.hint);
    logEl.innerHTML = G.log.map(x => `<div>${x}</div>`).join('');
    logEl.scrollTop = 1e6;
    q('[data-a=undo]').disabled = !undo.length || G.phase === 'done';
    const sp = q('.scorep'); if (sp) sp.innerHTML = scoreHTML();
  }
  function planHTML(s) {
    const st = G.st; if (B.side(s) !== B.side(st.decl)) return '';
    const need = st.ct.lvl + 6 - st.won[B.side(s)], left = 13 - st.tricks.length;
    return `<p class="small mute">You need ${need} more of the ${left} tricks left.</p>`;
  }
  function resultHTML() {
    const r = G.result;
    let h = '<div class="result">';
    if (r.passed) h += `<div class="big">Passed out</div><p>Nobody had enough to open. No score.</p>`;
    else {
      const ds = B.side(G.ct.decl), need = G.ct.lvl + 6;
      h += `<div class="big">${B.contractName(G.ct)}: ${r.made ? (r.tk > need ? 'made with ' + (r.tk - need) + ' over' : 'made') : 'down ' + (need - r.tk)}</div>`;
      h += `<p>${ds === 0 ? (r.made ? 'Your side took the ' + r.tk + ' tricks you needed.' : 'Your side took ' + r.tk + ' of the ' + need + ' tricks needed.') : (r.made ? 'They took the ' + r.tk + ' tricks they needed.' : 'You beat their contract: they took only ' + r.tk + ' of ' + need + '.')} Score: <b class="${r.ns >= 0 ? 'good' : 'bad'}">${r.ns >= 0 ? '+' + r.ns + ' to you' : '+' + (-r.ns) + ' to them'}</b>.</p>`;
      h += `<div class="parts">${r.sc.parts.map(p => `<div><span>${esc(p[0])}</span><b>${p[1]}</b></div>`).join('')}</div>`;
    }
    const pctB = G.bids ? Math.round(100 * G.agreeB / G.bids) : null, pctC = G.cards ? Math.round(100 * G.agreeC / G.cards) : null;
    if (pctB != null || pctC != null) h += `<p class="small">You matched the coach on ${pctB != null ? G.agreeB + ' of ' + G.bids + ' calls' : ''}${pctB != null && pctC != null ? ' and ' : ''}${pctC != null ? G.agreeC + ' of ' + G.cards + ' cards' : ''}.</p>`;
    h += `<h3>All four hands</h3><div class="diagram">${[0, 3, 1, 2].map(s => `<div style="grid-area:${'nesw'[s]}"><span class="lab">${s === 2 ? 'You (South)' : NAMES[s]} · ${B.hcp(G.hands[s])} pts</span>${rowsHTML(G.hands[s])}</div>`).join('')}</div>`;
    h += `<div class="row"><button class="pri" data-a="new">Next deal</button><button data-a="again">Replay this deal</button></div></div>`;
    return h;
  }
  function scoreHTML() {
    const H = LS.get(opt.key + '-hist', []);
    return `<h3 style="margin-top:0">Your score</h3><div class="score-big ${ST.total >= 0 ? 'good' : 'bad'}">${ST.total >= 0 ? '+' : ''}${ST.total}</div>
      <p class="small mute">${ST.boards} deals · as declarer ${ST.made}/${ST.declared} made · defending ${ST.beat}/${ST.defended} beaten${ST.bids ? ' · matched the coach on ' + Math.round(100 * ST.agreeB / ST.bids) + '% of calls' : ''}</p>
      ${H.length ? `<table class="hist"><thead><tr><th>Deal</th><th>Contract</th><th>Score</th></tr></thead><tbody>${H.slice(0, 8).map(x => `<tr><td>${x.b}</td><td>${esc(x.ct)}${x.tk != null ? ', ' + x.tk + ' tricks' : ''}</td><td class="${x.ns >= 0 ? 'good' : 'bad'}">${x.ns >= 0 ? '+' : ''}${x.ns}</td></tr>`).join('')}</tbody></table>` : ''}
      <div class="row" style="margin-top:8px"><button class="small" data-a="reset">Reset score</button></div>`;
  }
  function fitFans() {
    root.querySelectorAll('.fan').forEach(f => {
      const n = +f.dataset.n; if (!n) return; const c = f.querySelector('.card'); if (!c) return;
      const cw = c.getBoundingClientRect().width, W = f.clientWidth || f.parentElement.clientWidth;
      const step = Math.min(cw + 4, (W - cw) / Math.max(1, n - 1));
      f.style.setProperty('--ov', (step - cw) + 'px');
    });
  }
  new ResizeObserver(fitFans).observe(felt);

  root.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t || !root.contains(t)) return;
    if (t.dataset.lvl) { selLvl = +t.dataset.lvl; render(); return; }
    if (t.dataset.bid) { userCall(t.dataset.bid); return; }
    if (t.dataset.call) { pickedCall = +t.dataset.call; render(); return; }
    if (t.dataset.c && t.classList.contains('can')) { userCard(+t.dataset.c); return; }
    const a = t.dataset.a;
    if (a === 'new') newBoard(false);
    if (a === 'again') newBoard(true);
    if (a === 'undo' && undo.length) { clearTimeout(timer); G = JSON.parse(undo.pop()); G.fb = null; render(); step(); }
    if (a === 'hint') {
      const s = turnSeat();
      if (G.phase === 'bid') { const ch = B.chooseCall(G.hands[2], 2, G.auc); G.hint = `<p><b>Coach suggests ${bidHTML(ch.b)}.</b> ${esc(ch.w)}</p>`; }
      else if (G.phase === 'play') { const ch = B.chooseCard(G.st, s); G.hint = `<p><b>Coach suggests ${cardHTML(ch.c)}.</b> ${esc(ch.w)}</p>`; }
      render(); coachP.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    if (a === 'auto') { G.auto = true; step(); }
    if (a === 'reset') { Object.keys(ST).forEach(k => ST[k] = 0); LS.set(opt.key + '-stats', ST); LS.set(opt.key + '-hist', []); render(); }
  });
  // clear the one-off hint when the decision changes
  const _step = step; step = function () { if (G) G.hint = null; _step(); };

  const api = { newBoard, get G() { return G; }, set G(v) { G = v; }, render, step, P, userCall, userCard, ST };
  const start = d => { if (d && d.G && d.G.hands) { G = d.G; if (G.st) G.st.auc = G.auc; render(); step(); } else newBoard(false); };
  if (opt.noHot) newBoard(false);
  else if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
  return api;
};
})();
