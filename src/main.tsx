import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import './styl.css';
import { LEKCJE, ROZDZIALY } from './muzyka/lekcje';
import { data, etap, nastepna, pusty, tydzien, ukoncz, wczytaj, zapisz, type Postep } from './postep';
import { Cwiczenie } from './widoki/Cwiczenie';
import { Maskotka } from './widoki/Maskotka';
import { MASKOTKI, POKOJ, type Rodzaj } from './widoki/rysunki';

const idz = (h: string) => { location.hash = h; };
const DNI = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
const IKONY: Record<string, string> = {
  dom: 'M5 18 18 6l13 12v13H22v-9h-8v9H5Z',
  lekcje: 'M6 28a4 4 0 1 0 8 0 4 4 0 0 0-8 0ZM22 8a4 4 0 1 0 8 0 4 4 0 0 0-8 0ZM14 28h9a5 5 0 0 0 0-10H12a5 5 0 0 1 0-10h10v4H12a1 1 0 0 0 0 2h11a9 9 0 0 1 0 18h-9Z',
  maskotka: 'M7 5l7 5h8l7-5v15a11 11 0 0 1-22 0Zm5 11v4h3v-4Zm9 0v4h3v-4Z',
};

function App() {
  const [p, setP] = useState<Postep>(wczytaj), [ekran, setEkran] = useState(location.hash.slice(1)), start = useRef(Date.now());
  const zmien = (n: Postep) => { setP(n); zapisz(n); };
  useEffect(() => { const f = () => { setEkran(location.hash.slice(1)); start.current = Date.now(); window.scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const nast = nastepna(p, LEKCJE.length), m = /^(lekcja|brawo)-(\d+)$/.exec(ekran), nr = m ? +m[2] - 1 : -1;
  let v = m && LEKCJE[nr] && (nr <= nast || p.ukonczone.includes(nr)) ? m[1] : ['lekcje', 'maskotka', 'rodzic'].includes(ekran) ? ekran : 'dom';
  if (!p.maskotka) v = 'wybor';
  const k = p.maskotka as Rodzaj, solo = ['wybor', 'lekcja', 'brawo', 'rodzic'].includes(v);
  const wybierz = (r: Rodzaj) => { zmien({ ...p, maskotka: r }); if (v === 'wybor') idz('dom'); };
  return <div class={'app' + (solo ? ' solo' : '')}>
    {!solo && <nav aria-label="Główne menu">{[['dom', 'Dom'], ['lekcje', 'Lekcje'], ['maskotka', 'Maskotka']].map(([id, t]) => <button key={id} onClick={() => idz(id)} aria-current={v === id ? 'page' : undefined}><svg viewBox="0 0 36 36" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d={IKONY[id]} /></svg>{t}</button>)}</nav>}
    <main>
      {v === 'wybor' && <><h1 style="text-align:center;margin:8px 0 18px">Kto będzie z Tobą ćwiczyć?</h1><Wybor f={wybierz} /></>}
      {v === 'dom' && <Dom p={p} nast={nast} />}
      {v === 'lekcje' && <Lekcje p={p} nast={nast} />}
      {v === 'lekcja' && <Cwiczenie key={nr} l={LEKCJE[nr]} maskotka={k} etap={etap(p)} wyjdz={() => idz('lekcje')} koniec={() => { zmien(ukoncz(p, nr, (Date.now() - start.current) / 1000, new Date())); idz('brawo-' + (nr + 1)); }} />}
      {v === 'brawo' && <div class="card g brawo"><Maskotka k={k} nastroj="happy" etap={etap(p)} klasa="hop" /><h1>Brawo, gotowe!</h1><p>{MASKOTKI[k].n} cieszy się razem z Tobą.</p>
        <button class="main" onClick={() => idz(nast === nr ? 'dom' : 'lekcja-' + (nast + 1))}>{nast === nr ? 'Wróć do domu' : 'Następna: ' + LEKCJE[nast].t}</button><button onClick={() => idz('lekcja-' + (nr + 1))}>Zagraj jeszcze raz</button><button onClick={() => idz('dom')}>Na dziś wystarczy</button></div>}
      {v === 'maskotka' && <><div class="top"><h1>{MASKOTKI[k].n}, {MASKOTKI[k].kto}</h1></div><div class="g"><section class="card g"><h2>Jak rośnie</h2><div class="stages">{[['Maluch', 'na początku'], ['Uczeń ze smyczkiem', 'po 4 lekcjach'], ['Wirtuoz z muszką', 'po 10 lekcjach']].map(([t, d], i) => <div key={t}><Maskotka k={k} nastroj="happy" etap={i + 1} />{t}<small>{d}{etap(p) === i + 1 ? ', teraz' : ''}</small></div>)}</div></section>
        <div><button onClick={() => wybierz(k === 'wiola' ? 'basik' : 'wiola')}>Zamień na {MASKOTKI[k === 'wiola' ? 'basik' : 'wiola'].kogo}</button></div></div></>}
      {v === 'rodzic' && <Rodzic p={p} usun={() => { zmien(pusty()); idz('dom'); }} />}
    </main></div>;
}
const Wybor = ({ f }: { f: (r: Rodzaj) => void }) => <div class="pick">{(['wiola', 'basik'] as Rodzaj[]).map(r => <div class="card" key={r}><Maskotka k={r} nastroj="happy" etap={2} klasa="breathe" /><h2>{MASKOTKI[r].n}, {MASKOTKI[r].kto}</h2><p>{MASKOTKI[r].d}</p><button class="main" onClick={() => f(r)}>Wybieram {MASKOTKI[r].kogo}</button></div>)}</div>;

function Dom({ p, nast }: { p: Postep; nast: number }) {
  const t = tydzien(new Date()), dzis = data(new Date()), ile = t.filter(d => p.dni[d]).length, k = p.maskotka!;
  return <><div class="top"><h1>Cześć! Tu {MASKOTKI[k].n}</h1><button onClick={() => idz('rodzic')}>Dla rodzica</button></div><div class="two"><div class="g">
    <div class="room"><div dangerouslySetInnerHTML={{ __html: POKOJ }} /><div class="pet"><Maskotka k={k} nastroj="happy" etap={etap(p)} klasa="breathe" /></div><p class="say">{p.dni[dzis] ? 'Dziś już ćwiczyliśmy. Super! Gramy jeszcze?' : `Dziś gramy „${LEKCJE[nast].t}”. Zaczynamy?`}</p></div>
    <button class="main" onClick={() => idz('lekcja-' + (nast + 1))}>Zacznij ćwiczenie: {LEKCJE[nast].t}</button></div>
    <div class="card g"><h2>Ten tydzień: {Math.min(ile, 5)} z 5 dni</h2><div class="week">{t.map((d, i) => <div key={d} class={(p.dni[d] ? 'd ' : '') + (d === dzis ? 't' : '')}><i />{DNI[i]}</div>)}</div><p class="note">Pięć dni wystarczy. Dwa dni można odpocząć.</p>
      <div class="lab"><span>Lekcje</span><span>{p.ukonczone.length} z {LEKCJE.length}</span></div><div class="bar" style="margin-top:0"><i style={{ width: (p.ukonczone.length / LEKCJE.length) * 100 + '%' }} /></div></div></div></>;
}
function Lekcje({ p, nast }: { p: Postep; nast: number }) {
  return <><div class="top"><h1>Lekcje</h1><b>{p.ukonczone.length} z {LEKCJE.length}</b></div><div class="g">{ROZDZIALY.map(r => <section class="card" key={r.t}><h2>{r.t}</h2><div class="less">{r.lekcje.map(l => {
    const i = LEKCJE.indexOf(l), ok = p.ukonczone.includes(i);
    return <button key={l.t} class={ok ? 'done' : i === nast ? 'now' : ''} disabled={!ok && i > nast} onClick={() => idz('lekcja-' + (i + 1))}><b>{ok ? '✓' : i + 1}</b><span>{l.t}<small>{l.d}</small></span></button>;
  })}</div></section>)}</div></>;
}
function Rodzic({ p, usun }: { p: Postep; usun: () => void }) {
  const [pewny, setPewny] = useState(false), t = tydzien(new Date()), min = (d: string) => Math.ceil((p.dni[d] || 0) / 60), max = Math.max(15, ...t.map(min));
  return <><div class="top"><h1>Dla rodzica</h1><button onClick={() => idz('dom')}>Wróć</button></div><div class="two">
    <div class="card g"><h2>Ćwiczenie w tym tygodniu</h2>{t.map((d, i) => <div key={d}><div class="lab"><span>{DNI[i]}</span><span>{min(d)} min</span></div><div class="bar"><i style={{ width: (min(d) / max) * 100 + '%' }} /></div></div>)}<p class="note">Liczymy tylko ukończone lekcje.</p></div>
    <div class="card g"><h2>Dane</h2><ul><li>Postęp jest zapisany tylko w tej przeglądarce.</li><li>Dźwięk z mikrofonu jest oceniany na urządzeniu. Nie nagrywamy go i nie wysyłamy.</li></ul>
      {pewny ? <><p class="alert">Usunąć cały postęp? Tego nie da się cofnąć.</p><button onClick={usun}>Tak, usuń</button><button onClick={() => setPewny(false)}>Nie, zostaw</button></> : <button onClick={() => setPewny(true)}>Usuń postęp</button>}</div></div></>;
}
render(<App />, document.getElementById('root')!);
