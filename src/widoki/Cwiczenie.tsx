import { useEffect, useRef, useState } from 'preact/hooks';
import { NUTY, STRUNY, gdzie } from '../muzyka/nuty';
import type { Lekcja } from '../muzyka/lekcje';
import { wlaczMikrofon, zagrajWzor, type BladMikrofonu, type Mikrofon } from '../dzwiek/audio';
import { efekt } from '../dzwiek/efekty';
import { Ocena, type Wynik } from '../dzwiek/ocena';
import { Gryf } from './Gryf';
import { Pieciolinia, uklad } from './Pieciolinia';
import { Maskotka } from './Maskotka';
import type { Nastroj, Rodzaj } from './rysunki';

const BLEDY: Record<BladMikrofonu, string> = {
  odmowa: 'Mikrofon jest zablokowany. Poproś dorosłego, żeby zezwolił na niego w przeglądarce.',
  brak: 'Nie widzę mikrofonu w tym urządzeniu.',
  nieobslugiwany: 'Ta przeglądarka nie obsługuje mikrofonu.',
};
const POSTAWA = ['Siedzę na brzegu krzesła, obie stopy na podłodze', 'Wiolonczela opiera się o klatkę piersiową', 'Kolana lekko trzymają boki wiolonczeli', 'Ramiona są luźne, nie podnoszę ich', 'Kciuk na smyczku jest zgięty, palce miękkie'];
type P = { l: Lekcja; maskotka: Rodzaj; etap: number; koniec: () => void; wyjdz: () => void };

export function Cwiczenie(p: P) {
  return <><div class="top"><h1>{p.l.t}</h1><button onClick={p.wyjdz}>Zakończ</button></div>
    {p.l.tryb === 'lista' ? <Postawa {...p} /> : p.l.tryb === 'znajdz' ? <Znajdz {...p} /> : <Graj {...p} />}</>;
}
function Trener({ m, e, n, t }: { m: Rodzaj; e: number; n: Nastroj; t: string }) {
  return <div class="card coach"><Maskotka k={m} nastroj={n} etap={e} ruch /><p aria-live="polite">{t}</p></div>;
}
function Postawa({ maskotka, etap, koniec }: P) {
  const [ile, setIle] = useState<boolean[]>(POSTAWA.map(() => false));
  return <div class="two"><div class="card chk"><h2>Sprawdź przed graniem</h2>
    {POSTAWA.map((t, i) => <label key={i} for={'p' + i}><input type="checkbox" id={'p' + i} checked={ile[i]} onChange={() => { if (!ile[i]) efekt('czysto'); setIle(ile.map((v, j) => (j === i ? !v : v))); }} />{t}</label>)}
    <button class="main" onClick={koniec} disabled={ile.some(v => !v)}>Gotowe</button></div>
    <Trener m={maskotka} e={etap} n="hint" t="Poproś dorosłego, żeby zerknął, jak siedzisz." /></div>;
}
function Nuty({ l, i, nazwy }: { l: Lekcja; i: number; nazwy: boolean }) {
  const r = useRef<HTMLDivElement>(null);
  useEffect(() => { const e = r.current; if (e) { const u = uklad(l); e.scrollLeft = (u.X(i) / u.w) * e.scrollWidth - e.clientWidth / 2; } }, [i]);
  return <div class="sx" ref={r}><Pieciolinia l={l} teraz={i} nazwy={nazwy} /></div>;
}
function Znajdz({ l, maskotka, etap, koniec }: P) {
  const [i, setI] = useState(0), [zle, setZle] = useState(''), [t, setT] = useState('Gdzie na gryfie jest ta nuta?');
  const k = l.nuty[i], n = NUTY[k];
  const wskaz = (s: number, p: number) => {
    if (s !== n.struna || p !== n.palec) { efekt('pudlo'); setZle(`${s}-${p}`); setT(s === n.struna ? 'Dobra struna! Sprawdź jeszcze palec.' : `To nie tu. Szukaj na strunie ${STRUNY[n.struna]}.`); return; }
    zagrajWzor(n.midi);
    if (i + 1 >= l.nuty.length) return koniec();
    setZle(''); setT(`Tak, to ${n.nazwa}! A gdzie jest następna?`); setI(i + 1);
  };
  return <div class="two"><div class="g"><div class="card"><Nuty l={l} i={i} nazwy={false} /></div><Trener m={maskotka} e={etap} n={zle ? 'hint' : 'happy'} t={t} /></div>
    <div class="card g" style="justify-items:center"><h2>Dotknij miejsca na gryfie</h2><Gryf nuta={k} zle={zle} wskaz={wskaz} /><button onClick={() => zagrajWzor(n.midi)}>Posłuchaj nuty</button></div></div>;
}

