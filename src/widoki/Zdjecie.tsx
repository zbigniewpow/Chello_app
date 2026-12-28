import { useEffect, useRef, useState } from 'preact/hooks';
import { zagrajWzor } from '../dzwiek/audio';
import { efekt } from '../dzwiek/efekty';
import { NUTY } from '../muzyka/nuty';
import { ILE_MELODII, ILE_NUT, dodaj, jakoLekcja, kluczNuty, lista, usun, wZakresie, zmianaNuty, type Dlugosc, type Melodia, type NutaMelodii } from '../muzyka/melodie';
import type { Postep } from '../postep';
import { Pieciolinia, uklad } from './Pieciolinia';

const DLUGOSCI: [Dlugosc, string][] = [['e', 'ósemka'], ['q', 'ćwierćnuta'], ['h', 'półnuta'], ['w', 'cała nuta']];
const ZNAKI = ['4 bemole', '3 bemole', '2 bemole', '1 bemol', 'bez znaków', '1 krzyżyk', '2 krzyżyki', '3 krzyżyki', '4 krzyżyki'];
type Szkic = { id: string; x: Melodia; niepewne: boolean[]; podglad: string };
type P = { p: Postep; zmien: (n: Postep) => void; graj: (id: string) => void };

export function Zdjecie({ p, zmien, graj }: P) {
  const [czyta, setCzyta] = useState(false), [blad, setBlad] = useState(''), [s, setS] = useState<Szkic | null>(null), plik = useRef<HTMLInputElement>(null);
  const moje = lista(p.melodie), pelno = moje.length >= ILE_MELODII;
  const wczytaj = async (f?: File) => {
    if (!f) return;
    setCzyta(true); setBlad('');
    await new Promise(r => setTimeout(r, 60)); // najpierw pokaż napis, potem licz
    try {
      const w = await (await import('../zdjecie/obraz')).zeZdjecia(f), n = w.nuty.slice(0, ILE_NUT);
      if (!n.length) setBlad('Nie widzę tu nut. Zrób zdjęcie bliżej, prosto z góry i przy dobrym świetle.');
      else {
        const nuty = n.map(q => wZakresie({ m: q.m, z: null, r: q.r, takt: !!q.takt }, w.znaki));
        setS({ id: Date.now().toString(36), podglad: w.podglad, niepewne: n.map((q, i) => !!q.niepewna || q.m !== nuty[i].m), x: { t: 'Moja melodia ' + (moje.length + 1), znaki: w.znaki, nuty } });
        efekt('gotowe'); window.scrollTo(0, 0);
      }
    } catch { setBlad('Nie udało się otworzyć tego zdjęcia. Wybierz zdjęcie JPG albo PNG.'); }
    setCzyta(false);
    if (plik.current) plik.current.value = '';
  };
  if (s) return <Popraw s={s} porzuc={() => setS(null)} zapisz={x => { zmien({ ...p, melodie: dodaj(p.melodie, s.id, x) }); setS(null); }} zagraj={x => { zmien({ ...p, melodie: dodaj(p.melodie, s.id, x) }); graj(s.id); }} />;
  return <><div class="top"><h1>Nuty ze zdjęcia</h1></div><div class="two"><div class="card g"><h2>Zrób zdjęcie swoich nut</h2>
    <ul><li>Połóż kartkę płasko, w dobrym świetle.</li><li>Trzymaj urządzenie prosto nad nutami i podejdź blisko.</li><li>Najlepiej czytam drukowane nuty na jeden głos, w kluczu basowym.</li></ul>
    <label class={'b plik' + (czyta || pelno ? ' wyl' : '')} for="zdjecie">{czyta ? 'Czytam nuty…' : 'Zrób lub wybierz zdjęcie'}<input ref={plik} id="zdjecie" type="file" accept="image/*" disabled={czyta || pelno} onChange={e => void wczytaj(e.currentTarget.files?.[0])} /></label>
    <p role="status" class={blad || pelno ? 'alert' : ''}>{czyta ? 'Na starszym sprzęcie może to potrwać kilkanaście sekund.' : blad || (pelno ? `Masz już ${ILE_MELODII} melodii. Usuń jedną, żeby dodać nową.` : '')}</p>
    <p class="note">Zdjęcie jest czytane na tym urządzeniu. Nie zapisujemy go i nigdzie nie wysyłamy.</p></div>
    <div class="card g"><h2>Moje melodie</h2>{moje.length ? moje.map(({ id, x }) => <Wiersz key={id} x={x} graj={() => graj(id)} popraw={() => setS({ id, x, niepewne: [], podglad: '' })} usun={() => zmien({ ...p, melodie: usun(p.melodie, id) })} />) : <p>Tu pojawią się melodie odczytane ze zdjęć.</p>}</div></div></>;
}
function Wiersz({ x, graj, popraw, usun: kasuj }: { x: Melodia; graj: () => void; popraw: () => void; usun: () => void }) {
  const [pewny, setPewny] = useState(false);
  return <div class="melodia"><h3>{x.t}</h3><div class="rzad">{pewny ? <><button onClick={kasuj}>Tak, usuń</button><button onClick={() => setPewny(false)}>Nie, zostaw</button></> : <><button class="graj" onClick={graj}>Ćwicz</button><button onClick={popraw}>Popraw</button><button onClick={() => setPewny(true)}>Usuń</button></>}</div></div>;
}

