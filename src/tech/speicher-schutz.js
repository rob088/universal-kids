// V6: Wenn der Browser den Speicher sperrt (Privatmodus, „alle Cookies blockieren“, manche Apps mit eingebautem Browser), wirft schon der Zugriff auf
// localStorage/sessionStorage einen Fehler und das Spiel bliebe leer. Dann springt hier ein Speicher im Arbeitsspeicher ein (nur für diese Sitzung).
// Muss als ERSTES in main.js importiert werden. Bei normalem Browser passiert nichts.
function ersatz() {
  const m = new Map();
  return { getItem: (k) => (m.has(String(k)) ? m.get(String(k)) : null), setItem: (k, v) => { m.set(String(k), String(v)); }, removeItem: (k) => { m.delete(String(k)); }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } };
}
for (const name of ['localStorage', 'sessionStorage']) {
  let ok = true;
  try { const s = window[name]; s.getItem('universal-test'); } catch (_) { ok = false; }
  if (!ok) { try { Object.defineProperty(window, name, { value: ersatz(), configurable: true }); } catch (_) { /* nicht ersetzbar */ } }
}
// Universal Kids: eigener Namensraum. Alle Schlüssel bekommen das Präfix ukids_, damit die Kinder-Version nie die Spielstände
// von Universal (/universal/) auf demselben Origin rob088.github.io liest oder überschreibt. Der Spielcode bleibt unverändert.
export const PRAEFIX = 'ukids_';
export function namensraum(basis, p = PRAEFIX) {
  const eigene = () => { const l = []; for (let i = 0; i < basis.length; i++) { const k = basis.key(i); if (k != null && k.startsWith(p)) l.push(k.slice(p.length)); } return l; };
  return {
    getItem: (k) => basis.getItem(p + String(k)),
    setItem: (k, v) => basis.setItem(p + String(k), String(v)),
    removeItem: (k) => basis.removeItem(p + String(k)),
    clear: () => { for (const k of eigene()) basis.removeItem(p + k); },
    key: (i) => eigene()[i] ?? null,
    get length() { return eigene().length; },
  };
}
try {
  const ns = namensraum(window.localStorage);
  Object.defineProperty(window, 'localStorage', { value: ns, configurable: true });
} catch (_) { /* nicht ersetzbar: dann bleibt der normale Speicher */ }
export {};
