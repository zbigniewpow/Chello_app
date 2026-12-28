// Konto rodzica na lokalnym emulatorze Firebase: zapis, drugie urządzenie, druga rodzina, brak sieci i usuwanie.
import { chromium } from 'playwright-core';
import { preview } from 'vite';
const srv = await preview({ mode: 'emulator', build: { outDir: 'dist-emulator' }, preview: { port: 4179, host: '127.0.0.1' } }), url = 'http://127.0.0.1:4179/';
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
const K = 'wiolonczela-postep-1', bledy = [];
const urzadzenie = async postep => { const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => bledy.push(String(e))); await p.goto(url); if (postep) { await p.evaluate(([k, v]) => localStorage.setItem(k, v), [K, JSON.stringify(postep)]); await p.reload(); } await p.goto(url + '#rodzic'); return p; };
const stan = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), K);
const sprawdz = (w, o) => { if (!w) throw new Error('nie zgadza się: ' + o); console.log('OK   ' + o); };
const wejdz = async (p, mail, nowe) => { if (nowe) { await p.getByText('Nie mam konta').click(); await p.check('#opiekun'); } await p.fill('#email', mail); await p.fill('#haslo', 'haslo-testowe-1'); await p.click('form .main'); };
const zapisany = p => p.getByText('Postęp jest zapisany na koncie.').waitFor();
let kod = 0;
try {
  const a = await urzadzenie({ maskotka: 'basik', ukonczone: [0, 1], dni: { '2026-12-28': 120 }, opieka: { nutki: 7, najedzenie: 50, humor: 50, kiedy: Date.now() } });
  await wejdz(a, 'ala@example.com', true); await zapisany(a);
  await a.fill('#pseudonim', 'Nutka'); await a.getByText('Zapisz pseudonim').click(); await a.getByText('Zapisany', { exact: true }).waitFor(); await zapisany(a);
  if (process.env.ZRZUT) await a.screenshot({ path: process.env.ZRZUT, fullPage: true });

  const c = await urzadzenie(); await c.fill('#email', 'ala@example.com'); await c.fill('#haslo', 'zle-haslo'); await c.click('form .main'); await c.getByText('Adres lub hasło się nie zgadza.').waitFor(); sprawdz(true, 'złe hasło daje zrozumiały komunikat');
  await wejdz(c, 'ala@example.com'); await zapisany(c); const s = await stan(c);
  sprawdz(s.pseudonim === 'Nutka' && s.maskotka === 'basik' && s.ukonczone.join() === '0,1' && s.opieka.nutki === 7, 'drugie urządzenie dostaje postęp z konta');

  await c.context().setOffline(true); await c.fill('#pseudonim', 'Smyk'); await c.getByText('Zapisz pseudonim').click(); await c.getByText('Brak połączenia.').waitFor({ timeout: 40000 });
  await c.getByText('Wyloguj').click(); await c.getByText('jeszcze nie wylogowuję').waitFor({ timeout: 40000 }); sprawdz((await stan(c)).pseudonim === 'Smyk', 'bez sieci postęp zostaje i nie można go zgubić wylogowaniem');
  await c.context().setOffline(false); await zapisany(c); sprawdz(true, 'po powrocie sieci zapis sam się ponawia');

  await c.getByText('Wyloguj').click(); await c.locator('#email').waitFor(); sprawdz((await stan(c)).ukonczone.length === 0, 'wylogowanie czyści urządzenie');
  await wejdz(c, 'ola@example.com', true); await zapisany(c); sprawdz((await stan(c)).ukonczone.length === 0, 'druga rodzina nie widzi cudzego postępu');

  await a.getByText('Usuń konto').click(); await a.fill('#haslo-usun', 'haslo-testowe-1'); await a.getByText('Usuń na zawsze').click(); await a.locator('#email').waitFor(); sprawdz((await stan(a)).ukonczone.length === 0, 'usunięcie konta czyści postęp');
  await a.fill('#email', 'ala@example.com'); await a.fill('#haslo', 'haslo-testowe-1'); await a.click('form .main'); await a.getByText('Adres lub hasło się nie zgadza.').waitFor(); sprawdz(true, 'na usunięte konto nie można się zalogować');
  if (bledy.length) throw new Error(bledy.join());
} catch (e) { kod = 1; console.log(bledy.join('\n')); for (const c of b.contexts()) for (const p of c.pages()) console.log(p.url(), (await p.innerText('body')).slice(0, 700)); console.log('BŁĄD ' + e.message.split('\n').slice(0, 4).join(' ')); }
await b.close(); await srv.close(); process.exit(kod);
