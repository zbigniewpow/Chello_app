import { describe, expect, it } from 'vitest';
import { NUTY, centy, czestotliwosc, type Klucz } from '../muzyka/nuty';
import { rozpoznaj } from '../dzwiek/wysokosc';
import { Ocena, type Wynik } from '../dzwiek/ocena';

let ziarno = 7;
const los = () => ((ziarno = (ziarno * 16807) % 2147483647) / 2147483647) * 2 - 1;
/** Barwa zbliżona do wiolonczeli w mikrofonie tabletu: słaby ton podstawowy, silne alikwoty, szum. */
function ton(hz: number, sr: number, szum = 0.01) {
  const h = [0.15, 0.6, 0.5, 0.35, 0.25, 0.15, 0.1], b = new Float32Array(4096);
  for (let i = 0; i < b.length; i++) { let s = 0; h.forEach((a, k) => { s += a * Math.sin((2 * Math.PI * hz * (k + 1) * i) / sr + k); }); b[i] = s * 0.12 + los() * szum; }
  return b;
}
describe('wysokość dźwięku', () => {
  for (const sr of [44100, 48000]) for (const k of Object.keys(NUTY) as Klucz[]) it(`${k} przy ${sr} Hz, także rozstrojona`, () => {
    for (const c of [-40, 0, 40]) {
      const hz = rozpoznaj(ton(czestotliwosc(NUTY[k].midi) * Math.pow(2, c / 1200), sr), sr).hz;
      expect(hz).not.toBeNull();
      expect(Math.abs(centy(hz!, NUTY[k].midi) - c)).toBeLessThan(5);
    }
  });
  it('cisza i sam szum nie są dźwiękiem', () => {
    expect(rozpoznaj(new Float32Array(4096), 44100).hz).toBeNull();
    expect(rozpoznaj(new Float32Array(4096).map(() => los() * 0.1), 44100).hz).toBeNull();
  });
});
describe('ocena', () => {
  const D = NUTY.D3.midi, graj = (o: Ocena, c: number | null, od: number, doMs: number, g = 0.1) => {
    let w: Wynik = { stan: 'cisza' };
    for (let t = od; t < doMs; t += 50) { w = o.dodaj({ hz: c === null ? null : czestotliwosc(D) * Math.pow(2, c / 1200), glosnosc: c === null ? 0 : g }, t); if (w.stan === 'czysto') break; }
    return w;
  };
  it('zalicza dopiero utrzymany dźwięk', () => { expect(graj(new Ocena(D), 10, 0, 300).stan).toBe('slucham'); expect(graj(new Ocena(D), 10, 0, 700).stan).toBe('czysto'); });
  it('rozróżnia za nisko, za wysoko i inną nutę', () => {
    expect(graj(new Ocena(D), -50, 0, 900).stan).toBe('nisko');
    expect(graj(new Ocena(D), 50, 0, 900).stan).toBe('wysoko');
    expect(graj(new Ocena(D), 200, 0, 900)).toMatchObject({ stan: 'inna', slysze: 'E' });
  });
  it('chwilowy błąd nie psuje oceny', () => { const o = new Ocena(D); graj(o, 5, 0, 200); o.dodaj({ hz: czestotliwosc(D) * 2, glosnosc: 0.1 }, 200); expect(graj(o, 5, 250, 600).stan).toBe('czysto'); });
  it('powtórzona nuta wymaga nowego dźwięku', () => {
    const o = new Ocena(D, 400, true);
    expect(graj(o, 0, 0, 900).stan).toBe('slucham');
    graj(o, null, 900, 1100);
    expect(graj(o, 0, 1100, 1800).stan).toBe('czysto');
  });
});
