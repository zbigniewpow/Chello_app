/** Odtwarzanie animacji Lottie. Ładowane osobno, żeby start aplikacji był lekki. */
import lottie, { type AnimationItem } from 'lottie-web/build/player/lottie_light';
import type { Nastroj, Rodzaj } from './rysunki';

export type Jednorazowa = 'jedzenie' | 'skok' | 'taniec' | 'gra' | 'machanie';
const NAZWY: Record<Nastroj, string> = { happy: 'radosc', listen: 'sluchanie', hint: 'podpowiedz', miss: 'tesknota', sleep: 'sen' };
/** Klatka, która najlepiej pokazuje nieruchomą maskotkę. */
const KADR: Partial<Record<Nastroj | Jednorazowa, number>> = { hint: 24, listen: 20, sleep: 50, skok: 24, taniec: 12, gra: 28, machanie: 20 };
type Plik = { layers: { nm: string }[] };
const pliki = import.meta.glob<{ default: Plik }>('../animacje/*.json');

export async function odtworz(gdzie: HTMLElement, k: Rodzaj, co: Nastroj | Jednorazowa, etap: number, stoi: boolean, aktualne: () => boolean, koniec?: () => void): Promise<AnimationItem | null> {
  const raz = !(co in NAZWY);
  const d = (await pliki[`../animacje/${k}-${raz ? co : NAZWY[co as Nastroj]}.json`]()).default;
  if (!aktualne()) return null;
  // Odtwarzacz zmienia przekazane dane, więc dostaje własną kopię.
  const dane = JSON.parse(JSON.stringify(d)) as Plik;
  dane.layers = dane.layers.filter(w => (w.nm !== 'smyczek' || etap > 1) && ((w.nm !== 'muszka' && w.nm !== 'kapelusz') || etap > 2));
  const a = lottie.loadAnimation({ container: gdzie, renderer: 'svg', loop: raz ? (co === 'taniec' ? 2 : false) : true, autoplay: !stoi, animationData: dane });
  a.setSubframe(false); // 24 klatki na sekundę wystarczą, a stary tablet ma mniej pracy
  if (stoi) a.goToAndStop(KADR[co] || 0, true);
  if (raz && koniec) a.addEventListener('complete', koniec);
  return a;
}
