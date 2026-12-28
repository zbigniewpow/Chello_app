import { render } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import './styl.css';
import { LEKCJE, ROZDZIALY } from './muzyka/lekcje';
import { KONTA, usePostep, type Stan } from './konto';
import { data, etap, nastepna, tydzien, ukoncz, zagrana, type Postep } from './postep';
import { nakarm, poglaszcz, samopoczucie, teraz, type Samopoczucie } from './opieka';
import { dzwiekiWlaczone, efekt, ustawDzwieki, wczytajEfekty } from './dzwiek/efekty';
import { Cwiczenie } from './widoki/Cwiczenie';
import { KontoRodzica } from './widoki/KontoRodzica';
import { Maskotka } from './widoki/Maskotka';
import type { Jednorazowa } from './widoki/ruch';
import { Pokaz } from './widoki/Pokaz';
import { Zdjecie } from './widoki/Zdjecie';
import { jakoLekcja, odczytajZapis } from './muzyka/melodie';
import { MASKOTKI, POKOJ, type Nastroj, type Rodzaj } from './widoki/rysunki';

const idz = (h: string) => { location.hash = h; };
const DNI = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
const IKONY: Record<string, string> = {
  dom: 'M5 18 18 6l13 12v13H22v-9h-8v9H5Z',
  lekcje: 'M6 28a4 4 0 1 0 8 0 4 4 0 0 0-8 0ZM22 8a4 4 0 1 0 8 0 4 4 0 0 0-8 0ZM14 28h9a5 5 0 0 0 0-10H12a5 5 0 0 1 0-10h10v4H12a1 1 0 0 0 0 2h11a9 9 0 0 1 0 18h-9Z',
  zdjecie: 'M4 11h7l3-5h8l3 5h7v19H4Zm14 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z',
  maskotka: 'M7 5l7 5h8l7-5v15a11 11 0 0 1-22 0Zm5 11v4h3v-4Zm9 0v4h3v-4Z',
};

