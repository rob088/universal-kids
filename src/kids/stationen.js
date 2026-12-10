// Universal Kids · Stationen: Vollbild-Spiele mit Maus und Touch. Alles lokal, nichts wird geteilt oder gesendet.
//  malen     Malstation: Farben, Pinselgrößen, Radierer, Stempel, Galerie (localStorage), „Male dein eigenes Wesen“ → Karte im Sammelbuch
//  ausmalen  Ausmalbilder: im Code gezeichnete Umrisse, Tippen füllt die Fläche
//  memory    Wesen-Memory: 6 Paare
//  sterne    Sternenfangen: Sterne mit dem Korb fangen (30 Sekunden)
//  punkte    Punkt zu Punkt: Zahlen der Reihe nach verbinden
import { STATIONEN, WESEN, WESEN_NACH_ID, ELEMENTE, fuelle, mischeMemory, bauName, NAME_ANFANG, NAME_ENDE, SPEICHER_GALERIE, MAX_GALERIE, MAX_EIGENE } from './logik.js';
import { wesenBild, symbol, zeichneWesen } from './zeichnen.js';

const INK = '#1b1410';
const FARBEN = ['#1b1410', '#ffffff', '#e8432e', '#ff8a3a', '#ffd23f', '#7fd36a', '#2e9e5a', '#5fb4f0', '#2f5fc8', '#9b6bff', '#ff7ab0', '#9a6b3f'];
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const knopf = (cls, html, aria) => { const b = h('button', 'k-btn ' + (cls || ''), html); b.type = 'button'; if (aria) b.setAttribute('aria-label', aria); return b; };
const hexRgb = (hx) => { const n = parseInt(hx.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const symbolSvg = (id, farbe) => { const c = document.createElement('canvas'); c.width = c.height = 56; const x = c.getContext('2d'); x.translate(28, 28); x.scale(2, 2); x.lineJoin = 'round'; x.lineCap = 'round'; symbol(x, id, farbe); return c; };

export function ladeGalerie(sp) { try { const l = JSON.parse((sp && sp.getItem(SPEICHER_GALERIE)) || '[]'); return Array.isArray(l) ? l : []; } catch (_) { return []; } }
export function speichereInGalerie(sp, bild, art) {
  const l = ladeGalerie(sp); l.unshift({ id: 'g' + Date.now().toString(36), art, bild, t: Date.now() });
  while (l.length > MAX_GALERIE) l.pop();
  for (;;) { try { sp.setItem(SPEICHER_GALERIE, JSON.stringify(l)); return true; } catch (_) { if (l.length <= 1) return false; l.pop(); } }
}
/** Bild klein rechnen (JPEG, weißer Grund), damit der Speicher reicht. */
function kleinesBild(cv, max = 420, q = 0.72) {
  const s = Math.min(1, max / Math.max(cv.width, cv.height)); const c = document.createElement('canvas'); c.width = Math.round(cv.width * s); c.height = Math.round(cv.height * s);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(cv, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q);
}
/** Zeichenfläche mit fester innerer Größe, per CSS eingepasst; Zeiger-Koordinaten werden umgerechnet. */
function flaeche(box, w, hh) {
  const cv = h('canvas', 'k-flaeche'); cv.width = w; cv.height = hh; box.appendChild(cv);
  const passe = () => { const r = box.getBoundingClientRect(); const s = Math.min(r.width / w, r.height / hh); cv.style.width = Math.floor(w * s) + 'px'; cv.style.height = Math.floor(hh * s) + 'px'; };
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(passe) : null; if (ro) ro.observe(box); requestAnimationFrame(passe);
  const punkt = (e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * w, y: ((e.clientY - r.top) / r.height) * hh }; };
  return { cv, x: cv.getContext('2d', { willReadFrequently: true }), punkt, aus: () => ro && ro.disconnect(), passe };
}

// ---------- Rahmen ----------
export function createStationen(root, k) {
  // k: { speicher, ton, stand(), belohnung(n, text), eigenesWesen(karte), onAuf(), onZu() }
  let offen = null;
  const voll = h('div', 'k-voll'); voll.hidden = true; root.appendChild(voll);
  function auf(id) {
    zu(true); const st = STATIONEN.find((s) => s.id === id); if (!st) return null;
    voll.innerHTML = ''; voll.hidden = false; voll.dataset.station = id; voll.style.setProperty('--sf', st.farbe);
    const kopf = h('div', 'k-kopf'); const titel = h('h2', 'k-titel v7-held', st.name); const fertig = knopf('k-fertig', 'Fertig', 'Station schließen'); kopf.append(symbolSvg(id, st.farbe), titel, fertig); voll.appendChild(kopf);
    const inhalt = h('div', 'k-inhalt'); voll.appendChild(inhalt);
    fertig.addEventListener('click', () => { k.ton.klick(); zu(); });
    const fn = { malen, ausmalen, memory, sterne, punkte }[id];
    offen = { id, ...(fn(inhalt, k, voll) || {}) }; k.onAuf && k.onAuf(id); return offen;
  }
  function zu(still) { if (!offen) return; const o = offen; offen = null; try { o.aus && o.aus(); } catch (_) { /* */ } voll.hidden = true; voll.innerHTML = ''; if (!still && k.onZu) k.onZu(o.id); }
  return { auf, zu, get offen() { return offen; }, el: voll };
}

function meldung(box, text, knoepfe = []) {
  const m = h('div', 'k-meldung'); m.appendChild(h('p', '', text)); const f = h('div', 'k-reihe'); for (const b of knoepfe) f.appendChild(b); m.appendChild(f); box.appendChild(m); return m;
}

// ---------- Malstation ----------
function malen(box, k, voll) {
  let modus = 'bild'; // 'bild' oder 'wesen'
  let farbe = FARBEN[2], groesse = 12, werkzeug = 'pinsel', stempel = 'stern';
  const lay = h('div', 'k-mal'); box.appendChild(lay);
  const leiste = h('div', 'k-leiste'); const blatt = h('div', 'k-blatt'); lay.append(leiste, blatt);
  let F = null; const verlauf = [];
  function neu() {
    blatt.innerHTML = ''; if (F) F.aus();
    F = modus === 'wesen' ? flaeche(blatt, 640, 640) : flaeche(blatt, 960, 640);
    F.x.fillStyle = '#fff'; F.x.fillRect(0, 0, F.cv.width, F.cv.height);
    if (modus === 'wesen') { F.x.save(); F.x.setLineDash([14, 12]); F.x.strokeStyle = '#d8d0c4'; F.x.lineWidth = 4; F.x.beginPath(); F.x.ellipse(320, 360, 200, 210, 0, 0, 7); F.x.stroke(); F.x.restore(); }
    verlauf.length = 0; binde();
  }
  function merke() { try { verlauf.push(F.x.getImageData(0, 0, F.cv.width, F.cv.height)); if (verlauf.length > 12) verlauf.shift(); } catch (_) { /* */ } }
  function stempelZeichnen(x, y) {
    const c = F.x; const s = groesse / 12 * 2.4 + 1.2; c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round'; c.fillStyle = farbe; c.strokeStyle = INK; c.lineWidth = 2;
    c.beginPath();
    if (stempel === 'stern') { for (let i = 0; i < 10; i++) { const r = i % 2 ? 5 : 12; const a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }
    else if (stempel === 'herz') { c.moveTo(0, 10); c.bezierCurveTo(-16, -2, -8, -14, 0, -6); c.bezierCurveTo(8, -14, 16, -2, 0, 10); }
    else if (stempel === 'blume') { for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5; c.moveTo(Math.cos(a) * 7 + 5, Math.sin(a) * 7); c.arc(Math.cos(a) * 7, Math.sin(a) * 7, 5, 0, 7); } }
    else if (stempel === 'sonne') { c.arc(0, 0, 7, 0, 7); }
    else if (stempel === 'wesen') { c.restore(); c.save(); c.translate(x, y + 14 * s); c.scale(s * 0.9, s * 0.9); const w = WESEN[Math.floor(Math.random() * WESEN.length)]; zeichneMini(c, w); c.restore(); return; }
    c.fill(); c.stroke();
    if (stempel === 'blume') { c.beginPath(); c.fillStyle = '#ffd23f'; c.arc(0, 0, 4, 0, 7); c.fill(); c.stroke(); }
    if (stempel === 'sonne') { c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; c.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); c.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); } c.strokeStyle = farbe; c.lineWidth = 3; c.stroke(); }
    c.restore();
  }
  function binde() {
    let zug = null;
    F.cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); F.cv.setPointerCapture && F.cv.setPointerCapture(e.pointerId); merke(); const p = F.punkt(e);
      if (werkzeug === 'stempel') { stempelZeichnen(p.x, p.y); k.ton.pling(); return; }
      zug = { id: e.pointerId, x: p.x, y: p.y }; strich(p, p);
    });
    F.cv.addEventListener('pointermove', (e) => { if (!zug || zug.id !== e.pointerId) return; const p = F.punkt(e); strich(zug, p); zug.x = p.x; zug.y = p.y; });
    const ende = (e) => { if (zug && zug.id === e.pointerId) zug = null; };
    F.cv.addEventListener('pointerup', ende); F.cv.addEventListener('pointercancel', ende);
  }
  function strich(a, b) { const c = F.x; c.strokeStyle = werkzeug === 'radierer' ? '#ffffff' : farbe; c.lineWidth = werkzeug === 'radierer' ? groesse * 2.2 : groesse; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x + 0.01, b.y); c.stroke(); }
  // Leiste
  const farbBox = h('div', 'k-farben'); FARBEN.forEach((f) => { const b = knopf('k-farbe', '', 'Farbe'); b.style.background = f; b.dataset.farbe = f; if (f === farbe) b.classList.add('an'); b.addEventListener('click', () => { farbe = f; if (werkzeug === 'radierer') setWerkzeug('pinsel'); farbBox.querySelectorAll('.k-farbe').forEach((x) => x.classList.toggle('an', x === b)); k.ton.klick(); }); farbBox.appendChild(b); });
  const groBox = h('div', 'k-reihe k-groessen'); [[6, 'klein'], [12, 'mittel'], [26, 'groß']].forEach(([g, n]) => { const b = knopf('k-gr', `<i style="width:${6 + g / 1.6}px;height:${6 + g / 1.6}px"></i>`, 'Pinsel ' + n); b.dataset.groesse = g; if (g === groesse) b.classList.add('an'); b.addEventListener('click', () => { groesse = g; groBox.querySelectorAll('.k-gr').forEach((x) => x.classList.toggle('an', x === b)); k.ton.klick(); }); groBox.appendChild(b); });
  const wz = h('div', 'k-reihe k-werkzeuge');
  const bPinsel = knopf('k-wz an', 'Pinsel'); bPinsel.dataset.wz = 'pinsel'; const bRadierer = knopf('k-wz', 'Radierer'); bRadierer.dataset.wz = 'radierer';
  wz.append(bPinsel, bRadierer);
  const stBox = h('div', 'k-reihe k-stempel'); ['stern', 'herz', 'blume', 'sonne', 'wesen'].forEach((s) => { const b = knopf('k-st', { stern: '★', herz: '♥', blume: '✿', sonne: '☀', wesen: '☺' }[s], 'Stempel ' + s); b.dataset.stempel = s; b.addEventListener('click', () => { stempel = s; setWerkzeug('stempel'); stBox.querySelectorAll('.k-st').forEach((x) => x.classList.toggle('an', x === b)); }); stBox.appendChild(b); });
  function setWerkzeug(w) { werkzeug = w; wz.querySelectorAll('.k-wz').forEach((x) => x.classList.toggle('an', x.dataset.wz === w)); if (w !== 'stempel') stBox.querySelectorAll('.k-st').forEach((x) => x.classList.remove('an')); k.ton.klick(); }
  bPinsel.addEventListener('click', () => setWerkzeug('pinsel')); bRadierer.addEventListener('click', () => setWerkzeug('radierer'));
  const aktionen = h('div', 'k-reihe k-aktionen');
  const bZurueck = knopf('', '↶ Zurück'); bZurueck.dataset.a = 'zurueck'; bZurueck.addEventListener('click', () => { const d = verlauf.pop(); if (d) F.x.putImageData(d, 0, 0); k.ton.klick(); });
  const bNeu = knopf('', 'Neues Blatt'); bNeu.dataset.a = 'neu'; bNeu.addEventListener('click', () => { neu(); k.ton.klick(); });
  const bSpeichern = knopf('k-gelb', 'In die Galerie'); bSpeichern.dataset.a = 'speichern';
  bSpeichern.addEventListener('click', () => { const ok = speichereInGalerie(k.speicher, kleinesBild(F.cv), modus === 'wesen' ? 'wesen' : 'bild'); k.ton.pling(); hinweis(ok ? 'Gespeichert! Schau in die Galerie.' : 'Die Galerie ist voll.'); if (ok) k.belohnung(1, 'Bild gemalt'); });
  const bGalerie = knopf('', 'Galerie'); bGalerie.dataset.a = 'galerie'; bGalerie.addEventListener('click', () => galerie());
  const bWesen = knopf('k-pink', 'Male dein eigenes Wesen'); bWesen.dataset.a = 'wesen';
  bWesen.addEventListener('click', () => { modus = modus === 'wesen' ? 'bild' : 'wesen'; setWerkzeug('pinsel'); bWesen.textContent = modus === 'wesen' ? 'Freies Malen' : 'Male dein eigenes Wesen'; bFertigWesen.hidden = modus !== 'wesen'; neu(); hinweis(modus === 'wesen' ? 'Male ein Wesen in den Kreis. Dann tippe auf „Wesen fertig“.' : 'Freies Malen'); k.ton.klick(); });
  const bFertigWesen = knopf('k-gelb', 'Wesen fertig'); bFertigWesen.dataset.a = 'wesen-fertig'; bFertigWesen.hidden = true; bFertigWesen.addEventListener('click', () => wesenFertig());
  aktionen.append(bZurueck, bNeu, bSpeichern, bGalerie, bWesen, bFertigWesen);
  leiste.append(farbBox, groBox, wz, stBox, aktionen);
  const tipp = h('div', 'k-tipp', 'Male mit dem Finger oder der Maus.'); box.appendChild(tipp);
  let tippT = 0; function hinweis(t) { tipp.textContent = t; tipp.classList.add('neu'); clearTimeout(tippT); tippT = setTimeout(() => tipp.classList.remove('neu'), 1600); }
  function galerie() {
    const l = ladeGalerie(k.speicher); const g = h('div', 'k-galerie'); g.appendChild(h('h3', 'v7-held', 'Galerie'));
    const raster = h('div', 'k-galerie-raster'); if (!l.length) raster.appendChild(h('p', 'k-leer', 'Noch keine Bilder. Male eins und tippe „In die Galerie“.'));
    for (const it of l) { const f = h('figure', 'k-g-bild'); const img = new Image(); img.src = it.bild; img.alt = 'Gemaltes Bild'; const weg = knopf('k-klein', 'Löschen'); weg.addEventListener('click', () => { const r = ladeGalerie(k.speicher).filter((x) => x.id !== it.id); try { k.speicher.setItem(SPEICHER_GALERIE, JSON.stringify(r)); } catch (_) { /* */ } f.remove(); }); f.append(img, weg); raster.appendChild(f); }
    const zu = knopf('k-gelb', 'Weiter malen'); zu.addEventListener('click', () => g.remove()); g.append(raster, zu); box.appendChild(g);
  }
  function wesenFertig() {
    let el = 'erde', a = Math.floor(Math.random() * NAME_ANFANG.length), e = Math.floor(Math.random() * NAME_ENDE.length);
    const p = h('div', 'k-galerie k-wesen-fertig'); p.appendChild(h('h3', 'v7-held', 'Dein Wesen'));
    const vor = new Image(); vor.className = 'k-vorschau'; vor.src = kleinesBild(F.cv, 220, 0.8); vor.alt = 'Dein gemaltes Wesen'; p.appendChild(vor);
    p.appendChild(h('p', 'k-frage', 'Welches Element hat es?'));
    const elR = h('div', 'k-reihe'); for (const [id, E] of Object.entries(ELEMENTE)) { const b = knopf('k-el' + (id === el ? ' an' : ''), E.name); b.dataset.element = id; b.style.setProperty('--f', E.hell); b.addEventListener('click', () => { el = id; elR.querySelectorAll('.k-el').forEach((x) => x.classList.toggle('an', x === b)); k.ton.klick(); }); elR.appendChild(b); }
    p.appendChild(elR); p.appendChild(h('p', 'k-frage', 'Wie heißt es?'));
    const nameEl = h('div', 'k-name v7-held'); const zeig = () => { nameEl.textContent = bauName(a, e); };
    const nR = h('div', 'k-reihe'); const b1 = knopf('', 'Anfang ändern'); b1.addEventListener('click', () => { a = (a + 1) % NAME_ANFANG.length; zeig(); k.ton.klick(); }); const b2 = knopf('', 'Ende ändern'); b2.addEventListener('click', () => { e = (e + 1) % NAME_ENDE.length; zeig(); k.ton.klick(); }); nR.append(b1, b2); zeig();
    p.append(nameEl, nR);
    const fR = h('div', 'k-reihe'); const ab = knopf('', 'Weiter malen'); ab.addEventListener('click', () => p.remove());
    const ok = knopf('k-gelb', 'Ins Sammelbuch!'); ok.dataset.a = 'ins-sammelbuch';
    ok.addEventListener('click', () => { const r = k.eigenesWesen({ name: bauName(a, e), element: el, bild: kleinesBild(F.cv, 240, 0.8) }); p.remove(); if (r) { k.ton.freund(); hinweis(`${bauName(a, e)} ist jetzt im Sammelbuch!`); k.belohnung(2, 'Wesen gemalt'); modus = 'bild'; bWesen.textContent = 'Male dein eigenes Wesen'; bFertigWesen.hidden = true; neu(); } else hinweis(`Das Sammelbuch hat schon ${MAX_EIGENE} eigene Wesen.`); });
    fR.append(ab, ok); p.appendChild(fR); box.appendChild(p);
  }
  neu();
  return { aus: () => F && F.aus(), test: { get modus() { return modus; }, get F() { return F; } } };
}
// kleines Stempel-Wesen (ohne Schatten, ohne Bewegung)
function zeichneMini(c, w) { zeichneWesen(c, w, { still: true, ohneSchatten: true }); }

