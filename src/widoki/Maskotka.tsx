import { useEffect, useRef, useState } from 'preact/hooks';
import { maskotkaSvg, type Nastroj, type Rodzaj } from './rysunki';
import type { Jednorazowa } from './ruch';

const spokojnie = () => !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
type P = { k: Rodzaj; nastroj: Nastroj; etap: number; /** rusza się; bez tego widać jedną klatkę */ ruch?: boolean; /** gest odtwarzany raz; nowy "nr" powtarza go */ raz?: Jednorazowa; nr?: number; koniec?: () => void; /** poza, w której stoi poza gestem */ poza?: Jednorazowa };

/** Animacja Lottie. Gdy się nie wczyta, widać prostszy rysunek. */
export function Maskotka({ k, nastroj, etap, ruch, raz, nr, koniec, poza }: P) {
  const el = useRef<HTMLDivElement>(null), [awaria, setAwaria] = useState(false), [po, setPo] = useState<number | null>(null);
  const gest = raz && po !== (nr || 0) ? raz : null, stan = gest || poza || nastroj;
  const obecna = useRef<(() => void) | null>(null);
  useEffect(() => {
    const stoi = !ruch || spokojnie() || (!!poza && !gest);
    let zyje = true;
    const pole = document.createElement('div');
    pole.className = 'klatka';
    import('./ruch').then(m => m.odtworz(pole, k, stan, etap, stoi, () => zyje, () => { if (zyje) { setPo(nr || 0); koniec?.(); } })).then(a => {
      if (!a) return;
      if (!zyje) return a.destroy();
      // Podmiana bez mrugnięcia: poprzednia animacja znika dopiero, gdy nowa jest gotowa.
      obecna.current?.();
      el.current!.appendChild(pole);
      obecna.current = () => { a.destroy(); if (pole.parentNode) pole.parentNode.removeChild(pole); };
      setAwaria(false);
    }).catch(() => { if (zyje) setAwaria(!obecna.current); });
    // Nieruchoma maskotka nie zgłosi końca gestu, więc kończy go zegar.
    const z = stoi && gest ? setTimeout(() => { setPo(nr || 0); koniec?.(); }, 1800) : 0;
    return () => { zyje = false; clearTimeout(z); };
  }, [k, stan, etap, ruch, nr, !!gest]);
  useEffect(() => () => obecna.current?.(), []);
  return <div class="msk" role="img" aria-label={k === 'wiola' ? 'Wiola' : 'Basik'}>
    <div class={awaria ? 'rys' : 'rys ukryty'} aria-hidden="true" dangerouslySetInnerHTML={{ __html: maskotkaSvg(k, nastroj, etap) }} />
    <div ref={el} class={'ruch' + (etap === 1 ? ' maly' : '')} aria-hidden="true" /></div>;
}
