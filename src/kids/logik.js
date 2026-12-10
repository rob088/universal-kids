// Universal Kids · Spiel-Logik ohne Browser (in Node testbar): Wesen, Freundschaft, Stufen, Entwicklung, Spiel-Duelle,
// Speicherstand, Platzierung in den Welten, Füllen für Ausmalbilder. Alle Wesen sind eigene Erfindungen (im Code gezeichnet).
// Kinderfreundlich: keine Verletzungen, niemand fällt um. Im Spiel-Duell wird ein Wesen nur „müde“ und ruht sich aus.

export const ELEMENTE = {
  erde: { name: 'Erde', farbe: '#9a6b3f', hell: '#e0b070' },
  wasser: { name: 'Wasser', farbe: '#2f86c8', hell: '#9fd8ff' },
  feuer: { name: 'Feuer', farbe: '#e8642e', hell: '#ffb03a' },
  luft: { name: 'Luft', farbe: '#5fb7b0', hell: '#e8fbfb' },
};
// Spiel-Duell: welches Element ein anderes besonders gut zum Lachen bringt (Kreis, keiner ist immer stärker)
export const VORTEIL = { wasser: 'feuer', feuer: 'luft', luft: 'erde', erde: 'wasser' };

// 12 eigene Wesen, je 3 pro Element. form: Körperform, deko: Schmuck oben, farbe/bauch: Farben. Ab Stufe ENTWICKLUNG wird aus jedem Wesen seine große Form.
export const WESEN = [
  { id: 'moosi', name: 'Moosi', element: 'erde', form: 'rund', deko: 'blatt', farbe: '#7fbf4d', bauch: '#d9f2b0', gross: 'Moosbär', text: 'Kuschelt gern im weichen Moos.' },
  { id: 'kiesel', name: 'Kiesel', element: 'erde', form: 'stein', deko: 'horn', farbe: '#a89c8c', bauch: '#e6dccb', gross: 'Kieselkönig', text: 'Rollt fröhlich den Hügel hinunter.' },
  { id: 'wurzelwicht', name: 'Wurzelwicht', element: 'erde', form: 'birne', deko: 'spross', farbe: '#b07a4a', bauch: '#f0d3a8', gross: 'Wurzelriese', text: 'Kennt jeden Weg unter der Erde.' },
  { id: 'troepfli', name: 'Tröpfli', element: 'wasser', form: 'tropfen', deko: 'keine', farbe: '#5fb4f0', bauch: '#d6f0ff', gross: 'Wellenwal', text: 'Hüpft von Pfütze zu Pfütze.' },
  { id: 'blubbi', name: 'Blubbi', element: 'wasser', form: 'fisch', deko: 'flosse', farbe: '#3fa0c8', bauch: '#c8f0f0', gross: 'Blubberflosse', text: 'Macht die schönsten Blubberblasen.' },
  { id: 'muschelchen', name: 'Muschelchen', element: 'wasser', form: 'rund', deko: 'muschel', farbe: '#f29bb8', bauch: '#ffe3ec', gross: 'Perlenmuschel', text: 'Hütet eine kleine glänzende Perle.' },
  { id: 'funki', name: 'Funki', element: 'feuer', form: 'flamme', deko: 'keine', farbe: '#ff9a3a', bauch: '#fff0a0', gross: 'Flammfuchs', text: 'Leuchtet warm wie eine Kerze.' },
  { id: 'glutschnecke', name: 'Glutschnecke', element: 'feuer', form: 'schnecke', deko: 'fuehler', farbe: '#e8642e', bauch: '#ffd08a', gross: 'Lavaschnecke', text: 'Langsam, aber immer schön warm.' },
  { id: 'kerzli', name: 'Kerzli', element: 'feuer', form: 'birne', deko: 'flamme', farbe: '#ffd23f', bauch: '#fff6cf', gross: 'Laternchen', text: 'Zeigt dir im Dunkeln den Weg.' },
  { id: 'flaumi', name: 'Flaumi', element: 'luft', form: 'rund', deko: 'feder', farbe: '#f2f2ff', bauch: '#ffffff', gross: 'Federwolke', text: 'So leicht, dass es fast fliegt.' },
  { id: 'wirbelchen', name: 'Wirbelchen', element: 'luft', form: 'wirbel', deko: 'keine', farbe: '#9fe0d8', bauch: '#e8fbfb', gross: 'Wirbelwind', text: 'Dreht sich, bis alle lachen.' },
  { id: 'wolki', name: 'Wolki', element: 'luft', form: 'wolke', deko: 'keine', farbe: '#d8e6f5', bauch: '#ffffff', gross: 'Regenbogenwolki', text: 'Schenkt dir einen kleinen Regenbogen.' },
];
export const WESEN_NACH_ID = Object.fromEntries(WESEN.map((w) => [w.id, w]));
export const ENTWICKLUNG = 4; // ab dieser Stufe große Form
export const MAX_STUFE = 9;
export const RUHEZEIT = 20; // Sekunden, die ein müdes Wesen ausruht

