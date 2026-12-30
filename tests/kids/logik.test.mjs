// Universal Kids · Logik-Tests (Node, ohne Browser): Wesen, Stufen, Entwicklung, Spiel-Duell, Freundschaftskreis,
// Platzierung in beiden Welten, Füllen, Memory, Speicherstand, Namensraum ukids_, Sperr- und Fremdmarken-Suche.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as L from '../../src/kids/logik.js';
import { baueWelt, T, istFest } from '../../src/v7/welt.js';
import { namensraum, PRAEFIX } from '../../src/tech/speicher-schutz.js';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { scanText } = require('../v7/sperr-scan.cjs');
const lies = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const KIDS = ['src/kids/logik.js', 'src/kids/kids.js', 'src/kids/stationen.js', 'src/kids/zeichnen.js', 'src/kids/ton.js', 'src/kids/kids.css', 'src/kids/segeln.js', 'src/kids/segeln-logik.js', 'src/kids/familien-chat.js', 'src/kids/familien-chat-logik.js', 'src/net/galaxy-mmo-client.js', 'src/net/mmo-config.js', 'src/net/familie-protokoll.js', 'src/net/familie-raum.js'];
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; }, m }; };

test('12 eigene Wesen, je 3 pro Element, eindeutige deutsche Namen, je eine große Form', () => {
  assert.equal(L.WESEN.length, 12);
  for (const el of Object.keys(L.ELEMENTE)) assert.equal(L.WESEN.filter((w) => w.element === el).length, 3, el);
  const namen = L.WESEN.flatMap((w) => [w.name, w.gross]); assert.equal(new Set(namen).size, 24);
  assert.equal(new Set(L.WESEN.map((w) => w.id)).size, 12);
  for (const n of namen) assert.equal(scanText(n).length, 0, 'Sperrname: ' + n);
  assert.deepEqual(Object.values(L.ELEMENTE).map((e) => e.name), ['Erde', 'Wasser', 'Feuer', 'Luft']);
});

test('keine Fremdmarken-Begriffe und keine gesperrten Namen im Kids-Code', () => {
  const j = (...p) => p.join('');
  const fremd = new RegExp([j('po', 'kemon'), j('po', 'kémon'), j('poke', 'ball'), j('pika', 'chu'), j('Odys', 'sey'), j('Ava', 'tarin')].join('|'), 'i');
  for (const f of KIDS) { const t = lies(f); assert.ok(!fremd.test(t), f); assert.deepEqual(scanText(t), [], f); }
  for (const f of KIDS) { const t = lies(f); for (const n of [j('Jo', 'rin'), j('Tes', 'sa'), j('Be', 'ro'), j('Mi', 'rel'), j('Fa', 'ye'), j('Rag', 'nar'), j('Ste', 'lla'), j('Salz', 'lerche')]) assert.ok(!new RegExp(`(^|[^\\p{L}])${n}($|[^\\p{L}])`, 'u').test(t), f + ': ' + n); }
});

