import { expect, it } from 'vitest';
import { LEKCJE } from '../muzyka/lekcje';
import { NUTY, POLTONY } from '../muzyka/nuty';
import { etap, nastepna, polacz, pusty, tydzien, ukoncz } from '../postep';
it('każda nuta zgadza się ze struną i palcem', () => { for (const n of Object.values(NUTY)) expect(n.midi).toBe([36, 43, 50, 57][n.struna] + POLTONY[n.palec]); });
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
