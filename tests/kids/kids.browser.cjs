#!/usr/bin/env node
// Universal Kids · Browser-Test (lokal oder gegen die Live-Seite, nicht Teil der CI).
// Desktop 1280×720 (lite=0, Maus/Tastatur) und iPhone 390×844 (?lite=1, DPR 3, Touch).
// Prüft: keine Seitenfehler, keine fremden Anfragen, Startbild, Welt, Bildrate, Wesen-Begegnung, Freundschaftskreis (auch per Tippen),
// Sammelbuch, Wesen läuft mit, Spiel-Duell (müde statt verletzt), alle 5 Stationen (Malen inkl. Galerie und eigenem Wesen,
// Ausmalen mit Füllen, Memory, Sternenfangen, Punkt zu Punkt), Touch-Joystick, alle localStorage-Schlüssel mit ukids_.
// Aufruf: URL=http://127.0.0.1:8991/ SHOTS=./shots CHROME=/usr/bin/google-chrome [SUFFIX=-live] node tests/kids/kids.browser.cjs
'use strict';
let chromium; try { ({ chromium } = require('playwright-core')); } catch { ({ chromium } = require(require('path').join(__dirname, '..', 'playwright', 'node_modules', 'playwright-core'))); }
const fs = require('fs'), path = require('path');
const URL0 = (process.env.URL || 'http://127.0.0.1:8991/').replace(/index\.html$/, '');
const HOST = new URL(URL0).hostname; const SUF = process.env.SUFFIX || '';
const SHOTS = path.resolve(process.env.SHOTS || './shots'); fs.mkdirSync(SHOTS, { recursive: true });
const fehler = []; const ergebnis = {};
const pruef = (name, ok, info = '') => { if (!ok) fehler.push(name + (info ? ' · ' + info : '')); console.log(`  ${ok ? '✔' : '✘'} ${name}${info ? ' · ' + info : ''}`); };

