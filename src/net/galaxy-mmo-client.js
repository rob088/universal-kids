// Galaxy Two · Familien-Client.
// Nur nach Familien-Login: Eltern-Konto, Familien-Code, Bilder-Passwort.
// Ein WebSocket für den Familien-Raum: Text-Chat und Co-op (join/state/pos/collect).
// Keine öffentlichen Räume, keine Fremden, keine Profile. Vom Kind nur der Charakter-Name.
// Solange MMO_SERVER_URL leer ist, passiert kein Netzaufruf.
import { MMO_SERVER_URL } from './mmo-config.js';
import { pruefeNachricht } from './familie-protokoll.js';

export { MMO_SERVER_URL };

export const BILDER = [
  { id: 'sonne', name: 'Sonne', zeichen: '☀️' },
  { id: 'mond', name: 'Mond', zeichen: '🌙' },
  { id: 'stern', name: 'Stern', zeichen: '⭐' },
  { id: 'blume', name: 'Blume', zeichen: '🌸' },
  { id: 'fisch', name: 'Fisch', zeichen: '🐟' },
  { id: 'herz', name: 'Herz', zeichen: '💛' },
];

export function serverUrl(url = MMO_SERVER_URL) {
  return String(url || '').trim().replace(/\/+$/, '');
}

export function istServerDa(url = MMO_SERVER_URL) {
  return serverUrl(url).length > 0;
}

const sauberName = (n) => String(n || '').replace(/[^\p{L}\p{N} \-]/gu, '').trim().slice(0, 24);

export function createGalaxyMmo({ url = MMO_SERVER_URL, fetchFn = globalThis.fetch, WebSocketImpl = globalThis.WebSocket } = {}) {
  const basis = serverUrl(url);
  let sitzung = null;
  let ws = null;
  const hoerer = [];

  const api = {
    get online() { return !!basis; },
    get verbunden() { return !!(ws && ws.readyState === 1); },
    get sitzung() { return sitzung; },
    onNachricht(fn) { if (typeof fn === 'function') hoerer.push(fn); },

    async beitreten({ familienCode, bilder, charakterName }) {
      if (!basis) return { ok: false, grund: 'bald' };
      const code = String(familienCode || '').trim().slice(0, 12);
      const folge = Array.isArray(bilder) ? bilder.map(String).slice(0, 4) : [];
      const name = sauberName(charakterName);
      if (!code || folge.length < 3 || !name) return { ok: false, grund: 'eingabe' };
      try {
        const res = await fetchFn(basis + '/familie/beitreten', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ familienCode: code, bilder: folge, charakterName: name }),
        });
        if (!res || !res.ok) return { ok: false, grund: 'nein' };
        const data = await res.json();
        if (!data || !data.token) return { ok: false, grund: 'nein' };
        sitzung = { token: String(data.token), charakterName: name, familie: String(data.familie || 'Familie') };
        api.verbinden();
        return { ok: true, charakterName: name };
      } catch (_) {
        return { ok: false, grund: 'weg' };
      }
    },

    verbinden() {
      if (!basis || !sitzung || !WebSocketImpl) return false;
      try {
        const u = basis.replace(/^http/, 'ws') + '/familie/raum?token=' + encodeURIComponent(sitzung.token);
        ws = new WebSocketImpl(u);
        ws.addEventListener('message', (ev) => {
          let roh = null; try { roh = JSON.parse(ev.data); } catch (_) { return; }
          const m = pruefeNachricht(roh);
          if (!m) return;
          hoerer.forEach((fn) => fn({ ...roh, ...m }));
        });
        return true;
      } catch (_) { ws = null; return false; }
    },

    sendenRoh(nutz) {
      if (!sitzung || !nutz) return false;
      if (ws && ws.readyState === 1) {
        try { ws.send(JSON.stringify(nutz)); return true; } catch (_) { return false; }
      }
      return false;
    },

    senden({ text }) {
      return api.sendenRoh(pruefeNachricht({ t: 'chat', text }));
    },

    zu() {
      try { if (ws) ws.close(); } catch (_) { /* */ }
      ws = null; sitzung = null;
    },
  };
  return api;
}
