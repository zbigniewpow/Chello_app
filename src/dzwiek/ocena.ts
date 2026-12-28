import { centy, nazwaDzwieku } from '../muzyka/nuty';
import type { Odczyt } from './wysokosc';

export type Wynik =
  | { stan: 'cisza' }
  | { stan: 'slucham' | 'czysto' | 'nisko' | 'wysoko'; centy: number }
  | { stan: 'inna'; centy: number; slysze: string };

/** Dziecko zaczyna, więc ćwierć półtonu w każdą stronę uznajemy za czysto. */
export const TOLERANCJA = 25;
/** Dalej niż półtora półtonu to już inna nuta, a nie nieczysty dźwięk. */
const INNA = 150;
const PRZERWA_MS = 160, BLAD_MS = 450;

/** Ocenia kolejne odczyty względem jednej nuty. "czysto" oznacza zaliczenie. */
export class Ocena {
  private ostatnie: number[] = [];
  private rodzaj = '';
  private od = 0;
  private slyszano = -1e9;
  private szczyt = 0;
  private czeka: boolean;
  private start = -1;
  /** @param powtorka ta sama nuta co poprzednio: czekamy na nowe pociągnięcie smyczka */
  constructor(private midi: number, private trzymaj = 400, powtorka = false) { this.czeka = powtorka; }

  dodaj(o: Odczyt, ms: number): Wynik {
    if (this.start < 0) this.start = ms;
    if (this.czeka) {
      this.szczyt = Math.max(this.szczyt * 0.97, o.glosnosc);
      // Nowy dźwięk poznajemy po przygaśnięciu. Płynna zmiana smyczka może go nie dać, stąd limit czasu.
      if (o.hz === null || o.glosnosc < this.szczyt * 0.55 || ms - this.start > 1300) this.czeka = false;
      else return { stan: 'slucham', centy: 0 };
    }
    if (o.hz === null) {
      if (ms - this.slyszano > PRZERWA_MS) { this.ostatnie = []; this.rodzaj = ''; return { stan: 'cisza' }; }
      return { stan: 'slucham', centy: this.mediana() };
    }
    this.slyszano = ms;
    this.ostatnie.push(centy(o.hz, this.midi));
    if (this.ostatnie.length > 5) this.ostatnie.shift();
    const c = this.mediana(), a = Math.abs(c);
    const r = a <= TOLERANCJA ? 'czysto' : a > INNA ? 'inna' : c < 0 ? 'nisko' : 'wysoko';
    if (r !== this.rodzaj) { this.rodzaj = r; this.od = ms; }
    if (ms - this.od < (r === 'czysto' ? this.trzymaj : BLAD_MS)) return { stan: 'slucham', centy: c };
    return r === 'inna' ? { stan: r, centy: c, slysze: nazwaDzwieku(o.hz) } : { stan: r, centy: c };
  }
  private mediana() { const s = this.ostatnie.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; }
}
