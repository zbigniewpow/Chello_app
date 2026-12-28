import type { Rodzaj } from '../widoki/rysunki';
import { grajTeraz } from './audio';

/** Efekty są liczone na bieżąco, bez plików dźwiękowych. Każdy zwraca swój czas trwania w sekundach. */
export type Efekt = 'glos' | 'smutek' | 'pytanie' | 'sen' | 'jedzenie' | 'skok' | 'granie' | 'czysto' | 'pudlo' | 'gotowe' | 'fanfara';
type Wy = { c: BaseAudioContext; do: AudioNode; t: number };
const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

function obwiednia({ c, do: wy }: Wy, t: number, dl: number, glosno: number, atak: number) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(glosno, t + atak);
  g.gain.setValueAtTime(glosno, t + Math.max(atak, dl * 0.55)); g.gain.linearRampToValueAtTime(0, t + dl);
  g.connect(wy); return g;
}
/** Dzwoneczek: miękki dźwięk, który sam gaśnie. */
function dzwonek(w: Wy, kiedy: number, midi: number, dl = 0.5, glosno = 0.16) {
  const t = w.t + kiedy, g = w.c.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(glosno, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dl);
  g.connect(w.do);
  for (const [razy, ile] of [[1, 1], [3.01, 0.22]]) {
    const o = w.c.createOscillator(), h = w.c.createGain();
    o.type = razy === 1 ? 'triangle' : 'sine'; o.frequency.value = hz(midi) * razy; h.gain.value = ile;
    o.connect(h); h.connect(g); o.start(t); o.stop(t + dl + 0.02);
  }
}
/** Głos zwierzątka: ton przepuszczony przez dwa filtry, które udają otwierający się pyszczek. Punkty: [chwila 0-1, ton, filtr 1, filtr 2]. */
function glosik(w: Wy, kiedy: number, dl: number, punkty: number[][], glosno: number, mruk = 0) {
  const t = w.t + kiedy, o = w.c.createOscillator(), g = obwiednia(w, t, dl, glosno, 0.05);
  o.type = 'sawtooth';
  const suwak = (p: AudioParam, k: number) => punkty.forEach((x, i) => (i ? p.linearRampToValueAtTime(x[k], t + x[0] * dl) : p.setValueAtTime(x[k], t)));
  suwak(o.frequency, 1);
  [2, 3].forEach(k => { const f = w.c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = k === 2 ? 4 : 7; suwak(f.frequency, k); o.connect(f); f.connect(g); });
  if (mruk) {
    const drga = w.c.createOscillator(), ile = w.c.createGain();
    drga.frequency.value = mruk; ile.gain.value = glosno * 0.35; drga.connect(ile); ile.connect(g.gain); drga.start(t); drga.stop(t + dl * 0.9);
  }
  o.start(t); o.stop(t + dl + 0.02);
}
/** Krótki szum: chrupnięcie albo oddech. */
function szum(w: Wy, kiedy: number, dl: number, srodek: number, glosno: number, atak = 0.004) {
  const t = w.t + kiedy, n = Math.ceil(w.c.sampleRate * dl), b = w.c.createBuffer(1, n, w.c.sampleRate), d = b.getChannelData(0), s = w.c.createBufferSource(), f = w.c.createBiquadFilter();
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  f.type = 'bandpass'; f.frequency.value = srodek; f.Q.value = 1.2;
  s.buffer = b; s.connect(f); f.connect(obwiednia(w, t, dl, glosno, atak)); s.start(t);
}
/** Struna szarpnięta albo pociągnięta smyczkiem. */
function struna(w: Wy, kiedy: number, midi: number, dl: number, glosno = 0.16) {
  const t = w.t + kiedy, o = w.c.createOscillator(), f = w.c.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.value = hz(midi); f.type = 'lowpass'; f.frequency.value = 1300;
  o.connect(f); f.connect(obwiednia(w, t, dl, glosno, 0.05)); o.start(t); o.stop(t + dl + 0.02);
}