function podpowiedz(w: Wynik, l: Lekcja, i: number, sukces: boolean): { n: Nastroj; t: string } {
  const k = l.nuty[i], n = NUTY[k], pusta = !n.palec, s = STRUNY[n.struna];
  if (w.stan === 'nisko' || w.stan === 'wysoko') {
    const nisko = w.stan === 'nisko';
    if (pusta) return { n: 'hint', t: `Struna ${s} jest ${nisko ? 'za niska' : 'za wysoka'}. Poproś dorosłego o nastrojenie.` };
    return { n: 'hint', t: nisko ? 'Trochę za nisko. Przesuń palec odrobinę w stronę podstawka.' : 'Trochę za wysoko. Przesuń palec odrobinę w stronę ślimaka.' };
  }
  if (w.stan === 'inna') return { n: 'hint', t: w.slysze === n.nazwa ? `To ${n.nazwa}, ale z innej struny. Szukamy: ${gdzie(k)}.` : `Słyszę ${w.slysze}, a szukamy ${n.nazwa}: ${gdzie(k)}.` };
  return { n: sukces ? 'happy' : 'listen', t: `${sukces ? 'Czysto! Teraz' : 'Zagraj'} ${n.nazwa}: ${gdzie(k)}.` };
}
function Graj({ l, maskotka, etap, koniec }: P) {
  const [i, setI] = useState(0), [w, setW] = useState<Wynik>({ stan: 'cisza' }), [rada, setRada] = useState<Wynik>({ stan: 'cisza' });
  const [mik, setMik] = useState<'wyl' | 'prosi' | 'wl'>('wyl'), [blad, setBlad] = useState<BladMikrofonu | null>(null), [sukces, setSukces] = useState(false);
  const m = useRef<Mikrofon | null>(null), zyje = useRef(true), poz = useRef(0), ocena = useRef<Ocena | null>(null);
  const nowa = (j: number) => new Ocena(NUTY[l.nuty[j]].midi, l.pizz ? 220 : 400, j > 0 && l.nuty[j] === l.nuty[j - 1]);
  if (!ocena.current) ocena.current = nowa(0);
  useEffect(() => () => { zyje.current = false; m.current?.stop(); }, []);
  const dalej = (czysto: boolean) => {
    const j = poz.current + 1;
    if (j >= l.nuty.length) { m.current?.stop(); return koniec(); }
    if (czysto) efekt('czysto');
    poz.current = j; ocena.current = nowa(j); setI(j); setSukces(czysto); setRada({ stan: 'cisza' });
  };
  const wlacz = async () => {
    setMik('prosi'); setBlad(null);
    try {
      const x = await wlaczMikrofon((o, ms) => {
        const r = ocena.current!.dodaj(o, ms);
        setW(r);
        if (r.stan === 'czysto') dalej(true);
        else if (r.stan !== 'cisza' && r.stan !== 'slucham') setRada(r);
      });
      if (!zyje.current) return x.stop();
      m.current = x; setMik('wl');
    } catch (e) { setMik('wyl'); setBlad(typeof e === 'string' ? (e as BladMikrofonu) : 'nieobslugiwany'); }
  };
  const k = l.nuty[i], c = w.stan === 'cisza' ? 0 : Math.max(-100, Math.min(100, w.centy)), g = podpowiedz(rada, l, i, sukces);
  return <div class="two"><div class="g">
    <div class="card g"><Nuty l={l} i={i} nazwy />
      <div><div class="meter" role="img" aria-label="Wskaźnik czystości dźwięku"><i class={w.stan === 'cisza' ? 'off' : ''} style={{ left: `${50 + c * 0.47}%` }} /></div><div class="ends"><span>za nisko</span><span>czysto</span><span>za wysoko</span></div></div></div>
    <Trener m={maskotka} e={etap} n={g.n} t={g.t} />
    {mik === 'wl' ? <p class="live"><i />Mikrofon słucha. Dźwięk nie jest nagrywany.</p>
      : <div class="g">{blad && <p class="alert" role="alert">{BLEDY[blad]}</p>}<button class="main" id="mikrofon" onClick={wlacz} disabled={mik === 'prosi'}>{blad ? 'Spróbuj ponownie' : 'Włącz mikrofon i graj'}</button></div>}
    <div><button id="dalej" onClick={() => dalej(false)}>Dalej bez sprawdzania</button></div></div>
    <div class="card g" style="justify-items:center"><h2>{gdzie(k)[0].toUpperCase() + gdzie(k).slice(1)}</h2><Gryf nuta={k} /><button onClick={() => zagrajWzor(NUTY[k].midi)}>Posłuchaj nuty</button></div></div>;
}
