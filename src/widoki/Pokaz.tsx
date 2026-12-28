import { useState } from 'preact/hooks';
import { efekt, type Efekt } from '../dzwiek/efekty';
import { Maskotka } from './Maskotka';
import type { Jednorazowa } from './ruch';
import { MASKOTKI, type Nastroj, type Rodzaj } from './rysunki';

const SCENKI: [Nastroj | Jednorazowa, string, string][] = [
  ['happy', 'Cieszy się', 'gdy grasz czysto'], ['listen', 'Słucha', 'gdy grasz'], ['hint', 'Podpowiada', 'gdy coś nie wychodzi'],
  ['gra', 'Gra smyczkiem', 'od drugiego etapu'], ['taniec', 'Tańczy', 'po ukończonej lekcji'], ['machanie', 'Macha', 'na powitanie'],
  ['miss', 'Tęskni', 'po kilku dniach przerwy'], ['sleep', 'Śpi', 'wieczorem'],
];
const DZWIEKI: Record<string, Efekt> = { happy: 'glos', hint: 'pytanie', gra: 'granie', taniec: 'fanfara', machanie: 'glos', miss: 'smutek', sleep: 'sen' };
const GESTY = ['gra', 'taniec', 'machanie'];

/** Scenki maskotki. Rusza się tylko dotknięta, żeby nie obciążać starego sprzętu. */
export function Pokaz({ k, etap }: { k: Rodzaj; etap: number }) {
  const [gra, setGra] = useState(''), [nr, setNr] = useState(1);
  return <section class="card g"><h2>Jak się zachowuje</h2><p>Dotknij obrazka, żeby się poruszył.</p><div class="moods">{SCENKI.map(([co, t, d]) => {
    const gest = GESTY.includes(co), tu = gra === co;
    return <button key={co} aria-pressed={tu} onClick={() => { if (DZWIEKI[co] && (!tu || gest)) efekt(DZWIEKI[co], k); setGra(tu && !gest ? '' : co); setNr(nr + 1); }}>
      <Maskotka key={k} k={k} nastroj={gest ? 'happy' : (co as Nastroj)} etap={co === 'gra' ? Math.max(2, etap) : etap} ruch={tu} poza={gest ? (co as Jednorazowa) : undefined} raz={tu && gest ? (co as Jednorazowa) : undefined} nr={tu ? nr : 0} />{t}<small>{d}</small></button>;
  })}</div><p>{MASKOTKI[k].n} nigdy nie choruje ani nie znika. Po przerwie po prostu cieszy się, że wracasz.</p></section>;
}
