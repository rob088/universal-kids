// Universal Kids · sanfte Töne, im Browser erzeugt (WebAudio, keine Klangdateien, nichts aus dem Netz).
// Erst nach der ersten Berührung oder dem ersten Klick hörbar (Browser-Regel). Ein-/Aus-Schalter wird lokal gemerkt.
import { SPEICHER_TON } from './logik.js';
export function createTon(speicher) {
  let ac = null; let an = true; try { an = (speicher && speicher.getItem(SPEICHER_TON)) !== 'aus'; } catch (_) { /* */ }
  const entsperren = () => { if (ac || !an) return; try { const A = window.AudioContext || window.webkitAudioContext; if (A) { ac = new A(); if (ac.state === 'suspended') ac.resume(); } } catch (_) { ac = null; } };
  addEventListener('pointerdown', entsperren, { passive: true }); addEventListener('keydown', entsperren);
  function ton(freq, dauer = 0.16, typ = 'sine', laut = 0.08, wann = 0) {
    if (!an || !ac) return; const t = ac.currentTime + wann;
    const o = ac.createOscillator(), g = ac.createGain(); o.type = typ; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dauer + 0.05);
  }
  const folge = (l, abst = 0.09, typ = 'triangle') => l.forEach((f, i) => ton(f, 0.18, typ, 0.07, i * abst));
  return {
    get an() { return an; }, get bereit() { return !!ac; },
    schalten() { an = !an; try { speicher && speicher.setItem(SPEICHER_TON, an ? 'an' : 'aus'); } catch (_) { /* */ } if (an) entsperren(); return an; },
    klick: () => ton(660, 0.08, 'triangle', 0.05),
    pling: () => folge([784, 1047]),
    treffer: () => folge([523, 659, 784], 0.07),
    daneben: () => ton(330, 0.18, 'sine', 0.05),
    freund: () => folge([523, 659, 784, 1047, 1319], 0.1),
    stern: () => ton(1175 + Math.random() * 200, 0.12, 'triangle', 0.05),
    gaehnen: () => { ton(392, 0.35, 'sine', 0.05); ton(330, 0.4, 'sine', 0.04, 0.25); },
    entwicklung: () => folge([523, 587, 659, 784, 880, 1047, 1175, 1319], 0.08),
    _entsperren: entsperren,
  };
}
