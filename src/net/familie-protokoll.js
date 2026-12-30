// Familien-Raum · Nachrichten für Chat und Co-op.
// Nur der Raumtyp "familie". Keine öffentlichen Räume, keine Fremden, keine Profile.
// Vom Kind geht nur der Charakter-Name mit. Chat ist reiner Text.

export const RAUM_TYP = 'familie';
export const SPIELE = ['welt', 'segeln', 'station'];
export const ARTEN = ['stern', 'muschel', 'insel'];
export const ZIEL = { sterne: 12, muscheln: 12, inseln: 3 };
export const MAX_CHAT = 80;

const nameOk = (n) => String(n || '').replace(/[^\p{L}\p{N} \-]/gu, '').trim().slice(0, 24);
const zahl = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));

export function sauberChat(text) {
  return String(text == null ? '' : text).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_CHAT);
}

export function zielStand(s = {}) {
  // Rohwerte (sterneZahl) und schon gelesener Stand (sterneIst) sind beide gültig.
  // Sonst wird das Ziel beim zweiten Lesen wieder 0/12.
  const sterneIst = Math.max(0, Number(s.sterneIst ?? s.sterneZahl) || 0);
  const muschelIst = Math.max(0, Number(s.muschelIst ?? s.muschelZahl) || 0);
  const inselnIst = Math.max(0, Number(s.inselnIst ?? s.inselnZahl) || 0);
  return {
    sterne: ZIEL.sterne, muscheln: ZIEL.muscheln, inseln: ZIEL.inseln,
    sterneIst, muschelIst, inselnIst,
    fertig: sterneIst >= ZIEL.sterne && muschelIst >= ZIEL.muscheln && inselnIst >= ZIEL.inseln,
  };
}

/** Prüft und säubert eine Nachricht. Ungültiges → null. */
export function pruefeNachricht(roh) {
  if (!roh || typeof roh !== 'object') return null;
  const t = String(roh.t || '');
  if (t === 'join') {
    const spiel = SPIELE.includes(roh.spiel) ? roh.spiel : 'welt';
    const charakterName = nameOk(roh.charakterName);
    if (!charakterName) return null;
    return { t, raum: RAUM_TYP, spiel, charakterName, figur: String(roh.figur || '').slice(0, 24), id: roh.id ? String(roh.id).slice(0, 40) : undefined };
  }
  if (t === 'state') {
    return { t, raum: RAUM_TYP, spieler: Array.isArray(roh.spieler) ? roh.spieler.slice(0, 8) : [], segeln: roh.segeln && typeof roh.segeln === 'object' ? roh.segeln : null, ziel: zielStand(roh.ziel || roh.segeln || {}) };
  }
  if (t === 'pos') {
    const spiel = SPIELE.includes(roh.spiel) ? roh.spiel : 'welt';
    return {
      t, spiel, id: roh.id ? String(roh.id).slice(0, 40) : undefined,
      charakterName: nameOk(roh.charakterName) || undefined,
      figur: String(roh.figur || '').slice(0, 24),
      x: zahl(roh.x, -100, 4000), y: zahl(roh.y, -100, 4000),
      winkel: zahl(roh.winkel, -Math.PI * 2, Math.PI * 2),
    };
  }
  if (t === 'collect') {
    const art = ARTEN.includes(roh.art) ? roh.art : null;
    const id = String(roh.id || '').slice(0, 40);
    if (!art || !id) return null;
    return { t, spiel: 'segeln', id, art, von: nameOk(roh.von) || undefined, sterneZahl: Math.max(0, Number(roh.sterneZahl) || 0), muschelZahl: Math.max(0, Number(roh.muschelZahl) || 0), inselnZahl: Math.max(0, Number(roh.inselnZahl) || 0) };
  }
  if (t === 'chat') {
    const text = sauberChat(roh.text);
    if (!text) return null;
    return { t, text, charakterName: nameOk(roh.charakterName) || undefined };
  }
  if (t === 'leave') {
    const id = String(roh.id || '').slice(0, 40);
    if (!id) return null;
    return { t, id, charakterName: nameOk(roh.charakterName) || undefined };
  }
  return null;
}

export function nachrichtJoin({ spiel, charakterName, figur }) {
  return pruefeNachricht({ t: 'join', spiel, charakterName, figur });
}
export function nachrichtPos({ spiel, x, y, winkel, figur }) {
  return pruefeNachricht({ t: 'pos', spiel, x, y, winkel, figur });
}
export function nachrichtCollect({ id, art }) {
  return pruefeNachricht({ t: 'collect', id, art });
}
export function nachrichtChat(text) {
  return pruefeNachricht({ t: 'chat', text });
}
