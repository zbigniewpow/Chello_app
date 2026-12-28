import { useEffect, useState } from 'preact/hooks';
import type { Stan } from '../konto';

export function KontoRodzica({ s }: { s: Stan }) {
  const [tryb, setTryb] = useState<'zaloguj' | 'zaloz'>('zaloguj'), [email, setEmail] = useState(''), [haslo, setHaslo] = useState(''), [opiekun, setOpiekun] = useState(false);
  const [info, setInfo] = useState(''), [zajety, setZajety] = useState(false), [usuwa, setUsuwa] = useState(false);
  useEffect(() => { s.chmura().catch(() => setInfo('Nie udało się połączyć. Sprawdź internet i odśwież stronę.')); }, []);
  const zrob = async (f: () => Promise<string | void>) => {
    setZajety(true); setInfo('');
    try { setInfo((await f()) || ''); }
    catch (e) { const c = await s.chmura().catch(() => null); setInfo(c ? c.opisBledu(e) : 'Brak internetu. Spróbuj ponownie później.'); }
    setZajety(false);
  };
  const komunikat = <p role="status" class={info ? 'alert' : ''}>{info}</p>;
  if (s.konto) return <div class="card g"><h2>Konto rodzica</h2><p style="overflow-wrap:anywhere">{s.konto.email}</p>
    <p class="note" id="zapis">{s.zapis === 'zapisano' ? 'Postęp jest zapisany na koncie.' : s.zapis === 'zapisuje' ? 'Zapisuję postęp…' : 'Brak połączenia. Postęp jest bezpieczny na urządzeniu i zapisze się później.'}</p>
    {komunikat}
    <button disabled={zajety} onClick={() => zrob(async () => { if (!(await s.wyloguj())) return 'Bez internetu nie mogę zapisać postępu, więc jeszcze nie wylogowuję.'; })}>Wyloguj</button>
    {!usuwa ? <button onClick={() => { setUsuwa(true); setHaslo(''); }}>Usuń konto</button>
      : <form class="g alert" onSubmit={e => { e.preventDefault(); void zrob(async () => { await s.usunKonto(haslo); setUsuwa(false); setHaslo(''); return 'Konto i postęp zostały usunięte.'; }); }}>
        <p>Usunę konto i cały postęp dziecka. Tego nie da się cofnąć.</p>
        <label for="haslo-usun">Hasło<input id="haslo-usun" type="password" autocomplete="current-password" required value={haslo} onInput={e => setHaslo(e.currentTarget.value)} /></label>
        <button disabled={zajety}>Usuń na zawsze</button><button type="button" onClick={() => setUsuwa(false)}>Nie, zostaw</button></form>}
  </div>;
  const nowe = tryb === 'zaloz';
  return <form class="card g" onSubmit={e => { e.preventDefault(); void zrob(async () => { const c = await s.chmura(); await (nowe ? c.zaloz(email.trim(), haslo) : c.zaloguj(email.trim(), haslo)); setHaslo(''); setTryb('zaloguj'); setOpiekun(false); }); }}>
    <h2>{nowe ? 'Załóż konto rodzica' : 'Zaloguj się'}</h2><p class="note">Konto zapisuje postęp dziecka i przenosi go na inne urządzenia. Bez konta aplikacja też działa.</p>
    <label for="email">E-mail rodzica<input id="email" type="email" autocomplete="username" required value={email} onInput={e => setEmail(e.currentTarget.value)} /></label>
    <label for="haslo">Hasło{nowe ? ' (co najmniej 8 znaków)' : ''}<input id="haslo" type="password" autocomplete={nowe ? 'new-password' : 'current-password'} required minLength={nowe ? 8 : undefined} value={haslo} onInput={e => setHaslo(e.currentTarget.value)} /></label>
    {nowe && <label for="opiekun" class="zgoda"><input id="opiekun" type="checkbox" required checked={opiekun} onChange={e => setOpiekun(e.currentTarget.checked)} />Jestem rodzicem lub opiekunem dziecka</label>}
    {komunikat}
    <button class="main" disabled={zajety}>{nowe ? 'Załóż konto' : 'Zaloguj'}</button>
    <button type="button" onClick={() => { setTryb(nowe ? 'zaloguj' : 'zaloz'); setInfo(''); }}>{nowe ? 'Mam już konto' : 'Nie mam konta'}</button>
    {!nowe && <button type="button" disabled={zajety} onClick={() => (email.trim() ? zrob(async () => { await (await s.chmura()).przypomnij(email.trim()); return 'Jeśli to konto istnieje, wysłaliśmy link do zmiany hasła.'; }) : setInfo('Wpisz najpierw e-mail.'))}>Nie pamiętam hasła</button>}
  </form>;
}
