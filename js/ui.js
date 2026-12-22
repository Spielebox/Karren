// Alles auf eine Karre - Oberfläche (Teil 1: Grundlagen, Ortsansicht, Karte, Ereignisse)
(function () {
'use strict';
const E = window.Engine, { ORTE, ONAME, WAREN, NW } = E;
const $app = document.getElementById('app');
const UI = window.UI = { S: null, view: { n: 'splash' }, qty: 1, cfg: { speed: 'normal' }, rec: null, ovl: null, VIEWS: {}, ACT: {}, AFTER: {}, map: { sel: null, ri: 0, trav: false, log: [] }, tmsg: null };
const VIEWS = UI.VIEWS, ACT = UI.ACT;
const ORTF = { F: 'feilschingen', A: 'ankerstedt', N: 'nebelbucht', H: 'hammerhall', S: 'sankt_humpen', B: 'schnoelstein' };
const ORTSYM = { F: 'feilschingen', A: 'ankerstedt', N: 'nebelbucht', H: 'hammerhall', S: 'sankt_humpen', B: 'burg' };
const ORTSUB = { F: 'Marktplatz der Stadt', A: 'Der Hafen', N: 'Zwielichtiger Hafen', H: 'Zwergenstadt im Berg', S: 'Kloster und Brauerei', B: 'Burg auf dem Hügel' };
const ORTPOS = { F: '50% 52%', A: '50% 48%', N: '50% 40%', H: '50% 42%', S: '50% 35%', B: '50% 30%' };
const ZEIT = { F: 'Der Marktschreier', A: 'Die Hafenpost', H: 'Das Grubenblatt', S: 'Der Klosterbote', N: 'Das Zwielicht', B: 'Der Silberlöffel' };
Object.assign(UI, { ORTF, ORTSYM, ORTSUB, ZEIT });

// ---------- Hilfen
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f').replace('-', '−');
const ico = (n, h, cls) => `<img src="bilder/symbole/sym_${n}.png" ${h ? `style="height:${h}px"` : ''} class="${cls || ''}" alt="">`;
const wimg = (k, h) => `<img class="wi" src="bilder/waren/${WAREN[k].img}.png" ${h ? `style="height:${h}px;width:auto"` : ''} alt="">`;
const dayLabel = n => n === 1 ? '1 Tag' : n + ' Tage';
Object.assign(UI, { fmt, ico, wimg, dayLabel });
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// ---------- Speichern
function save() { try { if (UI.S && !UI.S.travel) localStorage.setItem('aufk_save', JSON.stringify(UI.S)); } catch (e) {} }
function loadSave() { try { const s = JSON.parse(localStorage.getItem('aufk_save')); return s && s.ver === 1 ? s : null; } catch (e) { return null; } }
function loadRec() { try { return JSON.parse(localStorage.getItem('aufk_rec')) || { limit: { best: null, last: [] }, ziel: { best: null, last: [] }, ext: { best: null, last: [] } }; } catch (e) { return { limit: { best: null, last: [] }, ziel: { best: null, last: [] }, ext: { best: null, last: [] } }; } }
function saveRec() { try { localStorage.setItem('aufk_rec', JSON.stringify(UI.rec)); } catch (e) {} }
function loadCfg() { try { Object.assign(UI.cfg, JSON.parse(localStorage.getItem('aufk_cfg')) || {}); } catch (e) {} }
function saveCfg() { try { localStorage.setItem('aufk_cfg', JSON.stringify(UI.cfg)); } catch (e) {} }
Object.assign(UI, { save, saveRec, saveCfg, loadSave });
UI.loadAll = () => { loadCfg(); UI.rec = loadRec(); };

// ---------- Rendern
function render() {
  const v = UI.view; const f = VIEWS[v.n];
  let html = f ? f(v) : '<div class="main">?</div>';
  if (UI.ovl) html += overlayHTML(UI.ovl);
  if (UI.tmsg) html += `<div class="toast">${UI.tmsg}</div>`;
  const sc = $app.querySelector('.main'); const st = sc ? sc.scrollTop : 0;
  $app.innerHTML = html;
  const m = $app.querySelector('.main'); if (m && v.keepScroll) m.scrollTop = st;
  const af = UI.AFTER[v.n]; if (af) af(v);
  fitAll();
}
// Zahlen passen sich der Feldbreite an: Schrift schrumpft, bis nichts mehr übersteht
const FITSEL = [['.chip .v', 1], ['.chip .l', 1], ['.prow .pr', 0], ['.prow .ld', 0], ['.stat3 b', 0], ['.fitme', 0]];
function fitAll() {
  for (const [sel, up] of FITSEL) document.querySelectorAll(sel).forEach(el => {
    const box = up ? el.parentElement : el; el.style.fontSize = '';
    const base = parseFloat(getComputedStyle(el).fontSize); let z = base;
    while (box.scrollWidth > box.clientWidth + 0.5 && z > base * 0.5) { z -= 0.5; el.style.fontSize = z + 'px'; }
  });
}
UI.fitAll = fitAll;
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitAll());
if (document.fonts) document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', () => fitAll());
window.addEventListener('resize', () => fitAll());
if (window.ResizeObserver) new ResizeObserver(() => fitAll()).observe(document.documentElement);
function go(n, extra) { UI.view = Object.assign({ n }, extra || {}); UI.tmsg = null; render(); }
function toast(t) { UI.tmsg = t; render(); clearTimeout(UI._tt); UI._tt = setTimeout(() => { UI.tmsg = null; render(); }, 2200); }
Object.assign(UI, { render, go, toast });
$app.addEventListener('click', e => {
  const t = e.target.closest('[data-a]'); if (!t || t.classList.contains('dis') || t.disabled) return;
  const f = ACT[t.dataset.a]; if (f) f(t.dataset, e);
});

// ---------- Kopfleiste
function top(back, title) {
  const S = UI.S;
  const tag = S.ext ? `${S.day}` : `${Math.min(S.day, S.limit)}/${S.limit}`;
  const b = back ? `<button class="backb" data-a="back" data-to="${back.to}">◀ ${back.t}</button>` : '';
  const chips = `<div class="chip cTag">${ico('zeit')}<div><div class="l">TAG</div><div class="v">${tag}</div></div></div>
    <div class="chip cTal">${ico('taler')}<div><div class="l">TALER</div><div class="v">${fmt(S.cash)}</div></div></div>
    <div class="chip cKar">${ico('kiste')}<div><div class="l">KARREN</div><div class="v">${E.cargoUnits(S)}/${S.cap}</div></div></div>`;
  if (title) return `<div class="top">${b}<div class="toptitle">${title}</div></div>`;
  return `<div class="top">${b}${chips}</div>`;
}
UI.top = top;
function topPlain(back, title) { return `<div class="top"><button class="backb" data-a="back" data-to="${back}">◀ Zurück</button><div class="toptitle">${title}</div></div>`; }
UI.topPlain = topPlain;
ACT.back = d => { go(d.to); };

// ---------- Banner mit Text auf dem Tuch
function bannerSVG(text, size, dy) {
  return `<div class="bannerwrap"><svg viewBox="0 0 1516 436" xmlns="http://www.w3.org/2000/svg"><image href="bilder/ui_banner.png" width="1516" height="436"/>
  <path id="bp" d="M 230 ${183 + (dy || 0)} Q 758 ${262 + (dy || 0)} 1286 ${183 + (dy || 0)}" fill="none"/>
  <text font-family="Crimson,Georgia,serif" font-weight="600" font-size="${size || 128}" fill="#6e2416" text-anchor="middle"><textPath href="#bp" startOffset="50%">${text}</textPath></text></svg></div>`;
}
UI.bannerSVG = bannerSVG;

// ---------- Splash und Menü
VIEWS.splash = () => `<div class="splash" data-a="splashgo"><img class="bg" src="bilder/titelbild.png?v=3" alt="">${bannerSVG('Alles auf eine Karre', 128, 11)}<div class="tap">Tippen zum Starten</div></div>`;
ACT.splashgo = () => go('menu');
VIEWS.menu = v => {
  const S = UI.S0, sv = UI.save0; const mode = UI.modeSel || 'limit';
  const cont = sv ? `<button class="btn" data-a="cont">Weiterspielen<small>${sv.mode === 'ziel' ? 'Vermögensziel' : 'Tageslimit'} · Tag ${sv.ext ? sv.day : Math.min(sv.day, sv.limit) + ' von ' + sv.limit} · ${fmt(E.wealth(sv))} Taler</small></button>` : '';
  return `<div class="main" style="padding-top:2px">${bannerSVG('Neues Spiel', 165, 13)}
  <div class="c" style="color:var(--cream);font-size:13px;margin-bottom:8px">Wähle deinen Spielmodus</div>
  <div class="mode ${mode === 'limit' ? 'on' : ''}" data-a="mode" data-m="limit">${ico('zeit')}<div><div class="t">Tageslimit</div><div class="s">45 Tage Zeit</div><div class="d">Wer am Ende das meiste Vermögen hat, gewinnt.</div></div></div>
  <div class="mode ${mode === 'ziel' ? 'on' : ''}" data-a="mode" data-m="ziel">${ico('taler')}<div><div class="t">Vermögensziel</div><div class="s">10 000 Taler erreichen</div><div class="d">Zeitlimit 100 Tage. Je schneller, desto besser der Rang.</div></div></div>
  <div class="stat3"><div>Startgeld<b>500 Taler</b></div><div>Karren<b>Handkarren, 20 Plätze</b></div><div>Schwierigkeit<b>Ausgewogen</b></div></div>
  <button class="btn gold" data-a="newgame">Los geht's</button>
  ${cont}
  <div class="flex gap"><button class="btn" data-a="go" data-to="rekorde" style="font-size:15px">Rekorde</button><button class="btn" data-a="go" data-to="hilfe" style="font-size:15px">Hilfe</button><button class="btn" data-a="go" data-to="einst" style="font-size:15px">Einstellungen</button></div></div>`;
};
ACT.mode = d => { UI.modeSel = d.m; render(); };
ACT.go = d => { UI.backTo = UI.view.n === 'menu' ? 'menu' : (UI.view.n === 'ort' ? 'ort' : UI.view.n); go(d.to, { from: UI.view.n }); };
ACT.newgame = () => {
  if (UI.save0 && !confirm('Das laufende Spiel wird ersetzt. Fortfahren?')) return;
  UI.S = E.newGame(UI.modeSel || 'limit'); UI.S0 = UI.S; save(); go('ort');
};
ACT.cont = () => { UI.S = UI.save0; resume(); };
function resume() {
  const S = UI.S;
  if (S.ended) { go('ende'); return; }
  go('ort'); flushNotices();
}
Object.assign(UI, { resume });
function flushNotices() {
  const S = UI.S; if (!S.notices.length) return;
  const n = S.notices.shift();
  if (typeof n === 'string') { toast(n); return; }
  showIncident({ t: 'info', img: n.img, title: n.title, text: n.text }).then(() => flushNotices());
}

// ---------- Ortsansicht
const FESTTXT = 'Bier, Rum, Honig und Käse sind etwa 30 % teurer';
const STREIKTXT = { F: 'Gewürzhändler streiken', A: 'Hafenarbeiter streiken', N: 'Die Brennerei steht still', H: 'Streik im Bergwerk', S: 'Die Brauerei streikt', B: 'Die Edelsteinschleifer streiken' };
UI.STREIKTXT = STREIKTXT;
function ortStates(S) {
  let h = '';
  for (const e of E.ostateAt(S, S.loc)) {
    if (e.type === 'feiertag') h += `<div class="banner warn">Feiertag: Der Markt ist heute geschlossen.</div>`;
    if (e.type === 'fest') h += `<div class="banner">Fest im Ort bis Tag ${e.to}: ${FESTTXT}.</div>`;
    if (e.type === 'streik') h += `<div class="banner">${STREIKTXT[S.loc]} bis Tag ${e.to}: ${WAREN[e.k].n} ist knapp und teuer.</div>`;
    if (e.type === 'markt') h += `<div class="banner">Markttag: Viele Käufer und Verkäufer, die Preise geben kaum nach.</div>`;
  }
  return h;
}
const SHOPCHIP = { F: ['Wagner', 'leibwaechter'], H: ['Schmiede', 'kiste'], N: ['Raufbold', 'leibwaechter'], B: ['Söldner', 'leibwaechter'], S: ['Maultier', 'maultier'] };
function spark(h, up) {
  const a = h.slice(-8), mn = Math.min(...a), mx = Math.max(...a), rg = Math.max(1, mx - mn);
  const pts = a.map((v, i) => `${3 + i * (54 / (a.length - 1))},${27 - ((v - mn) / rg) * 22}`);
  const col = up > 0 ? '#a86800' : up < 0 ? '#1e5aaa' : '#6e5a46';
  const l = pts[pts.length - 1].split(',');
  return `<svg width="48" height="32" viewBox="0 0 62 34"><polyline points="${pts.join(' ')}" fill="none" stroke="${col}" stroke-width="2"/><circle cx="${l[0]}" cy="${l[1]}" r="3" fill="${col}"/></svg>`;
}
VIEWS.ort = () => {
  const S = UI.S, o = S.loc, cl = E.closed(S); const pr = E.prices(S, o);
  const ch = [['zeitung', 'Zeitung', 'zeitung'], ['kneipe', 'Kneipe', 'kneipe'], ['post', 'Post', 'posthorn']];
  if (o === 'F' || o === 'N') ch.push(['geld', 'Geld', 'geldverleiher']);
  if (SHOPCHIP[o]) ch.push(['shop', SHOPCHIP[o][0], SHOPCHIP[o][1]]);
  const acts = ch.map(c => `<button class="act" data-a="go" data-to="${c[0]}">${ico(c[2])}<span>${c[1]}</span></button>`).join('');
  const qb = [1, 5, 10, 'max'].map(q => `<button class="${UI.qty === q ? 'on' : ''}" data-a="qty" data-q="${q}">${q === 'max' ? 'Max' : q}</button>`).join('');
  let rows = '';
  for (let k = 0; k < NW; k++) {
    const h = S.hist[o][k], p = pr[k], prev = h.length > 1 ? h[h.length - 2] : p; const chg = prev ? Math.round((p - prev) / prev * 100) : 0;
    const cls = chg > 0 ? 'up' : chg < 0 ? 'dn' : 'fl', arrow = chg > 0 ? '▲ +' + chg : chg < 0 ? '▼ −' + Math.abs(chg) : '■ ±0';
    const tag = p <= 0.85 * E.GRUND[k] ? '<span class="tag g">günstig</span>' : p >= 1.15 * E.GRUND[k] ? '<span class="tag t">teuer</span>' : '';
    const n = S.cargo[k], full = E.cargoUnits(S) >= S.cap, canB = !cl && !full && S.cash >= p, canS = !cl && n > 0;
    rows += `<div class="prow">${wimg(k)}<div class="wn">${WAREN[k].n}<br>${tag}</div>
      <div class="pr">${p}<small class="${cls}">${arrow} %</small></div>
      <div>${spark(h, chg)}</div>
      <div class="ld ${n ? 'has' : 'no'}">${n}</div>
      <button class="kb ${canB ? '' : 'dis'}" data-a="buy" data-k="${k}">Kauf</button>
      <button class="vb ${canS ? '' : 'dis'}" data-a="sell" data-k="${k}">Verk.</button></div>`;
  }
  let extra = '';
  const wd = E.wagePerDay(S);
  if (S.guard || S.mule) {
    const nm = [S.guard === 2 ? 'Söldner' : S.guard === 1 ? 'Raufbold' : '', S.mule ? 'Maultier' : ''].filter(Boolean).join(' und ');
    const due = E.wageDueNow(S);
    extra += `<button class="banner" data-a="go" data-to="begleiter" style="width:100%;text-align:left;display:block">Begleiter: ${nm} · ${wageWord(S)} ${wd} Taler/Tag${due ? ` · bei Aufbruch fällig: ${fmt(due)}` : ''} ›</button>`;
  }
  if (S.debt > 0) extra += `<div class="banner warn">Schulden: ${fmt(Math.ceil(S.debt))} Taler (2 % Zinsen pro Tag)</div>`;
  const last = !S.ext && S.day >= S.limit;
  return `${top()}<div class="main" id="ortmain">
  <div class="ortimg"><img src="bilder/orte/${ORTF[o]}.png" style="object-position:${ORTPOS[o]}" alt=""><div class="shade"></div><div class="nm">${ONAME[o] === 'Schnöselstein' ? 'Burg Schnöselstein' : ONAME[o]}</div><div class="sb">${ORTSUB[o]}</div>
  <button class="menub" data-a="go" data-to="menu">${ico('einstellungen')}</button></div>
  <div class="acts">${acts}</div>${ortStates(S)}${extra}
  <div class="board"><div class="hd"><h2>Preistafel</h2><div class="qty">Menge ${qb}</div></div>
  <div class="sub" style="margin:-2px 2px 4px">Dein Handel ändert die Preise erst, wenn du den Ort verlässt.</div>
  <div class="cols"><span></span><span></span><span>Preis</span><span>Verlauf</span><span>Karren</span><span></span><span></span></div>${rows}</div>
  ${last ? '<div class="banner warn mt">Letzter Tag! Verkaufe jetzt alles. Reisen geht nicht mehr, der Tag beenden wertet das Spiel.</div>' : ''}</div>
  <div class="foot"><button class="btn gold row g1" style="margin:0" data-a="go" data-to="karte"><img src="bilder/symbole/sym_kompass.png">Reisen</button>
  <button class="btn row" style="margin:0;width:72px" data-a="endday">${ico('warten')}</button>
  <button class="btn row" style="margin:0;width:72px" data-a="go" data-to="notiz">${ico('notizbuch')}</button></div>`;
};
ACT.qty = d => { UI.qty = d.q === 'max' ? 'max' : +d.q; UI.view.keepScroll = true; render(); };
ACT.buy = d => {
  const S = UI.S, k = +d.k; const n = UI.qty === 'max' ? 999 : UI.qty; const r = E.buy(S, k, n);
  UI.view.keepScroll = true; if (!r.ok) { toast(r.why); } else { save(); render(); }
};
ACT.sell = d => {
  const S = UI.S, k = +d.k; const n = UI.qty === 'max' ? 999 : UI.qty; const r = E.sell(S, k, n);
  UI.view.keepScroll = true; if (!r.ok) { toast(r.why); } else { save(); render(); afterTrade(); }
};
function afterTrade() { const S = UI.S; if (S.mode === 'ziel' && !S.ext && E.checkEnd(S)) { setTimeout(() => finish(), 350); } else if (E.wealth(S) < 0) { E.checkEnd(S); finish(); } }
function finish() { const S = UI.S; if (S.ended) { UI.recordEnd(); save(); go("ende"); } }
Object.assign(UI, { finish, afterTrade });

ACT.endday = () => {
  const S = UI.S;
  if (!S.ext && S.day >= S.limit && !confirm('Das ist der letzte Tag. Das Spiel wird jetzt gewertet. Fortfahren?')) return;
  const sum = E.endDay(S); save(); go('tagesende', { sum });
};
VIEWS.tagesende = v => {
  const S = UI.S, s = v.sum; const d = s.w1 - s.w0;
  const lastDay = !!S.ended;
  return `${top()}<div class="main"><div class="card" style="margin-top:6px"><h2>Tag ${s.day} geht zu Ende</h2><div class="st">${ONAME[S.loc]}</div>
  <img class="pic" src="bilder/szenen/szene_tagesende.png" alt="">
  <table class="tbl"><tr><td>Verkauft</td><td class="pos">+ ${fmt(s.sold)} T.</td></tr><tr><td>Gekauft</td><td class="neg">− ${fmt(s.bought)} T.</td></tr>
  <tr><td>Löhne</td><td class="neg">− ${fmt(s.wages)} T.</td></tr><tr><td>Zinsen</td><td class="neg">− ${fmt(s.interest)} T.</td></tr>
  <tr><td><b>Vermögen</b></td><td><b>${fmt(s.w1)} T. (${d >= 0 ? '+' : '−'}${fmt(Math.abs(d))})</b></td></tr></table>
  <div class="note c">${lastDay ? 'Das war der letzte Tag.' : 'Morgen: Zeitung, neue Preise, neues Glück.'}</div>
  <button class="btn gold" style="margin-top:8px" data-a="newday">${lastDay ? 'Zur Wertung' : 'Neuer Tag'}</button></div></div>`;
};
ACT.newday = async () => {
  const S = UI.S;
  if (S.ended) { finish(); return; }
  await runPending(); if (S.ended) { finish(); return; }
  go('ort'); flushNotices(); save();
};
async function runPending() {
  const S = UI.S; const p = S.pending; S.pending = [];
  for (const inc of p) { await showIncident(inc); E.checkEnd(S); if (S.ended) break; }
}

// ---------- Karte und Reise
const MP = window.KARTE_ORTE, MW = window.KARTE_WEGE;
function edgePts(e) { // Punkte in Fahrtrichtung
  const a = MW[e.id]; return e.id[0] === e.from ? a : a.slice().reverse();
}
function routePts(r) { let pts = []; r.edges.forEach(e => { const p = edgePts(e); pts = pts.concat(pts.length ? p.slice(1) : p); }); return pts; }
function lens(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return L; }
function posAt(pts, f) {
  const L = lens(pts), t = f * L[L.length - 1];
  for (let i = 1; i < pts.length; i++) if (t <= L[i]) { const u = (t - L[i - 1]) / ((L[i] - L[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u, pts[i][0] - pts[i - 1][0]]; }
  const p = pts[pts.length - 1]; return [p[0], p[1], 1];
}
function smooth(pts) {
  if (pts.length < 3) return 'M' + pts.map(p => p.join(' ')).join(' L');
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ` C ${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6}, ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

// Blickrichtung des Wagens: zur nächsten Stadt auf der Route (nicht nach dem Wegverlauf)
function dirFor(r, f, x, prev) {
  const Ls = [0]; r.edges.forEach((e, i) => { const l = lens(edgePts(e)); Ls.push(Ls[i] + l[l.length - 1]); });
  const tot = Ls[Ls.length - 1], t = f * tot;
  let k = 1; while (k < Ls.length - 1 && Ls[k] <= t + 1e-6) k++;
  const dx = MP[r.nodes[k]][0] - x;
  return Math.abs(dx) < 30 ? (prev || 1) : (dx < 0 ? -1 : 1);
}
function idleCart() {
  const S = UI.S, M = UI.map, [x, y] = MP[S.loc]; let dir = x > 800 ? -1 : 1;
  if (M.sel) { const r = E.routes(S, S.loc, M.sel)[M.ri]; const dx = MP[r.nodes[1]][0] - x; if (Math.abs(dx) >= 30) dir = dx < 0 ? -1 : 1; }
  let cx = x + dir * 130; if (cx < 85 || cx > 940) cx = x - dir * 130;
  return { x: cx, y: y - 30, dir };
}
const KNAME = { F: 'Feilschingen', A: 'Ankerstedt', N: 'Nebelbucht', H: 'Hammerhall', S: 'Sankt Humpen', B: 'Schnöselstein' };
const LABOFF = { F: [0, 92], A: [20, 85], N: [0, 92], H: [0, 92], S: [40, 92], B: [0, 100] };
function mapSVG(S, M) {
  const sel = M.sel ? E.routes(S, S.loc, M.sel)[M.ri] : null; const loc = M.trav ? S.travel.to : S.loc;
  let s = `<svg id="mapsvg" viewBox="0 0 1024 1536" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  <defs><filter id="cartf" x="-30%" y="-30%" width="160%" height="160%"><feMorphology in="SourceAlpha" operator="dilate" radius="3" result="d"/><feFlood flood-color="#fff3d0"/><feComposite in2="d" operator="in" result="o"/><feGaussianBlur in="d" stdDeviation="9" result="b"/><feFlood flood-color="#ffb43c" flood-opacity=".9"/><feComposite in2="b" operator="in" result="gl"/><feMerge><feMergeNode in="gl"/><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
  <image href="bilder/karte.png" width="1024" height="1536"/>`;
  const used = new Set(sel ? sel.edges.map(e => e.id) : []);
  for (const id of E.EDGES) s += `<path d="${smooth(MW[id])}" fill="none" stroke="#fff3d0" stroke-width="${used.has(id) ? 0 : 7}" stroke-dasharray="20 16" stroke-linecap="round" opacity=".85"/>`;
  if (sel) { const pts = routePts(sel); s += `<path d="${smooth(pts)}" fill="none" stroke="#2a1608" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/><path d="${smooth(pts)}" fill="none" stroke="#ffc432" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>`; }
  // bekannte Wegmeldungen
  if (!M.trav) for (const n of S.notes) if (n.t === 'post' && n.e && (n.kind === 'bau' || n.kind === 'rob') && (n.kind === 'bau' ? n.to >= S.day : n.rem - n.age - (S.day - n.got) > 0)) {
    const pts = MW[n.e], m = posAt(pts, .5);
    s += `<image href="bilder/symbole/sym_${n.kind === 'rob' ? 'raeuber' : 'wegschild'}.png" x="${m[0] - 46}" y="${m[1] - 46}" width="92" height="92"/>`;
  }
  const reach = {};
  for (const o of ORTE) if (o !== S.loc) { const r = E.routes(S, S.loc, o); reach[o] = r[0].days; }
  for (const o of ORTE) {
    const [x, y] = MP[o], [dx, dy] = LABOFF[o]; const isSel = M.sel === o, can = !M.trav && o !== S.loc;
    const txt = KNAME[o]; const w = txt.length * 23 + 34;
    s += `<g ${can ? `data-a="pick" data-o="${o}"` : ''} style="cursor:pointer"><circle cx="${x}" cy="${y}" r="95" fill="#000" opacity="0"/>
    <image class="osym" data-o="${o}" href="bilder/symbole/sym_ort_${ORTSYM[o]}.png" x="${x - 62}" y="${y - 62}" width="124" height="124" preserveAspectRatio="xMidYMid meet" style="filter:drop-shadow(0 4px 5px rgba(0,0,0,.55));transform-origin:${x}px ${y}px;transform:scale(${M.lastSel === o ? 1.35 : 1})"/>
    <rect x="${x + dx - w / 2}" y="${y + dy - 28}" width="${w}" height="56" rx="12" fill="${isSel || (o === loc && M.trav) ? '#ffc432' : '#2a1608'}" opacity=".93" stroke="#ffc432" stroke-width="3"/>
    <text x="${x + dx}" y="${y + dy + 1}" font-family="Serif,Georgia,serif" font-weight="700" font-size="35" text-anchor="middle" dominant-baseline="middle" fill="${isSel || (o === loc && M.trav) ? '#2a1608' : '#f5e4c0'}">${txt}</text>`;
    if (can && !M.sel) s += `<circle cx="${x + dx + w / 2}" cy="${y + dy - 28}" r="22" fill="#ffc432" stroke="#2a1608" stroke-width="3"/><text x="${x + dx + w / 2}" y="${y + dy - 27}" font-family="Sans" font-weight="700" font-size="28" text-anchor="middle" dominant-baseline="middle" fill="#2a1608">${reach[o]}</text>`;
    s += `</g>`;
  }
  // Wagen
  const IC = M.trav ? null : idleCart(); const cimg = ['handkarren', 'haendlerwagen', 'zwergenkarren'][S.cart];
  const cw = 150, ch = 150 * (S.cart === 0 ? 174 / 350 : S.cart === 1 ? 270 / 467 : 296 / 521);
  s += `<g id="cart" transform="translate(${M.trav ? 0 : IC.x},${M.trav ? 0 : IC.y})"><g id="cartflip"${!M.trav && IC.dir < 0 ? ' transform="scale(-1,1)"' : ''}><image href="bilder/karren/karren_${cimg}.png" x="${-cw / 2}" y="${-ch / 2}" width="${cw}" height="${ch}" filter="url(#cartf)"/></g></g></svg>`;
  return s;
}
// Warnungen zu einer Strecke: Post (sicher), Tratsch (unsicher), Zeitung (Sichtung)
function routeWarns(S, r) {
  const out = [], seen = new Set();
  const add = (kind, e, html) => { const key = e + kind; if (seen.has(key)) return; seen.add(key); out.push({ kind, e, html }); };
  const nm = e => `${KNAME[e[0]]}–${KNAME[e[1]]}`;
  const ids = new Set(r.edges.map(x => x.id));
  for (const n of S.notes.slice().reverse()) if (n.t === 'post' && n.e && ids.has(n.e)) {
    if (n.kind === 'bau' && n.to >= S.day) add('bau', n.e, `${ico('wegschild', 16)} <span>Baustelle auf ${nm(n.e)}: +1 Tag (gemeldet)</span>`);
    if (n.kind === 'rob') { const rem = n.rem - n.age - (S.day - n.got); add('rob', n.e, `${ico('raeuber', 16)} <span>Räuber gesichtet auf ${nm(n.e)}: ${rem > 0 ? 'noch ca. ' + dayLabel(rem) : 'vermutlich vorbei'}</span>`); }
  }
  for (const n of S.notes.slice().reverse()) if (n.t === 'geruecht' && n.e && ids.has(n.e) && n.to >= S.day && n.level >= 2) {
    if (n.kind === 'bau') add('bau', n.e, `${ico('wegschild', 16)} <span>Tratsch: Baustelle auf ${nm(n.e)}${n.level >= 3 ? ' bis Tag ' + n.to : ''} (unsicher)</span>`);
    if (n.kind === 'rob') add('rob', n.e, `${ico('raeuber', 16)} <span>Tratsch: Räuber auf ${nm(n.e)}${n.level >= 3 ? ', noch ca. ' + dayLabel(Math.max(1, n.to - S.day + 1)) : ''} (unsicher)</span>`);
  }
  for (const w of E.newsInfo(S).weg) if (ids.has(w.e)) {
    if (w.kind === 'bau') add('bau', w.e, `${ico('wegschild', 16)} <span>Zeitung: Baustelle auf ${nm(w.e)}, Tag ${w.from}–${w.to}</span>`);
    else add('rob', w.e, `${ico('raeuber', 16)} <span>Zeitung: Räuber gesichtet auf ${nm(w.e)} (${w.seen > 0 ? 'vor ' + dayLabel(w.seen) : 'heute'}, vielleicht schon weg)</span>`);
  }
  return out;
}
const wageWord = S => S.guard && S.mule ? 'Lohn und Futter' : S.mule ? 'Futter' : 'Lohn';
function routeInfo(S, M) {
  if (!M.sel) return `<div class="c sub" style="padding:8px">Tippe auf einen Ort, um die Reise zu planen.</div>`;
  const rs = E.routes(S, S.loc, M.sel), r = rs[M.ri];
  const via = r.nodes.slice(1, -1).map(n => KNAME[n]);
  let warn = routeWarns(S, r).map(w => `<div class="note">${w.html}</div>`).join('');
  const need = E.wageNeed(S, r.days, r.base), short = (S.guard || S.mule) && S.cash < need;
  if (short) warn += `<div class="note" style="background:#f3c9c0;border-color:#b5382a">${ico('taler', 16)} <span><b>${wageWord(S)} nicht gedeckt:</b> Für diese Reise brauchst du ${fmt(need)} Taler für ${S.guard && S.mule ? 'Lohn und Futter' : S.mule ? 'das Futter' : 'den Lohn'}, du hast ${fmt(S.cash)}. ${[S.guard ? (S.guard === 2 ? 'Der Söldner' : 'Der Raufbold') : '', S.mule ? 'das Maultier' : ''].filter(Boolean).join(' und ')} ${S.guard && S.mule ? 'gehen' : 'geht'} dann verloren. Verkaufe vorher Ware oder fahre später.</span><button class="btn" data-a="go" data-to="begleiter" style="flex:none;padding:6px 10px;font-size:12px">Begleiter entlassen</button></div>`;
  const arrDay = S.day + r.days, late = !S.ext && arrDay > S.limit;
  const chips = rs.length > 1 ? `<div class="seg" style="margin:4px 0;flex-wrap:wrap">${rs.map((x, i) => { const mid = x.nodes.slice(1, -1).map(n => KNAME[n]).join(', '); const wn = routeWarns(S, x).length; return `<button class="${i === M.ri ? 'on' : ''}" data-a="route" data-i="${i}" style="min-width:30%">${mid ? 'über ' + mid : 'direkt'}<br><small>${dayLabel(x.days)}${wn ? ' · ⚠ ' + wn : ''}</small></button>`; }).join('')}</div>` : '';
  return `<div class="panel pcol"><h2 style="font-size:17px">Nach ${M.sel === 'B' ? 'Burg Schnöselstein' : KNAME[M.sel]}</h2>
  <div class="sub">${dayLabel(r.days)}${via.length ? ' · über ' + via.join(', ') : ''}${S.mule && r.base >= 2 ? ' · Maultier spart 1 Tag' : ''} · Ankunft Tag ${arrDay}</div><div class="pscroll">${chips}${warn}</div>
  <button class="btn gold ${late ? 'dis' : ''}" style="margin:8px 0 0;flex:none" data-a="go_trip">${late ? 'Zu spät: das Spiel endet vorher' : (short && !M.warned ? 'Trotzdem aufbrechen' : 'Aufbrechen')}</button></div>`;
}
VIEWS.karte = v => {
  const S = UI.S, M = UI.map;
  let dock;
  if (M.trav) {
    const T = S.travel; const tot = T.days + T.extra;
    const segs = Array.from({ length: Math.max(tot, 1) }, (_, i) => `<div class="${i < T.i ? 'on' : ''}">Tag ${i + 1}</div>`).join('');
    dock = `<div class="panel pcol"><h2 style="font-size:17px">Unterwegs nach ${T.to === 'B' ? 'Burg Schnöselstein' : KNAME[T.to]}</h2>
    <div class="sub">${T.nodes.length > 2 ? 'über ' + T.nodes.slice(1, -1).map(n => KNAME[n]).join(', ') + ' · ' : ''}${S.mule && T.base >= 2 ? 'Maultier spart 1 Tag' : ''}</div>
    <div class="prog">${segs}</div><div class="sub">Reisetagebuch</div><div class="pscroll log" id="tlog">${M.log.map(l => `<div>${ico(l[0], 20)}<span>${l[1]}</span></div>`).join('')}</div>
    <div class="flex gap mt" style="flex:none"><button class="btn g1 dis" style="margin:0">Reise läuft …</button><button class="btn gold" style="margin:0;width:110px" data-a="tempo">Tempo<small>${UI.cfg.speed}</small></button></div></div>`;
  } else dock = routeInfo(S, M);
  return `${top(M.trav ? null : { to: 'ort', t: 'Ort' })}<div class="mapbox">${mapSVG(S, M)}</div><div class="dock" id="dock" style="${UI.dockH != null ? 'height:' + UI.dockH + 'px' : ''}"><div class="dockin">${dock}</div></div>`;
};
function sizeDock() {
  const d = document.getElementById('dock'); if (!d) return; const pn = d.querySelector('.pcol'); if (!pn) return;
  const cs = getComputedStyle(d), pcs = getComputedStyle(pn);
  let h = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(pcs.paddingTop) + parseFloat(pcs.paddingBottom) + parseFloat(pcs.borderTopWidth) + parseFloat(pcs.borderBottomWidth);
  for (const c of pn.children) { const m = getComputedStyle(c); h += (c.classList.contains('pscroll') ? c.scrollHeight : c.offsetHeight) + parseFloat(m.marginTop) + parseFloat(m.marginBottom); }
  const cap = Math.round($app.clientHeight * 0.4), target = Math.min(Math.ceil(h), cap);
  const sc = pn.querySelector('.pscroll'); if (sc && UI.map.trav) sc.scrollTop = sc.scrollHeight;
  if (UI.dockH == null) { d.style.transition = 'none'; d.style.height = target + 'px'; UI.dockH = target; void d.offsetHeight; d.style.transition = ''; return; }
  setTimeout(() => { d.style.height = target + 'px'; UI.dockH = target; }, 30);
}
UI.AFTER.karte = () => { const M = UI.map; sizeDock(); setTimeout(() => { document.querySelectorAll('#mapsvg .osym').forEach(im => { im.style.transform = 'scale(' + (im.dataset.o === M.sel ? 1.35 : 1) + ')'; }); M.lastSel = M.sel; }, 30); if (!M.trav) placeCartIdle(); else if (M.cartPos) setCart(M.cartPos[0], M.cartPos[1], M.cartPos[2]); const l = document.getElementById('tlog'); if (l) l.scrollTop = 9999; };
function placeCartIdle() { const g = document.getElementById('cart'), f = document.getElementById('cartflip'); if (!g) return; const c = idleCart(); g.setAttribute('transform', `translate(${c.x},${c.y})`); if (f) f.setAttribute('transform', c.dir < 0 ? 'scale(-1,1)' : ''); }
function setCart(x, y, dir) { const g = document.getElementById('cart'), f = document.getElementById('cartflip'); if (!g) return; UI.map.cartPos = [x, y, dir]; g.setAttribute('transform', `translate(${x},${y - 30})`); if (f) f.setAttribute('transform', dir < 0 ? 'scale(-1,1)' : ''); }
ACT.pick = d => { UI.map.sel = d.o; UI.map.ri = 0; UI.map.warned = false; render(); };
ACT.route = d => { UI.map.ri = +d.i; UI.map.warned = false; render(); };
ACT.tempo = () => { const o = ['langsam', 'normal', 'schnell']; UI.cfg.speed = o[(o.indexOf(UI.cfg.speed) + 1) % 3]; saveCfg(); render(); };
ACT.go_trip = () => {
  const S = UI.S, M = UI.map; const r = E.routes(S, S.loc, M.sel)[M.ri];
  if (!S.ext && S.day + r.days > S.limit) return;
  if ((S.guard || S.mule) && S.cash < E.wageNeed(S, r.days, r.base) && !M.warned) { M.warned = true; render(); return; }
  M.warned = false;
  E.startTravel(S, r); M.trav = true; M.log = [['wegschild', `Tag ${S.day}: Abreise aus ${KNAME[S.loc]}.`]]; M.route = r; M.cartPos = null; render(); runTravel();
};
ACT.karte_open = () => { UI.map = { sel: null, ri: 0, trav: false, log: [] }; };
const speedMs = () => ({ langsam: 1800, normal: 1100, schnell: 450 })[UI.cfg.speed] || 1100;
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function animateCart(pts, f0, f1, ms) {
  return new Promise(res => {
    const t0 = performance.now();
    function step(t) { const u = Math.min(1, (t - t0) / ms), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; const ff = f0 + (f1 - f0) * e, p = posAt(pts, ff); const pv = UI.map.cartPos ? UI.map.cartPos[2] : 1; setCart(p[0], p[1], dirFor(UI.map.route, ff, p[0], pv)); if (u < 1) setTimeout(() => step(performance.now()), 16); else res(); }
    step(performance.now());
  });
}
async function travelNotices(M) {
  const S = UI.S;
  while (S.notices.length) {
    const n = S.notices.shift();
    if (typeof n === 'string') { M.log.push(['zeit', n]); continue; }
    await showIncident({ t: 'info', img: n.img, title: n.title, text: n.text }); M.log.push(['taler', n.title + '.']);
  }
}
async function runTravel() {
  const S = UI.S, M = UI.map, T = S.travel, pts = routePts(M.route);
  const p0 = posAt(pts, 0); setCart(p0[0], p0[1], dirFor(M.route, 0, p0[0], 1));
  await sleep(400); await travelNotices(M);
  while (!E.arrived(S)) {
    const f0 = Math.min(T.i, T.days) / T.days, f1 = Math.min(T.i + 1, T.days) / T.days;
    if (f1 > f0) await animateCart(pts, f0, f1, speedMs()); else await sleep(speedMs() * .6);
    const st = E.travelStep(S);
    const dd = S.day;
    M.log.push(['zeit', `Tag ${dd}: ${T.i <= T.days ? 'Der Wagen rollt weiter …' : 'Es geht weiter.'}`]); render();
    await travelNotices(M);
    for (const inc of st.incidents) {
      await showIncident(inc);
      M.log.push([logIcon(inc), logText(inc)]); E.checkEnd(S); if (S.ended) break;
    }
    if (S.ended) break;
    render(); await sleep(250);
  }
  if (S.ended) { M.trav = false; S.travel = null; finish(); return; }
  E.arrive(S); M.trav = false; M.sel = null; E.checkEnd(S); save();
  if (S.ended) { finish(); return; }
  go('ort'); flushNotices();
}
function logIcon(inc) { return { raeuber: 'raeuber', info: inc.icon ? inc.icon.replace('sym_', '') : 'geruecht', hindernis: 'wegschild', schatz: 'taler', geschenk: 'kiste', steuer: 'taler' }[inc.t] || 'kompass'; }
function logText(inc) {
  return { raeuber: 'Räuber überfallen dich.', info: inc.title + '.', hindernis: 'Ein Hindernis auf dem Weg.', schatz: 'Du findest Taler.', rueckenwind: 'Rückenwind!', geschenk: 'Ein Geschenk am Wegrand.', kunde: 'Ein treuer Kunde.', markt: 'Markttag am Wegrand.', karawane: 'Eine Karawane kreuzt den Weg.', prediger: 'Ein Prediger am Wegrand.', steuer: 'Der Steuereintreber.' }[inc.t] || 'Ereignis.';
}
UI.ACT.karte_reset = () => { UI.map = { sel: null, ri: 0, trav: false, log: [] }; };
const _go = go;
// Karte neu öffnen: Auswahl zurücksetzen
const origGo = UI.go; UI.go = function (n, ex) { if (n === 'karte' && !(UI.map && UI.map.trav)) { UI.map = { sel: null, ri: 0, trav: false, log: [] }; UI.dockH = null; } return origGo(n, ex); };
// ACT.go verwendet go() lokal, daher Hook dort:
ACT.go = d => { if (d.to === 'menu') { save(); UI.save0 = loadSave(); } if (d.to === 'karte' && !(UI.map && UI.map.trav)) { UI.map = { sel: null, ri: 0, trav: false, log: [] }; UI.dockH = null; } go(d.to, { from: UI.view.n }); };

// ---------- Ereignisse (Overlay)
const IMG = { raeuber: 'raeuber', baum: 'baum', schafherde: 'schafherde', wagenrad: 'wagenrad', matsch: 'matsch', faehrmann: 'faehrmann', schatz: 'schatztruhe', rueckenwind: 'rueckenwind', geschenk: 'begegnung', kunde: 'begegnung', markt: 'markttag', karawane: 'karawane', prediger: 'prediger', steuer: 'steuereintreber' };
function showIncident(inc) { return new Promise(res => { UI.ovl = { inc, res: null, done: res }; render(); }); }
Object.assign(UI, { showIncident });
const HTITLE = { baum: 'Ein Baum versperrt den Weg', schafherde: 'Schafherde auf der Straße', wagenrad: 'Das Wagenrad bricht', matsch: 'Der Weg ist ein Schlammloch', faehrmann: 'Der Fährmann verlangt Wegzoll' };
const HTEXT = { baum: 'Ein umgestürzter Baum liegt quer über dem Weg.', schafherde: 'Eine riesige Schafherde trottelt gemächlich vor deinem Wagen her.', wagenrad: 'Mit einem Krachen springt ein Rad aus der Achse.', matsch: 'Nach dem Regen steckt der Wagen bis zur Achse im Matsch.', faehrmann: 'Eine Furt, eine Fähre und ein Fährmann, der gern verhandelt.' };
function overlayHTML(o) {
  const S = UI.S, inc = o.inc; let title, sub = '', img = '', text = '', foot = '', btns = '';
  const T = S.travel; const subTrip = T ? `Reise: ${KNAME[T.from]} → ${KNAME[T.to]}, Tag ${Math.min(T.i, T.days + T.extra)}` : '';
  const B = (a, t, s, cls) => `<button class="btn ${cls || ''}" data-a="opt" data-c="${a}">${t}${s ? `<small>${s}</small>` : ''}</button>`;
  const next = `<button class="btn gold" data-a="optnext">Weiter</button>`;
  if (o.res) {
    title = o.title || 'Ergebnis'; sub = ''; text = o.res.text || ''; btns = next; img = o.img;
    if (o.res.rumor) { text = UI.rumorText(o.res.rumor); foot = `Genauigkeit ${UI.humpen(o.res.rumor.level)}`; }
    return card(o.title || title, o.sub, o.img, text, foot, btns);
  }
  switch (inc.t) {
    case 'info': title = inc.title; img = inc.img; text = inc.text; btns = next; sub = subTrip; break;
    case 'raeuber': {
      const pct = Math.round(inc.f * 100); title = inc.sichtung ? 'Überfall! Die Bande war gesichtet' : 'Überfall auf der Straße!'; sub = subTrip; img = 'raeuber';
      text = `Zwei Räuber versperren den Weg. „${pct} % deiner Ladung, dann lassen wir dich ziehen!“`; foot = `Deine Ladung: ${inc.units} Plätze · Wert ca. ${fmt(inc.value)} Taler`;
      const flee = S.mule ? 60 : 40;
      btns = B('pay', 'Zahlen', `sicher: −${pct} % der Ladung (ca. ${fmt(inc.value * inc.f)} Taler)`) + B('haggle', 'Verhandeln', `50 %: nur −${Math.round(inc.f * 50)} % · sonst −${Math.round(inc.f * 125)} %`) + B('flee', 'Fliehen', `${flee} %: nichts verlieren · sonst −${Math.round(inc.f * 150)} %`, 'gold');
      break;
    }
    case 'hindernis': {
      const c = E.hindernisCosts(S); title = HTITLE[inc.kind]; sub = subTrip; img = inc.kind; text = HTEXT[inc.kind];
      btns = B('wait', 'Warten', '+1 Tag') + B('push', 'Anpacken', '50 %: keine Verzögerung · sonst +2 Tage') + B('pay', 'Bezahlen', `${fmt(c.pay)} Taler, keine Verzögerung`, S.cash >= c.pay ? '' : 'dis');
      if (inc.mule) {
        if (inc.kind === 'baum') btns += B('shortcut', 'Maultier: Abkürzung suchen', '60 %: keine Verzögerung · sonst +1 Tag', 'gold');
        if (inc.kind === 'matsch' || inc.kind === 'schafherde') btns += B('drive', 'Maultier: Antreiben', `${fmt(c.push)} Taler, kein Zeitverlust`, 'gold');
        if (inc.kind === 'faehrmann') btns += B('ford', 'Maultier: Furt suchen', '50 %: trocken · sonst −5 % Ladung nass', 'gold');
      } else if (S.mule) foot = 'Das Maultier ist noch erschöpft.';
      break;
    }
    case 'schatz': title = inc.flavor === 'begegnung' ? 'Eine Begegnung' : inc.flavor === 'markt' ? 'Markttag am Wegrand' : 'Schatztruhe am Wegrand!'; sub = subTrip; img = inc.flavor === 'markt' ? 'markt' : inc.flavor ? 'geschenk' : 'schatz';
      text = inc.flavor ? `Ein freundlicher Reisender steckt dir ${fmt(inc.gold)} Taler zu.` : `Halb im Gebüsch versteckt: eine Truhe mit ${fmt(inc.gold)} Taler!`; btns = next; break;
    case 'rueckenwind': title = 'Rückenwind!'; sub = subTrip; img = 'rueckenwind'; text = 'Der Wind steht günstig und der Wagen rollt wie von selbst. Ein Tag wird gutgeschrieben.'; btns = next; break;
    case 'geschenk': title = 'Eine Begegnung'; sub = subTrip; img = 'geschenk'; text = `Ein Händler am Wegrand schenkt dir ${inc.n}× ${WAREN[inc.k].n}: „Hab zu viel davon, nimm ruhig!“`; btns = next; break;
    case 'kunde': title = 'Ein treuer Kunde'; sub = subTrip; img = 'kunde'; text = `Ein Stammkunde erkennt dich und will bis zu ${inc.n}× ${WAREN[inc.k].n} kaufen, zu 120 % des Grundpreises.`; foot = `Angebot: ${fmt(Math.round(inc.n * WAREN[inc.k].b * 1.2))} Taler`; btns = B('yes', 'Verkaufen', '', 'gold') + B('no', 'Ablehnen'); break;
    case 'markt': title = 'Markttag am Wegrand'; sub = subTrip; img = 'markt'; text = 'Hier ist heute Markt! Du darfst bis zu 10 Einheiten einmalig zu 120 % des Grundpreises loswerden (teuerste Ware zuerst).'; btns = B('yes', 'Verkaufen', '', 'gold') + B('no', 'Weiterziehen'); break;
    case 'karawane': title = 'Eine Karawane'; sub = subTrip; img = 'karawane'; text = `Eine Karawane bietet dir einen Tausch: ${inc.n}× ${WAREN[inc.give].n} gegen ${inc.n}× ${WAREN[inc.get].n}.`; foot = `Wert: ${inc.n * WAREN[inc.give].b} gegen ${inc.n * WAREN[inc.get].b} Taler (Grundpreise)`; btns = B('yes', 'Tauschen', '', 'gold') + B('no', 'Ablehnen'); break;
    case 'prediger': title = 'Ein Prediger am Wegrand'; sub = subTrip; img = 'prediger'; text = 'Der Prediger predigt über Gott und die Welt. Zwischen zwei Sprüchen schnappst du etwas Tratsch auf.'; foot = `Genauigkeit ${UI.humpen(inc.level)}`; btns = B('free', 'Zuhören', 'gratis, vager Tratsch') + B('donate', 'Spenden (10 Taler)', 'genauerer Tratsch', S.cash >= 10 ? 'gold' : 'dis'); break;
    case 'steuer': {
      title = 'Der Steuereintreber ist da'; sub = `Verlängerung · Woche ${S.ext.k}`; img = 'steuer'; const r = Math.round(inc.rate * 100);
      text = `„Diese Woche: ${r} % deines Vermögens. Das macht ${fmt(inc.tax)} Taler.“`; foot = `Jede Woche steigt der Satz um 6 Prozentpunkte. Fällt dein Vermögen unter das Startgeld, ist das Spiel aus.`;
      btns = B('pay', 'Bezahlen', `sicher: ${fmt(inc.tax)} Taler (Bargeld, sonst wird Ware verkauft)`) + B('haggle', 'Verhandeln', `50 %: nur ${fmt(Math.round(inc.tax * .75))} Taler · sonst ${fmt(Math.round(inc.tax * 1.25))} Taler`, 'gold'); break;
    }
  }
  return card(title, sub, img, text, foot, btns);
}
function card(title, sub, img, text, foot, btns) {
  const src = img ? (img.startsWith('bilder') ? img : `bilder/ereignisse/ereignis_${IMG[img] || img.replace(/^ereignis_/, '')}.png`) : '';
  return `<div class="ovl"><div class="card"><h2>${title}</h2>${sub ? `<div class="st">${sub}</div>` : ''}${src ? `<img class="pic" src="${src}" onerror="this.onerror=null;this.src='bilder/ereignisse/ereignis_wagenrad.png'" alt="">` : ''}<div class="tx">${text}</div>${foot ? `<div class="ft">${foot}</div>` : ''}${btns}</div></div>`;
}
ACT.opt = d => {
  const o = UI.ovl, inc = o.inc; if (o.res) return; const S = UI.S;
  const c = d.c; if (inc.t === 'hindernis' && c === 'pay' && S.cash < E.hindernisCosts(S).pay) return;
  const res = E.resolve(S, inc, c);
  o.res = res; o.title = inc.t === 'raeuber' ? 'Der Überfall ist vorbei' : inc.t === 'hindernis' ? 'Weiter geht\'s' : inc.t === 'steuer' ? 'Steuer bezahlt' : inc.t === 'prediger' ? 'Tratsch aufgeschnappt' : 'Erledigt';
  if (inc.t === 'steuer') res.text = `Du zahlst ${fmt(res.tax)} Taler.`;
  o.sub = ''; o.img = inc.t === 'prediger' ? 'prediger' : inc.t === 'steuer' ? 'steuer' : inc.t === 'raeuber' ? 'raeuber' : inc.t === 'hindernis' ? inc.kind : IMG[inc.t];
  render();
};
ACT.optnext = () => {
  const o = UI.ovl, inc = o.inc;
  if (!o.res) { // automatische Ereignisse: Wirkung jetzt anwenden
    if (inc.t !== 'info') E.resolve(UI.S, inc, 'ok');
  }
  UI.ovl = null; render(); o.done();
};
})();
