/** Opieka nad maskotką. Wartości najedzenia i humoru dotyczą chwili "kiedy", a potem powoli maleją. */
export interface Opieka { nutki: number; najedzenie: number; humor: number; /** ms; 0 = nikt jeszcze się nie opiekował */ kiedy: number }
export type Samopoczucie = 'spi' | 'teskni' | 'glodna' | 'wesola';
export const nowaOpieka = (): Opieka => ({ nutki: 3, najedzenie: 60, humor: 70, kiedy: 0 });
/** Poniżej tego poziomu nic nie spada: maskotka nie choruje i nie znika. */
export const DNO = 20;
const NA_GODZINE = { najedzenie: 1.2, humor: 0.8 }, MAX_NUTEK = 99;

const spadek = (v: number, godziny: number, tempo: number) => Math.max(Math.min(v, DNO), v - godziny * tempo);
export function teraz(o: Opieka, ms: number): Opieka {
  const h = o.kiedy ? Math.max(0, ms - o.kiedy) / 3600000 : 0;
  return { nutki: o.nutki, najedzenie: spadek(o.najedzenie, h, NA_GODZINE.najedzenie), humor: spadek(o.humor, h, NA_GODZINE.humor), kiedy: ms };
}
const plus = (v: number, ile: number) => Math.min(100, v + ile);
/** Zwraca null, gdy nie ma nutek albo maskotka jest najedzona, żeby nutka się nie zmarnowała. */
export function nakarm(o: Opieka, ms: number): Opieka | null {
  const t = teraz(o, ms);
  return t.nutki < 1 || t.najedzenie > 95 ? null : { ...t, nutki: t.nutki - 1, najedzenie: plus(t.najedzenie, 15), humor: plus(t.humor, 3) };
}
export const poglaszcz = (o: Opieka, ms: number): Opieka => { const t = teraz(o, ms); return { ...t, humor: plus(t.humor, 4) }; };
export const zarob = (o: Opieka, ms: number): Opieka => { const t = teraz(o, ms); return { ...t, nutki: Math.min(MAX_NUTEK, t.nutki + 3), humor: plus(t.humor, 15) }; };

export function samopoczucie(o: Opieka, dni: Record<string, number>, kiedy: Date, obudzona: boolean): Samopoczucie {
  const h = kiedy.getHours();
  if ((h >= 21 || h < 6) && !obudzona) return 'spi';
  const ost = Object.keys(dni).sort().pop();
  if (ost) { const [r, m, d] = ost.split('-').map(Number); if ((new Date(kiedy.getFullYear(), kiedy.getMonth(), kiedy.getDate()).getTime() - new Date(r, m - 1, d).getTime()) / 86400000 > 2.5) return 'teskni'; }
  return teraz(o, kiedy.getTime()).najedzenie < 40 ? 'glodna' : 'wesola';
}