// ---------- Ausmalbilder ----------
const BILDER = [
  { id: 'wesen', name: 'Moosi' }, { id: 'haus', name: 'Haus mit Sonne' }, { id: 'blume', name: 'Blume und Falter' }, { id: 'fisch', name: 'Fisch im Meer' },
];
function umriss(c, id) {
  c.save(); c.fillStyle = '#fff'; c.fillRect(0, 0, 800, 600); c.strokeStyle = INK; c.lineWidth = 7; c.lineJoin = 'round'; c.lineCap = 'round';
  const L = (f) => { c.beginPath(); f(); c.stroke(); };
  c.strokeRect(6, 6, 788, 588);
  if (id === 'wesen') {
    L(() => c.ellipse(400, 360, 170, 160, 0, 0, 7)); L(() => c.ellipse(400, 420, 95, 70, 0, 0, 7));
    L(() => { c.moveTo(400, 200); c.quadraticCurveTo(480, 90, 560, 140); c.quadraticCurveTo(480, 200, 400, 200); });
    L(() => { c.moveTo(395, 200); c.quadraticCurveTo(315, 100, 240, 150); c.quadraticCurveTo(320, 205, 395, 200); });
    L(() => c.arc(340, 320, 22, 0, 7)); L(() => c.arc(460, 320, 22, 0, 7)); L(() => c.arc(400, 360, 30, 0.2 * Math.PI, 0.8 * Math.PI));
    L(() => c.ellipse(320, 525, 50, 28, 0, 0, 7)); L(() => c.ellipse(480, 525, 50, 28, 0, 0, 7));
    L(() => { c.moveTo(6, 560); c.quadraticCurveTo(200, 520, 280, 545); }); L(() => { c.moveTo(520, 545); c.quadraticCurveTo(650, 520, 794, 555); });
  } else if (id === 'haus') {
    L(() => c.rect(200, 280, 300, 250)); L(() => { c.moveTo(170, 290); c.lineTo(350, 140); c.lineTo(530, 290); c.closePath(); });
    L(() => c.rect(320, 410, 70, 120)); L(() => c.rect(230, 320, 70, 60)); L(() => c.rect(410, 320, 70, 60));
    L(() => c.arc(660, 120, 60, 0, 7)); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; L(() => { c.moveTo(660 + Math.cos(a) * 78, 120 + Math.sin(a) * 78); c.lineTo(660 + Math.cos(a) * 104, 120 + Math.sin(a) * 104); }); }
    L(() => { c.moveTo(6, 530); c.lineTo(794, 530); }); L(() => c.ellipse(640, 470, 70, 60, 0, 0, 7)); L(() => c.rect(628, 520, 24, 10));
    L(() => { c.moveTo(60, 170); c.arc(100, 160, 40, Math.PI, 0); c.arc(160, 165, 30, Math.PI * 1.2, 0.3); c.lineTo(60, 190); c.closePath(); });
  } else if (id === 'blume') {
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; L(() => c.ellipse(300 + Math.cos(a) * 75, 230 + Math.sin(a) * 75, 55, 38, a, 0, 7)); }
    L(() => c.arc(300, 230, 45, 0, 7)); L(() => { c.moveTo(300, 330); c.quadraticCurveTo(280, 450, 300, 560); });
    L(() => { c.moveTo(292, 450); c.quadraticCurveTo(200, 400, 190, 470); c.quadraticCurveTo(240, 480, 292, 455); });
    L(() => c.ellipse(590, 220, 10, 55, 0, 0, 7)); L(() => c.ellipse(530, 180, 55, 45, -0.3, 0, 7)); L(() => c.ellipse(650, 180, 55, 45, 0.3, 0, 7)); L(() => c.ellipse(540, 265, 40, 32, 0.3, 0, 7)); L(() => c.ellipse(640, 265, 40, 32, -0.3, 0, 7));
    L(() => { c.moveTo(6, 560); c.lineTo(794, 560); });
  } else if (id === 'fisch') {
    L(() => c.ellipse(380, 290, 190, 120, 0, 0, 7)); L(() => { c.moveTo(560, 290); c.lineTo(700, 190); c.lineTo(700, 390); c.closePath(); });
    L(() => c.arc(280, 260, 24, 0, 7)); L(() => { c.moveTo(360, 180); c.quadraticCurveTo(400, 110, 470, 185); });
    L(() => { c.moveTo(330, 200); c.quadraticCurveTo(300, 290, 330, 380); }); L(() => { c.moveTo(420, 190); c.quadraticCurveTo(390, 290, 420, 392); });
    L(() => c.arc(140, 160, 22, 0, 7)); L(() => c.arc(110, 90, 14, 0, 7)); L(() => c.arc(600, 90, 18, 0, 7));
    L(() => { c.moveTo(6, 500); for (let x = 6; x <= 794; x += 80) c.quadraticCurveTo(x + 40, 460, x + 80, 500); });
  }
  c.restore();
}
function ausmalen(box, k) {
  let farbe = FARBEN[4], bildId = BILDER[0].id;
  const lay = h('div', 'k-mal'); box.appendChild(lay); const leiste = h('div', 'k-leiste'); const blatt = h('div', 'k-blatt'); lay.append(leiste, blatt);
  const F = flaeche(blatt, 800, 600);
  const zeige = (id) => { bildId = id; umriss(F.x, id); wahl.querySelectorAll('.k-bildwahl').forEach((b) => b.classList.toggle('an', b.dataset.bild === id)); };
  const wahl = h('div', 'k-reihe'); for (const b of BILDER) { const x = knopf('k-bildwahl', b.name); x.dataset.bild = b.id; x.addEventListener('click', () => { zeige(b.id); k.ton.klick(); }); wahl.appendChild(x); }
  const farbBox = h('div', 'k-farben'); FARBEN.slice(2).concat(['#ffffff', '#c8c8d0']).forEach((f) => { const b = knopf('k-farbe', '', 'Farbe'); b.style.background = f; b.dataset.farbe = f; if (f === farbe) b.classList.add('an'); b.addEventListener('click', () => { farbe = f; farbBox.querySelectorAll('.k-farbe').forEach((x) => x.classList.toggle('an', x === b)); k.ton.klick(); }); farbBox.appendChild(b); });
  const akt = h('div', 'k-reihe'); const sp = knopf('k-gelb', 'In die Galerie'); sp.dataset.a = 'speichern'; let gefuellt = 0;
  sp.addEventListener('click', () => { const ok = speichereInGalerie(k.speicher, kleinesBild(F.cv), 'ausmalbild'); k.ton.pling(); tipp.textContent = ok ? 'Gespeichert! Du findest es in der Galerie der Malstation.' : 'Die Galerie ist voll.'; if (ok) k.belohnung(1, 'Bild ausgemalt'); });
  const neu = knopf('', 'Von vorn'); neu.addEventListener('click', () => { zeige(bildId); gefuellt = 0; }); akt.append(neu, sp);
  leiste.append(wahl, farbBox, akt);
  const tipp = h('div', 'k-tipp', 'Wähle eine Farbe und tippe in ein Feld.'); box.appendChild(tipp);
  F.cv.addEventListener('pointerdown', (e) => { e.preventDefault(); const p = F.punkt(e); const d = F.x.getImageData(0, 0, 800, 600); const n = fuelle(d.data, 800, 600, p.x, p.y, hexRgb(farbe), 380); if (n > 0) { F.x.putImageData(d, 0, 0); gefuellt++; k.ton.pling(); } });
  zeige(bildId);
  return { aus: F.aus, test: { F, get gefuellt() { return gefuellt; }, fuellen: (x, y) => { const d = F.x.getImageData(0, 0, 800, 600); const n = fuelle(d.data, 800, 600, x, y, hexRgb(farbe), 380); F.x.putImageData(d, 0, 0); return n; } } };
}

