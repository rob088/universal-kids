// Familien-Chat · nur Text tippen und senden. Kein Mikrofon, keine Satz-Knöpfe, keine Emoji-Auswahl.
// Ohne Server: „Chat kommt bald“, Spiel bleibt offline. Nur Familien-Raum, nie öffentlich.
import { MAX_TEXT, sauberText } from './familien-chat-logik.js';
import { istServerDa, BILDER } from '../net/galaxy-mmo-client.js';
import { MMO_SERVER_URL } from '../net/mmo-config.js';
import { filterText } from '../v7/chat.js';

export function createFamilienChat(root, { charakterName = () => 'Maya', figur = () => 'maya', mmo, raum, onAuf, onZu } = {}) {
  const lage = document.createElement('div');
  lage.className = 'k-familie'; lage.hidden = true; lage.setAttribute('role', 'dialog'); lage.setAttribute('aria-label', 'Familien-Chat');
  root.appendChild(lage);
  const verlauf = [];
  let bilderWahl = [];
  let chatHorcht = false;

  const zeigen = (html) => { lage.innerHTML = html; };
  const kopf = (titel) => `<div class="k-familie-kopf"><b>${titel}</b><button type="button" class="k-btn k-familie-zu">Zurück</button></div>`;

  function zu() {
    if (lage.hidden) return;
    lage.hidden = true; lage.innerHTML = ''; bilderWahl = [];
    onZu && onZu();
  }

  function bald() {
    zeigen(kopf('Familien-Chat')
      + '<div class="k-familie-karte"><p class="k-familie-gross">Chat kommt bald</p>'
      + '<p>Du kannst weiter allein spielen. Der Chat ist nur für deine Familie und startet später.</p>'
      + '<button type="button" class="k-btn k-gelb k-gross k-familie-zu">Alles klar</button></div>');
    lage.querySelectorAll('.k-familie-zu').forEach((b) => b.addEventListener('click', zu));
  }

  function login() {
    bilderWahl = [];
    zeigen(kopf('Familie')
      + '<div class="k-familie-karte"><p>Eltern: Familien-Code</p>'
      + '<input class="k-familie-code" maxlength="12" inputmode="text" autocomplete="off" aria-label="Familien-Code">'
      + '<p>Kind: tippe 3 Bilder</p><div class="k-familie-bilder"></div>'
      + '<p class="k-familie-wahl"></p>'
      + '<button type="button" class="k-btn k-gelb k-gross k-familie-los">Los</button>'
      + '<p class="k-familie-hinweis"></p></div>');
    const box = lage.querySelector('.k-familie-bilder');
    for (const b of BILDER) {
      const k = document.createElement('button'); k.type = 'button'; k.className = 'k-btn k-familie-bild'; k.dataset.id = b.id;
      k.textContent = b.zeichen; k.setAttribute('aria-label', b.name);
      k.addEventListener('click', () => { if (bilderWahl.length < 3) bilderWahl.push(b.id); lage.querySelector('.k-familie-wahl').textContent = bilderWahl.map((id) => (BILDER.find((x) => x.id === id) || {}).zeichen).join(' '); });
      box.appendChild(k);
    }
    lage.querySelectorAll('.k-familie-zu').forEach((b) => b.addEventListener('click', zu));
    lage.querySelector('.k-familie-los').addEventListener('click', async () => {
      const hin = lage.querySelector('.k-familie-hinweis');
      hin.textContent = 'Einen Moment …';
      const r = await mmo.beitreten({ familienCode: lage.querySelector('.k-familie-code').value, bilder: bilderWahl, charakterName: charakterName() });
      if (r.ok) { raum && raum.join('welt', charakterName(), figur()); chat(); }
      else hin.textContent = r.grund === 'weg' ? 'Gerade keine Verbindung. Spiel einfach weiter.' : 'Bitte Code und 3 Bilder.';
    });
  }

  function zeile(n) {
    const d = document.createElement('div'); d.className = 'k-familie-zeile';
    const b = document.createElement('b'); b.textContent = (n.charakterName || 'Familie') + ': ';
    const t = document.createElement('span'); t.textContent = n.text;
    d.append(b, t); return d;
  }

  function chat() {
    zeigen(kopf('Familie')
      + '<p class="k-familie-wer"></p><div class="k-familie-log" aria-live="polite"></div>'
      + '<form class="k-familie-form"><input maxlength="' + MAX_TEXT + '" placeholder="Nachricht schreiben" aria-label="Nachricht schreiben"><button type="submit" class="k-btn k-gelb">Senden</button></form>');
    lage.querySelector('.k-familie-wer').textContent = 'Du spielst als ' + charakterName();
    const log = lage.querySelector('.k-familie-log');
    verlauf.forEach((n) => log.appendChild(zeile(n)));
    const merken = (n) => { verlauf.push(n); while (verlauf.length > 40) verlauf.shift(); log.appendChild(zeile(n)); log.scrollTop = log.scrollHeight; };
    if (raum && !chatHorcht) { chatHorcht = true; raum.onChat((n) => { if (!lage.hidden && lage.querySelector('.k-familie-log')) { verlauf.push(n); const logEl = lage.querySelector('.k-familie-log'); logEl.appendChild(zeile(n)); logEl.scrollTop = logEl.scrollHeight; } }); }
    lage.querySelector('.k-familie-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const feld = ev.target.querySelector('input');
      const roh = sauberText(feld.value); feld.value = '';
      if (!roh) return;
      const { text } = filterText(roh);
      const sauber = sauberText(text);
      if (!sauber) return;
      merken({ charakterName: charakterName(), text: sauber });
      raum && raum.chat(sauber);
    });
    lage.querySelector('.k-familie-form input').addEventListener('keydown', (e) => e.stopPropagation());
    lage.querySelectorAll('.k-familie-zu').forEach((b) => b.addEventListener('click', zu));
    setTimeout(() => lage.querySelector('.k-familie-form input').focus(), 50);
  }

  lage.addEventListener('pointerdown', (e) => e.stopPropagation());

  return {
    get offen() { return !lage.hidden; },
    get bereit() { return istServerDa(MMO_SERVER_URL); },
    auf() {
      lage.hidden = false; onAuf && onAuf();
      if (!istServerDa(MMO_SERVER_URL)) bald();
      else if (mmo && mmo.sitzung) chat();
      else login();
    },
    zu,
  };
}
