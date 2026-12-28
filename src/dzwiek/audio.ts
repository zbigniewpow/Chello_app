import { czestotliwosc } from '../muzyka/nuty';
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

export function zagrajWzor(midi: number) {
  const c = kontekst(), t = c.currentTime, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
  o.type = 'sawtooth'; o.frequency.value = czestotliwosc(midi);
  f.type = 'lowpass'; f.frequency.value = 1100;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.28, t + 0.09);
  g.gain.setValueAtTime(0.28, t + 0.9); g.gain.linearRampToValueAtTime(0, t + 1.25);
  o.connect(f); f.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 1.3);
  wzorDo = Math.max(wzorDo, performance.now() + 1700);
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
