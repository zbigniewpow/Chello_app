/** Nuty pierwszej pozycji (nazwy polskie: H, B i Cis). */
export interface Nuta {
  nazwa: string; /** miejsce na pięciolinii, 0 = dolna linia */ miejsce: number; /** 0-3: C G D A */ struna: number; /** 0 = pusta struna */ palec: number; midi: number;
  /** 1 krzyżyk, -1 bemol */ zmiana: number; /** ile półtonów nad pustą struną */ poltony: number; /** palec cofnięty (-1) albo wysunięty (1) względem zwykłego ułożenia */ przesun: number;
}
const LITERY = ['C', 'D', 'E', 'F', 'G', 'A', 'H'], SKALA = [0, 2, 4, 5, 7, 9, 11];
const KRZYZYKI = ['Cis', 'Dis', 'Eis', 'Fis', 'Gis', 'Ais', 'His'], BEMOLE = ['Ces', 'Des', 'Es', 'Fes', 'Ges', 'As', 'B'];
/** Klucze to nazwa i oktawa, np. Fis3. Oktawa zmienia się na C. */
export type Klucz = string;
export const NAJNIZEJ = -4, NAJWYZEJ = 11;
export const klucz = (miejsce: number, zmiana: number): Klucz => { const i = miejsce + 4, l = ((i % 7) + 7) % 7; return (zmiana > 0 ? KRZYZYKI : zmiana < 0 ? BEMOLE : LITERY)[l] + (2 + Math.floor(i / 7)); };
export const NUTY: Record<Klucz, Nuta> = {};
for (let m = NAJNIZEJ; m <= NAJWYZEJ; m++) for (const z of [0, 1, -1]) {
  const i = m + 4, k = klucz(m, z), midi = 36 + 12 * Math.floor(i / 7) + SKALA[i % 7] + z;
  if (midi < 36) continue; // poniżej pustej struny C
  const struna = Math.min(3, Math.floor((midi - 36) / 7)), poltony = midi - [36, 43, 50, 57][struna];
  NUTY[k] = { nazwa: k.slice(0, -1), miejsce: m, struna, palec: [0, 1, 1, 2, 3, 4, 4][poltony], midi, zmiana: z, poltony, przesun: poltony === 1 ? -1 : poltony === 6 ? 1 : 0 };
}
/** Znak, który nuta w tym miejscu ma od znaków przy kluczu (dodatnie: krzyżyki, ujemne: bemole). */
export const odKlucza = (miejsce: number, znaki: number) => { const l = (((miejsce + 4) % 7) + 7) % 7, n = [3, 0, 4, 1, 5, 2, 6]; return znaki > 0 ? (n.slice(0, znaki).includes(l) ? 1 : 0) : n.slice().reverse().slice(0, -znaki).includes(l) ? -1 : 0; };
export const STRUNY = ['C', 'G', 'D', 'A'];
/** Ile półtonów nad pustą struną leży palec 0-4 w pierwszej pozycji. */
export const POLTONY = [0, 2, 3, 4, 5];
export const czestotliwosc = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
export const centy = (hz: number, midi: number) => 1200 * Math.log2(hz / czestotliwosc(midi));
const NAZWY = ['C', 'Cis', 'D', 'Dis', 'E', 'F', 'Fis', 'G', 'Gis', 'A', 'B', 'H'];
export const nazwaDzwieku = (hz: number) => NAZWY[((Math.round(69 + 12 * Math.log2(hz / 440)) % 12) + 12) % 12];
export const gdzie = (k: Klucz) => { const t = NUTY[k]; return t.palec ? `struna ${STRUNY[t.struna]}, palec ${t.palec}${t.przesun < 0 ? ' cofnięty' : t.przesun > 0 ? ' wysunięty' : ''}` : `pusta struna ${STRUNY[t.struna]}`; };
