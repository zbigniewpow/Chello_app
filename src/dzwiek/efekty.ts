import type { Rodzaj } from '../widoki/rysunki';
import { grajTeraz, przygotujDzwieki } from './audio';
import { nagranie, wczytaj } from './nagrania';

export type Efekt = 'glos' | 'mruczenie' | 'smutek' | 'pytanie' | 'sen' | 'jedzenie' | 'skok' | 'granie' | 'czysto' | 'pudlo' | 'gotowe' | 'fanfara';
/** Nagranie, początek w sekundach i głośność. */
type Kawalek = [string, number, number];

export function sklad(co: Efekt, k: Rodzaj): Kawalek[] {
  const kot = k === 'wiola', a = kot ? 'kot-' : 'mis-';
  switch (co) {
    case 'glos': return [[kot ? 'kot-miau' : 'mis-glos', 0, 1]];
    case 'mruczenie': return [[kot ? 'kot-mruczy' : 'mis-glos2', 0, 1]];
    case 'skok': return [[kot ? 'kot-miau2' : 'mis-hop', 0, 1]];
    case 'smutek': return [[a + 'smutek', 0, 0.8]];
    case 'pytanie': return [[a + 'pytanie', 0, 1]];
    case 'sen': return [[a + 'spi', 0, 0.9]];
    // Chrupanie trafia w ruchy pyszczka w animacji karmienia.
    case 'jedzenie': return [['chrup', 1.4, 1], [kot ? 'kot-miau2' : 'mis-glos2', 2.35, 0.8]];
    case 'granie': return [['wiolonczela-D3', 0, 0.9], ['wiolonczela-A3', 0.5, 0.9], ['wiolonczela-Fs3', 1, 0.9], ['wiolonczela-D3', 1.5, 0.9]];
    case 'czysto': return [['dobrze', 0, 0.9]];
    case 'pudlo': return [['pizz-dol', 0, 0.9]];
    case 'gotowe': return [['pizz-gora', 0, 0.9]];
    case 'fanfara': return [['pizz-koniec', 0, 1.1], ['brawa', 0.55, 0.9]];
  }
}

const KLUCZ = 'wiolonczela-dzwieki';
let wlaczone = true;
try { wlaczone = localStorage.getItem(KLUCZ) !== '0'; } catch { /* bez pamięci dźwięki są włączone */ }
export const dzwiekiWlaczone = () => wlaczone;
/** Wyłącznik dotyczy tylko efektów. "Posłuchaj nuty" działa zawsze, bo to część ćwiczenia. */
export function ustawDzwieki(tak: boolean) {
  wlaczone = tak;
  try { localStorage.setItem(KLUCZ, tak ? '1' : '0'); } catch { /* zostaje do zamknięcia strony */ }
  if (!tak) { nr++; ucisz(); }
}

let ostatni: GainNode | null = null, nr = 0;
/** Nowy efekt wycisza poprzedni, żeby szybkie stukanie nie robiło hałasu. */
function ucisz() { if (ostatni) { ostatni.gain.value = 0; ostatni.disconnect(); ostatni = null; } }
export function efekt(co: Efekt, k: Rodzaj = 'wiola') {
  if (!wlaczone) return;
  const s = sklad(co, k), moj = ++nr, od = performance.now();
  const graj = () => grajTeraz((c, t) => {
    ucisz();
    const g = c.createGain(); g.connect(c.destination); ostatni = g;
    let koniec = 0;
    for (const [n, kiedy, glosno] of s) {
      const b = nagranie(n)!, z = c.createBufferSource(), v = c.createGain();
      z.buffer = b; v.gain.value = glosno; z.connect(v); v.connect(g); z.start(t + kiedy); koniec = Math.max(koniec, kiedy + b.duration);
    }
    return koniec;
  }, co === 'fanfara');
  try {
    if (s.every(x => nagranie(x[0]))) return graj();
    // Pierwszy raz trzeba nagranie wczytać. Spóźniony dźwięk tylko by mylił, więc wtedy zostaje cisza.
    const c = przygotujDzwieki();
    Promise.all(s.map(x => wczytaj(c, x[0]))).then(() => { if (moj === nr && wlaczone && performance.now() - od < 700) graj(); }).catch(() => { /* bez dźwięku */ });
  } catch { /* brak dźwięku nie może zatrzymać aplikacji */ }
}

const EFEKTY: Efekt[] = ['czysto', 'pudlo', 'gotowe', 'glos', 'skok', 'mruczenie', 'pytanie', 'jedzenie', 'fanfara'];
/** Po pierwszym dotknięciu wczytuje dźwięki po kolei, żeby potem grały od razu. */
export function wczytajEfekty(k: Rodzaj) {
  if (!wlaczone) return;
  try {
    const c = przygotujDzwieki(), nazwy = EFEKTY.reduce<string[]>((w, e) => w.concat(sklad(e, k).map(x => x[0])), []);
    void nazwy.reduce((p, n) => p.then(() => wczytaj(c, n)).then(() => undefined, () => undefined), Promise.resolve() as Promise<undefined | void>);
  } catch { /* bez dźwięku */ }
}