function App() {
  const stan = usePostep(), { p, zmien } = stan;
  const [ekran, setEkran] = useState(location.hash.slice(1)), start = useRef(Date.now());
  // Przed pierwszym rysowaniem, żeby nie zgubić szybkiego przejścia między ekranami.
  useLayoutEffect(() => { const f = () => { setEkran(location.hash.slice(1)); start.current = Date.now(); window.scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  // Przeglądarka pozwala na dźwięk dopiero po dotknięciu strony.
  useEffect(() => { const f = () => { wczytajEfekty(p.maskotka || 'wiola'); removeEventListener('pointerdown', f); removeEventListener('touchend', f); }; addEventListener('pointerdown', f); addEventListener('touchend', f); return () => { removeEventListener('pointerdown', f); removeEventListener('touchend', f); }; }, [p.maskotka]);
  const nast = nastepna(p, LEKCJE.length), m = /^(lekcja|brawo)-(\d+)$/.exec(ekran), nr = m ? +m[2] - 1 : -1;
  let v = m && LEKCJE[nr] && (nr <= nast || p.ukonczone.includes(nr)) ? m[1] : ['lekcje', 'zdjecie', 'maskotka', 'rodzic'].includes(ekran) ? ekran : 'dom';
  const mel = /^(melodia|zagrana)-(\w+)$/.exec(ekran), melodia = mel && p.melodie[mel[2]] ? odczytajZapis(p.melodie[mel[2]]) : null;
  if (mel && melodia) v = mel[1];
  if (!p.maskotka && v !== 'rodzic') v = 'wybor';
  const k = p.maskotka as Rodzaj, solo = ['wybor', 'lekcja', 'brawo', 'melodia', 'zagrana', 'rodzic'].includes(v);
  const wybierz = (r: Rodzaj) => { efekt('glos', r); zmien({ ...p, maskotka: r }); if (v === 'wybor') idz('dom'); };
  return <div class={'app' + (solo ? ' solo' : '')}>
    {!solo && <nav aria-label="Główne menu">{[['dom', 'Dom'], ['lekcje', 'Lekcje'], ['zdjecie', 'Nuty ze zdjęcia'], ['maskotka', 'Maskotka']].map(([id, t]) => <button key={id} onClick={() => idz(id)} aria-current={v === id ? 'page' : undefined}><svg viewBox="0 0 36 36" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d={IKONY[id]} /></svg>{t}</button>)}</nav>}
    <main>
      {v === 'wybor' && <><h1 style="text-align:center;margin:8px 0 18px">Kto będzie z Tobą ćwiczyć?</h1><Wybor f={wybierz} />{KONTA && <p style="text-align:center;margin-top:18px"><button onClick={() => idz('rodzic')}>Rodzic ma już konto</button></p>}</>}
      {v === 'dom' && <Dom p={p} nast={nast} zmien={zmien} />}
      {v === 'lekcje' && <Lekcje p={p} nast={nast} />}
      {v === 'lekcja' && <Cwiczenie key={nr} l={LEKCJE[nr]} maskotka={k} etap={etap(p)} wyjdz={() => idz('lekcje')} koniec={() => { efekt('fanfara', k); zmien(ukoncz(p, nr, (Date.now() - start.current) / 1000, new Date())); idz('brawo-' + (nr + 1)); }} />}
      {v === 'zdjecie' && <Zdjecie p={p} zmien={zmien} graj={id => idz('melodia-' + id)} />}
      {v === 'melodia' && <Cwiczenie key={ekran} l={jakoLekcja(melodia!)} maskotka={k} etap={etap(p)} wyjdz={() => idz('zdjecie')} koniec={() => { efekt('fanfara', k); zmien(zagrana(p, (Date.now() - start.current) / 1000, new Date())); idz('zagrana-' + mel![2]); }} />}
      {v === 'zagrana' && <div class="card g brawo"><Maskotka k={k} nastroj="happy" etap={etap(p)} ruch raz="taniec" /><h1>Brawo! To Twoja melodia</h1><p>Dostajesz 3 nutki. {MASKOTKI[k].n} już na nie czeka.</p>
        <button class="main" onClick={() => idz('melodia-' + mel![2])}>Zagraj jeszcze raz</button><button onClick={() => idz('zdjecie')}>Moje melodie</button><button onClick={() => idz('dom')}>Na dziś wystarczy</button></div>}
      {v === 'brawo' && <div class="card g brawo"><Maskotka k={k} nastroj="happy" etap={etap(p)} ruch raz="taniec" /><h1>Brawo, gotowe!</h1><p>Dostajesz 3 nutki. {MASKOTKI[k].n} już na nie czeka.</p>
        <button class="main" onClick={() => idz(nast === nr ? 'dom' : 'lekcja-' + (nast + 1))}>{nast === nr ? 'Wróć do domu' : 'Następna: ' + LEKCJE[nast].t}</button><button onClick={() => idz('lekcja-' + (nr + 1))}>Zagraj jeszcze raz</button><button onClick={() => idz('dom')}>Na dziś wystarczy</button></div>}
      {v === 'maskotka' && <><div class="top"><h1>{MASKOTKI[k].n}, {MASKOTKI[k].kto}</h1></div><div class="g"><section class="card g"><h2>Jak rośnie</h2><div class="stages">{[['Maluch', 'na początku'], ['Uczeń ze smyczkiem', 'po 4 lekcjach'], ['Wirtuoz w kapeluszu', 'po 10 lekcjach']].map(([t, d], i) => <div key={t}><Maskotka k={k} nastroj="happy" etap={i + 1} />{t}<small>{d}{etap(p) === i + 1 ? ', teraz' : ''}</small></div>)}</div></section>
        <Pokaz k={k} etap={etap(p)} />
        <div><button onClick={() => wybierz(k === 'wiola' ? 'basik' : 'wiola')}>Zamień na {MASKOTKI[k === 'wiola' ? 'basik' : 'wiola'].kogo}</button></div></div></>}
      {v === 'rodzic' && <Rodzic s={stan} />}
    </main></div>;
}
const Wybor = ({ f }: { f: (r: Rodzaj) => void }) => <div class="pick">{(['wiola', 'basik'] as Rodzaj[]).map(r => <div class="card" key={r}><Maskotka k={r} nastroj="happy" etap={2} ruch /><h2>{MASKOTKI[r].n}, {MASKOTKI[r].kto}</h2><p>{MASKOTKI[r].d}</p><button class="main" onClick={() => f(r)}>Wybieram {MASKOTKI[r].kogo}</button></div>)}</div>;

function Glosnik() {
  const [gra, setGra] = useState(dzwiekiWlaczone);
  return <button class="glosnik" aria-pressed={gra} aria-label="Dźwięki" title={gra ? 'Wyłącz dźwięki' : 'Włącz dźwięki'} onClick={() => { ustawDzwieki(!gra); setGra(!gra); efekt('gotowe'); }}>
    <svg viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 14v8h6l8 6V8l-8 6Z" fill="currentColor" /><path d={gra ? 'M24 13q4 5 0 10M28 9q7 9 0 18' : 'M25 14l7 8M32 14l-7 8'} /></svg></button>;
}
const GLASKANIE: Jednorazowa[] = ['skok', 'taniec', 'machanie'];
const NASTROJE: Record<Samopoczucie, Nastroj> = { spi: 'sleep', teskni: 'miss', glodna: 'hint', wesola: 'happy' };
function Dom({ p, nast, zmien }: { p: Postep; nast: number; zmien: (n: Postep) => void }) {
  const [czas, setCzas] = useState(() => new Date()), [obudzona, setObudzona] = useState(false), [raz, setRaz] = useState<{ co: Jednorazowa; nr: number } | null>(() => samopoczucie(p.opieka, p.dni, new Date(), false) === 'wesola' ? { co: 'machanie', nr: 0 } : null), licznik = useRef(0), ileGlaskow = useRef(0), karmiona = useRef(0), [mowi, setMowi] = useState('');
  useEffect(() => { const i = setInterval(() => setCzas(new Date()), 60000); return () => clearInterval(i); }, []);
  const t = tydzien(czas), dzis = data(czas), ile = t.filter(d => p.dni[d]).length, k = p.maskotka!, o = teraz(p.opieka, czas.getTime());
  const s = samopoczucie(p.opieka, p.dni, czas, obudzona), start = `lekcja-${nast + 1}`;
  const zagraj = (co: Jednorazowa, tekst: string) => { setRaz({ co, nr: ++licznik.current }); setMowi(tekst); };
  // Wesoła maskotka co kilkanaście sekund sama się czymś zajmie. Smyczek dostaje dopiero od drugiego etapu.
  const wolna = s === 'wesola' && !raz, e = etap(p);
  useEffect(() => {
    if (!wolna) return;
    const zabawy: Jednorazowa[] = e > 1 ? ['gra', 'taniec', 'gra', 'machanie'] : ['taniec', 'machanie'];
    const i = setTimeout(() => setRaz({ co: zabawy[Math.floor(Math.random() * zabawy.length)], nr: ++licznik.current }), 9000 + Math.random() * 6000);
    return () => clearTimeout(i);
  }, [wolna, e]);
  const daj = () => { if (Date.now() - karmiona.current < 3400) return setMowi('Chwileczkę, jeszcze przeżuwam!'); const n = nakarm(p.opieka, Date.now()); if (!n) { efekt('pytanie', k); return setMowi('Mam pełny brzuszek! Zostaw nutkę na później.'); } setCzas(new Date()); setObudzona(true); karmiona.current = Date.now(); zmien({ ...p, opieka: n }); efekt('jedzenie', k); zagraj('jedzenie', 'Mniam, pyszna nutka!'); };
  const glaszcz = () => { setCzas(new Date()); setObudzona(true); zmien({ ...p, opieka: poglaszcz(p.opieka, Date.now()) }); const gest = GLASKANIE[ileGlaskow.current++ % GLASKANIE.length]; efekt(gest === 'skok' ? 'skok' : gest === 'taniec' ? 'mruczenie' : 'glos', k); zagraj(gest, s === 'spi' ? 'O, to Ty! Gramy?' : 'Jak miło!'); };
  const tekst = mowi || { spi: 'Cicho… śnią mi się nutki.', teskni: 'Jak dobrze, że jesteś! Zagramy coś?', glodna: 'Mam ochotę na nutkę!', wesola: p.dni[dzis] ? 'Dziś już ćwiczyliśmy. Super! Gramy jeszcze?' : `Dziś gramy „${LEKCJE[nast].t}”. Zaczynamy?` }[s];
  return <><div class="top"><h1>Cześć{p.pseudonim ? ', ' + p.pseudonim : ''}! Tu {MASKOTKI[k].n}</h1><div class="obok"><Glosnik /><button onClick={() => idz('rodzic')}>Dla rodzica</button></div></div><div class="two"><div class="g">
    <div class="room"><div dangerouslySetInnerHTML={{ __html: POKOJ }} /><button class="pet" aria-label={'Pogłaszcz ' + MASKOTKI[k].kogo} onClick={glaszcz}><Maskotka k={k} nastroj={NASTROJE[s]} etap={etap(p)} ruch raz={raz?.co} nr={raz?.nr} koniec={() => setRaz(null)} /></button><p class="say" aria-live="polite">{tekst}</p></div>
    <button class="main" onClick={() => idz(start)}>Zacznij ćwiczenie: {LEKCJE[nast].t}</button></div>
    <div class="g"><div class="card g">{([['Najedzenie', o.najedzenie], ['Humor', o.humor]] as const).map(([n, v]) => <div key={n}><div class="lab"><span>{n}</span><span>{Math.round(v)}%</span></div><div class="bar"><i style={{ width: v + '%' }} /></div></div>)}
      <button id="karm" onClick={daj} disabled={!o.nutki}>Daj nutkę (masz {o.nutki})</button><p class="note">{o.nutki ? 'Za każde ukończone ćwiczenie dostajesz 3 nutki. Dotknij maskotki, żeby ją pogłaskać.' : 'Zagraj ćwiczenie, żeby zdobyć 3 nutki.'}</p></div>
    <div class="card g"><h2>Ten tydzień: {Math.min(ile, 5)} z 5 dni</h2><div class="week">{t.map((d, i) => <div key={d} class={(p.dni[d] ? 'd ' : '') + (d === dzis ? 't' : '')}><i />{DNI[i]}</div>)}</div><p class="note">Pięć dni wystarczy. Dwa dni można odpocząć.</p></div></div></div></>;
}
function Lekcje({ p, nast }: { p: Postep; nast: number }) {
  return <><div class="top"><h1>Lekcje</h1><b>{p.ukonczone.length} z {LEKCJE.length}</b></div><div class="g">{ROZDZIALY.map(r => <section class="card" key={r.t}><h2>{r.t}</h2><div class="less">{r.lekcje.map(l => {
    const i = LEKCJE.indexOf(l), ok = p.ukonczone.includes(i);
    return <button key={l.t} class={ok ? 'done' : i === nast ? 'now' : ''} disabled={!ok && i > nast} onClick={() => idz('lekcja-' + (i + 1))}><b>{ok ? '✓' : i + 1}</b><span>{l.t}<small>{l.d}</small></span></button>;
  })}</div></section>)}</div></>;
}
function Rodzic({ s }: { s: Stan }) {
  const { p } = s, [pewny, setPewny] = useState(false), [blad, setBlad] = useState(false), [ps, setPs] = useState(p.pseudonim);
  useEffect(() => setPs(p.pseudonim), [p.pseudonim]);
  const t = tydzien(new Date()), min = (d: string) => Math.ceil((p.dni[d] || 0) / 60), max = Math.max(15, ...t.map(min));
  const usun = async () => { setBlad(false); try { await s.usunPostep(); setPewny(false); } catch { setBlad(true); } };
  return <><div class="top"><h1>Dla rodzica</h1><button onClick={() => idz('dom')}>Wróć</button></div><div class="two">
    <div class="g"><div class="card g"><h2>Ćwiczenie w tym tygodniu</h2>{t.map((d, i) => <div key={d}><div class="lab"><span>{DNI[i]}</span><span>{min(d)} min</span></div><div class="bar"><i style={{ width: (min(d) / max) * 100 + '%' }} /></div></div>)}<p class="note">Liczymy tylko ukończone lekcje.</p></div>
      <form class="card g" onSubmit={e => { e.preventDefault(); s.zmien({ ...p, pseudonim: ps.trim() }); }}><h2>Pseudonim dziecka</h2><label for="pseudonim">Bez nazwiska, najwyżej 20 znaków<input id="pseudonim" maxLength={20} autocomplete="off" value={ps} onInput={e => setPs(e.currentTarget.value)} /></label><button disabled={ps.trim() === p.pseudonim}>{ps.trim() && ps.trim() === p.pseudonim ? 'Zapisany' : 'Zapisz pseudonim'}</button></form></div>
    <div class="g">{KONTA && <KontoRodzica s={s} />}
      <div class="card g"><h2>Dane</h2><ul><li>{s.konto ? 'Na koncie są tylko: pseudonim, maskotka, ukończone lekcje, stan maskotki, melodie ze zdjęć i czas ćwiczeń.' + (s.konto.google ? ' Przy logowaniu przez Google Firebase dostaje też imię, e-mail i zdjęcie profilowe rodzica.' : '') : 'Postęp jest zapisany tylko w tej przeglądarce.'}</li><li>Dźwięk z mikrofonu jest oceniany na urządzeniu. Nie nagrywamy go i nie wysyłamy.</li><li>Zdjęcia nut też są czytane na urządzeniu. Zostają po nich tylko odczytane nuty.</li></ul><p class="note">Dźwięki: Kerzoven, Technopeasant i rubberduck (OpenGameArt), Kenney, Freesound (CC0). Wiolonczela: Nicholaus P. Brosowsky, tonejs-instruments (CC BY 3.0, przycięta).</p>
        {blad && <p class="alert" role="alert">Nie udało się usunąć. Sprawdź internet i spróbuj ponownie.</p>}
        {pewny ? <><p class="alert">Usunąć cały postęp i melodie ze zdjęć? Tego nie da się cofnąć.</p><button onClick={usun}>Tak, usuń</button><button onClick={() => setPewny(false)}>Nie, zostaw</button></> : <button onClick={() => setPewny(true)}>Usuń postęp</button>}</div></div></div></>;
}
render(<App />, document.getElementById('root')!);