export const STATIONEN = [
  { id: 'malen', name: 'Malstation', zeile: 'Malen, Stempeln und dein eigenes Wesen', farbe: '#ff7ab0' },
  { id: 'ausmalen', name: 'Ausmalbilder', zeile: 'Tippe in ein Feld und es wird bunt', farbe: '#7fd36a' },
  { id: 'memory', name: 'Wesen-Memory', zeile: 'Finde die Paare', farbe: '#7ab8ff' },
  { id: 'sterne', name: 'Sternenfangen', zeile: 'Fang die Sterne mit dem Korb', farbe: '#ffd23f' },
  { id: 'punkte', name: 'Punkt zu Punkt', zeile: 'Verbinde die Zahlen', farbe: '#c79bff' },
];

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- Stufen und Entwicklung ----------
export const xpFuerStufe = (s) => 40 * s; // XP von Stufe s zu s+1
export function gibXp(freund, menge) {
  const r = { stufeHoch: 0, entwickelt: false };
  if (!freund || menge <= 0) return r;
  freund.xp = (freund.xp || 0) + menge;
  while (freund.stufe < MAX_STUFE && freund.xp >= xpFuerStufe(freund.stufe)) {
    freund.xp -= xpFuerStufe(freund.stufe); freund.stufe++; r.stufeHoch++;
    if (freund.stufe === ENTWICKLUNG) { freund.gross = true; r.entwickelt = true; }
  }
  if (freund.stufe >= MAX_STUFE) freund.xp = Math.min(freund.xp, xpFuerStufe(MAX_STUFE));
  return r;
}
export const anzeigeName = (f) => { const w = WESEN_NACH_ID[f.id]; return w ? (f.gross ? w.gross : w.name) : (f.name || 'Wesen'); };

// ---------- Speicherstand ----------
export const SPEICHER_SAMMLUNG = 'kids-sammlung-1';
export const SPEICHER_GALERIE = 'kids-galerie-1';
export const SPEICHER_TON = 'kids-ton-1';
export const MAX_GALERIE = 12, MAX_EIGENE = 12;
export function leererStand() { return { v: 1, gesehen: {}, freunde: {}, begleiter: null, eigene: [], sterne: 0, rekorde: {} }; }
export function ladeStand(speicher) {
  let s = null; try { s = JSON.parse((speicher && speicher.getItem(SPEICHER_SAMMLUNG)) || 'null'); } catch (_) { s = null; }
  const l = leererStand(); if (!s || typeof s !== 'object') return l;
  for (const k of Object.keys(l)) if (s[k] != null && typeof s[k] === typeof l[k]) l[k] = s[k];
  if (!Array.isArray(l.eigene)) l.eigene = [];
  for (const id of Object.keys(l.freunde)) if (!WESEN_NACH_ID[id]) delete l.freunde[id];
  if (l.begleiter && !l.freunde[l.begleiter]) l.begleiter = null;
  return l;
}
export function speichereStand(speicher, s) { try { speicher && speicher.setItem(SPEICHER_SAMMLUNG, JSON.stringify(s)); return true; } catch (_) { return false; } }
export function neuerFreund(stand, id) {
  if (!WESEN_NACH_ID[id]) return null;
  stand.gesehen[id] = true;
  if (!stand.freunde[id]) stand.freunde[id] = { id, stufe: 1, xp: 0, gross: false, seit: Date.now() };
  if (!stand.begleiter) stand.begleiter = id;
  return stand.freunde[id];
}
export const anzahlFreunde = (stand) => Object.keys(stand.freunde).length;

