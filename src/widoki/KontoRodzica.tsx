import { useEffect, useState } from 'preact/hooks';
import type { Stan } from '../konto';

const G = <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z" /><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z" /><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z" /><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z" /></svg>;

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
  if (s.konto) return <div class="card g"><h2>Konto rodzica</h2><p style="overflow-wrap:anywhere">{s.konto.email}{s.konto.haslo ? '' : ' (konto Google)'}</p>
    <p class="note" id="zapis">{s.zapis === 'zapisano' ? 'Postęp jest zapisany na koncie.' : s.zapis === 'zapisuje' ? 'Zapisuję postęp…' : 'Brak połączenia. Postęp jest bezpieczny na urządzeniu i zapisze się później.'}</p>
    {komunikat}
    <button disabled={zajety} onClick={() => zrob(async () => { if (!(await s.wyloguj())) return 'Bez internetu nie mogę zapisać postępu, więc jeszcze nie wylogowuję.'; })}>Wyloguj</button>
    {!usuwa ? <button onClick={() => { setUsuwa(true); setHaslo(''); }}>Usuń konto</button>
      : <form class="g alert" onSubmit={e => { e.preventDefault(); void zrob(async () => { await s.usunKonto(haslo); setUsuwa(false); setHaslo(''); return 'Konto i postęp zostały usunięte.'; }); }}>
        <p>Usunę konto i cały postęp dziecka. Tego nie da się cofnąć.</p>
        {s.konto.haslo ? <label for="haslo-usun">Hasło<input id="haslo-usun" type="password" autocomplete="current-password" required value={haslo} onInput={e => setHaslo(e.currentTarget.value)} /></label>
          : <p>Dla bezpieczeństwa Google poprosi o ponowny wybór konta.</p>}
        <button disabled={zajety}>Usuń na zawsze</button><button type="button" onClick={() => setUsuwa(false)}>Nie, zostaw</button></form>}
  </div>;
  const nowe = tryb === 'zaloz';
  return <form class="card g" onSubmit={e => { e.preventDefault(); void zrob(async () => { const c = await s.chmura(); await (nowe ? c.zaloz(email.trim(), haslo) : c.zaloguj(email.trim(), haslo)); setHaslo(''); setTryb('zaloguj'); setOpiekun(false); }); }}>
    <h2>{nowe ? 'Załóż konto rodzica' : 'Zaloguj się'}</h2><p class="note">Konto zapisuje postęp dziecka i przenosi go na inne urządzenia. Bez konta aplikacja też działa.</p>
    <button type="button" id="google" class="google" disabled={zajety} onClick={() => zrob(async () => { await (await s.chmura()).zalogujGoogle(); setHaslo(''); })}>{G}Zaloguj się przez Google</button>
    <p class="note">Google założy konto przy pierwszym logowaniu. Korzystaj z niego tylko jako rodzic lub opiekun dziecka.</p>
    <p class="albo">albo e-mailem</p>
    <label for="email">E-mail rodzica<input id="email" type="email" autocomplete="username" required value={email} onInput={e => setEmail(e.currentTarget.value)} /></label>
    <label for="haslo">Hasło{nowe ? ' (co najmniej 8 znaków)' : ''}<input id="haslo" type="password" autocomplete={nowe ? 'new-password' : 'current-password'} required minLength={nowe ? 8 : undefined} value={haslo} onInput={e => setHaslo(e.currentTarget.value)} /></label>
    {nowe && <label for="opiekun" class="zgoda"><input id="opiekun" type="checkbox" required checked={opiekun} onChange={e => setOpiekun(e.currentTarget.checked)} />Jestem rodzicem lub opiekunem dziecka</label>}
    {komunikat}
    <button class="main" disabled={zajety}>{nowe ? 'Załóż konto' : 'Zaloguj'}</button>
    <button type="button" onClick={() => { setTryb(nowe ? 'zaloguj' : 'zaloz'); setInfo(''); }}>{nowe ? 'Mam już konto' : 'Nie mam konta'}</button>
    {!nowe && <button type="button" disabled={zajety} onClick={() => (email.trim() ? zrob(async () => { await (await s.chmura()).przypomnij(email.trim()); return 'Jeśli to konto istnieje, wysłaliśmy link do zmiany hasła.'; }) : setInfo('Wpisz najpierw e-mail.'))}>Nie pamiętam hasła</button>}
  </form>;
}
