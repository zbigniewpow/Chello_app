import type { Lekcja } from './lekcje';
import { NAJNIZEJ, NAJWYZEJ, NUTY, klucz, odKlucza } from './nuty';

export type Dlugosc = 'e' | 'q' | 'h' | 'w';
export interface NutaMelodii { m: number; /** własny znak nuty; null: taki, jak wynika ze znaków przy kluczu */ z: number | null; r: Dlugosc; takt: boolean }
export interface Melodia { t: string; znaki: number; nuty: NutaMelodii[] }
export const ILE_MELODII = 20, ILE_NUT = 120;
const PAMIETANE = 60;

/** Zapis: tytuł, znaki i nuty w jednym napisie, np. ["Kotek",2,"8q 6q 7e# 5h| 4w="]. */
const ZN: Record<string, number> = { '#': 1, b: -1, '=': 0 };
export const zapisz = (x: Melodia) => JSON.stringify([x.t, x.znaki, x.nuty.map(n => n.m + n.r + (n.z === null ? '' : n.z > 0 ? '#' : n.z < 0 ? 'b' : '=') + (n.takt ? '|' : '')).join(' ')]);
/** Zapis może przyjść z innego urządzenia, więc wszystko jest sprawdzane. Zły zapis daje null. */
export function odczytajZapis(s: string): Melodia | null {
  try {
    const [t, znaki, n] = JSON.parse(s) as [string, number, string];
    if (typeof t !== 'string' || !(Math.abs(znaki) <= 4)) return null;
    const nuty = n.split(' ').slice(0, ILE_NUT).map(x => { const w = /^(-?\d+)([eqhw])([#b=]?)(\|?)$/.exec(x)!; return { m: +w[1], r: w[2] as Dlugosc, z: w[3] ? ZN[w[3]] : null, takt: !!w[4] }; });
    return nuty.every(x => NUTY[kluczNuty(x, znaki)]) ? { t: t.slice(0, 40), znaki, nuty } : null;
  } catch { return null; }
}
export const zmianaNuty = (n: NutaMelodii, znaki: number) => (n.z === null ? odKlucza(n.m, znaki) : n.z);
export const kluczNuty = (n: NutaMelodii, znaki: number) => klucz(n.m, zmianaNuty(n, znaki));
/** Najbliższa nuta, którą da się zagrać w pierwszej pozycji. */
export function wZakresie(n: NutaMelodii, znaki: number): NutaMelodii {
  const w = { ...n, m: Math.max(NAJNIZEJ, Math.min(NAJWYZEJ, n.m)) };
  return NUTY[kluczNuty(w, znaki)] ? w : { ...w, z: 0 };
}
export const jakoLekcja = (x: Melodia): Lekcja => ({ t: x.t, d: 'Melodia ze zdjęcia', tryb: 'graj', nuty: x.nuty.map(n => kluczNuty(n, x.znaki)), rytm: x.nuty.map(n => n.r).join(''), takty: x.nuty.map((n, i) => (n.takt ? i : -1)).filter(i => i >= 0), znaki: x.znaki });

export const lista = (m: Record<string, string>) => Object.keys(m).sort().reverse().map(id => ({ id, x: m[id] ? odczytajZapis(m[id]) : null })).filter((q): q is { id: string; x: Melodia } => !!q.x);
/** Usunięte pamięta tylko jako puste wpisy, a najstarsze z nich w końcu zapomina. */
const porzadek = (m: Record<string, string>) => { const w = { ...m }, puste = Object.keys(w).filter(k => !w[k]).sort(); while (Object.keys(w).length > PAMIETANE && puste.length) delete w[puste.shift()!]; return w; };
export const usun = (m: Record<string, string>, id: string) => porzadek({ ...m, [id]: '' });
export const dodaj = (m: Record<string, string>, id: string, x: Melodia) => porzadek({ ...m, [id]: zapisz(x) });
export function polaczMelodie(tu: Record<string, string> = {}, tam: Record<string, string> = {}) {
  const w = { ...tam };
  for (const id of Object.keys(tu)) w[id] = tam[id] === '' ? '' : tu[id];
  const pelne = Object.keys(w).filter(k => w[k]).sort();
  while (pelne.length > ILE_MELODII * 2) w[pelne.shift()!] = '';
  return porzadek(w);
}
