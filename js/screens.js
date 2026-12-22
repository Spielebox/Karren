// Alles auf eine Karre - Oberfläche (Teil 2: Post, Kneipe, Notizbuch, Zeitung, Geld, Shop, Ende, Rekorde, Hilfe, Einstellungen)
(function () {
'use strict';
const E = window.Engine, UI = window.UI, { ORTE, ONAME, WAREN, NW } = E;
const { VIEWS, ACT, fmt, ico, wimg, top, topPlain, go, render, toast, dayLabel } = UI;
const ORTSYM = UI.ORTSYM;
const REG = { F: 'in der Stadt', A: 'im Hafen', N: 'in den Nebeln', H: 'im Gebirge', S: 'im Kloster', B: 'auf der Burg' };

// ---------- Gerüchte
UI.humpen = lvl => `<span class="humpen">${[1, 2, 3].map(i => `<img class="${i <= lvl ? '' : 'off'}" src="bilder/waren/ware_bier.png" alt="">`).join('')}</span>`;
// ---- Tratsch-Geschichten (je Ware und Richtung mehrere Varianten, {P} = Person des Ortes)
const PERS = {
  F: ['der Marktschreier', 'die Eierfrau Gerda', 'der Waagenmeister', 'ein Händler mit zu vielen Ringen', 'der Stoffhändler'],
  A: ['der Hafenmeister', 'ein betrunkener Matrose', 'die Fischersfrau', 'der Leuchtturmwärter', 'ein Möwenflüsterer'],
  N: ['ein Schmuggler', 'der Fährmann', 'der blinde Lotse', 'eine Fischerin im Ölmantel', 'der Nebelwächter'],
  H: ['der Schmied', 'ein Zwerg mit Zopfbart', 'der Steiger', 'die Zwergin vom Bergwerk', 'der Grubenhund-Besitzer'],
  S: ['Bruder Kellermeister', 'der Abt', 'der Küster', 'Schwester Brauerin', 'ein Pilger mit Durst'],
  B: ['die Burgherrin', 'der Hofnarr', 'der Kämmerer', 'ein Schnösel in Samt', 'der Burgkoch']
};
const STORY = [
  [['{P} hat beim Angeln einen Wal gefangen, mit sehr viel Fisch drumherum.', 'Die Netze sind so voll, dass {P} nicht weiß, wohin mit dem Fang.', '{P} hat Fisch gegen Murmeln getauscht, und jetzt liegt überall welcher herum.', 'Ein Schwarm hat sich selbst an Land geworfen, behauptet {P}.'],
   ['Eine Möwe hat den halben Fang gestohlen, sagt {P}.', '{P} behauptet, die Fische streiken wegen des Wetters.', 'Der Fang blieb aus, weil {P} den Köder vergessen hat.', 'Die Fische sind weggezogen, sagt {P}, und haben keine Adresse hinterlassen.']],
  [['{P} hat zu viel Käse bestellt und kriegt ihn nicht mehr los.', 'Die Kühe geben Rekordmilch, und {P} schwört, man rieche es bis zum Mond.', 'Ein Käselaib ist explodiert, erzählt {P}, nun gibt es Käse für alle.', '{P} verschenkt Käse, damit der Keller wieder frei wird.'],
   ['Die Mäuse haben den Käsevorrat gefressen, jammert {P}.', '{P} hat den Käse zum Heilmittel erklärt, jetzt will ihn jeder.', 'Ein Käselaib ist den Berg hinuntergerollt, {P} sucht ihn noch.', 'Die Kühe streiken, erzählt {P}, sie wollen mehr Gras und weniger Gerede.']],
  [['Die Bienen sind in Rausch geraten, meldet {P}, und liefern Honig ohne Ende.', '{P} hat den Bienenstock umgestoßen, nun läuft Honig durch die Gassen.', 'Ein Imker hat {P} den ganzen Keller vollgestellt.', '{P} hat sich im Honigfass verirrt und bringt es nicht mehr los.'],
   ['Die Bienen streiken, sagt {P}, bis es mehr Blumen gibt.', 'Ein Bär hat sich über den Honig hergemacht, erzählt {P}.', '{P} hat den ganzen Honig in den Tee gekippt.', 'Im Bienenstock herrscht Zank, berichtet {P}, und keiner arbeitet mehr.']],
  [['{P} hat ein Fass angestochen, und nun fließt das Bier in Strömen.', 'Beim Brauen ist etwas schiefgegangen, sagt {P}, jetzt gibt es Bier im Überfluss.', '{P} hat zu viel Hopfen bestellt und braut Tag und Nacht.', 'Ein Bierwagen ist umgekippt, und {P} sammelt die Reste mit dem Eimer.'],
   ['Der Durst im Ort ist riesig, {P} kommt mit dem Zapfen nicht nach.', 'Ein Fass ist leer, weil {P} nachts heimlich getrunken hat.', 'Die Brauerei steht still, {P} hat den Schlüssel verloren.', 'Ein Fest naht, und {P} sagt, die Kehlen seien schon vorgewärmt.']],
  [['{P} ist beim Graben auf eine Ader gestoßen, die nicht aufhören will.', 'Das Bergwerk ächzt unter Erz, und {P} will es fast verschenken.', 'Ein Erzzug ist entgleist, erzählt {P}, nun liegt überall Erz herum.', 'Ein Stollen hat sich geöffnet, sagt {P}, und er ist randvoll.'],
   ['Ein Stollen ist eingestürzt, erzählt {P}, nun gibt es kaum Erz.', '{P} hat Erz für ein riesiges Standbild bestellt.', '{P} behauptet, in den Gruben spukt es, und keiner fährt mehr ein.', 'Die Hacken sind stumpf geworden, klagt {P}, und das Erz bleibt im Berg.']],
  [['Ein Schiff voller Gewürze hat sich verfahren, sagt {P}, und alles ist überfüllt.', '{P} hat den Pfeffer ausgeschüttet, jetzt niest die ganze Stadt und die Preise fallen.', '{P} hat das Lager aufgeräumt und tonnenweise Gewürze gefunden.', 'Ein Gewürzhändler ist auf Pfeffer ausgerutscht, erzählt {P}, und hat alles verschleudert.'],
   ['Die Karawane mit den Gewürzen ist verschwunden, flüstert {P}.', '{P} hat alles Salz und Pfeffer für eine Hochzeit gekauft.', 'Der Zoll hat die Gewürze beschlagnahmt, jammert {P}.', 'Ein Gewürzdieb ist unterwegs, warnt {P}, und alle horten.']],
  [['{P} hat eine Zwergenfabrik entdeckt, die nachts weiterläuft.', 'Gartenzwerge sind aus der Mode, sagt {P}, keiner will sie mehr.', '{P} hat aus Versehen hundert Zwerge bestellt.', 'Ein Zwergenaufstand hat Lagerhallen geöffnet, berichtet {P}.'],
   ['Plötzlich will jeder einen Gartenzwerg, schwärmt {P}.', 'Die Zwerge sind nachts abgehauen, sagt {P}.', '{P} hat einen Zwerg zum Maskottchen gemacht, nun sind alle verrückt danach.', 'Ein Zwerg hat sich in einer Torte versteckt, erzählt {P}, jetzt sucht man überall nach neuen.']],
  [['{P} hat ein Rumfass gefunden, und es war noch voll.', 'Der Rum fließt, weil {P} eine ganze Schiffsladung verschenkt hat.', '{P} hat zu viel gebrannt und weiß jetzt nicht, wohin damit.', 'Ein Pirat hat seinen Rum gegen eine Mütze getauscht, erzählt {P}.'],
   ['Der Rum ist aus, {P} schwört, die Matrosen waren es.', '{P} hat den Rum aus medizinischen Gründen weggeschlossen.', 'Ein Pirat hat {P} die Vorräte abgenommen.', 'Ein Schiff mit Rum ist gesunken, klagt {P}, aber man hört, die Fässer schwimmen.']],
  [['{P} hat einen Schatz ausgegraben und verkauft ihn jetzt günstig.', 'Die Edelsteine sind aus Glas, behauptet {P}, deshalb fällt der Preis.', 'Ein Juwelier macht Räumungsverkauf, erzählt {P}.', 'Eine Truhe ist aufgebrochen, berichtet {P}, jetzt funkelt es überall.'],
   ['{P} hat ein Collier verloren und zahlt jeden Preis.', 'In der Mine findet man nichts mehr, sagt {P}.', 'Eine Hochzeit steht an, und {P} braucht Edelsteine.', 'Ein Drache sitzt auf dem Schatz, flüstert {P}, und gibt nichts her.']]
];
const VAGUE = [
  ['Hört man in {O}: Der Preis für {W} soll bald fallen. Sicher ist das nicht, {P} hat es von jemandem, der es von jemandem hörte.', '{P} nuschelt etwas von sinkenden Preisen für {W} in {O}. Vielleicht war es auch der Wein.', 'In {O} soll der Preis für {W} bald sinken, sagt man. Einen Betrag nennt niemand.', 'Ein Gerücht ohne Hand und Fuß: In {O} fällt der Preis für {W}. {P} zuckt mit den Schultern.', 'Irgendwer sagt, der Preis für {W} in {O} falle bald. Ob es stimmt, weiß nur der Nebel.', 'Wenn {P} recht hat, sinkt der Preis für {W} in {O} bald. Meistens hat {P} aber nicht recht.'],
  ['Hört man in {O}: Der Preis für {W} soll bald steigen. Sicher ist das nicht, {P} hat es von jemandem, der es von jemandem hörte.', '{P} nuschelt etwas von steigenden Preisen für {W} in {O}. Vielleicht war es auch der Wein.', 'In {O} soll der Preis für {W} bald steigen, sagt man. Einen Betrag nennt niemand.', 'Ein Gerücht ohne Hand und Fuß: In {O} steigt der Preis für {W}. {P} zuckt mit den Schultern.', 'Irgendwer sagt, der Preis für {W} in {O} steige bald. Ob es stimmt, weiß nur der Nebel.', 'Wenn {P} recht hat, steigt der Preis für {W} in {O} bald. Meistens hat {P} aber nicht recht.']
];
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
const fillP = (t, p, w, o) => cap1(t.replace(/^\{P\}/, cap1(p)).replace(/\{P\}/g, p).replace(/\{W\}/g, w).replace(/\{O\}/g, o));
UI.rumorText = r => {
  const oN = r.kind === 'preis' || !r.kind ? ONAME[r.o] : '', st = r.st || 0, pre = r.corr ? 'Moment, ich korrigiere mich: ' : '';
  if (r.kind === 'rob' || r.kind === 'bau') {
    const rob = r.kind === 'rob', way = r.e ? `${ONAME[r.e[0]]}–${ONAME[r.e[1]]}` : '';
    if (r.level === 1) return pre + (rob ? '„Auf den Straßen soll sich wieder Gesindel herumtreiben. Wo genau, weiß keiner.“' : '„Irgendwo soll an einer Straße gebaut werden. Mehr weiß ich nicht.“');
    if (r.level === 2) return pre + (rob ? `„Auf dem Weg ${way} sollen Räuber lauern.“` : `„Auf dem Weg ${way} soll gebaut werden.“`);
    return pre + (rob ? `„Auf dem Weg ${way} lauern Räuber, noch etwa ${dayLabel(Math.max(1, r.to - UI.S.day + 1))}.“` : `„Auf dem Weg ${way} wird gebaut, von Tag ${r.from} bis Tag ${r.to}.“`);
  }
  const w = WAREN[r.k].n, ps = PERS[r.o], P = ps[st % ps.length], d = r.dir > 0 ? 1 : 0;
  if (r.level === 1) { const v = VAGUE[d]; return '„' + fillP(v[(st >> 3) % v.length], P, w, oN) + '“'; }
  const sl = STORY[r.k][d], story = fillP(sl[(st >> 3) % sl.length], P, w, oN);
  if (r.level === 2) {
    const off = ((st % 5) - 2) * 0.03, lo = Math.max(1, Math.round(r.v * (0.86 + off))), hi = Math.max(lo + 1, Math.round(r.v * (1.12 + off)));
    return `${pre}„${story} Der Preis für ${w} in ${oN} soll um Tag ${r.start} zwischen ${lo} und ${hi} Taler liegen.“`;
  }
  return `${pre}„${story} An Tag ${r.start} liegt der Preis für ${w} in ${oN} bei ${r.v} Taler.“`;
};
const ACCTXT = ['', 'vage: nur die Richtung, sehr unsicher (ca. 55 %)', 'mittel: Preisbereich und Tag (ca. 75 %)', 'genau: fester Preis und Tag (ca. 95 %)'];
const HEAD_CHEAP = ['Fisch-Schwemme', 'Käse im Überfluss', 'Honigernte übertrifft alle Erwartungen', 'Bierfässer überall', 'Bergwerk meldet Rekordfunde', 'Gewürze im Überfluss', 'Gartenzwerg-Flut', 'Rum-Lieferung eingetroffen', 'Edelstein-Fund gemeldet'];
const HEAD_DEAR = ['Fisch bleibt aus', 'Käse wird knapp', 'Honig rar', 'Durst im Land: Bier knapp', 'Erz stark gefragt', 'Gewürze rar: Händler zahlen mehr', 'Gartenzwerge reißend gefragt', 'Rum ausverkauft', 'Edelsteine begehrt'];

// ---------- Postamt
VIEWS.post = v => {
  const S = UI.S, o = S.loc, fee = E.postFee(S, o), rng = o === 'F' ? '15–25' : '9–15';
  const list = ORTE.filter(x => x !== o).map(x => {
    const d = E.dist(o, x);
    return `<div class="flex" style="align-items:center;gap:10px;background:var(--paper2);border:2px solid #b59660;border-radius:10px;padding:5px 8px;margin-bottom:6px"><img src="bilder/symbole/sym_ort_${ORTSYM[x]}.png" style="height:38px;width:46px;object-fit:contain"><div class="g1"><div class="serif" style="font-size:16px">${ONAME[x]}</div><div class="sub">Auskunft von vor ${dayLabel(d)}</div></div><button class="sm ${S.cash >= fee ? '' : 'dis'}" data-a="postbuy" data-o="${x}">${fmt(fee)} Taler</button></div>`;
  }).join('');
  const all = E.postPriceAll(S);
  let res = '';
  if (UI.postRes) {
    for (const i of UI.postRes) {
      res += `<div class="panel paper"><div class="flex" style="align-items:center;gap:8px"><img src="bilder/symbole/sym_ort_${ORTSYM[i.o]}.png" style="height:34px"><div class="serif" style="font-size:16px">${ONAME[i.o]}</div><div class="sub g1 r">Auskunft von vor ${dayLabel(i.age)}</div></div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3px;margin-top:6px">${i.p.map((p, k) => `<div class="flex" style="align-items:center;gap:4px;background:${p <= .85 * E.GRUND[k] ? '#a9cbf0' : p >= 1.15 * E.GRUND[k] ? '#f1cd7e' : '#f6ead0'};border-radius:6px;padding:2px 4px;font-size:12px">${wimg(k, 20)}<span style="margin-left:auto">${p}</span></div>`).join('')}</div>
      ${i.note ? `<div class="note" style="color:var(--dark);font-size:12px">Meldung: ${noteText(i.note).a}</div>` : '<div class="note">Keine Meldungen.</div>'}</div>`;
    }
  }
  return `${top({ to: 'ort', t: 'Ort' })}<div class="main"><div class="panel" style="display:flex;gap:10px;align-items:center;background:var(--dark);border-color:var(--gold);color:var(--cream)"><img src="bilder/symbole/sym_posthorn.png" style="height:64px"><div><div class="serif" style="font-size:19px;color:var(--gold)">Postamt ${ONAME[o]}</div><div style="font-size:12px">Preise und Meldungen aus der Ferne</div><div style="font-size:11px;color:#d2b478">Alter der Auskunft = Reisetage</div><div style="font-size:11.5px;margin-top:2px">Gebühr heute: ${fmt(fee)} Taler pro Ort (${rng})</div></div></div>
  <div class="panel paper"><div class="flex" style="justify-content:space-between;align-items:baseline"><h2>Preisauskunft</h2><span class="sub">Preise + Meldungen</span></div>${list}
  <button class="btn gold ${S.cash >= all ? '' : 'dis'}" data-a="postall">Alle Orte auf einmal: ${fmt(all)} Taler</button></div>${res}</div>
  <div class="foot"><button class="btn gold g1" style="margin:0" data-a="back" data-to="ort">Zurück</button></div>`;
};
UI.AFTER.post = () => {};
ACT.postbuy = d => { const r = E.buyPost(UI.S, d.o); if (!r.ok) return toast(r.why); UI.postRes = [r.info]; UI.save(); render(); };
ACT.postall = () => { const r = E.buyPostAll(UI.S); if (!r.ok) return toast(r.why); UI.postRes = r.infos; UI.save(); render(); };

// ---------- Meldungstexte
function noteText(n) {
  const S = UI.S, o = n.o;
  const ago = n.age ? `Meldung von vor ${dayLabel(n.age)}` : 'frisch';
  switch (n.kind) {
    case 'streik': return { ic: wimg(n.k), a: `${ONAME[o]}: ${UI.STREIKTXT[o]}`, b: `${WAREN[n.k].n} knapp, Tag ${n.from}–${n.to}` };
    case 'feiertag': return { ic: ico('zeit'), a: `${ONAME[o]}: Feiertag am Tag ${n.from}`, b: 'Markt geschlossen' };
    case 'fest': return { ic: wimg(3), a: `${ONAME[o]}: Fest, Markt offen`, b: `Bier, Honig, Käse, Rum ca. +30 %, Tag ${n.from}–${n.to}` };
    case 'markt': return { ic: ico('taler'), a: `${ONAME[o]}: Markttag am Tag ${n.from}`, b: 'Lebhafter Handel, Preise geben kaum nach' };
    case 'bau': return { ic: ico('wegschild'), a: `Baustelle auf dem Weg ${ONAME[n.e[0]]}–${ONAME[n.e[1]]}`, b: `Weg +1 Tag, bis Tag ${n.to}` };
    case 'rob': { const rem = n.rem - n.age - (S.day - n.got); return { ic: ico('raeuber'), a: `Räuber gesichtet auf dem Weg ${ONAME[n.e[0]]}–${ONAME[n.e[1]]}: ${rem > 0 ? 'noch ca. ' + dayLabel(rem) : 'vermutlich vorbei'}`, b: `${ago}: noch ${dayLabel(n.rem)}` }; }
  }
  return { ic: '', a: '?', b: '' };
}
UI.noteText = noteText;

// ---------- Kneipe
const KN = {
  F: { name: 'Ratskeller', fig: 'fig_wirtin', scene: 'szene_kneipe', hi: '„Na, was darf es sein? Einen Krug und ein bisschen Tratsch dazu?“' },
  A: { name: 'Bei Käpt\'n Knut', fig: 'fig_wirt', scene: 'szene_kneipe_ankerstedt', hi: '„Moin, Händler! Setz dich, die Seeleute wissen immer was.“' },
  N: { name: 'Kajüte 13', fig: 'fig_wirtin_nebelbucht', scene: 'szene_kneipe_nebelbucht', hi: '„Psst. Hier hört man vieles. Wenn man zahlt, noch mehr.“' },
  H: { name: 'Der Steinkrug', fig: 'fig_wirtin_hammerhall', scene: 'szene_kneipe_hammerhall', hi: '„Ein Krug Dunkles? Die Kumpel reden gern über ihre Arbeit.“' },
  S: { name: 'Das Fass', fig: 'fig_abt', scene: 'szene_kneipe_sankt_humpen', hi: '„Gesegnet seist du, Reisender. Ein Schluck Klosterbräu gefällig?“' },
  B: { name: 'Zum silbernen Pfau', fig: 'fig_wirt_schnoelstein', scene: 'szene_kneipe_schnoelstein', hi: '„Willkommen. Wir führen nur das Beste. Und hören nur das Feinste.“' }
};
VIEWS.kneipe = () => {
  const S = UI.S, o = S.loc, k = KN[o], g = S.daily.gossip[o], rd = S.daily.round[o];
  const hasBeer = S.cargo[3] > 0;
  let tr = g ? `<div class="panel" style="background:#fbf1d6"><div class="flex" style="align-items:center;gap:8px">${ico('geruecht', 28)}<div><div class="serif" style="font-size:16px">Heutiger Tratsch</div><div class="sub" style="color:var(--green)">${g.note.corr ? 'Der Wirt hat sich korrigiert' : g.level > 1 ? 'nach einer Runde genauer' : ''}</div></div></div>
    <div class="tx serif" style="font-size:14.5px;margin:8px 2px;line-height:1.4">${UI.rumorText(g.note)}</div><hr style="border:0;border-top:1px solid #c5ab7a"><div class="flex" style="align-items:center;gap:8px;margin-top:6px"><span style="font-size:12px">Genauigkeit</span>${UI.humpen(g.level)}</div><div class="note">${ACCTXT[g.level]}</div></div>` : '';
  const tip = o === 'N' ? `<button class="btn ${S.daily.tip || S.cash < E.tipPrice(S) ? 'dis' : ''}" data-a="tip">Sicherer Tipp<small>3 genaue Preis-Tipps (ca. 95 %) · ${E.tipPrice(S)} Taler${S.daily.tip ? ' · heute schon gekauft' : ''}</small></button>` : '';
  return `${top({ to: 'ort', t: 'Ort' })}<div class="main"><div class="ortimg" style="height:auto;aspect-ratio:3/2"><img src="bilder/szenen/${k.scene}.png" style="object-position:50% 50%" alt=""><div class="shade"></div><div class="nm" style="font-size:26px">${k.name}</div></div>
  <div class="hdr" style="margin:-48px 4px 8px 8px;position:relative"><img class="fig" src="bilder/figuren/${k.fig}.png" alt="" style="height:118px"><div class="bubble" style="margin-top:56px">${k.hi}</div></div>
  <button class="btn ${g ? 'dis' : ''}" data-a="hear">Tratsch hören<small>kostenlos, einmal pro Tag${g ? ' · heute schon gehört' : ''}</small></button>
  <div class="flex gap"><button class="btn g1 ${!g || g.level >= 3 || S.cash < 15 ? 'dis' : ''}" data-a="round" data-b="0">Runde ausgeben<small>${g && g.level >= 3 ? 'schon genau' : '15 Taler · Tipp wird genauer'}</small></button>
  ${hasBeer ? `<button class="btn g1 ${!g || g.level >= 3 ? 'dis' : ''}" data-a="round" data-b="1">Runde ausgeben<small>${g && g.level >= 3 ? 'schon genau' : '1 Bier aus dem Karren'}</small></button>` : ''}</div>
  ${tip}${tr}</div><div class="foot"><button class="btn gold g1" style="margin:0" data-a="back" data-to="ort">Weiter</button></div>`;
};
ACT.hear = () => { const r = E.hearGossip(UI.S); if (r.ok) { UI.save(); render(); } };
ACT.round = d => { const r = E.buyRound(UI.S, d.b === '1'); if (r.ok) { UI.save(); render(); } else toast('Das geht gerade nicht.'); };
ACT.tip = () => { const r = E.buyTip(UI.S); if (!r.ok) return toast('Heute gibt es keinen Tipp mehr.'); UI.save(); UI.tipRes = r; go('tipp'); };
VIEWS.tipp = () => {
  const r = UI.tipRes;
  return `${top({ to: 'kneipe', t: 'Kneipe' })}<div class="main"><div class="panel"><h2>Sicherer Tipp</h2><div class="sub">Bezahlt: ${fmt(r.price)} Taler · Genauigkeit ${UI.humpen(3)}</div></div>
  ${r.rumors.length ? r.rumors.map(x => `<div class="mld">${x.k !== undefined ? wimg(x.k) : ico(x.kind === 'bau' ? 'wegschild' : 'raeuber')}<div><div class="a">${UI.rumorText(x)}</div></div></div>`).join('') : '<div class="panel">Der Informant zuckt mit den Schultern. Im Moment ist nichts in Sicht.</div>'}
  <div class="note">Die Tipps stehen auch im Notizbuch.</div></div><div class="foot"><button class="btn gold g1" style="margin:0" data-a="back" data-to="kneipe">Zurück</button></div>`;
};

// ---------- Zeitung
VIEWS.zeitung = () => {
  const S = UI.S, ev = E.runningEvents(S).sort((a, b) => b.left - a.left);
  const items = ev.length ? ev.map(e => {
    const cheap = e.dir < 0; const head = (cheap ? HEAD_CHEAP : HEAD_DEAR)[e.k];
    return `<div class="mld" style="background:#fff;padding:8px">${wimg(e.k)}<div><div class="serif" style="font-size:15px">${head}</div><div style="margin:3px 0"><span class="tag ${cheap ? 'g' : 't'}" style="display:inline-block;font-size:11px;color:#fff;border-radius:9px;padding:2px 8px;background:${cheap ? 'var(--down)' : 'var(--up)'}">${cheap ? '▼' : '▲'} ${WAREN[e.k].n}</span></div><div class="sub">in ${ONAME[e.o]} · noch ${dayLabel(e.left)}</div></div></div>`;
  }).join('') : '<div class="mld"><div class="a">Heute keine Schlagzeilen über Preise. Ruhige Zeiten für Händler.</div></div>';
  const nw = E.newsInfo(S);
  const wayN = e => `${ONAME[e[0]]}–${ONAME[e[1]]}`;
  const dd = e => e.from <= S.day ? (e.to > e.from ? `heute, bis Tag ${e.to}` : 'heute') : (e.to > e.from ? `Tag ${e.from}–${e.to}` : `Tag ${e.from}`);
  const term = nw.termine.map(t => `<div class="mld" style="background:#fff;padding:8px">${t.type === 'fest' ? wimg(3) : ico('zeit')}<div><div class="serif" style="font-size:15px">${t.type === 'fest' ? 'Fest in ' + ONAME[t.o] : 'Feiertag in ' + ONAME[t.o]}</div><div class="sub">${dd(t)} · ${t.type === 'fest' ? 'Markt offen, Bier, Honig, Käse, Rum teurer' : 'Markt geschlossen'}</div></div></div>`).join('');
  const wegs = nw.weg.map(w => `<div class="mld" style="background:#fff;padding:8px">${ico(w.kind === 'bau' ? 'wegschild' : 'raeuber')}<div><div class="serif" style="font-size:15px">${w.kind === 'bau' ? 'Baustelle auf dem Weg ' + wayN(w.e) : 'Räuber gesichtet auf dem Weg ' + wayN(w.e)}</div><div class="sub">${w.kind === 'bau' ? dd(w) : (w.seen > 0 ? 'Sichtung vor ' + dayLabel(w.seen) : 'Sichtung von heute') + ' · ob sie noch dort sind, weiß niemand'}</div></div></div>`).join('');
  const extra = (term || wegs) ? `<div class="serif" style="font-size:15px;margin:10px 0 6px">Termine und Wege</div>${term}${wegs}` : '';
  return `${top({ to: 'ort', t: 'Ort' })}<div class="main"><div class="panel paper"><div class="flex" style="gap:10px;align-items:center">${ico('zeitung', 50)}<div><h2 style="margin:0;font-size:24px">${UI.ZEIT[S.loc]}</h2><div class="sub">${ONAME[S.loc]} · Ausgabe von Tag ${S.day}</div></div></div><hr style="border:0;border-top:2px solid var(--dark);margin:8px 0">
  <div class="serif" style="font-size:15px;margin-bottom:6px">Meldungen aus dem Umland</div>${items}${extra}
  <div class="note">Die Zeitung nennt Schlagzeilen, Feste und Feiertage der nächsten Tage sowie Sichtungen auf den Wegen. Sichtungen können schon veraltet sein. Wie stark der Preis steigt oder fällt, siehst du auf der Preistafel.</div><div class="note" style="margin-top:8px"><b>Weitere Blätter:</b> Hafenpost (Ankerstedt) · Grubenblatt (Hammerhall) · Klosterbote (Sankt Humpen) · Zwielicht (Nebelbucht) · Silberlöffel (Schnöselstein)</div></div></div>
  <div class="foot"><button class="btn gold g1" style="margin:0" data-a="back" data-to="ort">Zurück</button></div>`;
};

// ---------- Notizbuch
VIEWS.notiz = v => {
  const S = UI.S, tab = UI.notizTab || 'preise';
  const tabs = `<div class="tabs"><button class="tab ${tab === 'preise' ? 'on' : ''}" data-a="ntab" data-t="preise">${ico('taler')}Preise</button><button class="tab ${tab === 'meld' ? 'on' : ''}" data-a="ntab" data-t="meld">${ico('notizbuch')}Meldungen</button></div>`;
  let body = '';
  if (tab === 'preise') {
    const head = ORTE.map(o => { const k = S.know[o]; const age = k ? S.day - k.day : null; return `<th><img src="bilder/symbole/sym_ort_${ORTSYM[o]}.png" alt="">${k ? (age <= 0 ? '<span style="color:var(--green)">heute</span>' : 'vor ' + age + ' T.') : '–'}</th>`; }).join('');
    const rows = WAREN.map((w, k) => `<tr><td class="w">${wimg(k)} <span style="font-size:11px;color:var(--brown)">${E.GRUND[k]}</span></td>${ORTE.map(o => { const kn = S.know[o]; if (!kn) return '<td class="n">–</td>'; const p = kn.p[k], age = S.day - kn.day; const c = p <= .85 * E.GRUND[k] ? 'g' : p >= 1.15 * E.GRUND[k] ? 't' : ''; return `<td class="${c} ${age >= 3 ? 'o' : ''}">${p}</td>`; }).join('')}</tr>`).join('');
    body = `<div class="panel paper" style="padding:8px 6px"><div class="flex" style="justify-content:space-between;align-items:baseline;padding:0 4px"><h2 style="font-size:17px;margin:0 0 4px">Preise im Überblick</h2><span class="sub">zuletzt bekannt</span></div>
    <table class="np"><tr><th style="width:68px">Grund-<br>preis</th>${head}</tr>${rows}</table>
    <div class="note" style="margin-top:6px"><span style="background:#a9cbf0;border-radius:4px;padding:0 8px">&nbsp;</span> günstig (≥ 15 % unter Grundpreis) &nbsp; <span style="background:#f1cd7e;border-radius:4px;padding:0 8px">&nbsp;</span> teuer (≥ 15 % darüber)<br>Blasse Zahlen sind alt und können überholt sein.</div></div>`;
  } else {
    const posts = S.notes.filter(n => n.t === 'post' && (n.kind === 'rob' || n.to >= S.day)).sort((a, b) => b.got - a.got);
    const gs = S.notes.filter(n => n.t === 'geruecht').sort((a, b) => b.got - a.got);
    const ev = E.runningEvents(S);
    body = `<div class="panel paper"><div class="flex" style="justify-content:space-between"><h2 style="font-size:17px">Postamt-Meldungen</h2><span class="sub">verlässlich</span></div>
    ${posts.length ? posts.map(n => { const t = noteText(n); return `<div class="mld">${t.ic}<div><div class="a">${t.a}</div><div class="a" style="font-size:11px;color:var(--brown)">${t.b}</div><div class="b ${n.kind === 'rob' && n.rem - n.age - (S.day - n.got) <= 0 ? 'old' : ''}">gekauft Tag ${n.got}</div></div></div>`; }).join('') : '<div class="note">Keine Meldungen. Das Postamt kennt manchmal Streiks, Feste und Baustellen.</div>'}
    <div class="flex" style="justify-content:space-between;margin-top:6px"><h2 style="font-size:17px">Gerüchte</h2><span class="sub">Genauigkeit</span></div>
    ${gs.length ? gs.map(n => `<div class="mld">${ico('geruecht')}<div class="g1"><div class="a">${UI.rumorText(n)}</div><div class="b old">Tag ${n.got}${n.src && KN[n.src] ? ' · ' + KN[n.src].name : ''}</div></div>${UI.humpen(n.level)}</div>`).join('') : '<div class="note">Keine Gerüchte. In der Kneipe gibt es Tratsch.</div>'}
    <div class="flex" style="justify-content:space-between;margin-top:6px"><h2 style="font-size:17px">Zeitung (${UI.ZEIT[S.loc]}, Tag ${S.day})</h2><span class="sub">Preisereignisse</span></div>
    ${ev.length ? ev.map(e => `<div class="mld">${wimg(e.k)}<div><div class="a">${ONAME[e.o]}: ${(e.dir < 0 ? HEAD_CHEAP : HEAD_DEAR)[e.k]}</div><div class="b ${e.dir < 0 ? '' : 'old'}" style="color:${e.dir < 0 ? 'var(--down)' : 'var(--up)'}">${e.dir < 0 ? '▼' : '▲'} ${WAREN[e.k].n} noch ${dayLabel(e.left)}</div></div></div>`).join('') : '<div class="note">Keine laufenden Preisereignisse.</div>'}</div>`;
  }
  return `${top({ to: v.from === 'karte' ? 'karte' : 'ort', t: 'Ort' })}<div class="main">${tabs}${body}</div><div class="foot"><button class="btn gold g1" style="margin:0" data-a="back" data-to="ort">Zurück</button></div>`;
};
ACT.ntab = d => { UI.notizTab = d.t; render(); };

// ---------- Geld
VIEWS.geld = () => {
  const S = UI.S, o = S.loc, bank = o === 'N';
  const lim = E.creditLimit(S), free = E.creditFree(S), debt = Math.ceil(S.debt);
  const fig = bank ? 'fig_schattenbankier' : 'fig_geldverleiher';
  const q = bank ? '„Kein Wort zum Zoll, und die Zinsen bleiben unter uns. Zwei vom Hundert am Tag, wie überall.“' : '„Geld? Habe ich. Zinsen? Habe ich auch. Zurückzahlen darfst du jederzeit, aber nur hier.“';
  const lb = [100, 250].filter(x => x < free).map(x => `<button class="sm" data-a="borrow" data-n="${x}">${fmt(x)} Taler</button>`).join(' ') + (free > 0 ? `<button class="sm gold" data-a="borrow" data-n="${free}">${free} Maximum</button>` : '<span class="sub">Kein Kredit mehr möglich.</span>');
  const rb = [100, 250].filter(x => x < debt).map(x => `<button class="sm ${S.cash >= x ? '' : 'dis'}" data-a="repay" data-n="${x}">${fmt(x)} Taler</button>`).join(' ') + (debt > 0 ? `<button class="sm gold ${S.cash >= 1 ? '' : 'dis'}" data-a="repay" data-n="${debt}">${fmt(debt)} alles</button>` : '<span class="sub">Keine Schulden.</span>');
  return `${top({ to: 'ort', t: 'Ort' })}<div class="main"><div class="panel paper"><div class="hdr"><img class="fig" src="bilder/figuren/${fig}.png" alt=""><div style="flex:1"><div class="serif" style="font-size:16px;margin-bottom:6px">${bank ? 'Schattenbankier' : 'Geldverleiher'} ${ONAME[o]}</div><div class="bubble">${q}</div></div></div></div>
  <div class="panel paper"><h2>Dein Konto</h2><table class="tbl"><tr><td>Vermögen</td><td>${fmt(E.wealth(S))} T.</td></tr><tr><td>Schulden</td><td class="neg">${fmt(debt)} T.</td></tr><tr><td>Zinsen</td><td>2 % pro Tag${debt ? ` (heute ${fmt(Math.ceil(S.debt * .02))} T.)` : ''}</td></tr><tr><td>Kreditrahmen (50 %)</td><td>${fmt(lim)} T.</td></tr><tr><td>Noch frei</td><td class="pos">${fmt(free)} T.</td></tr></table></div>
  <div class="panel paper"><h2>Geld leihen</h2><div class="flex gap" style="flex-wrap:wrap">${lb}</div><h2 style="margin-top:10px">Zurückzahlen</h2><div class="flex gap" style="flex-wrap:wrap">${rb}</div>
  <div class="notice" style="margin-top:10px">Übersteigen deine Schulden das Vermögen, klopft der Geldverleiher an: Spiel verloren.</div></div></div>
  <div class="foot"><button class="btn gold g1" style="margin:0" data-a="back" data-to="ort">Zurück</button></div>`;
};
ACT.borrow = d => { E.borrow(UI.S, +d.n); UI.save(); render(); };
ACT.repay = d => { E.repay(UI.S, +d.n); UI.save(); render(); };

// ---------- Shops
const SHOPDEF = {
  F: { title: 'Wagner Feilschingen', fig: 'fig_wagner', q: '„Ein guter Wagen ist das halbe Geschäft. Unterhalt kostet er nicht.“', items: ['cart0', 'cart1', 'cart2'] },
  H: { title: 'Zwergenschmiede Hammerhall', fig: 'fig_zwergenschmied', q: '„Zwergenstahl und Zwergenräder: Das rollt noch in hundert Jahren.“', items: ['cart2'] },
  N: { title: 'Raufbold Nebelbucht', fig: 'fig_raufbold', q: '„Für hundert Taler halte ich dir Gesindel vom Leib. Ein paar Taler am Tag für Bier.“', items: ['g1'] },
  B: { title: 'Söldnerhauptmann Burg', fig: 'fig_soeldner', q: '„Ein Söldner kostet, aber Räuber sehen ihn und suchen das Weite.“', items: ['g2'] },
  S: { title: 'Maultierhändler Sankt Humpen', fig: 'fig_maultierhaendler', q: '„Ein Maultier läuft, wo andere aufgeben. Und es kennt Abkürzungen.“', items: ['mule'] }
};
VIEWS.shop = () => {
  const S = UI.S, d = SHOPDEF[S.loc];
  const cards = d.items.map(id => {
    if (id.startsWith('cart')) {
      const lv = +id.slice(4), nm = E.CARTS[lv], cap = E.CAPS[lv], img = ['handkarren', 'haendlerwagen', 'zwergenkarren'][lv];
      const pr = lv === 1 ? 150 : lv === 2 ? 700 : 0; const own = S.cart === lv, owned = S.cart > lv;
      let btn;
      if (lv === 0) btn = `<div class="btn green dis" style="margin:4px 0 0;font-size:15px;padding:6px">${own ? 'dein Karren' : 'Startkarren'}</div>`;
      else if (own || owned) btn = `<div class="btn green dis" style="margin:4px 0 0;font-size:15px;padding:6px">${own ? 'dein Karren' : 'schon besessen'}</div>`;
      else if (S.loc !== (lv === 1 ? 'F' : 'H')) btn = `<div class="btn dis" style="margin:4px 0 0;font-size:14px;padding:6px">nur in ${lv === 1 ? 'Feilschingen' : 'Hammerhall'}</div>`;
      else { const why = E.canBuy(S, id); btn = `<button class="btn ${why ? 'dis' : ''}" style="margin:4px 0 0;font-size:16px;padding:7px" data-a="buyup" data-id="${id}">Kaufen${why ? `<small>${why}</small>` : ''}</button>`; }
      const dim = lv === 2 && S.loc !== 'H';
      return `<div class="cardrow ${dim ? 'dim' : ''}"><img class="k" src="bilder/karren/karren_${img}.png" alt=""><div class="g1"><div class="t">${nm}</div><div class="sub">${cap} Plätze${lv ? ' · keine Wartungskosten' : ''}</div>${lv ? `<div style="margin-top:3px;display:flex;align-items:center;gap:5px">${ico('taler', 18)}${pr} Taler</div>` : ''}${btn}</div></div>`;
    }
    const lab = { g1: ['Raufbold', 'fig_raufbold', 100, 8, 'Verhindert Überfälle zu ca. 75 %.'], g2: ['Söldner', 'fig_soeldner', 400, 25, 'Verhindert Überfälle zu ca. 95 %.'], mule: ['Maultier', null, 700, 6, 'Lange Wege (2 und mehr Tage) dauern 1 Tag weniger. Zusätzliche Möglichkeiten bei Hindernissen, Fliehen gelingt häufiger (60 %).'] }[id];
    const why = E.canBuy(S, id);
    return `<div class="cardrow">${lab[1] ? `<img class="k" style="width:70px" src="bilder/figuren/${lab[1]}.png" alt="">` : `<img class="k" style="width:84px" src="bilder/symbole/sym_maultier.png" alt="">`}<div class="g1"><div class="t">${lab[0]}</div><div class="sub">${lab[4]}</div><div style="margin:3px 0">${ico('taler', 18)} ${lab[2]} Taler · ${id === 'mule' ? 'Futter' : 'Lohn'} ab ${lab[3]}/Tag</div><button class="btn ${why ? 'dis' : ''}" style="margin:4px 0 0;font-size:16px;padding:7px" data-a="buyup" data-id="${id}">${id === 'mule' ? 'Kaufen' : 'Anheuern'}${why ? `<small>${why}</small>` : ''}</button></div></div>`;
  }).join('');
  return `${top({ to: 'ort', t: 'Ort' })}<div class="main"><div class="panel paper"><div class="hdr"><img class="fig" src="bilder/figuren/${d.fig}.png" alt="" style="height:108px"><div style="flex:1"><div class="serif" style="font-size:16px;margin-bottom:6px">${d.title}</div><div class="bubble">${d.q}</div></div></div></div>${cards}
  <div class="note">Lohn und Futter werden beim Aufbruch bezahlt. Kann man sie nicht zahlen, endet der Dienst.</div></div><div class="foot"><button class="btn gold g1" style="margin:0" data-a="back" data-to="ort">Zurück</button></div>`;
};
ACT.buyup = d => { if (E.upgrade(UI.S, d.id)) { UI.save(); render(); } };
VIEWS.begleiter = () => {
  const S = UI.S;
  return `${top({ to: 'ort', t: 'Ort' })}<div class="main"><div class="panel paper"><h2>Begleiter</h2>
  ${S.guard ? `<div class="mld"><img src="bilder/figuren/fig_${S.guard === 2 ? 'soeldner' : 'raufbold'}.png" alt=""><div class="g1"><div class="a">${S.guard === 2 ? 'Söldner' : 'Raufbold'}</div><div class="b old">Lohn ${E.wageOf(S, S.guard)} Taler pro Tag${S.wDays ? ' · aufgelaufen: ' + dayLabel(S.wDays) : ''} · Überfälle werden zu ${S.guard === 2 ? 95 : 75} % verhindert</div></div></div><button class="btn" data-a="fire">Entlassen<small>jederzeit möglich, Neuanheuern kostet wieder die Gebühr</small></button>` : '<div class="note">Kein Leibwächter.</div>'}
  ${S.mule ? `<div class="mld"><img src="bilder/symbole/sym_maultier.png" alt=""><div class="g1"><div class="a">Maultier</div><div class="b old">Futter ${E.wageOf(S, 'mule')} Taler pro Tag${S.mDays ? ' · aufgelaufen: ' + dayLabel(S.mDays) : ''}${E.muleReady(S) ? ' · ausgeruht' : ' · noch erschöpft'}</div></div></div><button class="btn" data-a="givemule">Maultier abgeben<small>jederzeit möglich · Geld (ca. die Hälfte) nur in Sankt Humpen${S.loc === 'S' ? '' : ', sonst nichts'}</small></button>` : '<div class="note">Kein Maultier.</div>'}
  ${E.wageDueNow(S) ? `<div class="note">Bei Aufbruch fällig: ${fmt(E.wageDueNow(S))} Taler (Tage mal heutiger Satz). Der Satz richtet sich nach deinem Vermögen. Reist das Maultier einen Tag schneller, kostet es dafür einmalig einen Tag Futter extra.</div>` : ''}</div></div><div class="foot"><button class="btn gold g1" style="margin:0" data-a="back" data-to="ort">Zurück</button></div>`;
};
ACT.fire = () => { if (confirm('Leibwächter entlassen?')) { E.dismiss(UI.S); UI.save(); render(); } };
ACT.givemule = () => { if (!confirm('Maultier wirklich abgeben?')) return; const r = E.giveMule(UI.S); UI.save(); toast(r > 0 ? `Maultier verkauft: +${fmt(r)} Taler.` : 'Das Maultier ist weg. Geld gibt es nur im Kloster Sankt Humpen.'); render(); };

// ---------- Ende
const RIMG = ['lehrling', 'haendler', 'kaufmann', 'handelsfuerst', 'handelsfuerst'];
UI.recordEnd = function () {
  const S = UI.S, e = S.ended; if (!e || e.recorded) return; e.recorded = true; const R = UI.rec; let nb = false;
  if (S.ext) { const t = R.ext; t.last.unshift(e.day); t.last = t.last.slice(0, 3); if (t.best === null || e.day > t.best) { t.best = e.day; nb = true; } }
  else if (e.res === 'sieg' && S.mode === 'ziel') { const t = R.ziel; t.last.unshift({ d: e.day, r: e.rank }); t.last = t.last.slice(0, 3); if (t.best === null || e.day < t.best.d) { t.best = { d: e.day, r: e.rank }; nb = true; } }
  else if (S.mode === 'ziel') { R.ziel.last.unshift({ d: 0, r: 0 }); R.ziel.last = R.ziel.last.slice(0, 3); }
  else if (S.mode === 'limit') { const t = R.limit; t.last.unshift({ w: e.wealth, r: e.rank }); t.last = t.last.slice(0, 3); if (t.best === null || e.wealth > t.best.w) { t.best = { w: e.wealth, r: e.rank }; nb = true; } }
  e.newBest = nb; UI.saveRec();
};
function recordEnd() { UI.recordEnd(); }
VIEWS.ende = () => {
  const S = UI.S, e = S.ended; UI.recordEnd();
  const win = e.res === 'sieg';
  const titles = { sieg: 'Geschafft!', zeit: 'Die Zeit ist um', pleite: 'Der Geldverleiher klopft an', ruin: 'Das Geschäft ist am Ende' };
  const img = win ? 'szene_sieg' : 'szene_niederlage';
  const rk = e.rank !== undefined && e.res !== 'pleite' && e.res !== 'ruin';
  const modeTxt = S.ext ? 'Verlängerung' : S.mode === 'ziel' ? 'Vermögensziel' : 'Tageslimit';
  let rows = `<tr><td>Modus</td><td>${modeTxt}</td></tr>`;
  if (S.ext) rows += `<tr><td>Überlebt bis</td><td>Tag ${e.day}</td></tr>`;
  else if (S.mode === 'ziel') rows += win ? `<tr><td>Ziel erreicht</td><td>Tag ${e.day}</td></tr>` : `<tr><td>Spieltag</td><td>${Math.min(e.day, S.limit)} von ${S.limit}</td></tr>`;
  else rows += `<tr><td>Spieltag</td><td>${Math.min(e.day, S.limit)} von ${S.limit}</td></tr>`;
  rows += `<tr><td>Vermögen</td><td>${fmt(e.wealth)} Taler</td></tr>`;
  if (S.debt > 0) rows += `<tr><td>Schulden</td><td>${fmt(Math.ceil(S.debt))} Taler</td></tr>`;
  if (e.newBest) rows += `<tr><td>Rekord</td><td class="pos">Neuer Bestwert!</td></tr>`;
  const more = (e.res === 'sieg' || e.res === 'zeit') && !S.ext;
  return `${top()}<div class="main"><div class="card" style="margin-top:6px"><h2>${titles[e.res]}</h2><img class="pic" src="bilder/szenen/${img}.png" alt="" style="margin-top:8px">
  ${rk ? `<div class="rang" style="margin:0 6px 6px"><img src="bilder/raenge/rang_${RIMG[e.rank]}.png" alt=""><div><div class="sub">Rang</div><div class="serif" style="font-size:24px">${E.RANGNAME[e.rank]}</div></div></div>` : ''}
  <table class="tbl">${rows}</table>
  ${more ? `<button class="btn" style="margin-top:8px" data-a="extend">Weitermachen?<small>mit Steuern ab Tag 8 der Verlängerung</small></button>` : ''}
  <button class="btn gold" style="margin-top:${more ? 0 : 8}px" data-a="newgame2">Neues Spiel</button><button class="btn" data-a="totitle" style="font-size:15px">Zum Titelbild</button></div></div>`;
};
ACT.extend = () => { const S = UI.S; E.startExtension(S); UI.save(); go('ort'); toast('Verlängerung: 7 Tage Schonfrist, dann kommt der Steuereintreber.'); };
ACT.newgame2 = () => { UI.S = E.newGame(UI.modeSel || UI.S.mode0 || UI.S.mode); UI.S0 = UI.S; UI.save(); go('ort'); };
ACT.totitle = () => { UI.save0 = UI.loadSave(); go('splash'); };

// ---------- Rekorde
VIEWS.rekorde = v => {
  const R = UI.rec;
  const rk = r => `<img src="bilder/raenge/rang_${RIMG[r]}.png" style="height:48px" alt="">`;
  const L = R.limit, Z = R.ziel, X = R.ext;
  return `${topPlain(v.from || 'menu', 'Rekorde')}<div class="main">
  <div class="panel"><div class="flex" style="align-items:center;gap:10px">${ico('zeit', 44)}<div class="g1"><div class="serif" style="font-size:17px">Tageslimit (45 Tage)</div><div class="serif" style="font-size:22px;color:var(--up)">${L.best ? fmt(L.best.w) + ' Taler' : '–'}</div></div>${L.best ? rk(L.best.r) : ''}</div>
  <div class="sub" style="margin-top:6px">Letzte Spiele</div>${L.last.map(x => `<div class="flex" style="justify-content:space-between;font-size:13px"><span>${fmt(x.w)} T.</span><span>${E.RANGNAME[x.r]}</span></div>`).join('') || '<div class="note">Noch kein Spiel beendet.</div>'}</div>
  <div class="panel"><div class="flex" style="align-items:center;gap:10px">${ico('taler', 44)}<div class="g1"><div class="serif" style="font-size:17px">Vermögensziel (10 000)</div><div class="serif" style="font-size:22px;color:var(--up)">${Z.best ? 'Tag ' + Z.best.d : '–'}</div></div>${Z.best ? rk(Z.best.r) : ''}</div>
  <div class="sub" style="margin-top:6px">Letzte Spiele</div>${Z.last.map(x => `<div class="flex" style="justify-content:space-between;font-size:13px"><span>${x.d ? 'Tag ' + x.d : 'nicht geschafft'}</span><span>${x.d ? E.RANGNAME[x.r] : ''}</span></div>`).join('') || '<div class="note">Noch kein Spiel beendet.</div>'}</div>
  <div class="panel"><div class="flex" style="align-items:center;gap:10px">${ico('kneipe', 44)}<div class="g1"><div class="serif" style="font-size:17px">Verlängerung: überlebt bis …</div><div class="serif" style="font-size:22px;color:var(--up)">${X.best ? 'Tag ' + X.best : '–'}</div></div></div>
  <div class="sub" style="margin-top:6px">Letzte Spiele</div>${X.last.map(x => `<div style="font-size:13px">Tag ${x}</div>`).join('') || '<div class="note">Noch keine Verlängerung gespielt.</div>'}</div></div>
  <div class="foot"><button class="btn gold g1" style="margin:0" data-a="back" data-to="${v.from || 'menu'}">Zurück</button></div>`;
};

// ---------- Hilfe
VIEWS.hilfe = v => {
  const H = [['ware_fisch', 'Kaufen und verkaufen', 'Kaufe dort, wo eine Ware günstig ist, und verkaufe dort, wo sie teuer ist. Handeln kostet keine Zeit. Jede Einheit, die du kaufst oder verkaufst, schiebt den Preis um etwa 1 %.'],
    ['sym:kompass', 'Reisen', 'Jede Reise kostet Tage, unterwegs kann etwas passieren. Der Wagen auf der Karte zeigt, wo du bist. Warten kostet ebenfalls einen Tag.'],
    ['sym:zeitung', 'Preise lesen', 'Pfeile zeigen die Änderung zum Vortag. Gold: teuer, blau: günstig im Vergleich zum Grundpreis. Die Zeitung nennt laufende Preisereignisse, das Notizbuch merkt sich alle Preise.'],
    ['sym:geruecht', 'Gerüchte und Post', 'Der Tratsch in der Kneipe sagt Preise voraus, mit Geschichte und Tag. Eine Humpen: nur die Richtung, sehr unsicher. Zwei: Preisbereich, meist richtig. Drei: fester Preis, fast sicher. Eine Runde macht denselben Tipp genauer, mitunter berichtigt sich der Wirt. Tratsch gibt es auch zu Räubern und Baustellen. Die Zeitung nennt Feste, Feiertage und Sichtungen (können veraltet sein). Das Postamt liefert verlässliche Preise und Meldungen.'],
    ['sym:geldverleiher', 'Geld leihen', 'Kredit gibt es bis zu 50 % deines Vermögens, mit 2 % Zinsen pro Tag. Zurückzahlen geht jederzeit beim Geldverleiher.'],
    ['sym:leibwaechter', 'Verbesserungen', 'Größerer Karren, Maultier und Leibwächter machen dich schneller, sicherer und reicher. Sie kosten Lohn oder Futter pro Tag, das mit deinem Vermögen wächst.'],
    ['sym:taler', 'Wertung', 'Vermögen = Bargeld + Ware zum Grundpreis − Schulden. Tageslimit: Vermögen nach Tag 45. Vermögensziel: 10 000 Taler in höchstens 100 Tagen, je schneller desto besser.']];
  return `${topPlain(v.from === 'ort' ? 'ort' : (v.from || 'menu'), 'Kurz erklärt')}<div class="main">${H.map(h => `<div class="panel"><div class="hlp"><img src="bilder/${h[0].startsWith('sym:') ? 'symbole/sym_' + h[0].slice(4) : 'waren/' + h[0]}.png" alt=""><div><b>${h[1]}</b><span>${h[2]}</span></div></div></div>`).join('')}</div>
  <div class="foot"><button class="btn gold g1" style="margin:0" data-a="back" data-to="${v.from || 'menu'}">Zurück</button></div>`;
};

// ---------- Einstellungen und Menü
VIEWS.einst = v => {
  const sp = ['langsam', 'normal', 'schnell'];
  return `${topPlain(v.from || 'menu', 'Einstellungen')}<div class="main">
  <div class="panel"><h2>Anzeige</h2><div class="flex" style="align-items:center;gap:8px"><b style="font-size:13px">Reise-Ablauf</b><div class="seg g1">${sp.map(s => `<button class="${UI.cfg.speed === s ? 'on' : ''}" data-a="speed" data-s="${s}">${s}</button>`).join('')}</div></div><div class="note">Der Reise-Ablauf bestimmt nur, wie lange die Fahrt auf der Karte dauert, nicht die Ereignisse.</div></div>
  <div class="panel"><h2>Spielstand</h2><div class="note" style="margin:0 0 8px">Alles wird nur auf diesem Gerät gespeichert, automatisch jeden Tag.</div><button class="btn" data-a="abort">Aktuelles Spiel abbrechen</button><button class="btn red" data-a="delrec">Rekorde löschen</button></div>
  <div class="panel"><h2>Info</h2><table class="tbl"><tr><td>Spiel</td><td>Alles auf eine Karre</td></tr><tr><td>Version</td><td>1.0</td></tr><tr><td>Hilfe</td><td><button data-a="go" data-to="hilfe" style="font-weight:700">Kurz erklärt ›</button></td></tr></table></div></div>
  <div class="foot"><button class="btn gold g1" style="margin:0" data-a="back" data-to="${v.from || 'menu'}">Zurück</button></div>`;
};
ACT.speed = d => { UI.cfg.speed = d.s; UI.saveCfg(); render(); };
ACT.abort = () => { if (!confirm('Das laufende Spiel wirklich abbrechen? Es geht verloren.')) return; try { localStorage.removeItem('aufk_save'); } catch (e) {} UI.save0 = null; UI.S = null; go('menu'); };
ACT.delrec = () => { if (!confirm('Alle Rekorde löschen?')) return; UI.rec = { limit: { best: null, last: [] }, ziel: { best: null, last: [] }, ext: { best: null, last: [] } }; UI.saveRec(); toast('Rekorde gelöscht.'); };
// Start
UI.start = function () { UI.save0 = UI.loadSave(); UI.view = { n: 'splash' }; render(); };
})();
