// Universal Kids · Wesen im Code gezeichnet (Canvas2D, Comic-Tusche). Keine Bilddateien, keine fremden Vorlagen.
// zeichneWesen(c, w, { gross, t, muede, blick }) zeichnet mit Fußpunkt (0,0), Höhe etwa 30 Einheiten (groß: 40).
const INK = '#1b1410';
function pfad(c, fill, f, lw = 2.4) { c.beginPath(); f(c); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } }
const dunkler = (hex, k = 0.75) => { const n = parseInt(hex.slice(1), 16); const r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k); return `rgb(${r},${g},${b})`; };

function koerper(c, form, f, bauch, t) {
  switch (form) {
    case 'stein': pfad(c, f, (k) => { k.moveTo(-13, 0); k.lineTo(-15, -12); k.lineTo(-8, -24); k.lineTo(6, -26); k.lineTo(15, -14); k.lineTo(13, 0); k.closePath(); }); pfad(c, bauch, (k) => k.ellipse(0, -8, 7, 6, 0, 0, 7), 1.6); break;
    case 'birne': pfad(c, f, (k) => { k.moveTo(0, -27); k.bezierCurveTo(9, -27, 8, -16, 13, -9); k.bezierCurveTo(17, -2, 10, 1, 0, 1); k.bezierCurveTo(-10, 1, -17, -2, -13, -9); k.bezierCurveTo(-8, -16, -9, -27, 0, -27); }); pfad(c, bauch, (k) => k.ellipse(0, -7, 7, 6, 0, 0, 7), 1.6); break;
    case 'tropfen': pfad(c, f, (k) => { k.moveTo(0, -30); k.bezierCurveTo(6, -20, 15, -14, 14, -6); k.arc(0, -7, 14, 0.05, Math.PI - 0.05); k.bezierCurveTo(-15, -14, -6, -20, 0, -30); }); pfad(c, 'rgba(255,255,255,.8)', (k) => k.ellipse(-6, -14, 2.5, 4, 0.4, 0, 7), 0); break;
    case 'fisch': pfad(c, f, (k) => { k.moveTo(-10, -12); k.lineTo(-19, -20); k.lineTo(-18, -4); k.closePath(); }); pfad(c, f, (k) => k.ellipse(2, -12, 14, 11, 0, 0, 7)); pfad(c, bauch, (k) => k.ellipse(4, -7, 8, 4, 0, 0, 7), 1.4); break;
    case 'flamme': { const w = Math.sin(t * 9) * 1.5; pfad(c, f, (k) => { k.moveTo(0, -31 + w); k.bezierCurveTo(5, -22, 15, -18, 13, -8); k.arc(0, -8, 13, 0, Math.PI); k.bezierCurveTo(-14, -16, -6, -18, -4, -24); k.bezierCurveTo(-2, -20, -1, -20, 0, -31 + w); }); pfad(c, bauch, (k) => { k.moveTo(0, -16); k.bezierCurveTo(5, -11, 7, -7, 6, -4); k.arc(0, -4, 6, 0, Math.PI); k.bezierCurveTo(-7, -8, -3, -11, 0, -16); }, 1.4); break; }
    case 'schnecke': pfad(c, f, (k) => { k.moveTo(-16, 0); k.lineTo(16, 0); k.quadraticCurveTo(18, -10, 12, -14); k.lineTo(-12, -4); k.quadraticCurveTo(-17, -2, -16, 0); }); pfad(c, bauch, (k) => k.arc(-2, -15, 10, 0, 7)); pfad(c, null, (k) => { k.arc(-2, -15, 6, 0, 5); k.arc(-2, -15, 2.5, 0, 4.5); }, 1.8); break;
    case 'wirbel': { const d = t * 3; pfad(c, f, (k) => k.ellipse(0, -13, 13, 13, 0, 0, 7)); pfad(c, null, (k) => { for (let i = 0; i < 26; i++) { const a = d + i * 0.45, r = 3 + i * 0.36; i ? k.lineTo(Math.cos(a) * r, -13 + Math.sin(a) * r) : k.moveTo(Math.cos(a) * r, -13 + Math.sin(a) * r); } }, 1.4); break; }
    case 'wolke': pfad(c, f, (k) => { k.moveTo(-14, -2); k.arc(-11, -9, 7, Math.PI * 0.6, Math.PI * 1.5); k.arc(-2, -17, 9, Math.PI, Math.PI * 1.9); k.arc(9, -11, 7, Math.PI * 1.3, Math.PI * 0.3); k.lineTo(-14, -2); k.closePath(); }); break;
    default: pfad(c, f, (k) => k.ellipse(0, -13, 14, 13, 0, 0, 7)); pfad(c, bauch, (k) => k.ellipse(0, -8, 8, 6, 0, 0, 7), 1.6);
  }
}
function deko(c, art, f, t, gross) {
  switch (art) {
    case 'blatt': pfad(c, '#5aa43a', (k) => { k.moveTo(0, -25); k.quadraticCurveTo(8, -36, 14, -31); k.quadraticCurveTo(8, -25, 0, -25); }, 2); if (gross) pfad(c, '#5aa43a', (k) => { k.moveTo(-1, -25); k.quadraticCurveTo(-9, -35, -14, -30); k.quadraticCurveTo(-8, -25, -1, -25); }, 2); break;
    case 'horn': pfad(c, '#f4ead6', (k) => { k.moveTo(-3, -25); k.lineTo(0, -32); k.lineTo(3, -25); }, 1.8); break;
    case 'spross': pfad(c, null, (k) => { k.moveTo(0, -26); k.lineTo(0, -32); }, 2); pfad(c, '#7fbf4d', (k) => k.ellipse(4, -33, 4.5, 2.4, -0.4, 0, 7), 1.6); pfad(c, '#7fbf4d', (k) => k.ellipse(-4, -33, 4.5, 2.4, 0.4, 0, 7), 1.6); break;
    case 'flosse': pfad(c, dunkler(f, 0.85), (k) => { k.moveTo(-2, -22); k.quadraticCurveTo(4, -31, 10, -22); }, 2); break;
    case 'muschel': pfad(c, '#fff3e0', (k) => { k.moveTo(-9, -22); k.quadraticCurveTo(0, -36, 9, -22); k.closePath(); }, 2); pfad(c, null, (k) => { k.moveTo(-4, -23); k.lineTo(-2, -30); k.moveTo(0, -23); k.lineTo(0, -31); k.moveTo(4, -23); k.lineTo(2, -30); }, 1.2); pfad(c, '#fff', (k) => k.arc(0, -24, 2.2, 0, 7), 1.2); break;
    case 'fuehler': pfad(c, null, (k) => { k.moveTo(10, -13); k.lineTo(13, -22); k.moveTo(14, -12); k.lineTo(18, -20); }, 1.8); pfad(c, '#fff0a0', (k) => { k.arc(13, -23, 2.2, 0, 7); }, 1.4); pfad(c, '#fff0a0', (k) => { k.arc(18, -21, 2.2, 0, 7); }, 1.4); break;
    case 'flamme': { const w = Math.sin(t * 10) * 1.2; pfad(c, '#ff9a3a', (k) => { k.moveTo(0, -38 + w); k.quadraticCurveTo(6, -31, 0, -26); k.quadraticCurveTo(-6, -31, 0, -38 + w); }, 1.8); break; }
    case 'feder': pfad(c, '#ffd6f0', (k) => { k.moveTo(0, -25); k.quadraticCurveTo(-3, -35, 4, -40); k.quadraticCurveTo(6, -32, 0, -25); }, 1.8); break;
    default:
  }
}
function gesicht(c, form, t, muede) {
  const y = form === 'schnecke' ? -4 : form === 'wolke' ? -11 : form === 'fisch' ? -14 : -15, x = form === 'schnecke' ? 10 : form === 'fisch' ? 6 : 0;
  const zu = muede || (Math.sin(t * 1.3) > 0.985);
  c.fillStyle = INK; c.strokeStyle = INK; c.lineWidth = 1.8; c.lineCap = 'round';
  for (const s of [-1, 1]) {
    const ex = x + s * 5;
    if (zu) { c.beginPath(); c.arc(ex, y, 2.4, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
    else { c.beginPath(); c.arc(ex, y, 2.6, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + 0.9, y - 1, 0.9, 0, 7); c.fill(); c.fillStyle = INK; }
  }
  c.fillStyle = 'rgba(255,120,150,.55)'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * 9, y + 4, 2.6, 1.6, 0, 0, 7); c.fill(); }
  c.beginPath(); if (muede) { c.arc(x, y + 6, 1.6, 0, 7); c.stroke(); } else { c.arc(x, y + 3.6, 3, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
}
export function zeichneWesen(c, w, o = {}) {
  const t = o.t || 0, gross = !!o.gross, muede = !!o.muede;
  const s = gross ? 1.32 : 1; const hupf = o.still ? 0 : Math.abs(Math.sin(t * (muede ? 1.5 : 4))) * (muede ? 0.5 : 2.2);
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  if (!o.ohneSchatten) { c.fillStyle = 'rgba(20,30,20,.25)'; c.beginPath(); c.ellipse(0, 0, 13 * s, 4 * s, 0, 0, 7); c.fill(); }
  c.scale((o.blick || 1) * s, s); c.translate(0, -hupf);
  if (gross) { c.save(); c.globalAlpha = 0.35 + 0.15 * Math.sin(t * 3); c.fillStyle = '#fff3a0'; c.beginPath(); c.arc(0, -14, 19, 0, 7); c.fill(); c.restore(); }
  // Füßchen
  if (!['schnecke', 'fisch', 'wolke', 'tropfen'].includes(w.form)) { pfad(c, dunkler(w.farbe), (k) => { k.ellipse(-6, -1, 4, 2.4, 0, 0, 7); }, 1.6); pfad(c, dunkler(w.farbe), (k) => { k.ellipse(6, -1, 4, 2.4, 0, 0, 7); }, 1.6); }
  koerper(c, w.form, w.farbe, w.bauch, t); deko(c, w.deko, w.farbe, t, gross); gesicht(c, w.form, t, muede);
  if (gross) { pfad(c, '#ffe14a', (k) => { k.moveTo(-7, -28); k.lineTo(-5, -34); k.lineTo(-2, -30); k.lineTo(0, -36); k.lineTo(2, -30); k.lineTo(5, -34); k.lineTo(7, -28); k.closePath(); }, 1.6); }
  c.restore();
  if (muede && !o.still) { c.save(); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 3; c.font = '900 10px "Philosopher", serif'; for (let i = 0; i < 3; i++) { const p = ((t * 0.6 + i / 3) % 1); c.globalAlpha = 1 - p; const zx = 10 + p * 10, zy = -32 * s - p * 14; c.strokeText('z', zx, zy); c.fillText('z', zx, zy); } c.restore(); }
}
/** Wesen mittig in eine Fläche (Karte, Sammelbuch) zeichnen. */
export function wesenBild(cv, w, o = {}) {
  const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
  const s = Math.min(cv.width, cv.height) / (o.gross ? 62 : 50);
  x.translate(cv.width / 2, cv.height * 0.86); x.scale(s, s);
  if (o.schatten) { x.globalAlpha = 0.28; x.filter = 'brightness(0)'; }
  zeichneWesen(x, w, { ...o, still: true });
  x.filter = 'none'; x.globalAlpha = 1; x.setTransform(1, 0, 0, 1, 0, 0);
}
/** Leuchtende Station im Boden (Welt-Koordinaten, Fußpunkt). */
export function zeichneStation(c, st, t) {
  const p = 0.5 + 0.5 * Math.sin(t * 3 + st.x * 0.01);
  c.save(); c.lineJoin = 'round';
  c.globalAlpha = 0.35 + 0.3 * p; c.fillStyle = st.farbe; c.beginPath(); c.ellipse(0, 0, 26 + p * 4, 10 + p * 1.5, 0, 0, 7); c.fill(); c.globalAlpha = 1;
  pfad(c, '#fff8e8', (k) => k.ellipse(0, 0, 19, 7, 0, 0, 7), 2.4);
  pfad(c, st.farbe, (k) => k.ellipse(0, -1, 13, 4.6, 0, 0, 7), 2);
  // schwebendes Symbol
  c.translate(0, -30 - p * 4);
  pfad(c, '#fff8e8', (k) => k.arc(0, 0, 12, 0, 7), 2.4);
  symbol(c, st.id, st.farbe);
  for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1; c.fillStyle = '#fff3a0'; c.beginPath(); c.arc(Math.cos(a) * 17, Math.sin(a) * 6 + 6, 1.8, 0, 7); c.fill(); }
  c.restore();
}
export function symbol(c, id, farbe) {
  switch (id) {
    case 'malen': pfad(c, farbe, (k) => { k.moveTo(-6, 6); k.lineTo(4, -6); k.lineTo(7, -3); k.lineTo(-3, 8); k.closePath(); }, 1.8); pfad(c, '#1b1410', (k) => { k.moveTo(-6, 6); k.lineTo(-7, 8.5); k.lineTo(-3, 8); }, 1.2); break;
    case 'ausmalen': pfad(c, farbe, (k) => { k.moveTo(-6, -2); k.lineTo(0, -8); k.lineTo(6, -2); k.lineTo(0, 4); k.closePath(); }, 1.8); pfad(c, '#7ab8ff', (k) => k.arc(4, 5, 3, 0, 7), 1.4); break;
    case 'memory': pfad(c, farbe, (k) => k.rect(-8, -6, 7, 11), 1.6); pfad(c, '#fff', (k) => k.rect(1, -6, 7, 11), 1.6); break;
    case 'sterne': pfad(c, farbe, (k) => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 3.6 : 8.5; const a = -Math.PI / 2 + (i * Math.PI) / 5; k.lineTo(Math.cos(a) * r, Math.sin(a) * r); } k.closePath(); }, 1.6); break;
    case 'punkte': c.fillStyle = '#1b1410'; for (const [x, y] of [[-6, 4], [0, -6], [6, 4]]) { c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); } pfad(c, null, (k) => { k.moveTo(-6, 4); k.lineTo(0, -6); k.lineTo(6, 4); }, 1.4); break;
    default:
  }
}
