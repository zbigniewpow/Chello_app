/** Odtwarzanie animacji Lottie. Ładowane osobno, żeby start aplikacji był lekki. */
import lottie, { type AnimationItem } from 'lottie-web/build/player/lottie_light';
import { przejscie, type Dane } from './przejscie';
import type { Nastroj, Rodzaj } from './rysunki';

export type Jednorazowa = 'jedzenie' | 'skok' | 'taniec' | 'gra' | 'machanie';
type Stan = Nastroj | Jednorazowa;
const NAZWY: Record<Nastroj, string> = { happy: 'radosc', listen: 'sluchanie', hint: 'podpowiedz', miss: 'tesknota', sleep: 'sen' };
/** Klatka, która najlepiej pokazuje nieruchomą maskotkę. */
const KADR: Partial<Record<Stan, number>> = { hint: 24, listen: 20, sleep: 50, skok: 24, taniec: 12, gra: 28, machanie: 20 };
const pliki = import.meta.glob<{ default: Dane }>('../animacje/*.json');
const plik = (k: Rodzaj, co: Stan) => pliki[`../animacje/${k}-${co in NAZWY ? NAZWY[co as Nastroj] : co}.json`]().then(m => m.default);

/** Wczytuje gesty zawczasu, żeby maskotka od razu reagowała na dotyk. */
export const przygotuj = (k: Rodzaj) => { for (const g of ['skok', 'taniec', 'machanie', 'jedzenie'] as const) plik(k, g).catch(() => {}); };

type Obraz = { a: AnimationItem; dane: Dane; pole: HTMLElement };
export type Opcje = { k: Rodzaj; co: Stan; etap: number; /** jedna nieruchoma klatka */ stoi: boolean; /** przejście z poprzedniej pozy */ plynnie: boolean; aktualne: () => boolean; koniec?: () => void };

/** Jedna maskotka na ekranie. Pamięta, co widać, więc z każdej klatki płynnie przechodzi do następnej animacji. */
export class Scena {
  private teraz: Obraz | null = null;
  private kto = '';
  constructor(private el: HTMLElement) {}

  private obraz(dane: Dane, loop: boolean | number): Obraz {
    const pole = document.createElement('div');
    pole.className = 'klatka';
    // Odtwarzacz zmienia przekazane dane, więc dostaje własną kopię.
    const a = lottie.loadAnimation({ container: pole, renderer: 'svg', loop, autoplay: false, animationData: JSON.parse(JSON.stringify(dane)) });
    return { a, dane, pole };
  }
  private pokaz(o: Obraz) { this.usun(); this.el.appendChild(o.pole); this.teraz = o; }
  usun() { const t = this.teraz; this.teraz = null; if (t) { t.a.destroy(); if (t.pole.parentNode) t.pole.parentNode.removeChild(t.pole); } }

  async odtworz({ k, co, etap, stoi, plynnie, aktualne, koniec }: Opcje) {
    const d = await plik(k, co);
    if (!aktualne()) return;
    const raz = !(co in NAZWY), kadr = stoi ? KADR[co] || 0 : 0;
    const dane = { ...d, layers: d.layers.filter(w => (w.nm !== 'smyczek' || etap > 1) && ((w.nm !== 'muszka' && w.nm !== 'kapelusz') || etap > 2)) };
    const start = () => {
      const cel = this.obraz(dane, raz ? (co === 'taniec' ? 2 : false) : true);
      cel.a.setSubframe(false); // 24 klatki na sekundę wystarczą, a stary tablet ma mniej pracy
      if (raz && !stoi && koniec) cel.a.addEventListener('complete', koniec);
      cel.a.goToAndStop(kadr, true);
      this.pokaz(cel);
      if (!stoi) cel.a.play();
    };
    const t = this.teraz, ten = this.kto === k;
    this.kto = k;
    if (!t || !ten || !plynnie) return start();
    let most: Obraz;
    // Plik poprawiony ręcznie może mieć inną budowę. Wtedy animacje zmieniają się od razu.
    try { most = this.obraz(przejscie(t.dane, t.a.currentFrame, dane, kadr), false); } catch { return start(); }
    // Zdarzenie "complete" przychodzi w trakcie rysowania, więc podmiana czeka na jego koniec.
    most.a.addEventListener('complete', () => { setTimeout(() => { if (this.teraz === most) start(); }, 0); });
    most.a.goToAndStop(0, true);
    this.pokaz(most);
    most.a.play();
  }
}
