// Logowanie przez Google na emulatorze Firebase. Okno Google zastępuje strona emulatora. Wymaga dostępu do apis.google.com.
import { chromium } from 'playwright-core';
import { preview } from 'vite';
const srv = await preview({ mode: 'emulator', build: { outDir: 'dist-emulator' }, preview: { port: 4180, host: '127.0.0.1' } }), url = 'http://127.0.0.1:4180/';
const serwer = process.env.HTTPS_PROXY;
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', ...(serwer ? { proxy: { server: serwer, bypass: '127.0.0.1,localhost' } } : {}) });
const K = 'wiolonczela-postep-1', bledy = [];
const sprawdz = (w, o) => { if (!w) throw new Error('nie zgadza się: ' + o); console.log('OK   ' + o); };
const okno = async (p, klik) => { const [o] = await Promise.all([p.waitForEvent('popup'), klik()]); o.setDefaultTimeout(9000); return o; };
const stan = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), K);
let kod = 0;
try {
  const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage();
  p.setDefaultTimeout(15000); p.on('pageerror', e => bledy.push(String(e)));
  await p.goto(url); await p.evaluate(([k, v]) => localStorage.setItem(k, v), [K, JSON.stringify({ maskotka: 'wiola', ukonczone: [0], dni: {} })]); await p.reload(); await p.goto(url + '#rodzic');
  const z = await okno(p, () => p.click('#google')); await z.close(); await p.getByText('Okno Google zostało zamknięte.').waitFor(); sprawdz(true, 'zamknięte okno daje zrozumiały komunikat');
  const o = await okno(p, () => p.click('#google')); await o.click('#add-account-button'); await o.fill('#email-input', 'rodzic@example.com'); await o.click('#sign-in');
  await p.getByText('Postęp jest zapisany na koncie.').waitFor(); await p.getByText('(konto Google)').waitFor(); sprawdz((await stan(p)).ukonczone.join() === '0', 'logowanie przez Google zapisuje postęp');
  await p.getByText('Usuń konto').click(); sprawdz(await p.locator('#haslo-usun').count() === 0, 'konto Google nie pyta o hasło');
  const u = await okno(p, () => p.getByText('Usuń na zawsze').click()); await u.getByText('rodzic@example.com').click(); await p.locator('#email').waitFor(); sprawdz((await stan(p)).ukonczone.length === 0, 'usunięcie konta Google czyści postęp');
  if (bledy.length) throw new Error(bledy.join());
} catch (e) { kod = 1; console.log(bledy.join('\n')); console.log('BŁĄD ' + e.message.split('\n').slice(0, 4).join(' ')); }
await b.close(); await srv.close(); process.exit(kod);
