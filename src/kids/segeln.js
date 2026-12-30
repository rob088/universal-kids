// Segeln · Vollbild-Minispiel für Kinder. Tippen steuert das Boot. Wind als Pfeil. Kein Verlieren, keine Strafuhr.
import { neueFahrt, schritt, windName, WELT } from './segeln-logik.js';

const dprVon = (lite) => (lite ? 1 : Math.min(1.5, window.devicePixelRatio || 1));

export function createSegeln(root, { ton, lite = false, onZu, raum, charakterName = () => 'Maya', figur = () => 'maya' } = {}) {
  const lage = document.createElement('div');
  lage.className = 'k-segeln'; lage.hidden = true; lage.setAttribute('role', 'dialog'); lage.setAttribute('aria-label', 'Segeln');
  lage.innerHTML = '<div class="k-segeln-kopf"><b>Segeln</b><span class="k-segeln-zahl"></span><button type="button" class="k-btn k-gelb k-segeln-zu">Zurück</button></div>'
    + '<canvas class="k-segeln-meer"></canvas>'
    + '<div class="k-segeln-wind"><canvas width="88" height="88"></canvas><span>Wind</span></div>'
    + '<div class="k-segeln-steuer"><button type="button" class="k-btn k-blau k-segeln-links" aria-label="Nach links">◀</button><button type="button" class="k-btn k-blau k-segeln-rechts" aria-label="Nach rechts">▶</button></div>'
    + '<p class="k-segeln-ziel"></p>'
    + '<p class="k-segeln-tipp">Tippe aufs Wasser. Sammle Sterne und Muscheln. Besuche die Inseln.</p>';
  root.appendChild(lage);
  const cv = lage.querySelector('.k-segeln-meer');
  const windCv = lage.querySelector('.k-segeln-wind canvas');
  const zahl = lage.querySelector('.k-segeln-zahl');
  const tipp = lage.querySelector('.k-segeln-tipp');
  let fahrt = null, raf = 0, letzt = 0, ziel = null, dreh = 0, offen = false, pauseHintergrund = false;
  const koop = () => !!(raum && raum.bereit);
  const zielEl = lage.querySelector('.k-segeln-ziel');

  const malWind = () => {
    const x = windCv.getContext('2d'); x.clearRect(0, 0, 88, 88);
    x.fillStyle = '#fff8e8'; x.beginPath(); x.arc(44, 44, 38, 0, 7); x.fill();
    x.strokeStyle = '#1b1410'; x.lineWidth = 4; x.stroke();
    if (!fahrt) return;
    x.save(); x.translate(44, 44); x.rotate(fahrt.wind.winkel);
    x.fillStyle = '#2f86c8'; x.beginPath(); x.moveTo(26, 0); x.lineTo(-10, -12); x.lineTo(-4, 0); x.lineTo(-10, 12); x.closePath(); x.fill(); x.stroke();
    x.restore();
    lage.querySelector('.k-segeln-wind span').textContent = 'Wind ' + windName(fahrt.wind.winkel);
  };

  function groesse() {
    const d = dprVon(lite); const r = cv.getBoundingClientRect();
    cv.width = Math.max(10, Math.round(r.width * d)); cv.height = Math.max(10, Math.round(r.height * d));
  }

  function weltZuBild(x, y) {
    const s = Math.min(cv.width / WELT.w, cv.height / WELT.h);
    const ox = (cv.width - WELT.w * s) / 2, oy = (cv.height - WELT.h * s) / 2;
    return { x: ox + x * s, y: oy + y * s, s };
  }

  function zeichne() {
    const x = cv.getContext('2d'); const d = dprVon(lite);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = '#4eb3e0'; x.fillRect(0, 0, cv.width, cv.height);
    if (!fahrt) return;
    const t = fahrt.zeit;
    x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 2 * d;
    for (let i = 0; i < 18; i++) {
      const yy = ((i * 70 + t * 18) % (cv.height + 40)) - 20;
      x.beginPath(); x.moveTo(0, yy); for (let xx = 0; xx < cv.width; xx += 28) x.quadraticCurveTo(xx + 14, yy + Math.sin(xx / 30 + t + i) * 6, xx + 28, yy); x.stroke();
    }
    for (const ins of fahrt.inseln) {
      const p = weltZuBild(ins.x, ins.y);
      x.fillStyle = ins.farbe; x.strokeStyle = '#1b1410'; x.lineWidth = 4;
      x.beginPath(); x.ellipse(p.x, p.y, ins.r * p.s, ins.r * 0.72 * p.s, 0, 0, 7); x.fill(); x.stroke();
      x.fillStyle = '#2f8a3a'; x.beginPath(); x.arc(p.x, p.y - 8 * p.s, 16 * p.s, 0, 7); x.fill();
      const name = ins.besucht ? '★ ' + ins.name : ins.name;
      x.font = `800 ${Math.round(15 * d)}px Philosopher, serif`; x.textAlign = 'center';
      const tw = x.measureText(name).width;
      const lx = Math.max(tw / 2 + 8, Math.min(cv.width - tw / 2 - 8, p.x));
      const ly = Math.max(18 * d, p.y - ins.r * 0.72 * p.s - 10 * d);
      x.fillStyle = 'rgba(255,248,232,.92)'; x.fillRect(lx - tw / 2 - 6, ly - 14 * d, tw + 12, 20 * d);
      x.fillStyle = '#1b1410'; x.fillText(name, lx, ly);
    }
    const maleFund = (s, farbe, stern) => {
      if (!s.da) return; const p = weltZuBild(s.x, s.y);
      x.save(); x.translate(p.x, p.y + Math.sin(t * 3 + s.x) * 3); x.fillStyle = farbe; x.strokeStyle = '#1b1410'; x.lineWidth = 3;
      if (stern) { x.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; const r = i ? 11 * d : 11 * d; x.lineTo(Math.cos(a) * 12 * d, Math.sin(a) * 12 * d); x.lineTo(Math.cos(a + Math.PI / 5) * 5 * d, Math.sin(a + Math.PI / 5) * 5 * d); } x.closePath(); }
      else { x.beginPath(); x.ellipse(0, 0, 11 * d, 8 * d, 0.4, 0, 7); }
      x.fill(); x.stroke(); x.restore();
    };
    fahrt.sterne.forEach((s) => maleFund(s, '#ffe14a', true));
    fahrt.muscheln.forEach((s) => maleFund(s, '#ffc2dc', false));
    const b = weltZuBild(fahrt.boot.x, fahrt.boot.y);
    x.save(); x.translate(b.x, b.y); x.rotate(fahrt.boot.winkel);
    x.fillStyle = '#c9843a'; x.strokeStyle = '#1b1410'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(22 * d, 0); x.lineTo(-16 * d, 12 * d); x.lineTo(-12 * d, 0); x.lineTo(-16 * d, -12 * d); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -26 * d); x.lineTo(16 * d, -6 * d); x.closePath(); x.fill(); x.stroke();
    x.restore();
    if (raum) for (const p of raum.andere('segeln')) {
      const o = weltZuBild(p.x, p.y);
      x.save(); x.translate(o.x, o.y); x.rotate(p.winkel || 0);
      x.fillStyle = '#7ad0ff'; x.strokeStyle = '#1b1410'; x.lineWidth = 3;
      x.beginPath(); x.moveTo(22 * d, 0); x.lineTo(-16 * d, 12 * d); x.lineTo(-12 * d, 0); x.lineTo(-16 * d, -12 * d); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#fff8e8'; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -26 * d); x.lineTo(16 * d, -6 * d); x.closePath(); x.fill(); x.stroke();
      x.restore();
      x.fillStyle = '#1b1410'; x.font = `800 ${Math.round(13 * d)}px Philosopher, serif`; x.textAlign = 'center';
      x.fillText(p.charakterName || 'Familie', o.x, o.y - 32 * d);
    }
    zahl.textContent = '⭐ ' + fahrt.sterneZahl + '   🐚 ' + fahrt.muschelZahl + '   🏝️ ' + fahrt.inseln.filter((i) => i.besucht).length + '/3';
    if (zielEl) {
      const z = raum && raum.stand().ziel;
      zielEl.textContent = koop() && z
        ? `Zusammen: ${z.sterneIst}/${z.sterne} Sterne · ${z.muschelIst}/${z.muscheln} Muscheln · ${z.inselnIst}/${z.inseln} Inseln`
        : 'Allein segeln. Mit der Familie wird alles gemeinsam gezählt.';
    }
  }

  function bildZuWelt(clientX, clientY) {
    const r = cv.getBoundingClientRect(); const d = dprVon(lite);
    const px = (clientX - r.left) * (cv.width / r.width), py = (clientY - r.top) * (cv.height / r.height);
    const s = Math.min(cv.width / WELT.w, cv.height / WELT.h);
    const ox = (cv.width - WELT.w * s) / 2, oy = (cv.height - WELT.h * s) / 2;
    return { x: (px - ox) / s, y: (py - oy) / s };
  }

  function loop(now) {
    if (!offen) return;
    raf = requestAnimationFrame(loop);
    if (pauseHintergrund || document.hidden) { letzt = now; return; }
    const dt = Math.min(0.05, (now - letzt) / 1000); letzt = now;
    const steuer = ziel ? { zielX: ziel.x, zielY: ziel.y } : { dreh };
    const vorher = fahrt.meldung;
    if (koop() && raum.stand().segeln) {
      const s = raum.stand().segeln;
      if (s.wind) fahrt.wind = s.wind;
      if (Array.isArray(s.sterne)) fahrt.sterne = s.sterne;
      if (Array.isArray(s.muscheln)) fahrt.muscheln = s.muscheln;
      if (Array.isArray(s.inseln)) fahrt.inseln = fahrt.inseln.map((ins) => ({ ...ins, besucht: !!(s.inseln.find((x) => x.id === ins.id) || {}).besucht || ins.besucht }));
      if (s.sterneZahl != null) fahrt.sterneZahl = s.sterneZahl;
      if (s.muschelZahl != null) fahrt.muschelZahl = s.muschelZahl;
    }
    schritt(fahrt, dt, steuer, { koop: koop() });
    if (raum) raum.pos({ spiel: 'segeln', x: fahrt.boot.x, y: fahrt.boot.y, winkel: fahrt.boot.winkel, figur: figur() });
    if (koop() && fahrt.gesammelt) for (const g of fahrt.gesammelt) raum.collect(g.id, g.art);
    if (fahrt.meldung && fahrt.meldung !== vorher) {
      tipp.textContent = fahrt.meldung; ton && ton.stern && ton.stern();
      fahrt.meldung = '';
    }
    zeichne(); malWind();
  }

  const setzenZiel = (e) => { ziel = bildZuWelt(e.clientX, e.clientY); };
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); cv.setPointerCapture(e.pointerId); setzenZiel(e); });
  cv.addEventListener('pointermove', (e) => { if (ziel) setzenZiel(e); });
  const zielWeg = () => { ziel = null; };
  cv.addEventListener('pointerup', zielWeg); cv.addEventListener('pointercancel', zielWeg);
  lage.querySelector('.k-segeln-links').addEventListener('pointerdown', (e) => { e.preventDefault(); dreh = -1; });
  lage.querySelector('.k-segeln-rechts').addEventListener('pointerdown', (e) => { e.preventDefault(); dreh = 1; });
  const drehWeg = () => { dreh = 0; };
  lage.querySelector('.k-segeln-links').addEventListener('pointerup', drehWeg);
  lage.querySelector('.k-segeln-rechts').addEventListener('pointerup', drehWeg);
  lage.querySelector('.k-segeln-links').addEventListener('pointerleave', drehWeg);
  lage.querySelector('.k-segeln-rechts').addEventListener('pointerleave', drehWeg);
  lage.querySelector('.k-segeln-zu').addEventListener('click', (e) => { e.stopPropagation(); api.zu(); });
  lage.addEventListener('pointerdown', (e) => e.stopPropagation());
  addEventListener('resize', () => { if (offen) { groesse(); zeichne(); } });
  document.addEventListener('visibilitychange', () => { pauseHintergrund = document.hidden; });

  const api = {
    get offen() { return offen; },
    get fahrt() { return fahrt; },
    auf() {
      offen = true; lage.hidden = false; fahrt = neueFahrt(); ziel = null; dreh = 0;
      if (raum) raum.join('segeln', charakterName(), figur());
      tipp.textContent = 'Tippe aufs Wasser. Sammle Sterne und Muscheln. Besuche die Inseln.';
      requestAnimationFrame(() => { groesse(); zeichne(); malWind(); letzt = performance.now(); raf = requestAnimationFrame(loop); });
    },
    zu() {
      if (!offen) return; offen = false; lage.hidden = true; cancelAnimationFrame(raf); ziel = null; dreh = 0;
      if (raum) raum.join('welt', charakterName(), figur());
      onZu && onZu(fahrt);
    },
  };
  return api;
}
