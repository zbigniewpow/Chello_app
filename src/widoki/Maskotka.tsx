import { useEffect, useRef, useState } from 'preact/hooks';
import { maskotkaSvg, type Nastroj, type Rodzaj } from './rysunki';
import type { Jednorazowa } from './ruch';

const spokojnie = () => !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
type P = { k: Rodzaj; nastroj: Nastroj; etap: number; /** animacja Lottie zamiast rysunku */ ruch?: boolean; /** gest odtwarzany raz; nowy "nr" powtarza go */ raz?: Jednorazowa; nr?: number; koniec?: () => void };

/** Rysunek widać od razu. Animacja zastępuje go po wczytaniu, a gdy się nie uda, rysunek zostaje. */
export function Maskotka({ k, nastroj, etap, ruch, raz, nr, koniec }: P) {
  const el = useRef<HTMLDivElement>(null), [gra, setGra] = useState(false), [po, setPo] = useState<number | null>(null);
  const gest = raz && po !== (nr || 0) ? raz : null, stan = gest || nastroj;
  const obecna = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!ruch || spokojnie()) { if (gest && koniec) koniec(); return; }
    let zyje = true;
    const pole = document.createElement('div');
    pole.className = 'klatka';
    import('./ruch').then(m => m.odtworz(pole, k, stan, etap, () => zyje, () => { if (zyje) { setPo(nr || 0); koniec?.(); } })).then(a => {
      if (!a) return;
      if (!zyje) return a.destroy();
      // Podmiana bez mrugnięcia: poprzednia animacja znika dopiero, gdy nowa jest gotowa.
      obecna.current?.();
      el.current!.appendChild(pole);
      obecna.current = () => { a.destroy(); if (pole.parentNode) pole.parentNode.removeChild(pole); };
      setGra(true);
    }).catch(() => {});
    return () => { zyje = false; };
  }, [k, stan, etap, ruch, nr]);
  useEffect(() => () => obecna.current?.(), []);
  return <div class="msk" role="img" aria-label={k === 'wiola' ? 'Wiola' : 'Basik'}>
    <div class={gra ? 'rys ukryty' : 'rys'} aria-hidden="true" dangerouslySetInnerHTML={{ __html: maskotkaSvg(k, nastroj, etap) }} />
    <div ref={el} class={'ruch' + (etap === 1 ? ' maly' : '')} aria-hidden="true" /></div>;
}