const KOT = { glos: [[0, 470, 450, 2300], [0.35, 760, 1050, 1700], [1, 430, 500, 1100]], smutek: [[0, 560, 700, 1500], [1, 330, 420, 1000]], pytanie: [[0, 480, 500, 2100], [1, 820, 900, 1900]], mniam: [[0, 420, 350, 1100], [0.5, 560, 900, 1500], [1, 400, 330, 1000]] };
const MIS = { glos: [[0, 165, 380, 950], [0.35, 235, 680, 1250], [1, 150, 380, 850]], smutek: [[0, 190, 500, 1000], [1, 118, 330, 750]], pytanie: [[0, 160, 420, 950], [1, 270, 640, 1300]], mniam: [[0, 150, 330, 850], [0.5, 205, 640, 1150], [1, 140, 320, 800]] };

export function zloz(co: Efekt, k: Rodzaj, w: Wy): number {
  const kot = k === 'wiola', g = kot ? KOT : MIS, glosno = kot ? 0.34 : 0.55, mruk = kot ? 0 : 24;
  switch (co) {
    case 'glos': glosik(w, 0, 0.5, g.glos, glosno, mruk); return 0.5;
    case 'skok': glosik(w, 0, 0.28, g.pytanie, glosno, mruk); dzwonek(w, 0.25, 74, 0.25); dzwonek(w, 0.38, 81, 0.35); return 0.75;
    case 'smutek': glosik(w, 0, 0.75, g.smutek, glosno * 0.8, mruk); return 0.75;
    case 'pytanie': glosik(w, 0, 0.32, g.pytanie, glosno, mruk); return 0.32;
    case 'sen': szum(w, 0, 1.1, 500, 0.3, 0.5); szum(w, 1.4, 1.3, 350, 0.26, 0.4); return 2.7;
    // Chrupnięcia trafiają w ruchy pyszczka w animacji karmienia.
    case 'jedzenie': dzwonek(w, 0.15, 79, 0.3, 0.1); [1.45, 1.78, 2.11].forEach((s, i) => { szum(w, s, 0.09, 1500 - i * 200, 0.3); szum(w, s + 0.1, 0.06, 900, 0.18); }); glosik(w, 2.45, 0.45, g.mniam, glosno, mruk); return 2.9;
    case 'granie': [50, 57, 54, 62].forEach((m, i) => struna(w, i * 0.42, m, i === 3 ? 0.9 : 0.44)); return 2.2;
    case 'czysto': dzwonek(w, 0, 93, 0.16, 0.1); return 0.16;
    case 'pudlo': dzwonek(w, 0, 62, 0.18, 0.18); dzwonek(w, 0.14, 59, 0.25, 0.18); return 0.4;
    case 'gotowe': [74, 78, 81].forEach((m, i) => dzwonek(w, i * 0.09, m, 0.4)); return 0.6;
    case 'fanfara': [62, 66, 69, 74].forEach((m, i) => dzwonek(w, i * 0.14, m, 0.5, 0.17)); [74, 78, 81, 86].forEach((m, i) => dzwonek(w, 0.68 + i * 0.03, m, 1.1, 0.1)); return 1.8;
  }
}

export const GLOSNOSC = 1.8;
const KLUCZ = 'wiolonczela-dzwieki';
let wlaczone = true;
try { wlaczone = localStorage.getItem(KLUCZ) !== '0'; } catch { /* bez pamięci dźwięki są włączone */ }
export const dzwiekiWlaczone = () => wlaczone;
/** Wyłącznik dotyczy tylko efektów. "Posłuchaj nuty" działa zawsze, bo to część ćwiczenia. */
export function ustawDzwieki(tak: boolean) {
  wlaczone = tak;
  try { localStorage.setItem(KLUCZ, tak ? '1' : '0'); } catch { /* zostaje do zamknięcia strony */ }
  if (!tak) ucisz();
}

let ostatni: GainNode | null = null;
/** Nowy efekt wycisza poprzedni, żeby szybkie stukanie nie robiło hałasu. */
function ucisz() { if (ostatni) { ostatni.gain.value = 0; ostatni.disconnect(); ostatni = null; } }
export function efekt(co: Efekt, k: Rodzaj = 'wiola') {
  if (!wlaczone) return;
  try {
    grajTeraz((c, t) => { ucisz(); const g = c.createGain(); g.gain.value = GLOSNOSC; g.connect(c.destination); ostatni = g; return zloz(co, k, { c, do: g, t }); }, co === 'fanfara');
  } catch { /* brak dźwięku nie może zatrzymać aplikacji */ }
}
