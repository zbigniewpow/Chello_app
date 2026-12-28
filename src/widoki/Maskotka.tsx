import { maskotkaSvg, type Nastroj, type Rodzaj } from './rysunki';
/** Jedyne miejsce rysujące maskotkę, więc animacje Lottie podmienimy tylko tutaj. */
export const Maskotka = ({ k, nastroj, etap, klasa }: { k: Rodzaj; nastroj: Nastroj; etap: number; klasa?: string }) =>
  <div class="msk" dangerouslySetInnerHTML={{ __html: maskotkaSvg(k, nastroj, etap, klasa) }} />;
