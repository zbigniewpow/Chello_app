import { czestotliwosc } from '../muzyka/nuty';
import { nagranie, wczytaj } from './nagrania';
import { rozpoznaj, type Odczyt } from './wysokosc';

let ctx: AudioContext | null = null;
function kontekst(): AudioContext {
  if (!ctx) { const K = window.AudioContext || (window as any).webkitAudioContext; ctx = new K(); }
  if (ctx!.state !== 'running') void ctx!.resume();
  return ctx!;
}

/** Do tego momentu (performance.now) z głośnika gra wzór albo efekt, więc mikrofon go nie ocenia. */
let wzorDo = 0;
export const graWzor = () => performance.now() < wzorDo;

/** Nagrane nuty wiolonczeli. Pozostałe gra sąsiednie nagranie, przesunięte najwyżej o pół tonu. */
const WIOLONCZELA: Record<number, string> = { 36: 'C2', 38: 'D2', 39: 'Ds2', 41: 'F2', 43: 'G2', 45: 'A2', 47: 'B2', 48: 'C3', 50: 'D3', 51: 'Ds3', 53: 'F3', 54: 'Fs3', 55: 'G3', 57: 'A3', 58: 'As3', 60: 'C4', 61: 'Cs4', 62: 'D4' };
export function probka(midi: number): { nazwa: string; tempo: number } | null {
  for (const d of [0, -1, 1]) if (WIOLONCZELA[midi + d]) return { nazwa: 'wiolonczela-' + WIOLONCZELA[midi + d], tempo: Math.pow(2, -d / 12) };
  return null;
}
export const przygotujDzwieki = () => kontekst();
let wzor: AudioScheduledSourceNode | null = null, nrWzoru = 0;
export function zagrajWzor(midi: number) {
  const c = kontekst(), p = probka(midi), moj = ++nrWzoru;
  wzorDo = Math.max(wzorDo, performance.now() + 1700);
  const start = (z: AudioScheduledSourceNode) => { try { wzor?.stop(); } catch { /* już ucichł */ } wzor = z; z.start(); };
  const zNagrania = () => { const z = c.createBufferSource(); z.buffer = nagranie(p!.nazwa)!; z.playbackRate.value = p!.tempo; z.connect(c.destination); start(z); };
  if (p && nagranie(p.nazwa)) return zNagrania();
  let zagrane = false;
  const raz = (f: () => void) => { if (!zagrane && moj === nrWzoru) { zagrane = true; wzorDo = Math.max(wzorDo, performance.now() + 1700); f(); } };
  // Bez sieci albo przy bardzo wolnym łączu nuta i tak musi zabrzmieć.
  const zastepczo = () => raz(() => {
    const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    o.type = 'sawtooth'; o.frequency.value = czestotliwosc(midi); f.type = 'lowpass'; f.frequency.value = 1100;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.28, t + 0.09); g.gain.setValueAtTime(0.28, t + 0.9); g.gain.linearRampToValueAtTime(0, t + 1.25);
    o.connect(f); f.connect(g); g.connect(c.destination); start(o); o.stop(t + 1.3);
  });
  if (!p) return zastepczo();
  wczytaj(c, p.nazwa).then(() => raz(zNagrania), zastepczo);
  setTimeout(zastepczo, 1200);
}

/** Gra efekt i na ten czas wstrzymuje ocenę z mikrofonu. `graj` zwraca czas trwania w sekundach. */
export function grajTeraz(graj: (c: AudioContext, t: number) => number, poWzorze = false) {
  const c = kontekst(), czekaj = poWzorze ? Math.max(0, wzorDo - performance.now() - 500) : 0, dl = graj(c, c.currentTime + 0.01 + czekaj / 1000);
  wzorDo = Math.max(wzorDo, performance.now() + czekaj + dl * 1000 + 60);
}

export type BladMikrofonu = 'odmowa' | 'brak' | 'nieobslugiwany';
export interface Mikrofon { stop(): void }

/** Wywołuj tylko po kliknięciu. Dźwięk jest analizowany na bieżąco i nigdzie nie jest zapisywany. */
export async function wlaczMikrofon(odbior: (o: Odczyt, ms: number) => void): Promise<Mikrofon> {
  const md = navigator.mediaDevices;
  if (!md || !md.getUserMedia) throw 'nieobslugiwany' as BladMikrofonu;
  const c = kontekst();
  let strumien: MediaStream;
  try {
    // Filtry do rozmów psują dźwięk instrumentu, więc je wyłączamy.
    strumien = await md.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch (e) {
    const n = (e as DOMException).name;
    throw (n === 'NotFoundError' || n === 'DevicesNotFoundError' ? 'brak' : 'odmowa') as BladMikrofonu;
  }
  const zrodlo = c.createMediaStreamSource(strumien), an = c.createAnalyser();
  an.fftSize = 4096; zrodlo.connect(an);
  const buf = new Float32Array(an.fftSize), bajty = typeof (an as any).getFloatTimeDomainData === 'function' ? null : new Uint8Array(buf.length);
  let id = 0, dziala = true;
  const krok = () => {
    if (!dziala) return;
    const t0 = performance.now();
    if (bajty) { an.getByteTimeDomainData(bajty); for (let i = 0; i < buf.length; i++) buf[i] = (bajty[i] - 128) / 128; }
    else an.getFloatTimeDomainData(buf);
    const o = rozpoznaj(buf, c.sampleRate);
    if (!graWzor()) odbior(o, t0);
    // Wolniejszy sprzęt dostaje dłuższe przerwy, żeby ekran się nie zacinał.
    if (dziala) id = window.setTimeout(krok, Math.min(150, Math.max(45, (performance.now() - t0) * 2)));
  };
  krok();
  return { stop() { dziala = false; clearTimeout(id); zrodlo.disconnect(); strumien.getTracks().forEach(s => s.stop()); } };
}
