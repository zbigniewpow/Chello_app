/**
 * Rozpoznawanie wysokości pojedynczego dźwięku metodą YIN.
 * Zakres dobrany do wiolonczeli w pierwszej pozycji (C2 = 65 Hz, D4 = 294 Hz).
 * Sygnał jest najpierw rozrzedzany do ok. 22 kHz, żeby starszy sprzęt nadążał.
 */
export interface Odczyt { hz: number | null; glosnosc: number }
const MIN_HZ = 58, MAX_HZ = 700, PROG = 0.15, CISZA = 0.006;

export function rozpoznaj(buf: Float32Array, probkowanie: number): Odczyt {
  const co = Math.max(1, Math.floor(probkowanie / 20000)), sr = probkowanie / co, len = Math.floor(buf.length / co);
  const x = new Float32Array(len);
  let srednia = 0;
  for (let i = 0; i < len; i++) { let s = 0; for (let j = 0; j < co; j++) s += buf[i * co + j]; x[i] = s / co; srednia += x[i]; }
  srednia /= len;
  let moc = 0;
  for (let i = 0; i < len; i++) { x[i] -= srednia; moc += x[i] * x[i]; }
  const glosnosc = Math.sqrt(moc / len);
  if (glosnosc < CISZA) return { hz: null, glosnosc };

  const tMax = Math.min(Math.floor(sr / MIN_HZ), len >> 1), tMin = Math.floor(sr / MAX_HZ), W = len - tMax;
  const d = new Float32Array(tMax + 1);
  d[0] = 1;
  let suma = 0;
  for (let t = 1; t <= tMax; t++) {
    let s = 0;
    for (let i = 0; i < W; i++) { const r = x[i] - x[i + t]; s += r * r; }
    suma += s;
    d[t] = suma > 0 ? (s * t) / suma : 1;
  }
  for (let t = tMin; t < tMax; t++) {
    if (d[t] >= PROG) continue;
    while (t + 1 < tMax && d[t + 1] < d[t]) t++;
    const a = d[t - 1], b = d[t], c = d[t + 1], m = a - 2 * b + c;
    return { hz: sr / (t + (m ? (a - c) / (2 * m) : 0)), glosnosc };
  }
  return { hz: null, glosnosc };
}
