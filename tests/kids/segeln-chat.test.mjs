// Segeln, Text-Chat und Familien-Sync: Logik ohne Browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { neueFahrt, schritt, INSELN } from '../../src/kids/segeln-logik.js';
import { sauberText, MAX_TEXT } from '../../src/kids/familien-chat-logik.js';
import { MMO_SERVER_URL, istServerDa, createGalaxyMmo } from '../../src/net/galaxy-mmo-client.js';
import { pruefeNachricht, zielStand, ZIEL, RAUM_TYP } from '../../src/net/familie-protokoll.js';
import { createFamilieRaum } from '../../src/net/familie-raum.js';
import { rolleVon, STARTKARTEN } from '../../src/v7/regeln.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lies = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('MMO_SERVER_URL ist leer, Chat bleibt offline', () => {
  assert.equal(MMO_SERVER_URL, '');
  assert.equal(istServerDa(), false);
  assert.match(lies('src/net/mmo-config.js'), /export const MMO_SERVER_URL = '';/);
  assert.match(lies('src/kids/familien-chat.js'), /Chat kommt bald/);
});

test('leerer Server: beitreten macht keinen Netzaufruf', async () => {
  let n = 0;
  const mmo = createGalaxyMmo({ url: '', fetchFn: async () => { n++; return { ok: true, json: async () => ({}) }; } });
  const r = await mmo.beitreten({ familienCode: 'ABCD', bilder: ['sonne', 'mond', 'stern'], charakterName: 'Maya' });
  assert.equal(r.ok, false); assert.equal(r.grund, 'bald'); assert.equal(n, 0);
});

test('Familien-Chat ist nur getippter Text', () => {
  assert.equal(sauberText('  Hallo   Maya  '), 'Hallo Maya');
  assert.equal(sauberText('x'.repeat(120)).length, MAX_TEXT);
  const ui = lies('src/kids/familien-chat.js');
  assert.match(ui, /Nachricht schreiben/);
  assert.ok(!/k-familie-phrase|k-familie-emoji|PHRASEN|EMOJIS/.test(ui));
  assert.ok(!/PHRASEN|EMOJIS/.test(lies('src/kids/familien-chat-logik.js')));
});

test('Segeln: Sterne und Inseln, kein Scheitern, Funde kommen wieder', () => {
  const f = neueFahrt(() => 0.2);
  assert.equal(f.inseln.length, 3); assert.equal(INSELN.length, 3);
  for (const s of [...f.sterne, ...f.muscheln]) { s.x = 80; s.y = 80; }
  const stern = f.sterne[0]; stern.x = f.boot.x; stern.y = f.boot.y;
  schritt(f, 0.05, {});
  assert.equal(f.sterneZahl, 1); assert.equal(stern.da, false);
  for (let i = 0; i < 120; i++) schritt(f, 0.05, {});
  assert.equal(stern.da, true);
  const ins = f.inseln[0]; f.boot.x = ins.x; f.boot.y = ins.y;
  schritt(f, 0.05, {});
  assert.equal(ins.besucht, true);
  assert.ok(!('leben' in f) && !('zeitLimit' in f) && !('verloren' in f));
});

test('Protokoll: join/state/pos/collect/chat, Raumtyp familie, gemeinsames Ziel', () => {
  assert.equal(RAUM_TYP, 'familie');
  assert.equal(pruefeNachricht({ t: 'join', spiel: 'segeln', charakterName: 'Maya', figur: 'maya' }).t, 'join');
  assert.equal(pruefeNachricht({ t: 'pos', spiel: 'welt', x: 10, y: 20, figur: 'doris' }).spiel, 'welt');
  assert.equal(pruefeNachricht({ t: 'collect', id: 'stern0', art: 'stern' }).art, 'stern');
  assert.equal(pruefeNachricht({ t: 'chat', text: 'Hallo Familie' }).text, 'Hallo Familie');
  assert.equal(pruefeNachricht({ t: 'chat', text: '   ' }), null);
  assert.equal(pruefeNachricht({ t: 'oeffentlich' }), null);
  const z = zielStand({ sterneZahl: ZIEL.sterne, muschelZahl: ZIEL.muscheln, inselnZahl: ZIEL.inseln });
  assert.equal(z.fertig, true);
  const einmal = pruefeNachricht({ t: 'state', ziel: { sterneZahl: 4, muschelZahl: 2, inselnZahl: 1 } });
  const zweimal = pruefeNachricht(einmal);
  assert.equal(einmal.ziel.sterneIst, 4);
  assert.equal(zweimal.ziel.sterneIst, 4);
  assert.equal(zweimal.ziel.muschelIst, 2);
  assert.equal(zweimal.ziel.inselnIst, 1);
  const raum = createFamilieRaum({ bereit: false, onNachricht() {}, sitzung: { charakterName: 'Maya' } });
  raum.anwenden({ t: 'join', id: 'p2', charakterName: 'Robin Hood', figur: 'robinhood', spiel: 'segeln' });
  raum.anwenden({ t: 'pos', id: 'p2', charakterName: 'Robin Hood', figur: 'robinhood', spiel: 'segeln', x: 100, y: 200, winkel: 0.2 });
  raum.anwenden({ t: 'collect', id: 'stern0', art: 'stern', von: 'Robin Hood', sterneZahl: 1, muschelZahl: 0, inselnZahl: 0 });
  assert.equal(raum.andere('segeln').length, 1);
  assert.equal(raum.stand().ziel.sterneIst, 1);
  raum.anwenden(zweimal);
  assert.equal(raum.stand().ziel.sterneIst, 4);
  assert.match(lies('src/kids/kids.css'), /\.k-familie-log \{[^}]*color: #1b1410/);
  assert.match(lies('src/kids/kids.css'), /\.k-familie-log \{[^}]*22px/);
  assert.match(lies('docs/FAMILIEN-SYNC.md'), /Raumtyp: `familie`/);
});

test('nur Maya heißt Meister; kein gesperrtes Figurenwort in den neuen Dateien', () => {
  assert.equal(rolleVon('maya'), 'Meister');
  for (const id of STARTKARTEN) if (id !== 'maya') assert.notEqual(rolleVon(id), 'Meister');
  const j = (...p) => p.join('');
  const wort = new RegExp(j('Ava', 'tar'), 'i');
  for (const f of ['src/kids/segeln.js', 'src/kids/familien-chat.js', 'src/net/galaxy-mmo-client.js', 'src/kids/kids.js', 'src/net/familie-protokoll.js']) {
    assert.ok(!wort.test(lies(f)), f);
  }
});

test('DPR höchstens 1.5 und Pause im Hintergrund', () => {
  assert.match(lies('src/v7/spiel.js'), /Math\.min\(1\.5, window\.devicePixelRatio/);
  assert.match(lies('src/v7/app.js'), /document\.hidden/);
  assert.match(lies('src/kids/segeln.js'), /Math\.min\(1\.5, window\.devicePixelRatio/);
});