// ---------- Memory ----------
function memory(box, k) {
  const ids = mischeMemory(WESEN.map((w) => w.id).sort(() => Math.random() - 0.5).slice(0, 6));
  const brett = h('div', 'k-memory'); box.appendChild(brett); const info = h('div', 'k-tipp', 'Dreh zwei Karten um. Finde die Paare!'); box.appendChild(info);
  let erste = null, sperre = false, zuege = 0, paare = 0;
  const karten = ids.map((id, i) => {
    const b = knopf('k-karte', '<span class="k-rueck">?</span><canvas width="160" height="160"></canvas>', 'Karte'); b.dataset.i = i; b.dataset.id = id; brett.appendChild(b);
    requestAnimationFrame(() => wesenBild(b.querySelector('canvas'), WESEN_NACH_ID[id]));
    b.addEventListener('click', () => {
      if (sperre || b.classList.contains('auf') || b.classList.contains('weg')) return;
      b.classList.add('auf'); k.ton.klick();
      if (!erste) { erste = b; return; }
      zuege++; const a = erste; erste = null;
      if (a.dataset.id === b.dataset.id) { paare++; k.ton.treffer(); setTimeout(() => { a.classList.add('weg'); b.classList.add('weg'); }, 350); info.textContent = `${WESEN_NACH_ID[b.dataset.id].name}! Paare: ${paare} von 6`;
        if (paare === 6) { setTimeout(() => { meldung(box, `Super! Alle Paare in ${zuege} Zügen gefunden.`, [nochmal()]); k.belohnung(3, 'Memory geschafft'); }, 500); } }
      else { sperre = true; setTimeout(() => { a.classList.remove('auf'); b.classList.remove('auf'); sperre = false; }, 900); }
    });
    return b;
  });
  const nochmal = () => { const b = knopf('k-gelb', 'Nochmal spielen'); b.addEventListener('click', () => { box.innerHTML = ''; memory(box, k); }); return b; };
  return { test: { karten, get paare() { return paare; } } };
}

