import { expect, it } from 'vitest';
import { DNO, nakarm, nowaOpieka, poglaszcz, samopoczucie, teraz, zarob } from '../opieka';
import { pusty, polacz, ukoncz } from '../postep';
const T = new Date(2026, 11, 28, 15).getTime(), H = 3600000;
it('po długiej przerwie wartości zatrzymują się na dnie', () => {
  const o = teraz(poglaszcz(nowaOpieka(), T), T + 1000 * H);
  expect(o.najedzenie).toBe(DNO); expect(o.humor).toBe(DNO); expect(o.nutki).toBe(3);
});
it('karmienie zużywa nutkę, ale nie marnuje jej i nie schodzi poniżej zera', () => {
  let o = nowaOpieka();
  for (let i = 0; i < 3; i++) o = nakarm(o, T)!;
  expect(o.nutki).toBe(0); expect(o.najedzenie).toBe(100); expect(nakarm(o, T)).toBeNull();
  expect(nakarm({ ...o, nutki: 5 }, T)).toBeNull();
  expect(nakarm({ ...o, nutki: 5 }, T + 20 * H)!.nutki).toBe(4);
});
it('ćwiczenie daje 3 nutki, a cofnięty zegar niczego nie dodaje', () => {
  expect(ukoncz(pusty(), 0, 30, new Date(T)).opieka.nutki).toBe(6);
  const o = zarob(nowaOpieka(), T); expect(teraz(o, T - 50 * H).najedzenie).toBe(o.najedzenie);
});
it('wydane nutki nie wracają po połączeniu urządzeń', () => {
  const tam = { ...pusty(), opieka: zarob(nowaOpieka(), T) }, tu = { ...tam, opieka: nakarm(tam.opieka, T + H)! };
  expect(polacz(tu, tam).opieka.nutki).toBe(5); expect(polacz(tam, tu).opieka.nutki).toBe(5);
});
it('samopoczucie: sen, tęsknota, głód, radość', () => {
  const o = { ...nowaOpieka(), kiedy: T }, d = (dz: number, h: number) => new Date(2026, 11, dz, h), dni = { '2026-12-28': 60 };
  expect(samopoczucie(o, dni, d(28, 22), false)).toBe('spi'); expect(samopoczucie(o, dni, d(28, 22), true)).toBe('wesola');
  expect(samopoczucie(o, dni, d(28, 16), false)).toBe('wesola'); expect(samopoczucie(o, dni, d(30, 12), false)).toBe('glodna');
  expect(samopoczucie(o, dni, d(31, 12), false)).toBe('teskni'); expect(samopoczucie(o, {}, d(28, 16), false)).toBe('wesola');
});
