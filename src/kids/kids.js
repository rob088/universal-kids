// Universal Kids · Wesen-Freunde, Sammelbuch, Spiel-Duelle und Stationen in den V7-Welten.
// Hängt sich an den V7-Spielkern (spiel.zusatz zum Zeichnen, spiel.nachUpdate je Bild) und an die Oberfläche (#v7).
// Alles lokal (localStorage, Namensraum ukids_), keine Anfragen ins Netz, kein Teilen mit anderen.
import css from './kids.css';
import { WESEN, WESEN_NACH_ID, ELEMENTE, STATIONEN, RUHEZEIT, KREIS, ENTWICKLUNG, MAX_EIGENE, rng, platziere, ladeStand, speichereStand, neuerFreund, gibXp, anzeigeName, anzahlFreunde,
  kreisTreffer, kreisErgebnis, neuesDuell, duellZug, gegnerTrick, duellXp, TRICKS, xpFuerStufe } from './logik.js';
import { zeichneWesen, wesenBild, zeichneStation } from './zeichnen.js';
import { createTon } from './ton.js';
import { createStationen } from './stationen.js';
import { createSegeln } from './segeln.js';
import { createFamilienChat } from './familien-chat.js';
import { T, istFest } from '../v7/welt.js';
import { nameVon } from '../v7/regeln.js';
import { bilderFuer } from '../v7/zeichnen.js';
import { createGalaxyMmo } from '../net/galaxy-mmo-client.js';
import { createFamilieRaum } from '../net/familie-raum.js';

const INK = '#1b1410';
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const knopf = (cls, html, aria) => { const b = h('button', 'k-btn ' + (cls || ''), html); b.type = 'button'; if (aria) b.setAttribute('aria-label', aria); return b; };
const chip = (el) => `<span class="k-chip" style="--f:${ELEMENTE[el].hell}">${ELEMENTE[el].name}</span>`;

