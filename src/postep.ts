import { nowaOpieka, zarob, type Opieka } from './opieka';
import { polaczMelodie } from './muzyka/melodie';
import type { Rodzaj } from './widoki/rysunki';
/** Postęp dziecka. Zawsze zapisany na urządzeniu; gdy rodzic ma konto, kopia trafia też do Firebase. */
export interface Postep { pseudonim: string; maskotka: Rodzaj | null; ukonczone: number[]; /** data RRRR-MM-DD -> sekundy ćwiczenia */ dni: Record<string, number>; opieka: Opieka;
  /** Melodie ze zdjęć: id -> zapis z src/muzyka/melodie.ts. Pusty napis to melodia usunięta, żeby nie wróciła z drugiego urządzenia. */ melodie: Record<string, string> }
const KLUCZ = 'wiolonczela-postep-1';
export const pusty = (): Postep => ({ pseudonim: '', maskotka: null, ukonczone: [], dni: {}, opieka: nowaOpieka(), melodie: {} });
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
  return { ...p, opieka: zarob(p.opieka, kiedy.getTime()), ukonczone: p.ukonczone.includes(lekcja) ? p.ukonczone : p.ukonczone.concat(lekcja), dni: { ...p.dni, [d]: (p.dni[d] || 0) + Math.max(1, Math.round(sekundy)) } };
}
/** Zagrana melodia ze zdjęcia: nutki i czas, bez zaliczania lekcji. */
export function zagrana(p: Postep, sekundy: number, kiedy: Date): Postep { return { ...ukoncz(p, 0, sekundy, kiedy), ukonczone: p.ukonczone }; }
export const etap = (p: Postep) => (p.ukonczone.length < 4 ? 1 : p.ukonczone.length < 10 ? 2 : 3);
/** Pierwsza nieukończona lekcja; dalsze są jeszcze zamknięte. */
export const nastepna = (p: Postep, ile: number) => { for (let i = 0; i < ile; i++) if (!p.ukonczone.includes(i)) return i; return ile - 1; };

/** Łączy postęp z dwóch urządzeń. Niczego nie gubi, a tego samego dnia nie liczy podwójnie. */
export function polacz(tu: Postep, tam: Postep): Postep {
  const dni = { ...tam.dni };
  for (const d of Object.keys(tu.dni)) dni[d] = Math.max(dni[d] || 0, tu.dni[d]);
  const ukonczone = tam.ukonczone.concat(tu.ukonczone.filter(i => !tam.ukonczone.includes(i))).sort((a, b) => a - b);
  // Nutek nie sumujemy, bo wydane by wracały: liczy się stan zmieniony ostatnio.
  const opieka = tu.opieka.kiedy >= tam.opieka.kiedy ? tu.opieka : tam.opieka;
  return { pseudonim: tu.pseudonim || tam.pseudonim, maskotka: tu.maskotka || tam.maskotka, ukonczone, dni, opieka, melodie: polaczMelodie(tu.melodie, tam.melodie) };
}
/** Czyj postęp leży na urządzeniu. Pusty napis: jeszcze niczyj, więc można go dołączyć do konta. */
const WLASCICIEL = 'wiolonczela-konto-1';
export const wlasciciel = () => { try { return localStorage.getItem(WLASCICIEL) || ''; } catch { return ''; } };
export const ustawWlasciciela = (uid: string) => { try { if (uid) localStorage.setItem(WLASCICIEL, uid); else localStorage.removeItem(WLASCICIEL); } catch { /* bez zapisu */ } };