async function lauf(browser, geraet) {
  const mobil = geraet === 'iphone';
  const ctx = await browser.newContext(mobil ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); global.__seite = p; const seitenFehler = [], extern = [];
  p.on('pageerror', (e) => seitenFehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') seitenFehler.push(m.text()); });
  await p.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.protocol.startsWith('http') && u.hostname !== HOST) { extern.push(u.href); return r.abort(); } return r.continue(); });
  const cdp = await ctx.newCDPSession(p);
  const shot = async (n) => { const f = path.join(SHOTS, `${geraet}-${n}${SUF}.png`); await p.screenshot({ path: f }); return f; };
  const tippe = async (sel) => { const l = p.locator(sel).first(); await l.waitFor({ state: 'visible' }); await l.scrollIntoViewIfNeeded(); if (mobil) { const b = await l.boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); } else await l.click(); await p.waitForTimeout(120); };
  const wisch = async (pts) => { // Ziehen: Touch (CDP) auf dem Handy, Maus am Desktop
    if (mobil) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts[0][0], y: pts[0][1] }] }); for (const [x, y] of pts.slice(1)) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }); await p.waitForTimeout(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(450); }
    else { await p.mouse.move(pts[0][0], pts[0][1]); await p.mouse.down(); for (const [x, y] of pts.slice(1)) { await p.mouse.move(x, y); await p.waitForTimeout(8); } await p.mouse.up(); }
  };
  const Z = () => p.evaluate(() => __kids.zustand());
  console.log(`\n== ${geraet}${mobil ? ' (?lite=1, Touch)' : ' (lite=0)'}`);
  await p.goto(URL0 + (mobil ? '?test&lite=1' : '?test&lite=0')); await p.waitForFunction(() => window.__kids && window.__v7); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  pruef(`${geraet}: Titel Universal Kids`, (await p.title()) === 'Universal Kids');
  pruef(`${geraet}: noindex`, (await p.locator('meta[name="robots"]').getAttribute('content')) === 'noindex, nofollow');
  pruef(`${geraet}: Schrift Philosopher`, await p.evaluate(() => document.fonts.check('700 16px Philosopher')));
  await shot('1-start');
  await tippe('.v7-welt[data-welt="moderne"]'); await p.waitForTimeout(300); await tippe('.v7-karte[data-figur="maya"]'); await tippe('[data-a="los"]'); await p.waitForTimeout(900);
  let z = await Z(); pruef(`${geraet}: Welt mit 5 Stationen und Wesen`, z.stationen.length === 5 && z.wild.length >= 12, `${z.stationen.length} Stationen, ${z.wild.length} Wesen`);
  pruef(`${geraet}: Sammelbuch-Knopf sichtbar`, await p.locator('.k-buch').isVisible());
  // Bildrate
  await p.waitForTimeout(2500); const v = await p.evaluate(() => __v7.zustand()); ergebnis[geraet] = { fps: v.fps, mittelMs: +v.messung.mittelMs.toFixed(2), p95Ms: +v.messung.p95Ms.toFixed(2), canvas: await p.evaluate(() => { const c = document.getElementById('game'); return `${c.width}x${c.height}`; }) };
  pruef(`${geraet}: Bildrate ≥ 30 fps`, v.fps >= 30, `${v.fps} fps, Zeichnen Ø ${v.messung.mittelMs.toFixed(2)} ms, p95 ${v.messung.p95Ms.toFixed(2)} ms, Canvas ${ergebnis[geraet].canvas}`);
  // Laufen: Joystick per Touch / Tasten am Desktop
  const x0 = (await p.evaluate(() => __v7.zustand())).x;
  if (mobil) { const pts = [[90, 600]]; for (let i = 1; i <= 40; i++) pts.push([90 + Math.min(60, i * 4), 600]); await wisch(pts); }
  else { await p.keyboard.down('KeyD'); await p.waitForTimeout(700); await p.keyboard.up('KeyD'); }
  const x1 = (await p.evaluate(() => __v7.zustand())).x; pruef(`${geraet}: Laufen (${mobil ? 'Touch-Joystick' : 'Tastatur'})`, x1 > x0 + 0.3, `${x0.toFixed(1)} → ${x1.toFixed(1)}`);
  // Begegnung + Freundschaftskreis
  const id0 = await p.evaluate(() => __kids.zuWesen(0)); await p.waitForTimeout(400);
  z = await Z(); pruef(`${geraet}: Aktions-Knopf bei Wesen`, !!z.aktion && /^Hallo, /.test(z.aktion), z.aktion);
  await tippe('.k-aktion'); await p.waitForTimeout(500); z = await Z(); pruef(`${geraet}: Begegnung offen`, z.offen === 'begegnung');
  await shot('2-begegnung');
  await tippe('[data-a="kreis"]'); await p.waitForTimeout(300);
  await tippe('[data-a="jetzt"]'); await p.waitForTimeout(450); z = await Z(); pruef(`${geraet}: Freundschaftskreis reagiert auf ${mobil ? 'Tippen' : 'Klick'}`, z.kreis && z.kreis.versuche === 1);
  for (let i = 0; i < 4 && !(await Z()).freunde[id0]; i++) { await p.evaluate(() => __kids.kreisTippen(0.46)); await p.waitForTimeout(450); }
  await p.waitForTimeout(700); z = await Z(); pruef(`${geraet}: neuer Freund ${id0}`, !!z.freunde[id0] && z.begleiter != null);
  await shot('2b-freund');
  await tippe('[data-a="ok"]'); await p.waitForTimeout(800); z = await Z(); pruef(`${geraet}: Wesen läuft mit`, !!z.mit, JSON.stringify(z.mit));
  // Sammelbuch
  await tippe('.k-buch'); await p.waitForTimeout(500); z = await Z(); pruef(`${geraet}: Sammelbuch offen`, z.offen === 'sammelbuch' && (await p.locator('.k-karte-buch').count()) >= 12);
  pruef(`${geraet}: Sammelbuch zeigt Freund`, (await p.locator(`.k-karte-buch.freund[data-wesen="${id0}"]`).count()) === 1);
  await shot('3-sammelbuch');
  await tippe('[data-a="zu"]'); await p.waitForTimeout(300);
  // Spiel-Duell
  await p.evaluate(() => __kids.zuWesen(1)); await p.waitForTimeout(400); await tippe('.k-aktion'); await p.waitForTimeout(300); await tippe('[data-a="duell"]'); await p.waitForTimeout(300);
  await tippe('.k-wahl-karte'); await p.waitForTimeout(400);
  for (let i = 0; i < 30; i++) { z = await Z(); if (!z.duell || z.duell.ende) break; if (z.duell.zug === 'a') await tippe('[data-trick="element"]'); await p.waitForTimeout(1100); }
  z = await Z(); await p.waitForTimeout(1000); const txt = await p.locator('.k-duell-text').textContent();
  pruef(`${geraet}: Spiel-Duell endet, jemand ist müde`, !!(z.duell && z.duell.ende) && /müde und ruht sich aus/.test(txt), txt.slice(0, 90));
  await shot('3b-duell');
  await tippe('[data-a="weiter"]'); await p.waitForTimeout(300); if ((await Z()).offen) await p.evaluate(() => __kids.schliesse());
  // Malstation über die Welt öffnen
  await p.evaluate(() => __kids.zuStation('malen')); await p.waitForTimeout(400); z = await Z(); pruef(`${geraet}: Aktions-Knopf bei Station`, z.aktion === 'Spielen: Malstation', z.aktion);
  await tippe('.k-aktion'); await p.waitForTimeout(600); z = await Z(); pruef(`${geraet}: Malstation offen`, z.station === 'malen');
  const fl = await p.locator('.k-flaeche').boundingBox(); const cx = fl.x + fl.width / 2, cy = fl.y + fl.height / 2;
  const leer = await p.evaluate(() => { const c = document.querySelector('.k-flaeche'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (d[i] < 250 || d[i + 1] < 250) n++; return n; });
  const welle = []; for (let i = 0; i <= 30; i++) welle.push([cx - fl.width * 0.3 + i * fl.width * 0.02, cy + Math.sin(i / 3) * fl.height * 0.15]); await wisch(welle);
  await tippe('.k-farbe[data-farbe="#5fb4f0"]'); const kreis = []; for (let i = 0; i <= 36; i++) kreis.push([cx + Math.cos(i / 5.7) * fl.width * 0.12, cy - fl.height * 0.2 + Math.sin(i / 5.7) * fl.height * 0.12]); await wisch(kreis);
  await tippe('.k-st[data-stempel="stern"]'); if (mobil) await p.touchscreen.tap(cx + fl.width * 0.3, cy + fl.height * 0.3); else await p.mouse.click(cx + fl.width * 0.3, cy + fl.height * 0.3);
  await tippe('.k-st[data-stempel="herz"]'); if (mobil) await p.touchscreen.tap(cx - fl.width * 0.3, cy - fl.height * 0.3); else await p.mouse.click(cx - fl.width * 0.3, cy - fl.height * 0.3);
  const voll = await p.evaluate(() => { const c = document.querySelector('.k-flaeche'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (d[i] < 250 || d[i + 1] < 250) n++; return n; });
  pruef(`${geraet}: Malen mit ${mobil ? 'Finger' : 'Maus'} und Stempel`, voll > leer + 500, `${leer} → ${voll} Punkte`);
  await shot('4-malstation');
  await tippe('[data-a="speichern"]'); await p.waitForTimeout(200);
  const gal = await p.evaluate(() => JSON.parse(localStorage.getItem('kids-galerie-1') || '[]').length); pruef(`${geraet}: Bild in der Galerie (localStorage)`, gal >= 1, String(gal));
  await tippe('[data-a="galerie"]'); await p.waitForTimeout(300); pruef(`${geraet}: Galerie zeigt Bild`, (await p.locator('.k-g-bild img').count()) >= 1); await tippe('.k-galerie .k-gelb');
  await tippe('[data-a="wesen"]'); await p.waitForTimeout(200); const fl2 = await p.locator('.k-flaeche').boundingBox(); const w2 = []; for (let i = 0; i <= 40; i++) w2.push([fl2.x + fl2.width / 2 + Math.cos(i / 6.4) * fl2.width * 0.25, fl2.y + fl2.height * 0.55 + Math.sin(i / 6.4) * fl2.height * 0.25]); await wisch(w2);
  await tippe('[data-a="wesen-fertig"]'); await tippe('.k-el[data-element="feuer"]'); await shot('4b-eigenes-wesen'); await tippe('[data-a="ins-sammelbuch"]'); await p.waitForTimeout(300);
  z = await Z(); pruef(`${geraet}: eigenes Wesen im Sammelbuch`, z.eigene.length === 1, z.eigene.join());
  await tippe('.k-fertig'); await p.waitForTimeout(300); z = await Z(); pruef(`${geraet}: Station geschlossen, Spiel läuft`, !z.offen && !z.station);
  // Ausmalbilder
  await p.evaluate(() => __kids.oeffneStation('ausmalen')); await p.waitForTimeout(500);
  const fa = await p.locator('.k-flaeche').boundingBox();
  await tippe('.k-farbe[data-farbe="#7fd36a"]'); if (mobil) await p.touchscreen.tap(fa.x + fa.width * 0.5, fa.y + fa.height * 0.42); else await p.mouse.click(fa.x + fa.width * 0.5, fa.y + fa.height * 0.42);
  await tippe('.k-farbe[data-farbe="#ffd23f"]'); if (mobil) await p.touchscreen.tap(fa.x + fa.width * 0.5, fa.y + fa.height * 0.72); else await p.mouse.click(fa.x + fa.width * 0.5, fa.y + fa.height * 0.72);
  await tippe('.k-farbe[data-farbe="#5fb4f0"]'); if (mobil) await p.touchscreen.tap(fa.x + fa.width * 0.1, fa.y + fa.height * 0.2); else await p.mouse.click(fa.x + fa.width * 0.1, fa.y + fa.height * 0.2);
  const gef = await p.evaluate(() => __kids.station().test.gefuellt); pruef(`${geraet}: Ausmalbild füllt per ${mobil ? 'Tippen' : 'Klick'}`, gef >= 3, String(gef));
  await shot('5-ausmalbilder'); await p.evaluate(() => __kids.stationZu());
  // Memory
  await p.evaluate(() => __kids.oeffneStation('memory')); await p.waitForTimeout(500);
  const ids = await p.locator('.k-karte').evaluateAll((l) => l.map((k) => k.dataset.id));
  await tippe(`.k-karte[data-i="0"]`); await tippe(`.k-karte[data-i="${ids.indexOf(ids[0], 1)}"]`); await p.waitForTimeout(500); await shot('6-memory');
  const fertigI = new Set([0, ids.indexOf(ids[0], 1)]);
  for (let i = 0; i < ids.length; i++) { if (fertigI.has(i)) continue; const j = ids.indexOf(ids[i], i + 1); fertigI.add(i); fertigI.add(j); await tippe(`.k-karte[data-i="${i}"]`); await tippe(`.k-karte[data-i="${j}"]`); await p.waitForTimeout(420); }
  await p.waitForTimeout(700); pruef(`${geraet}: Memory gelöst`, (await p.evaluate(() => __kids.station().test.paare)) === 6 && (await p.locator('.k-meldung').count()) === 1);
  await p.evaluate(() => __kids.stationZu());
  // Sternenfangen
  await p.evaluate(() => __kids.oeffneStation('sterne')); await p.waitForTimeout(300); await tippe('[data-a="start"]');
  const fs2 = await p.locator('.k-flaeche').boundingBox(); for (let i = 0; i < 8; i++) { if (mobil) await p.touchscreen.tap(fs2.x + fs2.width * (0.2 + 0.08 * i), fs2.y + fs2.height * 0.9); else await p.mouse.move(fs2.x + fs2.width * (0.2 + 0.08 * i), fs2.y + fs2.height * 0.9); await p.waitForTimeout(250); }
  const S = await p.evaluate(() => { const s = __kids.station().test.S; return { laeuft: s.laeuft, zeit: s.zeit, n: s.sterne.length, korb: s.korb }; });
  pruef(`${geraet}: Sternenfangen läuft, Korb folgt`, S.laeuft && S.zeit < 29 && S.korb > 450, JSON.stringify(S)); await shot('7-sterne'); await p.evaluate(() => __kids.stationZu());
  // Punkt zu Punkt
  await p.evaluate(() => __kids.oeffneStation('punkte')); await p.waitForTimeout(400);
  const fp = await p.locator('.k-flaeche').boundingBox(); const pts = await p.evaluate(() => __kids.station().test.punkte());
  for (const [x, y] of pts) { const sx = fp.x + (x / 800) * fp.width, sy = fp.y + (y / 600) * fp.height; if (mobil) await p.touchscreen.tap(sx, sy); else await p.mouse.click(sx, sy); await p.waitForTimeout(60); }
  pruef(`${geraet}: Punkt zu Punkt fertig`, await p.evaluate(() => __kids.station().test.fertig)); await shot('8-punkte'); await p.evaluate(() => __kids.stationZu());
  // Zweite Welt: Antike
  await p.evaluate(() => __v7.starten('antike', 'maya')); await p.waitForTimeout(700); z = await Z();
  pruef(`${geraet}: Antike mit 5 Stationen und Wesen`, z.stationen.length === 5 && z.wild.length >= 12 && !!z.mit, `${z.stationen.length} Stationen, ${z.wild.length} Wesen`);
  // Speicher
  const roh = await p.evaluate(() => { const d = Object.getOwnPropertyDescriptor(Window.prototype, 'localStorage') || Object.getOwnPropertyDescriptor(window, 'localStorage'); return null; });
  void roh;
  const p2 = await ctx.newPage(); await p2.goto(URL0 + 'robots.txt'); const schl = await p2.evaluate(() => Object.keys(localStorage)); await p2.close();
  pruef(`${geraet}: alle localStorage-Schlüssel mit ukids_`, schl.length > 3 && schl.every((k) => k.startsWith('ukids_')), schl.join(', '));
  z = await Z(); pruef(`${geraet}: Sterne gesammelt`, z.sterne > 0, String(z.sterne));
  pruef(`${geraet}: keine Seitenfehler`, seitenFehler.length === 0, seitenFehler.slice(0, 3).join(' | '));
  pruef(`${geraet}: keine fremden Anfragen`, extern.length === 0, extern.slice(0, 3).join(' '));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--autoplay-policy=user-gesture-required'] });
  try { await lauf(browser, 'desktop'); await lauf(browser, 'iphone'); } catch (e) { fehler.push('Abbruch: ' + e.message.split('\n')[0]); try { await global.__seite.screenshot({ path: path.join(SHOTS, 'abbruch.png') }); } catch (_) { /* */ } }
  await browser.close();
  console.log('\nBildrate:', JSON.stringify(ergebnis));
  console.log(fehler.length ? `\nFEHLER (${fehler.length}):\n - ` + fehler.join('\n - ') : '\nALLE KIDS-BROWSER-PRÜFUNGEN GRÜN');
  process.exit(fehler.length ? 1 : 0);
})();
