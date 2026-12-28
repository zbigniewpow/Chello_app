/** Nuty pierwszej pozycji używane w lekcjach (nazwy polskie: H i Cis). */
export interface Nuta { nazwa: string; /** miejsce na pięciolinii, 0 = dolna linia */ miejsce: number; /** 0-3: C G D A */ struna: number; /** 0 = pusta struna */ palec: number; midi: number }
const n = (nazwa: string, miejsce: number, struna: number, palec: number, midi: number): Nuta => ({ nazwa, miejsce, struna, palec, midi });
export const NUTY = {
  C2: n('C', -4, 0, 0, 36), G2: n('G', 0, 1, 0, 43), A2: n('A', 1, 1, 1, 45), H2: n('H', 2, 1, 3, 47), C3: n('C', 3, 1, 4, 48),
  D3: n('D', 4, 2, 0, 50), E3: n('E', 5, 2, 1, 52), Fis3: n('Fis', 6, 2, 3, 54), G3: n('G', 7, 2, 4, 55),
  A3: n('A', 8, 3, 0, 57), H3: n('H', 9, 3, 1, 59), Cis4: n('Cis', 10, 3, 3, 61), D4: n('D', 11, 3, 4, 62),
};
export type Klucz = keyof typeof NUTY;
export const STRUNY = ['C', 'G', 'D', 'A'];
/** Ile półtonów nad pustą struną leży palec 0-4 w pierwszej pozycji. */
export const POLTONY = [0, 2, 3, 4, 5];
export const czestotliwosc = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
export const centy = (hz: number, midi: number) => 1200 * Math.log2(hz / czestotliwosc(midi));
const NAZWY = ['C', 'Cis', 'D', 'Dis', 'E', 'F', 'Fis', 'G', 'Gis', 'A', 'B', 'H'];
export const nazwaDzwieku = (hz: number) => NAZWY[((Math.round(69 + 12 * Math.log2(hz / 440)) % 12) + 12) % 12];
export const gdzie = (k: Klucz) => { const t = NUTY[k]; return t.palec ? `struna ${STRUNY[t.struna]}, palec ${t.palec}` : `pusta struna ${STRUNY[t.struna]}`; };