export function createKids({ root, hud, spiel, ein, speicher, onPause, lite = false }) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  document.body.classList.add('kids');
  const stand = ladeStand(speicher); const speichern = () => speichereStand(speicher, stand);
  const ton = createTon(speicher);
  const ruhe = new Map(); // Wesen-ID → Zeitpunkt, bis zu dem es ausruht (nur in dieser Sitzung)
  const ruht = (id) => (ruhe.get(id) || 0) > performance.now();
  let stationen = [], wild = [], ziel = null, offen = null; // offen: 'begegnung' | 'kreis' | 'duell' | 'sammelbuch' | 'station'
  const mit = { x: 0, y: 0, fx: 1, t: 0, an: false }; // Wesen-Freund, der der Spielerfigur folgt
  const log = [];
  const mmo = createGalaxyMmo();
  const raum = createFamilieRaum(mmo);

  // ---------- Welt: Stationen und Wesen platzieren ----------
  const orig = spiel.ladeWelt;
  spiel.ladeWelt = (...a) => { orig(...a); weltAufbauen(); };
  function weltAufbauen() {
    const w = spiel.welt; if (!w) return;
    const meide = [w.start, w.anleger, ...w.npc, ...Object.values(w.figurOrte || {}), ...(w.monsterOrte || [])];
    const seed = w.id === 'antike' ? 77 : 33;
    stationen = platziere(w, T, { anzahl: STATIONEN.length, um: w.start, rMin: 2.5, rMax: 9, abstand: 3.2, meide, seed }).map((p, i) => ({ ...STATIONEN[i], ...p }));
    const orte = (w.orte || []).filter((o) => Math.hypot(o.x - w.start.x, o.y - w.start.y) > 4 * T);
    // 2 Wesen nah am Start (zum schnellen Kennenlernen), 12 weitere an den Orten der Welt
    const nah = platziere(w, T, { anzahl: 2, um: w.start, rMin: 3.5, rMax: 8, abstand: 3, meide: [...meide, ...stationen], seed: seed + 3 });
    const plaetze = [...nah, ...platziere(w, T, { anzahl: 12, um: orte, rMin: 1.5, rMax: 6, abstand: 3.5, meide: [...meide, ...stationen, ...nah], seed: seed + 5 })];
    const r = rng(seed + 9); const reihe = [...WESEN].sort(() => r() - 0.5);
    wild = plaetze.map((p, i) => ({ nr: i, wesen: reihe[i % reihe.length], x: p.x, y: p.y, heim: { ...p }, t: r() * 5, weg: 0, ziel: null, warte: r() * 2, blick: 1, leicht: false, scheu: 0 }));
    // Wesen-Freund erscheint neben der Spielerfigur
    mit.x = spiel.spieler.x - T; mit.y = spiel.spieler.y + 0.4 * T; mit.an = !!stand.begleiter;
    log.push({ typ: 'welt', welt: w.id, stationen: stationen.length, wesen: wild.length });
  }

  // ---------- je Bild ----------
  spiel.nachUpdate = (dt) => {
    const w = spiel.welt; if (!w) return; const sp = spiel.spieler;
    for (const c of wild) {
      c.t += dt; if (c.scheu > 0) c.scheu -= dt;
      if (c.weg > 0) { c.weg -= dt; if (c.weg <= 0) { c.weg = 0; c.wesen = WESEN[(WESEN.indexOf(c.wesen) + 5) % WESEN.length]; c.x = c.heim.x; c.y = c.heim.y; c.leicht = false; } continue; }
      if (spiel.pausiert) continue;
      if (c.warte > 0) { c.warte -= dt; continue; }
      if (!c.ziel) { const a = Math.random() * 7; const z = { x: c.heim.x + Math.cos(a) * 1.4 * T, y: c.heim.y + Math.sin(a) * 1.0 * T }; if (!istFest(w, z.x, z.y - 4)) c.ziel = z; else c.warte = 0.5; continue; }
      const dx = c.ziel.x - c.x, dy = c.ziel.y - c.y, d = Math.hypot(dx, dy);
      if (d < 3) { c.ziel = null; c.warte = 1 + Math.random() * 2.5; } else { const s = Math.min(d, 0.9 * T * dt); const nx = c.x + (dx / d) * s, ny = c.y + (dy / d) * s; if (istFest(w, nx, ny - 4)) c.ziel = null; else { c.x = nx; c.y = ny; c.blick = dx < 0 ? -1 : 1; } }
    }
    // Wesen-Freund folgt
    mit.an = !!stand.begleiter && !!stand.freunde[stand.begleiter]; mit.t += dt;
    if (mit.an) {
      const zx = sp.x - sp.fx * 1.3 * T + (sp.fy !== 0 ? 0.7 * T : 0), zy = sp.y - sp.fy * 1.0 * T + 0.3 * T;
      const dx = zx - mit.x, dy = zy - mit.y, d = Math.hypot(dx, dy);
      if (d > 8 * T) { mit.x = zx; mit.y = zy; } else if (d > 6) { const s = Math.min(d, (d > 2 * T ? 6 : 4) * T * dt); const nx = mit.x + (dx / d) * s, ny = mit.y + (dy / d) * s; if (!istFest(w, nx, ny - 4) || d > 3 * T) { mit.x = nx; mit.y = ny; } if (Math.abs(dx) > 2) mit.fx = dx < 0 ? -1 : 1; }
    }
    if (raum.bereit) raum.pos({ spiel: offen === 'station' ? 'station' : 'welt', x: sp.x, y: sp.y, winkel: Math.atan2(sp.fy, sp.fx), figur: spiel.figur });
    // nächstes Ziel für den Aktions-Knopf
    ziel = null; let bd = 1.6 * T;
    for (const s of stationen) { const d = Math.hypot(s.x - sp.x, s.y - sp.y); if (d < bd) { bd = d; ziel = { typ: 'station', s }; } }
    for (const c of wild) { if (c.weg || c.scheu > 0) continue; const d = Math.hypot(c.x - sp.x, c.y - sp.y); if (d < bd) { bd = d; ziel = { typ: 'wesen', c }; } }
    zeigeAktion();
  };
  // ---------- Zeichnen (in Weltkoordinaten, y-sortiert mit der Welt) ----------
  spiel.zusatz = (sicht) => {
    const l = []; const tt = spiel.zeit;
    for (const s of stationen) if (sicht(s.x, s.y)) l.push({ y: s.y - 6, zeichne: (c) => { c.save(); c.translate(s.x, s.y); zeichneStation(c, s, tt); c.restore(); } });
    for (const w of wild) if (!w.weg && sicht(w.x, w.y)) l.push({ y: w.y, zeichne: (c) => { c.save(); c.translate(w.x, w.y); zeichneWesen(c, w.wesen, { t: w.t, blick: w.blick }); c.restore(); } });
    if (mit.an) { const f = stand.freunde[stand.begleiter]; const W = WESEN_NACH_ID[stand.begleiter]; if (W && sicht(mit.x, mit.y)) l.push({ y: mit.y, zeichne: (c) => { c.save(); c.translate(mit.x, mit.y); c.scale(0.9, 0.9); zeichneWesen(c, W, { t: mit.t, gross: f.gross, blick: mit.fx, muede: ruht(W.id) }); c.restore(); } }); }
    if (ziel && !spiel.pausiert) { const p = ziel.typ === 'station' ? ziel.s : ziel.c; const hoch = ziel.typ === 'station' ? 62 : 42; l.push({ y: p.y + 999, zeichne: (c) => { c.save(); c.translate(p.x, p.y - hoch + Math.sin(tt * 5) * 2.5); c.fillStyle = '#ffe14a'; c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, 10, 0, 7); c.fill(); c.stroke(); c.fillStyle = INK; c.font = '900 14px "Philosopher", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ziel.typ === 'station' ? '★' : '♥', 0, 1); c.restore(); } }); }
    for (const p of raum.andere()) {
      if (p.spiel === 'segeln' || !sicht(p.x, p.y)) continue;
      l.push({ y: p.y, zeichne: (c) => {
        const art = p.figur && bilderFuer(p.figur, 1) ? p.figur : 'maya';
        try { const b = bilderFuer(art, 1).vorn[0]; c.drawImage(b.c, p.x - b.ox, p.y - b.oy); } catch (_) { /* Figur unbekannt */ }
        c.fillStyle = INK; c.font = '800 13px "Philosopher", serif'; c.textAlign = 'center'; c.fillText(p.charakterName || 'Familie', p.x, p.y - 70);
      } });
    }
    return l;
  };

  // ---------- Oberfläche ----------
  const leiste = h('div', 'k-hudleiste'); hud.appendChild(leiste);
  const bBuch = knopf('k-gelb k-buch', '<b>Sammelbuch</b><small></small>', 'Sammelbuch öffnen (B)'); bBuch.dataset.a = 'sammelbuch';
  const bTon = knopf('k-ton', '', 'Ton an oder aus'); const tonText = () => { bTon.textContent = ton.an ? 'Ton an' : 'Ton aus'; };
  const bSegeln = knopf('k-blau k-segeln-knopf', '⛵ Segeln', 'Segeln spielen'); bSegeln.dataset.a = 'segeln';
  const bChat = knopf('k-pink k-chat-knopf', '💬 Chat', 'Familien-Chat öffnen'); bChat.dataset.a = 'chat';
  leiste.append(bBuch, bSegeln, bChat, bTon); tonText();
  const zeigeZahl = () => { bBuch.querySelector('small').textContent = `${anzahlFreunde(stand)} / ${WESEN.length}`; };
  zeigeZahl();
  bTon.addEventListener('click', (e) => { e.stopPropagation(); ton.schalten(); tonText(); ton.klick(); });
  bBuch.addEventListener('click', (e) => { e.stopPropagation(); ton.klick(); sammelbuch(); });
  const charakterName = () => nameVon(spiel.figur) || 'Maya';
  const figurId = () => spiel.figur || 'maya';
  const segeln = createSegeln(root, { ton, lite, raum, charakterName, figur: figurId, onZu: () => { if (offen === 'segeln') { offen = null; onPause(false); } } });
  const familie = createFamilienChat(root, { charakterName, figur: figurId, mmo, raum, onAuf: () => {}, onZu: () => { if (offen === 'chat') { offen = null; onPause(false); } } });
  bSegeln.addEventListener('click', (e) => { e.stopPropagation(); if (offen) return; ton.klick(); offen = 'segeln'; onPause(true); aktion.hidden = true; segeln.auf(); });
  bChat.addEventListener('click', (e) => { e.stopPropagation(); if (offen) return; ton.klick(); offen = 'chat'; onPause(true); aktion.hidden = true; familie.auf(); });
  const aktion = knopf('k-aktion k-gelb', '', 'Spielen'); aktion.hidden = true; hud.appendChild(aktion);
  aktion.addEventListener('click', (e) => { e.stopPropagation(); handeln(); });
  aktion.addEventListener('pointerdown', (e) => e.stopPropagation());
  function zeigeAktion() {
    const an = !!ziel && !offen && !hud.hidden && !spiel.pausiert;
    if (!an) { if (!aktion.hidden) aktion.hidden = true; return; }
    const t = ziel.typ === 'station' ? `Spielen: ${ziel.s.name}` : `Hallo, ${ziel.c.wesen.name}!`;
    if (aktion.textContent !== t) aktion.textContent = t; aktion.hidden = false;
  }
  const toast = h('div', 'k-toast'); toast.hidden = true; root.appendChild(toast); let toastT = 0;
  function meld(t, dauer = 2600) { toast.textContent = t; toast.hidden = false; toast.classList.remove('neu'); void toast.offsetWidth; toast.classList.add('neu'); clearTimeout(toastT); toastT = setTimeout(() => { toast.hidden = true; }, dauer); }
  const ebene = h('div', 'k-ebene'); ebene.hidden = true; root.appendChild(ebene);
  function oeffne(art) { offen = art; onPause(true); aktion.hidden = true; ebene.hidden = false; ebene.innerHTML = ''; ebene.dataset.art = art; const karte = h('div', 'k-panel'); ebene.appendChild(karte); return karte; }
  function schliesse() { if (offen === 'station') stationsRahmen.zu(true); offen = null; ebene.hidden = true; ebene.innerHTML = ''; kreisLauf = null; duell = null; onPause(false); }
  ebene.addEventListener('pointerdown', (e) => { if (e.target === ebene && offen === 'sammelbuch') schliesse(); });

  function handeln() {
    if (!ziel || offen) return; ton.klick();
    if (ziel.typ === 'station') { oeffneStation(ziel.s.id); return; }
    begegnung(ziel.c);
  }

  // ---------- Stationen ----------
  const stationsRahmen = createStationen(root, {
    speicher, ton, stand: () => stand,
    belohnung: (n, grund) => belohnung(n, grund),
    eigenesWesen: (k) => { if (stand.eigene.length >= MAX_EIGENE) return false; stand.eigene.push({ id: 'm' + Date.now().toString(36), ...k }); speichern(); log.push({ typ: 'eigenes-wesen', name: k.name }); return true; },
    onAuf: () => {}, onZu: () => { if (offen === 'station') { offen = null; onPause(false); } },
  });
  function oeffneStation(id) { offen = 'station'; onPause(true); aktion.hidden = true; log.push({ typ: 'station', id }); return stationsRahmen.auf(id); }
  function belohnung(n, grund) {
    stand.sterne += n; let text = `+${n} ★ ${grund}`;
    const f = stand.begleiter && stand.freunde[stand.begleiter];
    if (f) { const r = gibXp(f, n * 8); if (r.entwickelt) { text += ` · ${WESEN_NACH_ID[f.id].name} entwickelt sich zu ${WESEN_NACH_ID[f.id].gross}!`; ton.entwicklung(); } else if (r.stufeHoch) text += ` · ${anzeigeName(f)} ist jetzt Stufe ${f.stufe}`; }
    speichern(); meld(text); log.push({ typ: 'belohnung', n, grund });
  }

  // ---------- Begegnung ----------
  let aktuell = null;
  function begegnung(c) {
    aktuell = c; stand.gesehen[c.wesen.id] = true; speichern();
    const W = c.wesen; const freund = stand.freunde[W.id];
    const p = oeffne('begegnung'); p.classList.add('k-begegnung');
    const bild = h('canvas', 'k-gross-bild'); bild.width = 300; bild.height = 260;
    p.append(h('h2', 'v7-held k-titel', `${W.name} möchte spielen!`), bild, h('div', 'k-zeile', `${chip(W.element)} <span>${W.text}</span>`));
    const reihe = h('div', 'k-reihe k-gross-knoepfe'); p.appendChild(reihe);
    const bKreis = knopf('k-gelb k-gross', freund ? 'Hallo sagen' : 'Freundschaftskreis', 'Freundschaftskreis spielen'); bKreis.dataset.a = 'kreis';
    const bDuell = knopf('k-blau k-gross', 'Spiel-Duell', 'Freundliches Spiel-Duell'); bDuell.dataset.a = 'duell';
    const bTschuess = knopf('k-gross', 'Tschüss'); bTschuess.dataset.a = 'tschuess';
    reihe.append(bKreis, bDuell, bTschuess);
    const bereit = Object.keys(stand.freunde).filter((id) => !ruht(id));
    if (!bereit.length) { bDuell.disabled = true; bDuell.title = 'Erst ein Wesen als Freund finden'; }
    if (freund) p.appendChild(h('p', 'k-hinweis', `${W.name} ist schon dein Freund. Sag Hallo, dann freut es sich (Erfahrung für ${anzeigeName(freund)}).`));
    else if (!bereit.length) p.appendChild(h('p', 'k-hinweis', 'Tipp: Im Freundschaftskreis tippst du, wenn der Ring im hellen Band ist.'));
    let raf = 0; // bewegtes Bild
    const zeichneBild = (t) => { if (offen !== 'begegnung') return; const x = bild.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 300, 260); x.translate(150, 230); x.scale(5, 5); zeichneWesen(x, W, { t: t / 1000 }); raf = requestAnimationFrame(zeichneBild); };
    raf = requestAnimationFrame(zeichneBild);
    bKreis.addEventListener('click', () => { cancelAnimationFrame(raf); ton.klick(); if (freund) { const r = gibXp(freund, 10); speichern(); schliesse(); c.scheu = 6; meld(`${W.name} freut sich! +10 Erfahrung${r.entwickelt ? ` · Entwicklung zu ${W.gross}!` : ''}`); } else freundschaftskreis(c); });
    bDuell.addEventListener('click', () => { cancelAnimationFrame(raf); ton.klick(); duellWahl(c); });
    bTschuess.addEventListener('click', () => { cancelAnimationFrame(raf); ton.klick(); c.scheu = 4; schliesse(); });
    log.push({ typ: 'begegnung', wesen: W.id });
  }

  // ---------- Freundschaftskreis ----------
  let kreisLauf = null;
  function freundschaftskreis(c) {
    const W = c.wesen; const p = oeffne('kreis'); p.classList.add('k-kreis');
    p.appendChild(h('h2', 'v7-held k-titel', 'Freundschaftskreis'));
    p.appendChild(h('p', 'k-hinweis', 'Tippe, wenn der Ring im hellen Band ist!'));
    const cv = h('canvas', 'k-kreis-feld'); cv.width = 360; cv.height = 360; p.appendChild(cv);
    const punkte = h('div', 'k-punkte'); p.appendChild(punkte);
    const jetzt = knopf('k-gelb k-gross', 'Jetzt!', 'Jetzt tippen'); jetzt.dataset.a = 'jetzt'; p.appendChild(jetzt);
    const schwer = c.leicht ? -2 : 0; // nach einem Spiel-Duell ist das Band breiter
    const K = { treffer: 0, versuche: 0, t: 0, fertig: false, freund: false, sperre: 0, schwer };
    kreisLauf = K;
    const zeigePunkte = () => { punkte.innerHTML = ''; for (let i = 0; i < KREIS.versuche; i++) { const d = h('i', i < K.versuche ? (K.verlauf[i] ? 'ja' : 'nein') : ''); punkte.appendChild(d); } };
    K.verlauf = []; zeigePunkte();
    const anteil = () => 1 - ((K.t % KREIS.dauer) / KREIS.dauer);
    function tippe(a = anteil()) {
      if (K.fertig || K.sperre > 0) return null;
      const ok = kreisTreffer(a, K.schwer); K.versuche++; if (ok) K.treffer++; K.verlauf.push(ok); K.sperre = 0.35; K.t = 0; zeigePunkte();
      ok ? ton.treffer() : ton.daneben();
      const e = kreisErgebnis(K.treffer, K.versuche);
      if (e.fertig) { K.fertig = true; K.freund = e.freund; setTimeout(() => ende(e.freund), 500); }
      return ok;
    }
    K.tippe = tippe;
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); tippe(); });
    jetzt.addEventListener('click', () => tippe());
    let letzt = performance.now();
    const x = cv.getContext('2d');
    function schritt(t) {
      if (kreisLauf !== K) return; const dt = Math.min(0.05, (t - letzt) / 1000); letzt = t;
      if (K.sperre > 0) K.sperre -= dt; else if (!K.fertig) K.t += dt;
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 360, 360);
      const R = 160, [a0, a1] = KREIS.band; const m = K.schwer * 0.03;
      x.fillStyle = '#fff8e8'; x.beginPath(); x.arc(180, 180, R, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,225,74,.9)'; x.beginPath(); x.arc(180, 180, R * (a1 - m), 0, Math.PI * 2); x.moveTo(180 + R * (a0 + m), 180); x.arc(180, 180, R * (a0 + m), 0, Math.PI * 2); x.fill('evenodd'); x.lineWidth = 2; x.strokeStyle = '#c9a75a'; x.stroke();
      x.lineWidth = 3; x.strokeStyle = INK; x.beginPath(); x.arc(180, 180, R, 0, 7); x.stroke();
      x.save(); x.translate(180, 222); x.scale(2.6, 2.6); zeichneWesen(x, W, { t: t / 1000, ohneSchatten: true }); x.restore();
      if (!K.fertig) { const r = R * anteil(); x.lineWidth = 7; x.strokeStyle = '#e8432e'; x.beginPath(); x.arc(180, 180, Math.max(2, r), 0, 7); x.stroke(); }
      requestAnimationFrame(schritt);
    }
    requestAnimationFrame(schritt);
    function ende(gut) {
      if (kreisLauf !== K) return;
      const p2 = oeffne('begegnung'); p2.classList.add('k-begegnung');
      const bild = h('canvas', 'k-gross-bild'); bild.width = 300; bild.height = 260;
      if (gut) {
        const f = neuerFreund(stand, W.id); gibXp(f, 20); speichern(); zeigeZahl(); ton.freund();
        c.weg = 40; log.push({ typ: 'freund', wesen: W.id });
        p2.append(h('h2', 'v7-held k-titel', `${W.name} ist jetzt dein Freund!`), bild, h('p', 'k-hinweis', `Du findest ${W.name} im Sammelbuch.${stand.begleiter === W.id ? ` ${W.name} läuft jetzt mit dir mit.` : ''}`));
      } else {
        c.scheu = 3; ton.gaehnen();
        p2.append(h('h2', 'v7-held k-titel', `${W.name} ist noch schüchtern`), bild, h('p', 'k-hinweis', 'Versuch es gleich nochmal! Nach einem Spiel-Duell wird es leichter.'));
      }
      requestAnimationFrame(() => wesenBild(bild, W, { t: 1 }));
      const r = h('div', 'k-reihe'); const ok = knopf('k-gelb k-gross', gut ? 'Juhu!' : 'Okay'); ok.dataset.a = 'ok'; ok.addEventListener('click', () => { ton.klick(); schliesse(); });
      if (gut) { const buch = knopf('k-gross', 'Sammelbuch'); buch.addEventListener('click', () => { schliesse(); sammelbuch(); }); r.append(buch); }
      r.append(ok); p2.appendChild(r);
    }
  }

  // ---------- Spiel-Duell ----------
  let duell = null;
  function duellWahl(c) {
    const p = oeffne('duell'); p.classList.add('k-duell-wahl');
    p.append(h('h2', 'v7-held k-titel', 'Wer spielt mit?'), h('p', 'k-hinweis', `Ein freundliches Spiel gegen ${c.wesen.name}. Wer keine Puste mehr hat, ist müde und ruht sich aus.`));
    const raster = h('div', 'k-wahl'); p.appendChild(raster);
    for (const id of Object.keys(stand.freunde)) {
      const f = stand.freunde[id]; const W = WESEN_NACH_ID[id]; const b = knopf('k-wahl-karte', `<canvas width="120" height="110"></canvas><b>${anzeigeName(f)}</b><small>Stufe ${f.stufe}</small>${chip(W.element)}`); b.dataset.wesen = id;
      if (ruht(id)) { b.disabled = true; b.querySelector('small').textContent = 'ruht sich aus'; }
      requestAnimationFrame(() => wesenBild(b.querySelector('canvas'), W, { gross: f.gross, muede: ruht(id) }));
      b.addEventListener('click', () => { ton.klick(); spielDuell(c, id); }); raster.appendChild(b);
    }
    const zurueck = knopf('k-gross', 'Zurück'); zurueck.addEventListener('click', () => begegnung(c)); p.appendChild(zurueck);
  }
  function spielDuell(c, meinId) {
    const f = stand.freunde[meinId]; const meinW = WESEN_NACH_ID[meinId];
    const stufeB = Math.max(1, Math.min(9, f.stufe + (Math.random() < 0.5 ? 0 : -1)));
    const d = neuesDuell({ id: meinId, element: meinW.element, stufe: f.stufe, name: anzeigeName(f) }, { id: c.wesen.id, element: c.wesen.element, stufe: stufeB, name: c.wesen.name });
    duell = d; log.push({ typ: 'duell', a: meinId, b: c.wesen.id });
    const p = oeffne('duell'); p.classList.add('k-duell'); duell = d;
    const buehne = h('div', 'k-buehne'); p.appendChild(buehne);
    const seite = (wer, W, gross) => { const s = h('div', 'k-seite k-' + wer); const cv = h('canvas'); cv.width = 240; cv.height = 200; s.append(h('b', 'k-nm', d[wer].name), cv, h('div', 'k-puste')); buehne.appendChild(s); return { s, cv, W, gross }; };
    const A = seite('a', meinW, f.gross), B = seite('b', c.wesen, false);
    const text = h('div', 'k-duell-text', `${d.a.name} und ${d.b.name} spielen zusammen. Du fängst an!`); p.appendChild(text);
    const reihe = h('div', 'k-reihe k-tricks'); p.appendChild(reihe);
    const tb = {};
    for (const [id, tr] of Object.entries(TRICKS)) { const b = knopf('k-gross ' + (id === 'element' ? 'k-gelb' : ''), id === 'element' ? `${ELEMENTE[meinW.element].name}-Trick` : tr.name); b.dataset.trick = id; b.addEventListener('click', () => zug('a', id)); reihe.appendChild(b); tb[id] = b; }
    const puste = () => { for (const [wer, S] of [['a', A], ['b', B]]) { const el = S.s.querySelector('.k-puste'); el.innerHTML = ''; for (let i = 0; i < d[wer].max; i++) el.appendChild(h('i', i < d[wer].puste ? 'voll' : '')); } };
    puste();
    let wackel = { a: 0, b: 0 };
    const satz = (e) => { const von = d[e.wer], an = d[e.wer === 'a' ? 'b' : 'a'];
      if (e.heilt) return `${von.name} tanzt fröhlich und holt Puste.`;
      if (e.trick === 'kitzeln') return `${von.name} kitzelt ${an.name}. Hihi!`;
      return `${von.name} zeigt einen ${ELEMENTE[von.element].name}-Trick${e.extra ? '. Wow, das war besonders lustig!' : '.'}`; };
    function zug(wer, trick) {
      if (duell !== d || d.ende) return; const e = duellZug(d, wer, trick); if (!e) return;
      ton[e.heilt ? 'pling' : 'treffer'](); text.textContent = satz(e); if (!e.heilt) wackel[wer === 'a' ? 'b' : 'a'] = 0.4; puste();
      for (const b of Object.values(tb)) b.disabled = d.zug !== 'a' || !!d.ende;
      if (d.ende) { setTimeout(fertig, 900); return; }
      if (d.zug === 'b') setTimeout(() => zug('b', gegnerTrick(d)), 1000);
    }
    function fertig() {
      if (duell !== d) return; const gew = d.ende.gewinner === 'a'; const muedeName = d[d.ende.muede].name;
      ton.gaehnen();
      const r = gibXp(f, duellXp(gew)); if (!gew) ruhe.set(meinId, performance.now() + RUHEZEIT * 1000); else { c.leicht = true; }
      speichern();
      text.innerHTML = `<b>${muedeName} ist müde und ruht sich aus.</b> ${gew ? `Gut gespielt! ${c.wesen.name} mag dich jetzt mehr: Der Freundschaftskreis wird leichter.` : `${d.b.name} hat mehr Puste. ${anzeigeName(f)} ruht sich ein bisschen aus.`} +${duellXp(gew)} Erfahrung${r.entwickelt ? ` · ${meinW.name} entwickelt sich zu ${meinW.gross}!` : r.stufeHoch ? ` · Stufe ${f.stufe}` : ''}`;
      if (r.entwickelt) ton.entwicklung();
      reihe.innerHTML = ''; const ok = knopf('k-gelb k-gross', 'Weiter'); ok.dataset.a = 'weiter'; ok.addEventListener('click', () => { if (gew && !stand.freunde[c.wesen.id]) begegnung(c); else { c.scheu = 5; schliesse(); } }); reihe.appendChild(ok);
      log.push({ typ: 'duell:ende', gewonnen: gew });
    }
    let letzt = performance.now();
    const male = (t) => { if (duell !== d) return; const dt = Math.min(0.05, (t - letzt) / 1000); letzt = t;
      for (const [wer, S] of [['a', A], ['b', B]]) { wackel[wer] = Math.max(0, wackel[wer] - dt); const x = S.cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 240, 200); x.translate(120 + Math.sin(t / 30) * wackel[wer] * 14, 180); x.scale(3.4, 3.4); zeichneWesen(x, S.W, { t: t / 1000 + (wer === 'b' ? 1 : 0), gross: S.gross, blick: wer === 'a' ? 1 : -1, muede: d.ende && d.ende.muede === wer }); }
      requestAnimationFrame(male); };
    requestAnimationFrame(male);
    d.zugA = (trick) => zug('a', trick);
  }

  // ---------- Sammelbuch ----------
  function sammelbuch() {
    const p = oeffne('sammelbuch'); p.classList.add('k-buchseite');
    const kopf = h('div', 'k-buchkopf'); kopf.append(h('h2', 'v7-held k-titel', 'Sammelbuch'), h('span', 'k-zahl', `${anzahlFreunde(stand)} von ${WESEN.length} Freunden · ${stand.sterne} ★`));
    const zu = knopf('k-gelb', 'Zu', 'Sammelbuch schließen'); zu.dataset.a = 'zu'; zu.addEventListener('click', () => { ton.klick(); schliesse(); }); kopf.appendChild(zu); p.appendChild(kopf);
    const raster = h('div', 'k-raster'); p.appendChild(raster);
    for (const W of WESEN) {
      const f = stand.freunde[W.id], ges = stand.gesehen[W.id];
      const k = h('div', 'k-karte-buch' + (f ? ' freund' : ges ? ' gesehen' : ' neu')); k.dataset.wesen = W.id;
      const cv = h('canvas'); cv.width = 160; cv.height = 130; k.appendChild(cv);
      if (f) {
        const xpAnteil = f.stufe >= 9 ? 1 : f.xp / xpFuerStufe(f.stufe);
        k.append(h('b', '', anzeigeName(f)), h('div', 'k-zeile', `${chip(W.element)} <small>Stufe ${f.stufe}</small>`), h('div', 'k-xp', `<i style="width:${Math.round(xpAnteil * 100)}%"></i>`));
        if (!f.gross) k.appendChild(h('small', 'k-entw', `Ab Stufe ${ENTWICKLUNG}: ${W.gross}`));
        const mb = knopf(stand.begleiter === W.id ? 'k-klein an' : 'k-klein', stand.begleiter === W.id ? 'Läuft mit' : 'Mitnehmen', `${W.name} mitnehmen`); mb.dataset.a = 'mitnehmen';
        mb.addEventListener('click', () => { stand.begleiter = W.id; speichern(); ton.pling(); const sp = spiel.spieler; mit.x = sp.x - T; mit.y = sp.y; sammelbuch(); });
        if (ruht(W.id)) k.appendChild(h('small', 'k-ruht', 'ruht sich aus'));
        k.appendChild(mb);
      } else k.append(h('b', '', ges ? W.name : '???'), h('div', 'k-zeile', ges ? chip(W.element) : '<small>Noch nicht getroffen</small>'));
      raster.appendChild(k);
      requestAnimationFrame(() => wesenBild(cv, W, { gross: f && f.gross, schatten: !f }));
    }
    p.appendChild(h('h3', 'v7-held k-unter', 'Meine gemalten Wesen'));
    const eig = h('div', 'k-raster'); p.appendChild(eig);
    if (!stand.eigene.length) eig.appendChild(h('p', 'k-leer', 'Male in der Malstation dein eigenes Wesen. Es kommt dann hierher.'));
    for (const e of stand.eigene) { const k = h('div', 'k-karte-buch freund eigen'); k.dataset.eigen = e.id; const img = new Image(); img.src = e.bild; img.alt = e.name; k.append(img, h('b', '', e.name), h('div', 'k-zeile', ELEMENTE[e.element] ? chip(e.element) : '')); eig.appendChild(k); }
  }

  // ---------- Tasten ----------
  addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.code === 'Escape' && offen) { if (offen === 'station') stationsRahmen.zu(); else if (offen === 'segeln') segeln.zu(); else if (offen === 'chat') familie.zu(); else schliesse(); return; }
    if (offen === 'kreis' && (e.code === 'Space' || e.code === 'Enter') && kreisLauf) { e.preventDefault(); kreisLauf.tippe(); return; }
    if (offen) return;
    if ((e.code === 'KeyF' || e.code === 'Space') && !e.repeat && ein.an && ziel) { e.preventDefault(); handeln(); }
    if (e.code === 'KeyB' && !e.repeat && ein.an && !hud.hidden) sammelbuch();
  });

  return {
    stand, ton, log,
    get offen() { return offen; },
    test: {
      zustand: () => ({ offen, station: stationsRahmen.offen && stationsRahmen.offen.id, stationen: stationen.map((s) => ({ id: s.id, x: s.x / T, y: s.y / T })), wild: wild.map((c) => ({ nr: c.nr, id: c.wesen.id, x: c.x / T, y: c.y / T, weg: c.weg })),
        ziel: ziel && (ziel.typ === 'station' ? 'station:' + ziel.s.id : 'wesen:' + ziel.c.wesen.id), freunde: JSON.parse(JSON.stringify(stand.freunde)), begleiter: stand.begleiter, mit: mit.an ? { x: mit.x / T, y: mit.y / T } : null,
        sterne: stand.sterne, eigene: stand.eigene.map((e) => e.name), kreis: kreisLauf ? { treffer: kreisLauf.treffer, versuche: kreisLauf.versuche } : null, duell: duell ? { a: duell.a.puste, b: duell.b.puste, zug: duell.zug, ende: duell.ende } : null, log: log.slice(), aktion: aktion.hidden ? null : aktion.textContent }),
      zuStation: (id) => { const s = stationen.find((x) => x.id === id); if (s) { spiel.spieler.x = s.x; spiel.spieler.y = s.y + 0.6 * T; } return !!s; },
      zuWesen: (nr) => { const c = wild[nr]; if (c) { c.ziel = null; c.warte = 99; c.scheu = 0; spiel.spieler.x = c.x - 0.8 * T; spiel.spieler.y = c.y; } return c ? c.wesen.id : null; },
      handeln, oeffneStation, sammelbuch, schliesse,
      kreisTippen: (a) => kreisLauf && kreisLauf.tippe(a),
      segelnAuf: () => { if (!offen) { offen = 'segeln'; onPause(true); segeln.auf(); } },
      chatAuf: () => { if (!offen) { offen = 'chat'; onPause(true); familie.auf(); } },
      segeln, familie, raum,
      duellZug: (t) => duell && duell.zugA && duell.zugA(t),
      station: () => stationsRahmen.offen,
      stationZu: () => stationsRahmen.zu(),
    },
  };
}
