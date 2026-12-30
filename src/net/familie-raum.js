// Familien-Raum · gemeinsamer Stand für Chat und Co-op. Ohne Server bleibt alles lokal.
import { pruefeNachricht, nachrichtJoin, nachrichtPos, nachrichtCollect, nachrichtChat, zielStand } from './familie-protokoll.js';

export function createFamilieRaum(mmo) {
  const spieler = new Map(); // id → { id, charakterName, figur, spiel, x, y, winkel }
  let segeln = null;
  let ziel = zielStand();
  let selbst = null;
  const chatHoerer = [];
  const standHoerer = [];
  let letztePos = 0;

  const meldeStand = () => standHoerer.forEach((fn) => fn(api.stand()));

  function anwenden(roh) {
    const m = pruefeNachricht(roh);
    if (!m) return;
    if (m.t === 'join') {
      if (m.id) spieler.set(m.id, { id: m.id, charakterName: m.charakterName, figur: m.figur, spiel: m.spiel, x: 0, y: 0, winkel: 0 });
      if (Array.isArray(roh.spieler)) for (const p of roh.spieler) if (p && p.id) spieler.set(String(p.id), { id: String(p.id), charakterName: p.charakterName, figur: p.figur, spiel: p.spiel, x: +p.x || 0, y: +p.y || 0, winkel: +p.winkel || 0 });
      if (m.id && m.charakterName === (mmo.sitzung && mmo.sitzung.charakterName)) selbst = m.id;
      meldeStand();
    } else if (m.t === 'state') {
      spieler.clear();
      for (const p of m.spieler) if (p && p.id) spieler.set(String(p.id), { id: String(p.id), charakterName: p.charakterName, figur: p.figur, spiel: p.spiel, x: +p.x || 0, y: +p.y || 0, winkel: +p.winkel || 0 });
      if (m.segeln) segeln = m.segeln;
      ziel = m.ziel || zielStand(m.segeln || {});
      meldeStand();
    } else if (m.t === 'pos' && m.id) {
      const alt = spieler.get(m.id) || { id: m.id };
      spieler.set(m.id, { ...alt, ...m });
      meldeStand();
    } else if (m.t === 'collect') {
      if (segeln) {
        const liste = m.art === 'stern' ? segeln.sterne : m.art === 'muschel' ? segeln.muscheln : segeln.inseln;
        const st = (liste || []).find((x) => x.id === m.id);
        if (st) { if (m.art === 'insel') st.besucht = true; else st.da = false; }
        if (m.sterneZahl) segeln.sterneZahl = m.sterneZahl;
        if (m.muschelZahl) segeln.muschelZahl = m.muschelZahl;
        if (m.inselnZahl) segeln.inselnZahl = m.inselnZahl;
      }
      ziel = zielStand({ sterneZahl: m.sterneZahl || (segeln && segeln.sterneZahl), muschelZahl: m.muschelZahl || (segeln && segeln.muschelZahl), inselnZahl: m.inselnZahl || (segeln && segeln.inselnZahl) });
      meldeStand();
    } else if (m.t === 'chat') {
      chatHoerer.forEach((fn) => fn(m));
    } else if (m.t === 'leave') {
      spieler.delete(m.id); meldeStand();
    }
  }

  if (mmo && mmo.onNachricht) mmo.onNachricht(anwenden);

  const api = {
    get bereit() { return !!(mmo && mmo.verbunden); },
    get selbst() { return selbst; },
    stand: () => ({ spieler: [...spieler.values()], segeln, ziel, selbst }),
    andere(spiel) {
      return [...spieler.values()].filter((p) => p.id !== selbst && (!spiel || p.spiel === spiel));
    },
    onChat(fn) { if (typeof fn === 'function') chatHoerer.push(fn); },
    onStand(fn) { if (typeof fn === 'function') standHoerer.push(fn); },
    join(spiel, charakterName, figur) {
      if (!api.bereit) return false;
      return mmo.sendenRoh(nachrichtJoin({ spiel, charakterName, figur }));
    },
    pos(p) {
      if (!api.bereit) return false;
      const jetzt = Date.now(); if (jetzt - letztePos < 120) return false; letztePos = jetzt;
      return mmo.sendenRoh(nachrichtPos(p));
    },
    collect(id, art) {
      if (!api.bereit) return false;
      return mmo.sendenRoh(nachrichtCollect({ id, art }));
    },
    chat(text) {
      if (!api.bereit) return false;
      return mmo.sendenRoh(nachrichtChat(text));
    },
    anwenden,
  };
  return api;
}