// ---------- Freundschaftskreis (Zeit-Spiel) ----------
// Ein Ring schrumpft auf das Herz zu. Tippen, wenn der Ring im hellen Band ist. 3 Treffer aus 5 Versuchen: Freundschaft!
export const KREIS = { versuche: 5, noetig: 3, dauer: 1.6, band: [0.36, 0.56] };
export function kreisTreffer(anteil, schwer = 0) { const [a, b] = KREIS.band; const m = schwer * 0.03; return anteil >= a + m && anteil <= b - m; }
export function kreisErgebnis(treffer, versuche) { return { fertig: treffer >= KREIS.noetig || versuche - treffer > KREIS.versuche - KREIS.noetig, freund: treffer >= KREIS.noetig }; }

// ---------- Spiel-Duell (freundlich, rundenbasiert) ----------
// Jedes Wesen hat Puste. Tricks kosten dem anderen Puste. Bei 0 Puste ist es müde und ruht sich aus. Niemand wird verletzt.
export const TRICKS = {
  element: { name: 'Element-Trick', staerke: 2 },
  kitzeln: { name: 'Kitzeln', staerke: 1 },
  tanzen: { name: 'Fröhlicher Tanz', heilt: 1 },
};
export const pusteVon = (stufe) => 4 + Math.floor(stufe / 2);
export function neuesDuell(a, b) { return { a: { ...a, puste: pusteVon(a.stufe), max: pusteVon(a.stufe) }, b: { ...b, puste: pusteVon(b.stufe), max: pusteVon(b.stufe) }, zug: 'a', runde: 0, ende: null, log: [] }; }
export function trickWirkung(trick, von, an) {
  const t = TRICKS[trick]; if (!t) return { puste: 0, extra: false };
  if (t.heilt) return { heilt: t.heilt };
  let p = t.staerke; let extra = false;
  if (trick === 'element' && VORTEIL[von.element] === an.element) { p += 1; extra = true; }
  return { puste: p, extra };
}
export function duellZug(d, wer, trick) {
  if (d.ende || d.zug !== wer) return null;
  const von = d[wer], an = d[wer === 'a' ? 'b' : 'a'];
  const w = trickWirkung(trick, von, an); const e = { wer, trick, ...w };
  if (w.heilt) von.puste = Math.min(von.max, von.puste + w.heilt);
  else an.puste = Math.max(0, an.puste - w.puste);
  d.log.push(e); d.runde++;
  if (an.puste === 0) d.ende = { gewinner: wer, muede: wer === 'a' ? 'b' : 'a' };
  d.zug = wer === 'a' ? 'b' : 'a';
  return e;
}
/** Zug des anderen Wesens: meist Element-Trick, manchmal Kitzeln oder Tanzen (wenn wenig Puste). */
export function gegnerTrick(d, zufall = Math.random) {
  const b = d.b; if (b.puste <= 2 && zufall() < 0.4) return 'tanzen';
  return zufall() < 0.6 ? 'element' : 'kitzeln';
}
export const duellXp = (gewonnen) => (gewonnen ? 30 : 15); // auch wer müde wird, lernt dazu

