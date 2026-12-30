// Segeln · Logik ohne Browser. Sanftes Segeln: kein Scheitern, keine Strafuhr, Sterne und Muscheln kommen wieder.
export const WELT = { w: 1600, h: 1200 };
export const INSELN = [
  { id: 'muschel', name: 'Muschel-Insel', x: 340, y: 280, r: 78, farbe: '#f6c56b' },
  { id: 'stern', name: 'Sternen-Insel', x: 1120, y: 340, r: 86, farbe: '#8fe0a0' },
  { id: 'palme', name: 'Palmen-Insel', x: 860, y: 900, r: 92, farbe: '#f2a36b' },
];

const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const wickel = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function streu(n, art, rnd) {
  const l = [];
  for (let i = 0; i < n; i++) {
    l.push({ id: art + i, art, x: 80 + rnd() * (WELT.w - 160), y: 80 + rnd() * (WELT.h - 160), da: true, t: 0 });
  }
  return l;
}

export function neueFahrt(zufall = Math.random) {
  const rnd = typeof zufall === 'function' ? zufall : Math.random;
  return {
    boot: { x: 800, y: 620, winkel: -Math.PI / 2, tempo: 70 },
    wind: { winkel: -0.4, staerke: 1 },
    sterne: streu(8, 'stern', rnd),
    muscheln: streu(8, 'muschel', rnd),
    inseln: INSELN.map((i) => ({ ...i, besucht: false })),
    sterneZahl: 0,
    muschelZahl: 0,
    zeit: 0,
    meldung: '',
    gesammelt: [],
  };
}

/** steuer: { zielX, zielY } in Weltkoordinaten oder { dreh: -1..1 }. opt.koop: Funde bleiben weg, bis der Raum sie zurücksetzt. */
export function schritt(fahrt, dt, steuer = {}, opt = {}) {
  const d = Math.max(0, Math.min(0.05, dt || 0));
  fahrt.zeit += d;
  fahrt.gesammelt = [];
  if (!opt.koop) fahrt.wind.winkel = wickel(fahrt.wind.winkel + d * 0.12);
  const b = fahrt.boot;
  if (steuer.zielX != null && steuer.zielY != null) {
    const ziel = Math.atan2(steuer.zielY - b.y, steuer.zielX - b.x);
    b.winkel = wickel(b.winkel + wickel(ziel - b.winkel) * Math.min(1, d * 3.2));
  } else if (steuer.dreh) {
    b.winkel = wickel(b.winkel + steuer.dreh * d * 1.8);
  }
  const mitWind = Math.cos(wickel(b.winkel - fahrt.wind.winkel));
  const tempo = 58 + 28 * fahrt.wind.staerke * (0.55 + 0.45 * Math.max(0, mitWind));
  b.tempo = tempo;
  b.x = klemme(b.x + Math.cos(b.winkel) * tempo * d, 36, WELT.w - 36);
  b.y = klemme(b.y + Math.sin(b.winkel) * tempo * d, 36, WELT.h - 36);

  const sammle = (liste, art) => {
    for (const s of liste) {
      if (!s.da) { if (!opt.koop) { s.t -= d; if (s.t <= 0) { s.da = true; } } continue; }
      if (Math.hypot(s.x - b.x, s.y - b.y) < 34) {
        s.da = false; s.t = opt.koop ? 0 : 4.5;
        if (art === 'stern') fahrt.sterneZahl++; else fahrt.muschelZahl++;
        fahrt.meldung = art === 'stern' ? 'Stern!' : 'Muschel!';
        fahrt.gesammelt.push({ id: s.id, art });
      }
    }
  };
  sammle(fahrt.sterne, 'stern');
  sammle(fahrt.muscheln, 'muschel');

  for (const ins of fahrt.inseln) {
    const dist = Math.hypot(ins.x - b.x, ins.y - b.y);
    if (dist < ins.r + 28) {
      // Insel ist weich: Boot gleitet am Rand entlang, kein Schaden.
      if (dist > 1) { b.x = ins.x + (b.x - ins.x) / dist * (ins.r + 28); b.y = ins.y + (b.y - ins.y) / dist * (ins.r + 28); }
      if (!ins.besucht) { ins.besucht = true; fahrt.meldung = ins.name + '!'; fahrt.gesammelt.push({ id: ins.id, art: 'insel' }); }
    }
  }
  return fahrt;
}

export function windName(winkel) {
  const a = ((winkel % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const namen = ['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten'];
  return namen[Math.round(a / (Math.PI / 4)) % 8];
}
