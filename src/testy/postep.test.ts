import { expect, it } from 'vitest';
import { LEKCJE } from '../muzyka/lekcje';
import { NUTY, STRUNY, odKlucza } from '../muzyka/nuty';
import { etap, nastepna, polacz, pusty, tydzien, ukoncz } from '../postep';
it('każda nuta zgadza się ze struną i palcem', () => { for (const n of Object.values(NUTY)) expect(n.midi).toBe([36, 43, 50, 57][n.struna] + n.poltony); });
it('palcowanie, nazwy i oktawy w pierwszej pozycji', () => {
  const jest = (k: string) => { const n = NUTY[k]; return `${n.miejsce} ${STRUNY[n.struna]}${n.palec}${n.przesun || ''} ${n.midi}`; };
  expect(['C2', 'G2', 'H2', 'C3', 'D3', 'E3', 'F3', 'Fis3', 'G3', 'A3', 'B3', 'Cis4', 'D4', 'Es3', 'Cis3'].map(jest)).toEqual(['-4 C0 36', '0 G0 43', '2 G3 47', '3 G4 48', '4 D0 50', '5 D1 52', '6 D2 53', '6 D3 54', '7 D4 55', '8 A0 57', '9 A1-1 58', '10 A3 61', '11 A4 62', '5 D1-1 51', '3 G41 49']);
  expect([6, 3, 7, 10, -1].map(m => odKlucza(m, 2))).toEqual([1, 1, 0, 1, 1]); expect([2, 5, 9, -2, 6].map(m => odKlucza(m, -2))).toEqual([-1, -1, -1, -1, 0]);
});
it('lekcje: 12, rytm pasuje do liczby nut', () => { expect(LEKCJE).toHaveLength(12); for (const l of LEKCJE) if (l.rytm) expect(l.rytm).toHaveLength(l.nuty.length); });
it('tydzień zaczyna się w poniedziałek, także w niedzielę i na przełomie roku', () => {
  expect(tydzien(new Date(2027, 0, 3))).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
});
it('ukończenie odblokowuje następną i sumuje czas', () => {
  let p = ukoncz(pusty(), 0, 30, new Date(2026, 11, 28)); p = ukoncz(p, 0, 40, new Date(2026, 11, 28));
  expect(p.ukonczone).toEqual([0]); expect(p.dni['2026-12-28']).toBe(70); expect(nastepna(p, 12)).toBe(1); expect(etap(p)).toBe(1);
});
it('łączenie urządzeń niczego nie gubi i nie liczy dnia podwójnie', () => {
  const a = { ...pusty(), pseudonim: '', maskotka: null, ukonczone: [0, 2], dni: { x: 60, y: 10 } }, b = { ...pusty(), pseudonim: 'Nutka', maskotka: 'basik' as const, ukonczone: [0, 1], dni: { x: 90 } };
  const c = polacz(a, b);
  expect(c).toEqual({ ...pusty(), pseudonim: 'Nutka', maskotka: 'basik', ukonczone: [0, 1, 2], dni: { x: 90, y: 10 } });
  expect(polacz(c, c)).toEqual(c);
});