function Popraw({ s, porzuc, zapisz, zagraj }: { s: Szkic; porzuc: () => void; zapisz: (x: Melodia) => void; zagraj: (x: Melodia) => void }) {
  const [x, setX] = useState(s.x), [np, setNp] = useState(s.niepewne), [i, setI] = useState(() => Math.max(0, s.niepewne.indexOf(true))), sx = useRef<HTMLDivElement>(null);
  const l = jakoLekcja(x), n = x.nuty[i], k = kluczNuty(n, x.znaki), ile = np.filter(Boolean).length;
  useEffect(() => { const e = sx.current, u = uklad(l); if (e) e.scrollLeft = (u.X(i) / u.w) * e.scrollWidth - e.clientWidth / 2; }, [i]);
  const zmienNute = (z: Partial<NutaMelodii>) => {
    const w = { ...n, ...z };
    if (!NUTY[kluczNuty(w, x.znaki)]) return;
    setX({ ...x, nuty: x.nuty.map((q, j) => (j === i ? w : q)) }); setNp(np.map((q, j) => (j === i ? false : q)));
    zagrajWzor(NUTY[kluczNuty(w, x.znaki)].midi);
  };
  const zmiana = zmianaNuty(n, x.znaki), mozna = (z: Partial<NutaMelodii>) => !!NUTY[kluczNuty({ ...n, ...z }, x.znaki)];
  const wstaw = () => { setX({ ...x, nuty: x.nuty.slice(0, i + 1).concat({ ...n, takt: false }, x.nuty.slice(i + 1)) }); setNp(np.slice(0, i + 1).concat(false, np.slice(i + 1))); setI(i + 1); };
  const wytnij = () => { setX({ ...x, nuty: x.nuty.filter((_, j) => j !== i) }); setNp(np.filter((_, j) => j !== i)); setI(Math.max(0, Math.min(i, x.nuty.length - 2))); };
  const gotowa = { ...x, t: x.t.trim() || 'Moja melodia' };
  return <><div class="top"><h1>Sprawdź nuty</h1><button onClick={porzuc}>Wróć</button></div><div class="g">
    {s.podglad && <div class="card"><img class="foto" src={s.podglad} alt="Twoje zdjęcie nut" /></div>}
    <div class="card g"><p role="status"><b>{ile ? `Nut do sprawdzenia: ${ile}. Są oznaczone znakiem zapytania.` : 'Porównaj nuty z kartką.'}</b> Dotknij nuty, żeby ją poprawić.</p>
      <div class="sx" ref={sx}><Pieciolinia l={l} teraz={i} nazwy wybierz={setI} niepewne={np.map((q, j) => (q ? j : -1)).filter(j => j >= 0)} /></div>
      <div class="rzad"><button onClick={() => zmienNute({ m: n.m + 1, z: null })} disabled={!mozna({ m: n.m + 1, z: null })}>Wyżej</button><button onClick={() => zmienNute({ m: n.m - 1, z: null })} disabled={!mozna({ m: n.m - 1, z: null })}>Niżej</button>
        <button onClick={() => zagrajWzor(NUTY[k].midi)}>Posłuchaj: {NUTY[k].nazwa}</button>{np[i] && <button onClick={() => setNp(np.map((q, j) => (j === i ? false : q)))}>Jest dobrze</button>}</div>
      <div class="pola"><label for="znak">Znak przy nucie<select id="znak" value={String(zmiana)} onChange={e => zmienNute({ z: +e.currentTarget.value })}><option value="1" disabled={!mozna({ z: 1 })}>krzyżyk</option><option value="0">bez znaku</option><option value="-1" disabled={!mozna({ z: -1 })}>bemol</option></select></label>
        <label for="dlugosc">Długość nuty<select id="dlugosc" value={n.r} onChange={e => zmienNute({ r: e.currentTarget.value as Dlugosc })}>{DLUGOSCI.map(([d, t]) => <option key={d} value={d}>{t}</option>)}</select></label>
        <label for="przyklucz">Znaki przy kluczu<select id="przyklucz" value={String(x.znaki)} onChange={e => { const z = +e.currentTarget.value; setX({ ...x, znaki: z, nuty: x.nuty.map(q => wZakresie(q, z)) }); }}>{ZNAKI.map((t, j) => <option key={t} value={j - 4}>{t}</option>)}</select></label></div>
      <div class="rzad"><button onClick={wstaw} disabled={x.nuty.length >= ILE_NUT}>Dodaj nutę obok</button><button onClick={wytnij} disabled={x.nuty.length < 2}>Usuń nutę</button></div></div>
    <form class="card g" onSubmit={e => { e.preventDefault(); zagraj(gotowa); }}><label for="tytul">Nazwa melodii<input id="tytul" maxLength={40} autocomplete="off" value={x.t} onInput={e => setX({ ...x, t: e.currentTarget.value })} /></label>
      <button class="main">Zapisz i ćwicz</button><button type="button" onClick={() => zapisz(gotowa)}>Tylko zapisz</button></form></div></>;
}
