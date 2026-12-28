import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { KLATKI, przejscie, wartosc, type Cecha, type Dane, type Warstwa } from '../widoki/przejscie';

const K = new URL('../animacje/', import.meta.url), nazwy = readdirSync(K).map(n => n.replace('.json', ''));
const wez = (n: string): Dane => JSON.parse(readFileSync(new URL(n + '.json', K), 'utf8'));
const GESTY = /(gra|taniec|machanie|skok|jedzenie)$/;
/** Położenie punktu (0, 0) warstwy i jej osi na obrazie, razem z rodzicami. */
function macierz(d: Dane, w: Warstwa, t: number): number[] {
  const v = (c: Cecha) => wartosc(c, t) as number[], r = ((wartosc(w.ks.r, t) as number) * Math.PI) / 180, [sx, sy] = v(w.ks.s).map(q => q / 100), [ax, ay] = v(w.ks.a), [px, py] = v(w.ks.p);
  const a = Math.cos(r) * sx, b = Math.sin(r) * sx, c = -Math.sin(r) * sy, e = Math.cos(r) * sy, m = [a, b, c, e, px - a * ax - c * ay, py - b * ax - e * ay];
  if (!w.parent) return m;
  const [A, B, C, D, E, F] = macierz(d, d.layers.find(x => x.ind === w.parent)!, t);
  return [A * m[0] + C * m[1], B * m[0] + D * m[1], A * m[2] + C * m[3], B * m[2] + D * m[3], A * m[4] + C * m[5] + E, B * m[4] + D * m[5] + F];
}
/** Gdzie na obrazie leży punkt zaczepienia każdej widocznej warstwy. */
function punkty(d: Dane, t: number) {
  const w: Record<string, number[]> = {};
  for (const l of d.layers) { if (!l.shapes || (wartosc(l.ks.o, t) as number) < 50) continue; const [a, b, c, e, x, y] = macierz(d, l, t), [q, r] = wartosc(l.ks.a, t) as number[]; w[l.nm] = [a * q + c * r + x, b * q + e * r + y]; }
  return w;
}
const blisko = (a: Record<string, number[]>, b: Record<string, number[]>, o: string) => {
  expect(Object.keys(a).sort(), o).toEqual(Object.keys(b).sort());
  for (const n in a) expect(Math.hypot(a[n][0] - b[n][0], a[n][1] - b[n][1]), o + ' ' + n).toBeLessThan(0.05);
};

describe('przejścia między animacjami', () => {
  it('zapętlone animacje kończą się tam, gdzie się zaczęły', () => {
    for (const n of nazwy) if (!GESTY.test(n) || n.endsWith('taniec')) { const d = wez(n); blisko(punkty(d, 0), punkty(d, d.op), n); }
  });
  for (const kto of ['wiola', 'basik']) it(`${kto}: z każdej animacji do każdej innej bez skoku`, () => {
    const moje = nazwy.filter(n => n.startsWith(kto)).map(n => [n, wez(n)] as const);
    for (const [a, A] of moje) for (const [b, B] of moje) for (const t of [0, Math.floor(A.op * 0.4), A.op - 1]) {
      const m = przejscie(A, t, B, 0), o = `${a}@${t} do ${b}`;
      blisko(punkty(m, 0), punkty(A, t), o + ' początek');
      blisko(punkty(m, KLATKI), punkty(B, 0), o + ' koniec');
      expect(new Set(m.layers.map(w => w.ind)).size, o).toBe(m.layers.length);
      expect(m.layers.every(w => !w.parent || m.layers.some(x => x.ind === w.parent)), o).toBe(true);
    }
  });
  for (const kto of ['wiola', 'basik']) it(`${kto}: zjedzona nutka nie wraca z pyszczka do łapki`, () => {
    const J = wez(kto + '-jedzenie');
    for (const t of [20, 27, 35, 71]) {
      const m = przejscie(J, t, J, 0), start = punkty(J, 0).nutka, skala = (w: Warstwa, k: number) => (wartosc(w.ks.s, k) as number[])[0];
      const nutki = m.layers.filter(w => w.nm === 'nutka');
      for (const w of nutki) for (let k = 0; k <= KLATKI; k++) {
        if (skala(w, k) < 1 || (wartosc(w.ks.o, k) as number) < 1) continue;
        const [, , , , x, y] = macierz(m, { ...w, ks: { ...w.ks, a: { a: 0, k: [0, 0, 0] } } }, k), stara = k < 6 && t < 31;
        if (!stara) expect(Math.hypot(x - start[0], y - start[1]), `${t}/${k}`).toBeLessThan(1);
      }
      expect(nutki.some(w => skala(w, KLATKI) > 99)).toBe(true);
    }
  });
  it('przerwane przejście też zaczyna się od bieżącej pozy', () => {
    const m = przejscie(wez('wiola-sen'), 40, wez('wiola-skok'), 0), n = przejscie(m, 2, wez('wiola-gra'), 0);
    blisko(punkty(n, 0), punkty(m, 2), 'początek');
    blisko(punkty(n, KLATKI), punkty(wez('wiola-gra'), 0), 'koniec');
    expect(n.layers.length).toBeLessThan(60);
  });
});
