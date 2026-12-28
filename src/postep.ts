import type { Rodzaj } from './widoki/rysunki';
/** Postęp dziecka. Na razie tylko na tym urządzeniu; Firebase podłączymy w miejscu wczytaj/zapisz. */
export interface Postep { maskotka: Rodzaj | null; ukonczone: number[]; /** data RRRR-MM-DD -> sekundy ćwiczenia */ dni: Record<string, number> }
const KLUCZ = 'wiolonczela-postep-1';
export const pusty = (): Postep => ({ maskotka: null, ukonczone: [], dni: {} });
export function wczytaj(): Postep {
  try { return { ...pusty(), ...JSON.parse(localStorage.getItem(KLUCZ) || '{}') }; } catch { return pusty(); }
}
export function zapisz(p: Postep) { try { localStorage.setItem(KLUCZ, JSON.stringify(p)); } catch { /* tryb prywatny: gramy bez zapisu */ } }
export function data(d: Date) { const z = (n: number) => (n < 10 ? '0' : '') + n; return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; }
/** Siedem dat bieżącego tygodnia, od poniedziałku. */
export function tydzien(dzis: Date): string[] {
  const pn = (dzis.getDay() + 6) % 7;
  return [0, 1, 2, 3, 4, 5, 6].map(i => data(new Date(dzis.getFullYear(), dzis.getMonth(), dzis.getDate() - pn + i)));
}
export function ukoncz(p: Postep, lekcja: number, sekundy: number, kiedy: Date): Postep {
  const d = data(kiedy);
  return { ...p, ukonczone: p.ukonczone.includes(lekcja) ? p.ukonczone : p.ukonczone.concat(lekcja), dni: { ...p.dni, [d]: (p.dni[d] || 0) + Math.max(1, Math.round(sekundy)) } };
}
export const etap = (p: Postep) => (p.ukonczone.length < 4 ? 1 : p.ukonczone.length < 10 ? 2 : 3);
/** Pierwsza nieukończona lekcja; dalsze są jeszcze zamknięte. */
export const nastepna = (p: Postep, ile: number) => { for (let i = 0; i < ile; i++) if (!p.ukonczone.includes(i)) return i; return ile - 1; };
