import { odczytaj, type Odczytana, type Szary } from './odczyt';

const NAJDLUZSZY = 1600;
function wczytaj(plik: Blob): Promise<HTMLImageElement> {
  return new Promise((ok, zle) => {
    const i = new Image(), u = URL.createObjectURL(plik), koniec = () => URL.revokeObjectURL(u);
    i.onload = () => { koniec(); ok(i); }; i.onerror = () => { koniec(); zle(new Error('obraz')); };
    i.src = u;
  });
}
/** Zmniejszone, obrócone zdjęcie w odcieniach szarości i jego podgląd. */
function narysuj(i: HTMLImageElement, cwiartki: number) {
  const s = Math.min(1, NAJDLUZSZY / Math.max(i.naturalWidth, i.naturalHeight)), a = Math.round(i.naturalWidth * s), b = Math.round(i.naturalHeight * s), bok = cwiartki % 2 === 1;
  const c = document.createElement('canvas'); c.width = bok ? b : a; c.height = bok ? a : b;
  const x = c.getContext('2d')!;
  x.translate(c.width / 2, c.height / 2); x.rotate((cwiartki * Math.PI) / 2); x.drawImage(i, -a / 2, -b / 2, a, b);
  const p = x.getImageData(0, 0, c.width, c.height).data, d = new Uint8Array(c.width * c.height);
  for (let j = 0; j < d.length; j++) d[j] = (p[j * 4] * 77 + p[j * 4 + 1] * 150 + p[j * 4 + 2] * 29) >> 8;
  return { c, szary: { d, w: c.width, h: c.height } as Szary };
}
export interface Wynik { nuty: Odczytana[]; znaki: number; podglad: string }
/** Nic nie opuszcza urządzenia. Gdy na zdjęciu nie widać pięciolinii, sprawdza też, czy nie leży na boku. */
export async function zeZdjecia(plik: Blob): Promise<Wynik> {
  const i = await wczytaj(plik);
  let naj: Wynik | null = null;
  for (const q of [0, 1, 3]) {
    const { c, szary } = narysuj(i, q), w = odczytaj(szary);
    if (!naj || w.nuty.length > naj.nuty.length) naj = { nuty: w.nuty, znaki: w.znaki, podglad: c.toDataURL('image/jpeg', 0.7) };
    if (w.pieciolinie && w.nuty.length) break;
    await new Promise(r => setTimeout(r, 0));
  }
  return naj!;
}
