import { useEffect, useRef, useState } from 'preact/hooks';
import { maskotkaSvg, type Nastroj, type Rodzaj } from './rysunki';
import type { Jednorazowa, Scena } from './ruch';

const spokojnie = () => !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
type P = { k: Rodzaj; nastroj: Nastroj; etap: number; /** rusza się; bez tego widać jedną klatkę */ ruch?: boolean; /** gest odtwarzany raz; nowy "nr" powtarza go */ raz?: Jednorazowa; nr?: number; koniec?: () => void; /** poza, w której stoi poza gestem */ poza?: Jednorazowa };

/** Animacja Lottie. Gdy się nie wczyta, widać prostszy rysunek. */
export function Maskotka({ k, nastroj, etap, ruch, raz, nr, koniec, poza }: P) {
  const el = useRef<HTMLDivElement>(null), [awaria, setAwaria] = useState(false), [po, setPo] = useState<number | null>(null);
  const gest = raz && po !== (nr || 0) ? raz : null, stan = gest || poza || nastroj;
  const scena = useRef<Scena | null>(null);
  useEffect(() => {
    const bezRuchu = spokojnie(), stoi = !ruch || bezRuchu || (!!poza && !gest);
    let zyje = true;
    import('./ruch').then(async m => {
      if (!zyje) return;
      const s = scena.current || (scena.current = new m.Scena(el.current!));
      await s.odtworz({ k, co: stan, etap, stoi, plynnie: !bezRuchu, aktualne: () => zyje, koniec: () => { if (zyje) { setPo(nr || 0); koniec?.(); } } });
      if (!zyje) return;
      setAwaria(false);
      if (raz) m.przygotuj(k);
    }).catch(() => { if (zyje) setAwaria(!el.current!.firstChild); });
    // Nieruchoma maskotka nie zgłosi końca gestu, więc kończy go zegar.
    const z = stoi && gest ? setTimeout(() => { setPo(nr || 0); koniec?.(); }, 1800) : 0;
    return () => { zyje = false; clearTimeout(z); };
  }, [k, stan, etap, ruch, nr, !!gest]);
  useEffect(() => () => scena.current?.usun(), []);
  return <div class="msk" role="img" aria-label={k === 'wiola' ? 'Wiola' : 'Basik'}>
    <div class={awaria ? 'rys' : 'rys ukryty'} aria-hidden="true" dangerouslySetInnerHTML={{ __html: maskotkaSvg(k, nastroj, etap) }} />
    <div ref={el} class={'ruch' + (etap === 1 ? ' maly' : '')} aria-hidden="true" /></div>;
}