// ---------- Platzierung in der Welt ----------
// Freie Kachel: nicht fest (Wasser, Klippe, Haus, Baum), ringsum frei, weg von Gesprächspartnern und Figuren.
export function platziere(w, T, { anzahl, um, rMin = 2, rMax = 9, abstand = 3, meide = [], seed = 1 }) {
  const r = rng(seed); const out = [];
  const fest = (tx, ty) => tx < 1 || ty < 1 || tx >= w.w - 1 || ty >= w.h - 1 || w.fest[ty][tx] > 0;
  const frei = (tx, ty) => { for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (fest(tx + x, ty + y)) return false; return true; };
  const zentren = Array.isArray(um) ? um : [um];
  for (let i = 0; i < anzahl * 400 && out.length < anzahl; i++) {
    const z = zentren[(out.length + i) % zentren.length]; // nächstes Zentrum, auch wenn eins keinen Platz hat
    const a = r() * Math.PI * 2, d = rMin + r() * (rMax - rMin);
    const tx = Math.floor(z.x / T + Math.cos(a) * d), ty = Math.floor(z.y / T + Math.sin(a) * d);
    if (!frei(tx, ty)) continue;
    const p = { x: (tx + 0.5) * T, y: (ty + 0.8) * T };
    if ([...out, ...meide].some((q) => Math.hypot(q.x - p.x, q.y - p.y) < abstand * T)) continue;
    out.push(p);
  }
  return out;
}

// ---------- Füllen (Ausmalbilder) ----------
// Füllt die zusammenhängende helle Fläche ab (x,y) mit Farbe [r,g,b]. Dunkle Linien (Summe < grenze) begrenzen die Fläche.
export function fuelle(daten, breite, hoehe, x, y, farbe, grenze = 300) {
  x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= breite || y >= hoehe) return 0;
  const idx = (px, py) => (py * breite + px) * 4;
  const linie = (i) => daten[i] + daten[i + 1] + daten[i + 2] < grenze;
  const i0 = idx(x, y); if (linie(i0)) return 0;
  const [r0, g0, b0] = [daten[i0], daten[i0 + 1], daten[i0 + 2]];
  if (Math.abs(r0 - farbe[0]) + Math.abs(g0 - farbe[1]) + Math.abs(b0 - farbe[2]) < 6) return 0;
  const gleich = (i) => !linie(i) && Math.abs(daten[i] - r0) + Math.abs(daten[i + 1] - g0) + Math.abs(daten[i + 2] - b0) < 90;
  const besucht = new Uint8Array(breite * hoehe); const stapel = [x, y]; let n = 0;
  while (stapel.length) {
    const py = stapel.pop(); let px = stapel.pop();
    while (px > 0 && !besucht[py * breite + px - 1] && gleich(idx(px - 1, py))) px--;
    let oben = false, unten = false;
    for (; px < breite; px++) {
      const k = py * breite + px; const i = k * 4;
      if (besucht[k] || !gleich(i)) break;
      besucht[k] = 1; daten[i] = farbe[0]; daten[i + 1] = farbe[1]; daten[i + 2] = farbe[2]; daten[i + 3] = 255; n++;
      if (py > 0) { const j = idx(px, py - 1); const o = !besucht[k - breite] && gleich(j); if (o && !oben) stapel.push(px, py - 1); oben = o; }
      if (py < hoehe - 1) { const j = idx(px, py + 1); const u = !besucht[k + breite] && gleich(j); if (u && !unten) stapel.push(px, py + 1); unten = u; }
    }
  }
  return n;
}

// ---------- Memory ----------
export function mischeMemory(paare, zufall = Math.random) {
  const l = [...paare, ...paare].map((id, i) => ({ id, k: i }));
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l.map((x) => x.id);
}

// ---------- Namen für selbst gemalte Wesen (Bausteine statt Freitext) ----------
export const NAME_ANFANG = ['Kringel', 'Pünktchen', 'Schnuffel', 'Wackel', 'Glitzer', 'Hoppel', 'Kuschel', 'Zottel', 'Blinke', 'Schimmer', 'Purzel', 'Tupfi'];
export const NAME_ENDE = ['chen', 'li', 'maus', 'bär', 'fee', 'stern', 'flügel', 'nase'];
export const bauName = (a, e) => (NAME_ANFANG[a % NAME_ANFANG.length] || 'Wesen') + (NAME_ENDE[e % NAME_ENDE.length] || '');
