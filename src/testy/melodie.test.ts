import { expect, it } from 'vitest';
import { dodaj, jakoLekcja, lista, odczytajZapis, polaczMelodie, usun, wZakresie, zapisz, type Melodia } from '../muzyka/melodie';
import { pusty, zagrana } from '../postep';
const x: Melodia = { t: 'Kotek "mały"', znaki: 2, nuty: [{ m: 8, z: null, r: 'q', takt: false }, { m: 6, z: null, r: 'e', takt: false }, { m: 6, z: 0, r: 'e', takt: true }, { m: 2, z: -1, r: 'h', takt: false }] };
it('zapis i odczyt melodii daje to samo, a znaki przy kluczu działają', () => {
  expect(odczytajZapis(zapisz(x))).toEqual(x);
  const l = jakoLekcja(x); expect(l.nuty).toEqual(['A3', 'Fis3', 'F3', 'B2']); expect(l.rytm).toBe('qeeh'); expect(l.takty).toEqual([2]);
});
it('zły zapis nie psuje aplikacji', () => { for (const s of ['', '{', '[]', '["a",9,"1q"]', '["a",0,"99q"]', '["a",0,"1x"]', '["a",0,""]', '[1,0,"1q"]']) expect(odczytajZapis(s)).toBeNull(); });
it('usunięta melodia nie wraca z drugiego urządzenia', () => {
  const a = dodaj({}, 'a1', x), tu = usun(a, 'a1'); expect(lista(polaczMelodie(tu, a))).toEqual([]); expect(lista(polaczMelodie(a, tu))).toEqual([]);
  expect(lista(polaczMelodie(dodaj({}, 'b1', x), a)).map(q => q.id)).toEqual(['b1', 'a1']);
  let m: Record<string, string> = {}; for (let i = 0; i < 100; i++) m = usun(dodaj(m, 'm' + (1000 + i), x), 'm' + (1000 + i)); expect(Object.keys(m).length).toBeLessThanOrEqual(60);
});
it('nuta spoza pierwszej pozycji trafia na najbliższą możliwą', () => { expect(wZakresie({ m: 14, z: null, r: 'q', takt: false }, 0).m).toBe(11); expect(wZakresie({ m: -4, z: -1, r: 'q', takt: false }, 0).z).toBe(0); });
it('zagrana melodia daje nutki i czas, ale nie zalicza lekcji', () => { const p = zagrana(pusty(), 60, new Date(2026, 11, 28)); expect(p.ukonczone).toEqual([]); expect(p.dni['2026-12-28']).toBe(60); expect(p.opieka.nutki).toBe(pusty().opieka.nutki + 3); });
