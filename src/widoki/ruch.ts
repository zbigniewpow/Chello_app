/** Odtwarzanie animacji Lottie. Ładowane osobno, żeby start aplikacji był lekki. */
import lottie, { type AnimationItem } from 'lottie-web/build/player/lottie_light';
import type { Nastroj, Rodzaj } from './rysunki';

export type Jednorazowa = 'jedzenie' | 'skok';
const NAZWY: Record<Nastroj, string> = { happy: 'radosc', listen: 'sluchanie', hint: 'podpowiedz', miss: 'tesknota', sleep: 'sen' };
type Plik = { layers: { nm: string }[] };
const pliki = import.meta.glob<{ default: Plik }>('../animacje/*.json');

export async function odtworz(gdzie: HTMLElement, k: Rodzaj, co: Nastroj | Jednorazowa, etap: number, aktualne: () => boolean, koniec?: () => void): Promise<AnimationItem | null> {
  const raz = co === 'jedzenie' || co === 'skok';
  const d = (await pliki[`../animacje/${k}-${raz ? co : NAZWY[co]}.json`]()).default;
  if (!aktualne()) return null;
  // Odtwarzacz zmienia przekazane dane, więc dostaje własną kopię.
  const dane = JSON.parse(JSON.stringify(d)) as Plik;
  dane.layers = dane.layers.filter(w => (w.nm !== 'smyczek' || etap > 1) && (w.nm !== 'muszka' || etap > 2));
  const a = lottie.loadAnimation({ container: gdzie, renderer: 'svg', loop: !raz, autoplay: true, animationData: dane });
  a.setSubframe(false); // 24 klatki na sekundę wystarczą, a stary tablet ma mniej pracy
  if (raz && koniec) a.addEventListener('complete', koniec);
  return a;
}