test('kinderfreundlich: keine Kampf- oder Verletzungswörter in der Oberfläche', () => {
  for (const f of ['src/kids/kids.js', 'src/kids/stationen.js', 'src/kids/logik.js']) {
    const t = lies(f).split('\n').filter((z) => !/^\s*\/\//.test(z)).join('\n');
    assert.ok(!/besiegt|ohnmächtig|K\.O\.|Schaden|Angriff|Attacke|kämpf|Kampf|verletz|\btot\b|sterben|Blut/i.test(t), f);
  }
  assert.match(lies('src/kids/kids.js'), /ist müde und ruht sich aus/);
});

test('Stufen: Erfahrung, Stufe hoch, Entwicklung ab Stufe ' + L.ENTWICKLUNG, () => {
  const f = { id: 'moosi', stufe: 1, xp: 0, gross: false };
  let r = L.gibXp(f, 39); assert.equal(f.stufe, 1); assert.equal(r.stufeHoch, 0);
  r = L.gibXp(f, 1); assert.equal(f.stufe, 2); assert.equal(r.stufeHoch, 1);
  r = L.gibXp(f, 80 + 120); assert.equal(f.stufe, 4); assert.equal(r.entwickelt, true); assert.equal(f.gross, true);
  assert.equal(L.anzeigeName(f), 'Moosbär');
  L.gibXp(f, 100000); assert.equal(f.stufe, L.MAX_STUFE);
});

test('Spiel-Duell: endet immer, wer keine Puste hat, ist müde; Element-Vorteil im Kreis', () => {
  for (const el of Object.keys(L.VORTEIL)) assert.notEqual(L.VORTEIL[el], el);
  assert.equal(new Set(Object.values(L.VORTEIL)).size, 4);
  for (let s = 1; s < 60; s++) {
    const z = L.rng(s); const d = L.neuesDuell({ name: 'A', element: 'wasser', stufe: 1 + (s % 5) }, { name: 'B', element: 'feuer', stufe: 1 + (s % 3) });
    let n = 0; while (!d.ende && n++ < 200) { if (d.zug === 'a') L.duellZug(d, 'a', z() < 0.7 ? 'element' : 'kitzeln'); else L.duellZug(d, 'b', L.gegnerTrick(d, z)); }
    assert.ok(d.ende, 'Duell endet'); assert.equal(d[d.ende.muede].puste, 0); assert.ok(d[d.ende.gewinner].puste > 0);
  }
  const d = L.neuesDuell({ element: 'wasser', stufe: 1 }, { element: 'feuer', stufe: 1 });
  assert.equal(L.duellZug(d, 'b', 'element'), null, 'nicht am Zug');
  const e = L.duellZug(d, 'a', 'element'); assert.equal(e.extra, true); assert.equal(d.b.puste, d.b.max - 3);
});

test('Freundschaftskreis: Treffer im Band, 3 aus 5', () => {
  assert.ok(L.kreisTreffer(0.45)); assert.ok(!L.kreisTreffer(0.9)); assert.ok(!L.kreisTreffer(0.1));
  assert.ok(L.kreisTreffer(0.35, -2), 'nach Spiel-Duell breiteres Band');
  assert.deepEqual(L.kreisErgebnis(3, 3), { fertig: true, freund: true });
  assert.deepEqual(L.kreisErgebnis(1, 3), { fertig: false, freund: false });
  assert.deepEqual(L.kreisErgebnis(0, 3), { fertig: true, freund: false });
});

for (const id of ['moderne', 'antike']) {
  test(`Welt ${id}: 5 Stationen und Wesen-Plätze auf freien Kacheln`, () => {
    const w = baueWelt(id);
    const st = L.platziere(w, T, { anzahl: L.STATIONEN.length, um: w.start, rMin: 2.5, rMax: 9, abstand: 3.2, meide: [w.start, w.anleger, ...w.npc], seed: id === 'antike' ? 77 : 33 });
    assert.equal(st.length, 5);
    const meide = [w.start, w.anleger, ...w.npc, ...Object.values(w.figurOrte), ...w.monsterOrte, ...st];
    const nah = L.platziere(w, T, { anzahl: 2, um: w.start, rMin: 3.5, rMax: 8, abstand: 3, meide, seed: 36 });
    const orte = w.orte.filter((o) => Math.hypot(o.x - w.start.x, o.y - w.start.y) > 4 * T);
    const pl = [...nah, ...L.platziere(w, T, { anzahl: 12, um: orte, rMin: 1.5, rMax: 6, abstand: 3.5, meide: [...meide, ...nah], seed: 38 })];
    assert.equal(nah.length, 2, 'zwei Wesen nah am Start'); assert.equal(pl.length, 14, 'Wesen-Plätze: ' + pl.length);
    for (const p of [...st, ...pl]) { assert.ok(!istFest(w, p.x, p.y - 4), 'frei'); for (const q of [...st, ...pl]) if (q !== p) assert.ok(Math.hypot(q.x - p.x, q.y - p.y) >= 3 * T); }
    for (const s of st) assert.ok(Math.hypot(s.x - w.start.x, s.y - w.start.y) < 10 * T, 'Station nah am Start');
  });
}

test('Ausmalbild füllen: nur die Fläche innerhalb der Linie', () => {
  const W = 40, H = 30; const d = new Uint8ClampedArray(W * H * 4).fill(255);
  for (let y = 5; y <= 20; y++) for (let x = 5; x <= 25; x++) if (y === 5 || y === 20 || x === 5 || x === 25) { const i = (y * W + x) * 4; d[i] = d[i + 1] = d[i + 2] = 0; }
  const n = L.fuelle(d, W, H, 10, 10, [255, 0, 0]); assert.equal(n, 19 * 14);
  const innen = (10 * W + 10) * 4, aussen = (2 * W + 2) * 4; assert.deepEqual([...d.slice(innen, innen + 3)], [255, 0, 0]); assert.deepEqual([...d.slice(aussen, aussen + 3)], [255, 255, 255]);
  assert.equal(L.fuelle(d, W, H, 5, 5, [0, 255, 0]), 0, 'Linie wird nicht gefüllt');
  assert.equal(L.fuelle(d, W, H, 10, 10, [255, 0, 0]), 0, 'gleiche Farbe: nichts');
});

test('Memory: 6 Paare, jede Karte genau zweimal', () => {
  const l = L.mischeMemory(['a', 'b', 'c', 'd', 'e', 'f'], L.rng(4)); assert.equal(l.length, 12);
  for (const k of ['a', 'b', 'c', 'd', 'e', 'f']) assert.equal(l.filter((x) => x === k).length, 2);
});

test('Speicherstand: robust, neuer Freund läuft mit, nur bekannte Wesen', () => {
  const sp = mem(); sp.setItem(L.SPEICHER_SAMMLUNG, '{kaputt'); let s = L.ladeStand(sp); assert.deepEqual(s, L.leererStand());
  L.neuerFreund(s, 'funki'); assert.equal(s.begleiter, 'funki'); assert.equal(L.neuerFreund(s, 'gibtsnicht'), null);
  L.speichereStand(sp, s); s = L.ladeStand(sp); assert.equal(s.freunde.funki.stufe, 1); assert.equal(L.anzahlFreunde(s), 1);
  sp.setItem(L.SPEICHER_SAMMLUNG, JSON.stringify({ freunde: { fremd: { id: 'fremd' } }, begleiter: 'fremd', eigene: 'x' })); s = L.ladeStand(sp);
  assert.deepEqual(s.freunde, {}); assert.equal(s.begleiter, null); assert.deepEqual(s.eigene, []);
  assert.equal(L.bauName(0, 0), 'Kringelchen');
});

test('Speicher-Namensraum ukids_: kollidiert nie mit Universal auf demselben Origin', () => {
  assert.equal(PRAEFIX, 'ukids_');
  const basis = mem(); basis.setItem('universal-welt-1', 'antike'); basis.setItem('universal-save-1', '{"universal":1}');
  const ns = namensraum(basis);
  assert.equal(ns.getItem('universal-welt-1'), null, 'liest keine Universal-Spielstände');
  ns.setItem('universal-welt-1', 'erde'); assert.equal(basis.getItem('universal-welt-1'), 'antike', 'überschreibt Universal nicht');
  assert.equal(basis.getItem('ukids_universal-welt-1'), 'erde'); assert.equal(ns.length, 1); assert.equal(ns.key(0), 'universal-welt-1');
  ns.clear(); assert.equal(basis.getItem('universal-save-1'), '{"universal":1}', 'clear räumt nur eigene Schlüssel'); assert.equal(ns.length, 0);
});

test('Paket: Service Worker universal-kids-*, Login aus, Kids im Bündel, Titel', () => {
  const sw = lies('sw.js'); assert.match(sw, /const PREFIX = 'universal-kids-';/); assert.match(sw, /const CACHE = 'universal-kids-\d+';/);
  const sb = JSON.parse(lies('src/save/supabase.json')); assert.equal(sb.enabled, false); assert.match(sb.url, /PLATZHALTER/); assert.match(sb.anonKey, /PLATZHALTER/);
  const js = lies('main.js'); for (const t of ['Sammelbuch', 'Freundschaftskreis', 'Spiel-Duell', 'Malstation', 'Ausmalbilder', 'Male dein eigenes Wesen', 'ukids_']) assert.ok(js.includes(t), t);
  assert.ok(!/https?:\/\/(?!rob088\.github\.io\/universal-kids\/)/.test(js.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, '')), 'keine fremden Adressen');
  const h = lies('index.html'); assert.match(h, /<title>Universal Kids<\/title>/); assert.match(h, /noindex, nofollow/);
  assert.match(lies('src/kids/stationen.js'), /Male dein eigenes Wesen/);
  assert.ok(!/<input|<textarea|contenteditable/i.test(lies('src/kids/kids.js') + lies('src/kids/stationen.js')), 'kein Freitext in den Kids-Teilen');
});