// ---------- Sternenfangen ----------
function sterne(box, k) {
  const blatt = h('div', 'k-blatt k-spielfeld'); box.appendChild(blatt); const F = flaeche(blatt, 900, 600);
  const info = h('div', 'k-tipp', 'Bewege den Korb mit dem Finger, der Maus oder den Pfeiltasten.'); box.appendChild(info);
  const S = { korb: 450, punkte: 0, zeit: 30, sterne: [], spawn: 0, laeuft: false, ende: false, links: false, rechts: false };
  let raf = 0, letzt = 0;
  const start = knopf('k-gelb k-gross', 'Los geht’s!'); start.dataset.a = 'start'; const startM = meldung(box, 'Fang so viele Sterne, wie du kannst!', [start]);
  start.addEventListener('click', () => { startM.remove(); S.laeuft = true; letzt = performance.now(); k.ton.pling(); });
  const ziel = (e) => { const p = F.punkt(e); S.korb = Math.max(60, Math.min(840, p.x)); };
  F.cv.addEventListener('pointerdown', (e) => { e.preventDefault(); ziel(e); }); F.cv.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) ziel(e); });
  const kd = (e) => { if (e.code === 'ArrowLeft' || e.code === 'KeyA') S.links = true; if (e.code === 'ArrowRight' || e.code === 'KeyD') S.rechts = true; };
  const ku = (e) => { if (e.code === 'ArrowLeft' || e.code === 'KeyA') S.links = false; if (e.code === 'ArrowRight' || e.code === 'KeyD') S.rechts = false; };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  function stern(c, x, y, r, rot, f) { c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r; const a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fillStyle = f; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.restore(); }
  function schritt(t) {
    const dt = Math.min(0.05, (t - letzt) / 1000 || 0); letzt = t; const c = F.x;
    if (S.laeuft) {
      S.zeit -= dt; if (S.links) S.korb = Math.max(60, S.korb - 520 * dt); if (S.rechts) S.korb = Math.min(840, S.korb + 520 * dt);
      S.spawn -= dt; if (S.spawn <= 0) { S.spawn = 0.55 + Math.random() * 0.35; S.sterne.push({ x: 50 + Math.random() * 800, y: -30, v: 150 + Math.random() * 90, rot: 0, gold: Math.random() < 0.15 }); }
      for (const s of S.sterne) { s.y += s.v * dt; s.rot += dt * 2; if (!s.weg && s.y > 500 && s.y < 560 && Math.abs(s.x - S.korb) < 80) { s.weg = true; S.punkte += s.gold ? 3 : 1; k.ton.stern(); } }
      S.sterne = S.sterne.filter((s) => !s.weg && s.y < 640);
      if (S.zeit <= 0) { S.laeuft = false; S.ende = true; S.zeit = 0; const st = k.stand(); const alt = (st.rekorde && st.rekorde.sterne) || 0; if (S.punkte > alt) st.rekorde.sterne = S.punkte; const n = Math.max(1, Math.floor(S.punkte / 6)); k.belohnung(n, 'Sterne gefangen');
        const nochmal = knopf('k-gelb', 'Nochmal'); nochmal.addEventListener('click', () => { m.remove(); Object.assign(S, { punkte: 0, zeit: 30, sterne: [], laeuft: true, ende: false }); });
        const m = meldung(box, `Du hast ${S.punkte} Sterne gefangen!${S.punkte > alt ? ' Neuer Rekord!' : ''}`, [nochmal]); k.ton.freund(); }
    }
    const g = c.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, '#1d2a6b'); g.addColorStop(1, '#5a4fa8'); c.fillStyle = g; c.fillRect(0, 0, 900, 600);
    c.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 40; i++) { c.fillRect((i * 97) % 900, (i * 53) % 420, 2, 2); }
    for (const s of S.sterne) stern(c, s.x, s.y, s.gold ? 26 : 20, s.rot, s.gold ? '#ffb03a' : '#ffe14a');
    // Korb
    c.save(); c.translate(S.korb, 540); c.lineJoin = 'round'; c.beginPath(); c.moveTo(-75, -28); c.lineTo(75, -28); c.lineTo(58, 30); c.lineTo(-58, 30); c.closePath(); c.fillStyle = '#c98a4a'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
    c.beginPath(); for (let x = -50; x <= 50; x += 25) { c.moveTo(x, -28); c.lineTo(x * 0.8, 30); } c.lineWidth = 2; c.stroke(); c.restore();
    c.font = '900 34px "Philosopher", serif'; c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 5; c.textAlign = 'left'; c.strokeText(`★ ${S.punkte}`, 24, 50); c.fillText(`★ ${S.punkte}`, 24, 50);
    c.textAlign = 'right'; c.strokeText(`${Math.ceil(S.zeit)} s`, 876, 50); c.fillText(`${Math.ceil(S.zeit)} s`, 876, 50);
    raf = requestAnimationFrame(schritt);
  }
  raf = requestAnimationFrame(schritt);
  return { aus: () => { cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); F.aus(); }, test: { S, start: () => start.click() } };
}

