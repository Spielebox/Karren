// Alles auf eine Karre - Spiellogik (ohne Oberfläche). Läuft im Browser und in Node.
(function (root) {
'use strict';
const ORTE = ['F', 'A', 'N', 'H', 'S', 'B'];
const ONAME = { F: 'Feilschingen', A: 'Ankerstedt', N: 'Nebelbucht', H: 'Hammerhall', S: 'Sankt Humpen', B: 'Schnöselstein' };
const WAREN = [
  { id: 'fisch', n: 'Fisch', b: 14, img: 'ware_fisch' }, { id: 'kaese', n: 'Käse', b: 20, img: 'ware_kaese' },
  { id: 'honig', n: 'Honig', b: 22, img: 'ware_honig' }, { id: 'bier', n: 'Bier', b: 40, img: 'ware_bier' },
  { id: 'erz', n: 'Erz', b: 50, img: 'ware_erz' }, { id: 'gewuerze', n: 'Gewürze', b: 100, img: 'ware_gewuerze' },
  { id: 'gartenzwerg', n: 'Gartenzwerge', b: 90, img: 'ware_gartenzwerg' }, { id: 'rum', n: 'Rum', b: 110, img: 'ware_rum' },
  { id: 'edelsteine', n: 'Edelsteine', b: 250, img: 'ware_edelsteine' }
];
const NW = WAREN.length;
const LO = 0.7, HI = 1.35;
const OF = {};
ORTE.forEach(o => OF[o] = WAREN.map(() => 1));
const setOF = (o, lo, hi) => { lo.forEach(i => OF[o][i] = LO); hi.forEach(i => OF[o][i] = HI); };
// 0 Fisch 1 Käse 2 Honig 3 Bier 4 Erz 5 Gewürze 6 Gartenzwerg 7 Rum 8 Edelsteine
setOF('A', [0, 5], [4, 6, 3]);
setOF('N', [7, 8], [1, 4]);
setOF('H', [4, 6], [0, 2]);
setOF('S', [2, 3, 1], [7, 0]);
setOF('B', [6], [5, 7, 8]);
const GRUND = WAREN.map((w, k) => Math.round(ORTE.reduce((s, o) => s + w.b * OF[o][k], 0) / ORTE.length));
const EDGES = ['AN', 'AF', 'NF', 'FH', 'FS', 'SB', 'BH'];
const CAPS = [20, 40, 60];
const CARTS = ['Handkarren', 'Händlerwagen', 'Zwergenkarren'];
const P = { resetP: 0, deferred: 1, spread: 0, slip: 0.020, recov: 0.85, sig: 0.05, pEv: 0.05, evLo: 0.6, evHi: 1.6, interest: 0.02, pTrav: 0.22,
  shRob: 0.35, shObs: 0.35, shLuck: 0.20, rob: 0.10, robVar: 0.20, loan: 0.5, startCash: 500,
  wage: { 1: 8, 2: 25, mule: 6 }, wageW: { 1: 0.0012, 2: 0.0030, mule: 0.0006 }, price: { cart1: 150, cart2: 700, mule: 700, g1: 100, g2: 400 },
  protect: { 1: 0.75, 2: 0.95 } };
const FEST_WAREN = [3, 7, 2, 1]; // Bier, Rum, Honig, Käse
const STREIK_WARE = { F: 5, A: 0, N: 7, H: 4, S: 3, B: 8 };

// ---------- Zufall
function rnd(S) { let t = (S.rs = (S.rs + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function gauss(S) { const u = rnd(S) + 1e-12, v = rnd(S); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function ri(S, n) { return Math.floor(rnd(S) * n); }
function pick(S, a) { return a[ri(S, a.length)]; }
function hash(a, b, c) { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

// ---------- Graph
const ADJ = {}; ORTE.forEach(o => ADJ[o] = []);
EDGES.forEach(e => { ADJ[e[0]].push(e[1]); ADJ[e[1]].push(e[0]); });
function edgeId(a, b) { return EDGES.find(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a)); }
function dist(a, b) {
  if (a === b) return 0; const d = { [a]: 0 }; const q = [a];
  while (q.length) { const x = q.shift(); for (const y of ADJ[x]) if (d[y] === undefined) { d[y] = d[x] + 1; if (y === b) return d[y]; q.push(y); } }
  return 99;
}
function routes(S, a, b) {
  const D = dist(a, b), out = [];
  (function dfs(path) {
    const x = path[path.length - 1];
    if (path.length - 1 > D + 2) return;
    if (x === b) { out.push(path.slice()); return; }
    for (const y of ADJ[x]) if (!path.includes(y)) { path.push(y); dfs(path); path.pop(); }
  })([a]);
  out.sort((p, q) => p.length - q.length);
  return out.slice(0, 4).map(nodes => {
    const edges = []; for (let i = 0; i < nodes.length - 1; i++) edges.push({ id: edgeId(nodes[i], nodes[i + 1]), from: nodes[i], to: nodes[i + 1] });
    const L = nodes.length - 1, days = (S && S.mule && L >= 2) ? L - 1 : L;
    return { nodes, edges, base: L, days, longer: L - D };
  });
}

// ---------- Preise
function evMult(S, o, k, day) {
  day = day === undefined ? S.day : day; let m = 1;
  for (const e of S.events) if (e.o === o && e.k === k && day >= e.start && day < e.start + 5) {
    const left = e.start + 5 - day; m *= 1 + ((e.dir > 0 ? P.evHi : P.evLo) - 1) * left / 5;
  }
  return m;
}
function ostateAt(S, o, day) { day = day === undefined ? S.day : day; return S.ost.filter(e => e.o === o && day >= e.from && day <= e.to); }
function priceRaw(S, o, k) {
  let m = Math.exp(S.dev[o][k] + S.imp[o][k]) * evMult(S, o, k);
  for (const e of ostateAt(S, o)) {
    if (e.type === 'fest' && FEST_WAREN.includes(k)) m *= 1.3;
    if (e.type === 'streik' && e.k === k) m *= 1.5;
  }
  return WAREN[k].b * OF[o][k] * m;
}
function price(S, o, k) { return Math.max(1, Math.round(priceRaw(S, o, k))); }
function prices(S, o) { return WAREN.map((w, k) => price(S, o, k)); }
function slipOf(S) { return ostateAt(S, S.loc).some(e => e.type === 'markt') ? P.slip / 2 : P.slip; }
function closed(S, o) { o = o || S.loc; return ostateAt(S, o).some(e => e.type === 'feiertag'); }

// ---------- Neues Spiel
function newGame(mode, seed) {
  const S = {
    ver: 1, mode: mode, limit: mode === 'ziel' ? 100 : 45, goal: 10000, day: 1, start: P.startCash,
    rs: (seed === undefined ? (Date.now() ^ (Math.random() * 1e9)) : seed) | 0,
    cash: P.startCash, debt: 0, cart: 0, cap: 20, cargo: Array(NW).fill(0), loc: 'F',
    guard: 0, mule: false, muleLast: -99, wageDue: 0, wDays: 0, mDays: 0,
    dev: {}, imp: {}, events: [], ost: [], wst: [], hist: {}, know: {}, notes: [], daily: { day: 1, gossip: {}, round: {}, tip: false },
    today: { sold: 0, bought: 0, wages: 0, interest: 0, w0: 0 }, notices: [], ext: null, ended: null, pending: [], stats: { trips: 0 }
  };
  S.seed0 = S.rs & 0xffff;
  ORTE.forEach(o => { S.dev[o] = WAREN.map(() => 0.05 * 1.3 * gauss(S)); S.imp[o] = WAREN.map(() => 0); S.hist[o] = WAREN.map(() => []); });
  // sechs Tage Vorgeschichte für Preisverlauf
  S.day = -4; record(S);
  for (let i = 0; i < 5; i++) worldStep(S);
  // am Starttag ist der Markt in Feilschingen immer offen
  S.ost = S.ost.filter(e => !(e.type === 'feiertag' && e.o === S.loc && e.from <= S.day && e.to >= S.day));
  S.know.F = { day: 1, p: prices(S, 'F') };
  S.today.w0 = wealth(S);
  return S;
}
function record(S) { ORTE.forEach(o => WAREN.forEach((w, k) => { const h = S.hist[o][k]; h.push(price(S, o, k)); if (h.length > 9) h.shift(); })); }

// Tag weiterschalten: Welt entwickelt sich
function worldStep(S) {
  S.day++;
  for (const o of ORTE) {
    for (let k = 0; k < NW; k++) { S.dev[o][k] = 0.75 * S.dev[o][k] + P.sig * gauss(S); S.imp[o][k] = (P.resetP && S.imp[o][k] !== 0 && rnd(S) < P.resetP) ? 0 : S.imp[o][k] * P.recov; }
    if (rnd(S) < P.pEv) S.events.push({ o, k: ri(S, NW), dir: rnd(S) < 0.5 ? -1 : 1, start: S.day + 2 + ri(S, 5) });
    // Zustände des Ortes (einer zur Zeit)
    if (!P.noStates && !S.ost.some(e => e.o === o && e.to >= S.day)) {
      const x = rnd(S); const from = S.day + ri(S, 3);
      if (x < 0.025) S.ost.push({ o, type: 'streik', k: STREIK_WARE[o], from, to: from + 1 + ri(S, 3) });
      else if (x < 0.055) S.ost.push({ o, type: 'feiertag', from, to: from });
      else if (x < 0.085) S.ost.push({ o, type: 'fest', from, to: from + 1 + ri(S, 3) });
      else if (x < 0.11) S.ost.push({ o, type: 'markt', from, to: from });
    }
  }
  for (const e of EDGES) {
    if (P.noStates || S.wst.some(w => w.e === e && w.to >= S.day)) continue;
    const x = rnd(S);
    if (x < 0.02) { const from = S.day + ri(S, 3); S.wst.push({ e, type: 'bau', from, to: from + 2 + ri(S, 3) }); }
    else if (x < 0.035) { S.wst.push({ e, type: 'rob', from: S.day, to: S.day + ri(S, 4) }); }
  }
  S.events = S.events.filter(e => e.start + 5 > S.day - 1);
  S.ost = S.ost.filter(e => e.to >= S.day - 1);
  S.wst = S.wst.filter(e => e.to >= S.day - 1);
  record(S);
}

// ---------- Vermögen
function cargoUnits(S) { return S.cargo.reduce((a, b) => a + b, 0); }
function cargoValue(S) { return S.cargo.reduce((s, n, k) => s + n * WAREN[k].b, 0); }
function wealth(S) { return Math.round(S.cash - S.debt + cargoValue(S)); }
function rankLimit(w) { return w < 10000 ? 0 : w < 20000 ? 1 : w < 40000 ? 2 : w < 100000 ? 3 : 4; }
function rankZiel(d) { return d <= 20 ? 3 : d <= 28 ? 2 : d <= 45 ? 1 : 0; }
const RANGNAME = ['Lehrling', 'Händler', 'Kaufmann', 'Handelsfürst', 'Handelskönig'];

// ---------- Handel
// Preiswirkung deiner Geschäfte: bei P.deferred erst beim Verlassen des Ortes
function addImp(S, k, v) { if (P.deferred) { S.pend = S.pend || {}; (S.pend[S.loc] = S.pend[S.loc] || WAREN.map(() => 0))[k] += v; } else S.imp[S.loc][k] += v; }
function flushImp(S) {
  if (!S.pend) return;
  for (const o in S.pend) {
    for (let k = 0; k < NW; k++) { S.imp[o][k] += S.pend[o][k]; const h = S.hist[o][k]; if (h.length) h[h.length - 1] = price(S, o, k); }
    if (S.know[o]) S.know[o] = { day: S.day, p: prices(S, o) };
  }
  S.pend = null;
}
function buy(S, k, n) {
  if (closed(S)) return { ok: false, why: 'Markt geschlossen' };
  const free = S.cap - cargoUnits(S); const p0 = priceRaw(S, S.loc, k), slr = slipOf(S), sl = P.deferred ? 0 : slr;
  n = Math.min(n, free); let cost = 0, i = 0;
  for (; i < n; i++) { const c = p0 * Math.exp(sl * i); if (Math.round(cost + c) > S.cash) break; cost += c; }
  n = i; if (n <= 0) return { ok: false, why: free <= 0 ? 'Karren voll' : 'Zu wenig Taler' };
  cost = Math.round(cost); S.cash -= cost; S.cargo[k] += n; addImp(S, k, slr * n); S.today.bought += cost;
  S.know[S.loc] = { day: S.day, p: prices(S, S.loc) };
  return { ok: true, n, cost };
}
function sell(S, k, n) {
  if (closed(S)) return { ok: false, why: 'Markt geschlossen' };
  n = Math.min(n, S.cargo[k]); if (n <= 0) return { ok: false, why: 'Nichts zu verkaufen' };
  const p0 = priceRaw(S, S.loc, k), slr = slipOf(S), sl = P.deferred ? 0 : slr; let sum = 0;
  for (let i = 0; i < n; i++) sum += p0 * Math.exp(-sl * i);
  sum = Math.round(sum * (1 - P.spread)); S.cash += sum; S.cargo[k] -= n; addImp(S, k, -slr * n); S.today.sold += sum;
  S.know[S.loc] = { day: S.day, p: prices(S, S.loc) };
  return { ok: true, n, sum };
}
function quote(S, k, n, isBuy) {
  const p0 = priceRaw(S, S.loc, k), sl = P.deferred ? 0 : slipOf(S); let s = 0;
  for (let i = 0; i < n; i++) s += isBuy ? p0 * Math.exp(sl * i) : p0 * Math.exp(-sl * i);
  return Math.round(isBuy ? s : s * (1 - P.spread));
}

// ---------- Löhne, Tageswechsel
// Löhne (Raufbold/Söldner) und Futter (Maultier): pro Tag nach heutigem Vermögen, bezahlt beim Aufbruch.
// Gespeichert werden Diensttage; der Betrag ergibt sich aus Tagen mal heutigem Satz, damit Anzeige und Rechnung übereinstimmen.
function wageOf(S, key) { return Math.round(P.wage[key] + P.wageW[key] * Math.max(0, wealth(S))); }
function guardPay(S) { return S.guard ? wageOf(S, S.guard) : 0; }
function mulePay(S) { return S.mule ? wageOf(S, 'mule') : 0; }
function wagePerDay(S) { return guardPay(S) + mulePay(S); }
function wageDueNow(S) { return Math.round((S.wageDue || 0) + (S.wDays || 0) * guardPay(S) + (S.mDays || 0) * mulePay(S)); }
// Bargeld für eine Reise von d Tagen (base Tage ohne Maultier): der letzte Reisetag wird erst später fällig, ein Maultier-Zeitgewinn kostet einmalig Futter nach
function wageNeed(S, d, base) { return wageDueNow(S) + Math.max(0, d - 1) * wagePerDay(S) + (S.mule && base > d ? (base - d) * mulePay(S) : 0); }
function settleWages(S) {
  const due = wageDueNow(S);
  if (due <= 0) { S.wageDue = 0; S.wDays = 0; S.mDays = 0; return; }
  if (S.cash >= due) { S.cash -= due; S.today.wages += due; }
  else {
    const gone = []; let img = '';
    if (S.guard) { gone.push(S.guard === 2 ? 'Der Söldner' : 'Der Raufbold'); img = 'bilder/figuren/fig_' + (S.guard === 2 ? 'soeldner' : 'raufbold') + '.png'; }
    if (S.mule) { gone.push('Das Maultier'); S.cash += Math.round(P.price.mule / 2); if (!img) img = 'bilder/symbole/sym_maultier.png'; }
    S.guard = 0; S.mule = false;
    const what = gone.length > 1 ? 'Lohn und Futter' : gone[0] === 'Das Maultier' ? 'Futter' : 'Lohn';
    S.notices.push({ t: 'weg', img, title: gone.map((g, i) => i ? g.toLowerCase() : g).join(' und ') + (gone.length > 1 ? ' sind weg' : ' ist weg'), text: 'Der Betrag für ' + what + ' von ' + due + ' Talern konnte nicht gezahlt werden.' + (gone.includes('Das Maultier') ? ' Das Maultier wurde für die Hälfte des Preises verkauft.' : '') });
  }
  S.wageDue = 0; S.wDays = 0; S.mDays = 0;
}
// ein Tag vergeht (Warten oder Reisetag). Gibt Liste von Ereignissen zurück.
function tick(S) {
  settleWages(S);
  worldStep(S);
  if (S.guard) S.wDays = (S.wDays || 0) + 1; if (S.mule) S.mDays = (S.mDays || 0) + 1;
  const before = S.debt; S.debt = Math.round(S.debt * (1 + P.interest) * 100) / 100; S.today.interest += S.debt - before;
  const out = [];
  if (S.loc && !S.travel) S.know[S.loc] = { day: S.day, p: prices(S, S.loc) };
  S.daily = { day: S.day, gossip: {}, round: {}, tip: false };
  S.notes = S.notes.filter(n => noteAlive(S, n));
  if (S.ext && S.day >= S.ext.nextTax) {
    const rate = 0.08 + 0.06 * S.ext.k; S.ext.k++; S.ext.nextTax += 7; out.push({ t: 'steuer', rate, tax: Math.max(0, Math.round(rate * wealth(S))) });
  }
  return out;
}
function newDayState(S) { S.today = { sold: 0, bought: 0, wages: 0, interest: 0, w0: wealth(S) }; }

// Ende prüfen. Liefert S.ended (oder null)
function checkEnd(S) {
  if (S.ended) return S.ended;
  const w = wealth(S);
  if (S.ext) {
    if (w < S.start) S.ended = { res: 'ruin', day: S.day, wealth: w };
    return S.ended;
  }
  if (w < 0 || S.cash < 0 && false) { S.ended = { res: 'pleite', day: S.day, wealth: w }; return S.ended; }
  if (S.mode === 'ziel') {
    if (w >= S.goal) S.ended = { res: 'sieg', day: S.day, wealth: w, rank: rankZiel(S.day) };
    else if (S.day > S.limit) S.ended = { res: 'zeit', day: S.day, wealth: w, rank: 0 };
  } else if (S.day > S.limit) {
    const r = rankLimit(w); S.ended = { res: r >= 1 ? 'sieg' : 'zeit', day: S.day - 1, wealth: w, rank: r };
  }
  return S.ended;
}
function startExtension(S) {
  S.ext = { start: S.day, nextTax: S.day + 7, k: 0 }; S.ended = null; S.limit = 1e9; S.mode0 = S.mode;
}

// ---------- Warten (Tag beenden)
function endDay(S) {
  const w0 = S.today.w0;
  const pend = tick(S);
  const sum = { day: S.day - 1, sold: S.today.sold, bought: S.today.bought, wages: S.today.wages, interest: Math.round(S.today.interest), w0, w1: wealth(S) };
  newDayState(S); sum.w1 = wealth(S);
  S.pending = pend; checkEnd(S);
  return sum;
}

// ---------- Reise
function startTravel(S, route) {
  settleWages(S); flushImp(S);
  if (S.mule && route.base > route.days) S.mDays = (S.mDays || 0) + route.base - route.days;
  S.travel = { from: S.loc, to: route.nodes[route.nodes.length - 1], nodes: route.nodes, edges: route.edges, base: route.base, days: route.days, i: 0, extra: 0 };
  S.stats.trips++;
  return S.travel;
}
function guardRepels(S) { return S.guard && rnd(S) < P.protect[S.guard]; }
function incRaeuber(S, sichtung, edge) {
  const units = cargoUnits(S);
  if (units === 0) return { t: 'info', img: 'ereignis_raeuber', title: 'Räuber lassen dich ziehen', text: 'Ein paar Räuber springen aus dem Gebüsch, sehen deinen leeren Wagen und winken enttäuscht ab.' };
  if (guardRepels(S)) return { t: 'info', img: 'ereignis_raeuber', title: S.guard === 2 ? 'Der Söldner räumt auf' : 'Der Raufbold greift ein',
    text: S.guard === 2 ? 'Die Räuber sehen den Söldner und ziehen den Schwanz ein. Deine Ladung bleibt, wo sie ist.' : 'Der Raufbold knackt mit den Fingern. Die Räuber überlegen es sich anders.' };
  const f = P.rob + P.robVar * rnd(S);
  return { t: 'raeuber', f, sichtung: !!sichtung, edge, units, value: cargoValue(S), mule: S.mule };
}
function muleReady(S) { return S.mule && S.day - S.muleLast >= 3; }
function randomIncident(S) {
  const x = rnd(S), tot = P.shRob + P.shObs + P.shLuck + 0.10;
  const y = x * tot / 1;
  if (y < P.shRob) return incRaeuber(S, false);
  if (y < P.shRob + P.shObs) {
    const kind = pick(S, ['baum', 'schafherde', 'wagenrad', 'matsch', 'faehrmann']);
    return { t: 'hindernis', kind, mule: muleReady(S) };
  }
  if (y < P.shRob + P.shObs + P.shLuck) {
    const g = ri(S, 4);
    if (g === 0) { const v = Math.max(60, Math.round(wealth(S) * (0.015 + 0.015 * rnd(S)))); return { t: 'schatz', gold: v }; }
    if (g === 1) return { t: 'rueckenwind' };
    if (g === 2) return incBegegnung(S);
    return incMarkt(S);
  }
  return rnd(S) < 0.5 ? incKarawane(S) : { t: 'prediger', level: 1 + ri(S, 2) };
}
function incBegegnung(S) {
  const units = cargoUnits(S);
  if (units > 0 && rnd(S) < 0.5) {
    const have = WAREN.map((w, k) => k).filter(k => S.cargo[k] > 0); const k = pick(S, have);
    return { t: 'kunde', k, n: Math.min(5, S.cargo[k]) };
  }
  // Geschenk: günstigste Ware am aktuellen Ort (relativ zum Grundpreis)
  let best = 0, br = 9; for (let k = 0; k < NW; k++) { const r = price(S, S.loc, k) / WAREN[k].b; if (r < br) { br = r; best = k; } }
  const free = S.cap - units, n = Math.min(free, 3 + ri(S, 3));
  if (n <= 0) return { t: 'schatz', gold: 40 + ri(S, 40), flavor: 'begegnung' };
  return { t: 'geschenk', k: best, n };
}
function incMarkt(S) {
  const units = cargoUnits(S);
  if (units === 0) return { t: 'schatz', gold: 20 + ri(S, 30), flavor: 'markt' };
  return { t: 'markt', max: 10 };
}
function incKarawane(S) {
  const have = WAREN.map((w, k) => k).filter(k => S.cargo[k] >= 5);
  if (!have.length) return { t: 'prediger', level: 1 + ri(S, 2) };
  const give = pick(S, have);
  const cands = WAREN.map((w, k) => k).filter(k => k !== give && w_ok(k, give));
  const get = cands.length ? pick(S, cands) : (give + 1) % NW;
  return { t: 'karawane', give, get, n: 5 };
}
function w_ok(k, give) { const r = WAREN[k].b / WAREN[give].b; return r >= 0.9 && r <= 1.3; }

// ein Reisetag. Liefert {incidents, arrived}
function travelStep(S) {
  const T = S.travel; const pend = tick(S); T.i++;
  const inc = [];
  for (const p of pend) inc.push(p);
  if (T.i <= T.days) {
    const n = T.edges.length; const a = Math.floor((T.i - 1) * n / T.days), b = Math.floor(T.i * n / T.days);
    for (let j = a; j < b; j++) {
      const e = T.edges[j];
      for (const w of S.wst) if (w.e === e.id && S.day >= w.from && S.day <= w.to) {
        if (w.type === 'bau') { T.extra++; inc.push({ t: 'info', img: 'ereignis_baustelle', title: 'Baustelle', text: 'Auf dem Weg ' + ONAME[e.from] + '–' + ONAME[e.to] + ' wird gebaut. Du brauchst einen Tag länger.', icon: 'sym_wegschild' }); }
        if (w.type === 'rob' && !w.hit) {
          w.hit = true; w.to = S.day - 1; // Bande ist nach dem ersten Treffen weg (auch wenn man durchkommt)
          if (rnd(S) < 0.85) inc.push(incRaeuber(S, true, e)); else inc.push({ t: 'info', img: 'ereignis_raeuber', title: 'Glück gehabt', text: 'Auf dem Weg ' + ONAME[e.from] + '–' + ONAME[e.to] + ' sollten Räuber lauern. Du kommst unbehelligt durch.', icon: 'sym_raeuber' });
        }
      }
    }
  }
  if (rnd(S) < P.pTrav) inc.push(randomIncident(S));
  return { incidents: inc, T };
}
function arrived(S) { const T = S.travel; return T.i >= T.days + T.extra; }
function arrive(S) {
  const T = S.travel; S.loc = T.to; S.travel = null; S.know[S.loc] = { day: S.day, p: prices(S, S.loc) }; newDayState(S); S.today.w0 = wealth(S);
  S.daily = { day: S.day, gossip: {}, round: {}, tip: false };
}
function lossPerWare(S, frac) {
  let lostV = 0; for (let k = 0; k < NW; k++) { const lost = Math.min(S.cargo[k], Math.ceil(S.cargo[k] * frac - 1e-9)); S.cargo[k] -= lost; lostV += lost * WAREN[k].b; }
  return Math.round(lostV);
}
function useMule(S) { S.muleLast = S.day; }
function obsWealth(S) { return S.cash - S.debt + cargoValue(S) * 0.9; }
function hindernisCosts(S) { const wl = obsWealth(S); return { pay: Math.max(25, Math.round(wl * 0.05)), push: Math.max(15, Math.round(wl * 0.03)) }; }

// Entscheidung auflösen. Liefert {text, ...}
function resolve(S, inc, choice) {
  const T = S.travel;
  switch (inc.t) {
    case 'raeuber': {
      let frac, txt;
      if (choice === 'pay') { frac = inc.f; txt = 'Du zahlst. Die Räuber nehmen ihren Anteil und verschwinden.'; }
      else if (choice === 'haggle') { if (rnd(S) < 0.5) { frac = inc.f / 2; txt = 'Das Feilschen klappt: Sie begnügen sich mit der Hälfte.'; } else { frac = inc.f * 1.25; txt = 'Das Feilschen geht schief: Die Räuber verlangen mehr.'; } }
      else { const pf = S.mule ? 0.6 : 0.4; if (rnd(S) < pf) { frac = 0; txt = 'Du gibst Fersengeld und entkommst mit der ganzen Ladung!'; } else { frac = inc.f * 1.5; txt = 'Die Flucht misslingt. Die Räuber sind wütend und nehmen noch mehr.'; } }
      frac = Math.min(frac, 0.9); const v = lossPerWare(S, frac);
      return { text: txt + (v ? ' Verlust: ca. ' + v + ' Taler Warenwert.' : '') };
    }
    case 'hindernis': {
      const c = hindernisCosts(S);
      if (choice === 'wait') { T.extra += 1; return { text: 'Du wartest, bis der Weg frei ist. +1 Tag.' }; }
      if (choice === 'push') { if (rnd(S) < 0.5) return { text: 'Anpacken hilft: Ihr seid schnell durch. Keine Verzögerung.' }; T.extra += 2; return { text: 'Es klemmt hartnäckig. Das kostet dich 2 Tage.' }; }
      if (choice === 'pay') { S.cash = Math.max(0, S.cash - c.pay); return { text: 'Gegen ' + c.pay + ' Taler räumt jemand den Weg. Keine Verzögerung.' }; }
      if (choice === 'shortcut') { useMule(S); if (rnd(S) < 0.6) return { text: 'Das Maultier findet einen Pfad drumherum. Keine Verzögerung.' }; T.extra += 1; return { text: 'Der Pfad endet im Dickicht. Das kostet 1 Tag.' }; }
      if (choice === 'drive') { useMule(S); S.cash = Math.max(0, S.cash - c.push); return { text: 'Das Maultier zieht, du schiebst, ' + c.push + ' Taler gehen für Hilfe drauf. Keine Verzögerung.' }; }
      if (choice === 'ford') { useMule(S); if (rnd(S) < 0.5) return { text: 'Das Maultier findet eine Furt. Alles bleibt trocken.' }; const v = lossPerWare(S, 0.05); return { text: 'Die Furt ist tiefer als gedacht: 5 % der Ladung werden nass' + (v ? ' (ca. ' + v + ' Taler).' : '.') }; }
      return { text: '' };
    }
    case 'schatz': S.cash += inc.gold; return { text: '' };
    case 'rueckenwind': if (T.extra > 0) T.extra--; else if (S.day > 1) S.day--; return { text: '' };
    case 'geschenk': S.cargo[inc.k] += inc.n; return { text: '' };
    case 'kunde': {
      if (choice !== 'yes') return { text: 'Du lehnst ab.' };
      const n = Math.min(inc.n, S.cargo[inc.k]); const sum = Math.round(n * WAREN[inc.k].b * 1.2); S.cargo[inc.k] -= n; S.cash += sum; return { text: 'Verkauft: ' + n + '× ' + WAREN[inc.k].n + ' für ' + sum + ' Taler.' };
    }
    case 'markt': {
      if (choice !== 'yes') return { text: 'Du ziehst weiter.' };
      let left = inc.max, sum = 0, sold = 0; const order = WAREN.map((w, k) => k).sort((a, b) => WAREN[b].b - WAREN[a].b);
      for (const k of order) { const n = Math.min(left, S.cargo[k]); if (n > 0) { sum += Math.round(n * WAREN[k].b * 1.2); S.cargo[k] -= n; left -= n; sold += n; } }
      S.cash += sum; return { text: 'Verkauft: ' + sold + ' Einheiten für ' + sum + ' Taler.' };
    }
    case 'karawane': {
      if (choice !== 'yes') return { text: 'Du lehnst höflich ab.' };
      S.cargo[inc.give] -= inc.n; S.cargo[inc.get] += inc.n; return { text: 'Getauscht: ' + inc.n + '× ' + WAREN[inc.give].n + ' gegen ' + inc.n + '× ' + WAREN[inc.get].n + '.' };
    }
    case 'prediger': {
      let lvl = inc.level; if (choice === 'donate' && S.cash >= 10) { S.cash -= 10; lvl = Math.min(3, lvl + 1); }
      const r = makeRumor(S, lvl); S.notes.push(r); return { text: '', rumor: r };
    }
    case 'steuer': {
      let tax = inc.tax;
      if (choice === 'haggle') { tax = Math.round(inc.tax * (rnd(S) < 0.5 ? 0.75 : 1.25)); }
      payTax(S, tax); return { text: '', tax };
    }
  }
  return { text: '' };
}
function payTax(S, tax) {
  if (S.cash >= tax) { S.cash -= tax; return; }
  let need = tax - S.cash; S.cash = 0;
  for (let k = NW - 1; k >= 0 && need > 0; k--) { while (S.cargo[k] > 0 && need > 0) { S.cargo[k]--; need -= Math.round(WAREN[k].b * 0.8); } }
  if (need > 0) S.debt += need; else S.cash = -need;
}

// ---------- Gerüchte, Zeitung
const ACC = [0, 0.5, 0.7, 0.9];
function rumorLevel(S, o) {
  const d = { F: [0.7, 0.25], A: [0.2, 0.55], N: [0.4, 0.4], H: [0.4, 0.4], S: [0.4, 0.4], B: [0.4, 0.4] }[o]; const x = rnd(S);
  return x < d[0] ? 1 : x < d[0] + d[1] ? 2 : 3;
}
// Tratsch: konkrete Preise mit Tag. Wahrheitsgehalt je nach Genauigkeit (Humpen).
const ACC_LV = [0, 0.55, 0.75, 0.95];   // Chance, dass die Aussage stimmt
const CORR_LV = [0, 0, 0.45, 0.8];      // Chance, dass sich der Wirt bei einer Runde korrigiert
function upcoming(S) { return S.events.filter(e => e.start > S.day && e.start <= S.day + 6); }
function fakeEvent(S) { return { o: pick(S, ORTE), k: ri(S, NW), dir: rnd(S) < 0.5 ? -1 : 1, start: S.day + 2 + ri(S, 5) }; }
function priceAt(S, ev, real) {
  if (real) return Math.max(1, Math.round(priceRaw(S, ev.o, ev.k) / evMult(S, ev.o, ev.k) * evMult(S, ev.o, ev.k, ev.start)));
  const f = ev.dir > 0 ? 1.35 + 0.25 * rnd(S) : 0.60 + 0.15 * rnd(S);
  return Math.max(1, Math.round(priceRaw(S, ev.o, ev.k) / evMult(S, ev.o, ev.k) * f));
}
function priceRumor(S, ev, real, level, src) {
  return { t: 'geruecht', kind: 'preis', o: ev.o, k: ev.k, dir: ev.dir, start: ev.start, real, level, got: S.day, src, st: ri(S, 9000), v: priceAt(S, ev, real) };
}
function wegRumor(S, level, src, forceReal) {
  const act = S.wst.filter(w => w.to >= S.day && (w.type === 'rob' || w.type === 'bau'));
  const real = act.length > 0 && (forceReal || rnd(S) < ACC_LV[level]);
  let w;
  if (real) w = pick(S, act);
  else { const rob = rnd(S) < 0.6; const from = rob ? S.day : S.day + ri(S, 3); w = { e: pick(S, EDGES), type: rob ? 'rob' : 'bau', from, to: from + (rob ? ri(S, 4) : 2 + ri(S, 3)) }; }
  return { t: 'geruecht', kind: w.type === 'bau' ? 'bau' : 'rob', e: w.e, from: Math.max(w.from, S.day), to: w.to, start: Math.max(w.from, S.day), real, level, got: S.day, src, st: ri(S, 9000) };
}
function makeRumor(S, level) {
  if (rnd(S) < 0.2) return wegRumor(S, level, S.loc);
  const up = upcoming(S); let ev, real = false;
  if (up.length && rnd(S) < ACC_LV[level]) { ev = pick(S, up); real = true; } else ev = fakeEvent(S);
  return priceRumor(S, ev, real, level, S.loc);
}
// Eine Runde: derselbe Tipp wird genauer. Ein falscher Tipp wird manchmal vom Wirt berichtigt.
function upgradeRumor(S, r) {
  r.level++; delete r.corr;
  if (!r.real && rnd(S) < CORR_LV[r.level]) {
    if (r.kind === 'preis') {
      const up = upcoming(S);
      if (up.length) { const ev = pick(S, up); Object.assign(r, priceRumor(S, ev, true, r.level, r.src), { got: r.got, corr: true }); }
    } else { const n = wegRumor(S, r.level, r.src, true); if (n.real) Object.assign(r, n, { got: r.got, corr: true }); }
  }
  return r;
}
function noteAlive(S, n) {
  if (n.t === 'geruecht') return n.kind === 'preis' || !n.kind ? S.day <= n.start : S.day <= n.to;
  if (n.t === 'post') return S.day <= n.got + 5;
  return true;
}
function runningEvents(S) { return S.events.filter(e => S.day >= e.start && S.day < e.start + 5).map(e => ({ ...e, left: e.start + 5 - S.day })); }
function hearGossip(S) {
  const o = S.loc; if (S.daily.gossip[o]) return { ok: false };
  const r = makeRumor(S, rumorLevel(S, o)); S.daily.gossip[o] = { level: r.level, note: r }; S.notes.push(r); return { ok: true, rumor: r };
}
function buyRound(S, withBeer) {
  const g = S.daily.gossip[S.loc]; if (!g || g.level >= 3) return { ok: false };
  if (withBeer) { if (S.cargo[3] < 1) return { ok: false }; S.cargo[3]--; } else { if (S.cash < 15) return { ok: false }; S.cash -= 15; }
  const a = g.note;
  const n = S.notes.find(x => x.t === 'geruecht' && x.got === a.got && x.src === a.src && x.st === a.st);
  upgradeRumor(S, a); g.level = a.level;
  if (n && n !== a) Object.assign(n, a);
  return { ok: true, rumor: a };
}
function tipPrice(S) { return Math.max(40, Math.round(wealth(S) * 0.025)); }
function buyTip(S) {
  const p = tipPrice(S); if (S.daily.tip || S.cash < p) return { ok: false };
  S.cash -= p; S.daily.tip = true; const out = [];
  const up = upcoming(S); const used = new Set();
  for (let i = 0; i < 3; i++) {
    const pool = up.filter(e => !used.has(e));
    const real = pool.length > 0 && rnd(S) < ACC_LV[3];
    let r;
    if (real) { const e = pick(S, pool); used.add(e); r = priceRumor(S, e, true, 3, 'N'); }
    else r = (i === 2 && rnd(S) < 0.4) ? wegRumor(S, 3, 'N') : priceRumor(S, fakeEvent(S), false, 3, 'N');
    if (!pool.length && !real && r.kind === 'preis' && i > 0) break;
    out.push(r); S.notes.push(r);
  }
  return { ok: true, price: p, rumors: out };
}

// ---------- Zeitung: Termine, Sichtungen
function newsInfo(S) {
  const termine = S.ost.filter(e => (e.type === 'feiertag' || e.type === 'fest') && e.to >= S.day && e.from <= S.day + 3).map(e => ({ o: e.o, type: e.type, from: e.from, to: e.to })).sort((a, b) => a.from - b.from);
  const weg = []; let i = 0;
  for (const w of S.wst) {
    i++; if (hash(S.seed0, S.day, i * 7 + 3) > 0.8) continue;
    if (w.type === 'bau' && w.to >= S.day && w.from <= S.day + 3) weg.push({ kind: 'bau', e: w.e, from: w.from, to: w.to });
    else if (w.type === 'rob' && w.to >= S.day - 2 && w.from <= S.day) weg.push({ kind: 'rob', e: w.e, seen: Math.max(0, S.day - w.from) });
  }
  return { termine, weg };
}

// ---------- Postamt
function postFee(S, o) {
  const x = hash(S.seed0, S.day, o.charCodeAt(0));
  return o === 'F' ? 15 + Math.round(10 * x) : 9 + Math.round(6 * x);
}
function postPriceAll(S) { let s = 0; for (const o of ORTE) if (o !== S.loc) s += postFee(S, S.loc); return Math.round(s * 0.7); }
function reportCandidates(S, o, infoDay) {
  const c = [];
  for (const e of S.ost) if (e.o === o && e.to >= infoDay && e.from <= infoDay + 3 && e.type) c.push({ kind: 'ort', e });
  for (const w of S.wst) if (w.e.includes(o) && w.to >= infoDay && w.from <= infoDay + 2 && !(w.type === 'rob' && w.hit)) c.push({ kind: 'weg', e: w });
  return c;
}
function postInfo(S, o, all) {
  const fee = postFee(S, S.loc);
  const d = dist(S.loc, o), infoDay = S.day - d;
  const idx = (k) => { const h = S.hist[o][k]; return h[Math.max(0, h.length - 1 - d)]; };
  const p = WAREN.map((w, k) => idx(k));
  if (!S.know[o] || S.know[o].day <= infoDay) S.know[o] = { day: infoDay, p };
  let note = null;
  const cand = reportCandidates(S, o, infoDay);
  if (cand.length && rnd(S) < 0.8) {
    const c = pick(S, cand), e = c.e;
    if (c.kind === 'ort') note = { t: 'post', kind: e.type, o, k: e.k, from: e.from, to: e.to, got: S.day, age: d, infoDay };
    else note = { t: 'post', kind: e.type === 'bau' ? 'bau' : 'rob', e: e.e, from: e.from, to: e.to, got: S.day, age: d, infoDay, rem: e.to - infoDay + 1 };
    S.notes.push(note);
  }
  return { o, age: d, p, note, fee };
}
function buyPost(S, o) {
  const fee = postFee(S, S.loc); if (S.cash < fee) return { ok: false, why: 'Zu wenig Taler' };
  S.cash -= fee; return { ok: true, fee, info: postInfo(S, o) };
}
function buyPostAll(S) {
  const f = postPriceAll(S); if (S.cash < f) return { ok: false, why: 'Zu wenig Taler' };
  S.cash -= f; return { ok: true, fee: f, infos: ORTE.filter(o => o !== S.loc).map(o => postInfo(S, o)) };
}

// ---------- Geld
function creditLimit(S) { return Math.max(0, Math.floor(P.loan * (S.cash - S.debt + cargoValue(S)))); }
function creditFree(S) { return Math.max(0, creditLimit(S) - Math.ceil(S.debt)); }
function borrow(S, n) { n = Math.min(n, creditFree(S)); if (n <= 0) return 0; S.cash += n; S.debt += n; return n; }
function repay(S, n) { n = Math.min(n, Math.ceil(S.debt), S.cash); if (n <= 0) return 0; S.cash -= n; S.debt = Math.max(0, S.debt - n); if (S.debt < 0.5) S.debt = 0; return n; }

// ---------- Verbesserungen
const SHOPS = {
  cart1: { ort: 'F', price: P.price.cart1, name: 'Händlerwagen' }, cart2: { ort: 'H', price: P.price.cart2, name: 'Zwergenkarren' },
  mule: { ort: 'S', price: P.price.mule, name: 'Maultier' }, g1: { ort: 'N', price: P.price.g1, name: 'Raufbold' }, g2: { ort: 'B', price: P.price.g2, name: 'Söldner' }
};
function canBuy(S, id) {
  const s = SHOPS[id]; if (S.loc !== s.ort) return 'nur in ' + ONAME[s.ort];
  if (id === 'cart1' && S.cart >= 1) return 'schon da'; if (id === 'cart2' && S.cart >= 2) return 'schon da';
  if (id === 'mule' && S.mule) return 'schon da';
  if ((id === 'g1' || id === 'g2') && S.guard) return 'erst entlassen';
  if (S.cash < s.price) return 'zu wenig Taler'; return '';
}
function upgrade(S, id) {
  if (canBuy(S, id)) return false; const s = SHOPS[id]; S.cash -= s.price;
  if (id === 'cart1') { S.cart = 1; S.cap = CAPS[1]; } else if (id === 'cart2') { S.cart = 2; S.cap = CAPS[2]; }
  else if (id === 'mule') { S.mule = true; S.muleLast = -99; } else if (id === 'g1') S.guard = 1; else S.guard = 2;
  return true;
}
function dismiss(S) { S.guard = 0; S.wDays = 0; }
function giveMule(S) { if (!S.mule) return 0; S.mule = false; S.mDays = 0; if (S.loc === 'S') { const v = Math.round(P.price.mule / 2); S.cash += v; return v; } return -1; }

root.Engine = { ORTE, ONAME, WAREN, NW, OF, GRUND, EDGES, CAPS, CARTS, P, RANGNAME, SHOPS, ACC,
  newGame, price, prices, priceRaw, evMult, ostateAt, closed, wealth, cargoUnits, cargoValue, rankLimit, rankZiel, buy, sell, quote,
  tick, endDay, checkEnd, startExtension, newDayState, dist, routes, edgeId, startTravel, travelStep, arrived, arrive, resolve, payTax,
  muleReady, hindernisCosts, hearGossip, buyRound, buyTip, newsInfo, upgradeRumor, ACC_LV, tipPrice, makeRumor, runningEvents, postFee, postPriceAll, buyPost, buyPostAll,
  creditLimit, creditFree, borrow, repay, canBuy, upgrade, dismiss, giveMule, wagePerDay, wageOf, wageNeed, wageDueNow, guardPay, mulePay, settleWages, noteAlive, rnd, ri, pick };
if (typeof module !== 'undefined') module.exports = root.Engine;
})(typeof window !== 'undefined' ? window : globalThis);