// ---------- Punkt zu Punkt ----------
const FORMEN = [
  { name: 'Stern', farbe: '#ffd23f', p: Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.19 : 0.42; const a = -Math.PI / 2 + (i * Math.PI) / 5; return [0.5 + Math.cos(a) * r * 0.75, 0.53 + Math.sin(a) * r]; }) },
  { name: 'Haus', farbe: '#ff8a3a', p: [[0.25, 0.85], [0.25, 0.45], [0.5, 0.15], [0.75, 0.45], [0.75, 0.85]] },
  { name: 'Fisch', farbe: '#5fb4f0', p: [[0.15, 0.5], [0.3, 0.3], [0.55, 0.25], [0.7, 0.42], [0.88, 0.28], [0.88, 0.72], [0.7, 0.58], [0.55, 0.75], [0.3, 0.7]] },
  { name: 'Herz', farbe: '#ff7ab0', p: [[0.5, 0.88], [0.25, 0.62], [0.18, 0.4], [0.27, 0.22], [0.42, 0.22], [0.5, 0.34], [0.58, 0.22], [0.73, 0.22], [0.82, 0.4], [0.75, 0.62]] },
];
function punkte(box, k) {
  let fi = 0, n = 0, fertig = false;
  const blatt = h('div', 'k-blatt'); box.appendChild(blatt); const F = flaeche(blatt, 800, 600);
  const info = h('div', 'k-tipp', 'Tippe die Zahlen der Reihe nach an: 1, 2, 3 …'); box.appendChild(info);
  const P = () => FORMEN[fi].p.map(([x, y]) => [x * 800, y * 600]);
  function zeichne() {
    const c = F.x; const p = P(); c.fillStyle = '#fff'; c.fillRect(0, 0, 800, 600); c.lineJoin = 'round'; c.lineCap = 'round';
    if (fertig) { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = FORMEN[fi].farbe; c.fill(); }
    c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); for (let i = 0; i < n; i++) { const [x, y] = p[i]; i ? c.lineTo(x, y) : c.moveTo(x, y); } if (fertig) c.closePath(); c.stroke();
    p.forEach(([x, y], i) => { const naechste = i === n && !fertig; c.beginPath(); c.arc(x, y, naechste ? 22 : 15, 0, 7); c.fillStyle = i < n ? '#7fd36a' : naechste ? '#ffe14a' : '#fff8e8'; c.fill(); c.lineWidth = 4; c.stroke();
      c.fillStyle = INK; c.font = '900 22px "Philosopher", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), x, y + 1); });
  }
  function tipp(x, y) {
    if (fertig) return false; const p = P(); const [px, py] = p[n];
    if (Math.hypot(px - x, py - y) > 48) { k.ton.daneben(); return false; }
    n++; k.ton.klick();
    if (n === p.length) { fertig = true; k.ton.freund(); info.textContent = `Toll! Das ist ein ${FORMEN[fi].name}!`; k.belohnung(1, 'Bild verbunden');
      const weiter = knopf('k-gelb', 'Nächstes Bild'); weiter.dataset.a = 'weiter'; weiter.addEventListener('click', () => { m.remove(); fi = (fi + 1) % FORMEN.length; n = 0; fertig = false; info.textContent = 'Tippe die Zahlen der Reihe nach an: 1, 2, 3 …'; zeichne(); });
      const m = meldung(box, `Ein ${FORMEN[fi].name}!`, [weiter]); }
    zeichne(); return true;
  }
  F.cv.addEventListener('pointerdown', (e) => { e.preventDefault(); const q = F.punkt(e); tipp(q.x, q.y); });
  zeichne();
  return { aus: F.aus, test: { punkte: P, tipp, get fertig() { return fertig; }, get n() { return n; } } };
}
