// Nuty ze zdjęcia: odczyt pliku, poprawki, zapis, ćwiczenie i usuwanie. Najpierw "npm run build:podglad".
// Zdjęcia w e2e/zdjecia są sztuczne: losowe melodie, wydrukowane i "sfotografowane" programem.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const plik = n => new URL('zdjecia/' + n, import.meta.url).pathname, PRAWDA = JSON.parse(readFileSync(plik('prawda.json')));
const html = readFileSync(new URL('../dist-podglad/index.html', import.meta.url));
const srv = createServer((_, r) => r.end(html)).listen(0), url = `http://localhost:${srv.address().port}/`;
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
const K = 'wiolonczela-postep-1';
let zle = 0;
async function proba(nazwa, { szer = 1024, melodie = {}, ...opcje }, f) {
  const c = await b.newContext({ viewport: { width: szer, height: szer < 500 ? 844 : 768 }, ...opcje }), p = await c.newPage(), bl = [], sieci = [];
  p.setDefaultTimeout(20000); p.on('pageerror', e => bl.push(String(e))); p.on('request', r => { if (/^https?:/.test(r.url()) && !r.url().startsWith(url) && !/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(r.url())) sieci.push(r.url()); });
  await p.addInitScript(([k, v]) => { if (!localStorage.length) localStorage.setItem(k, v); }, [K, JSON.stringify({ pseudonim: '', maskotka: 'basik', ukonczone: [0], dni: {}, melodie })]);
  const zrzut = async n => { if (process.env.ZRZUTY) await p.screenshot({ path: `${process.env.ZRZUTY}/zdjecie-${szer}-${n}.png`, fullPage: true }); };
  try { await p.goto(url + '#zdjecie'); await f(p, zrzut); if (bl.length) throw new Error(bl.join()); ok(!sieci.length, 'nic nie wychodzi do sieci: ' + sieci); console.log('OK   ' + nazwa); }
  catch (e) { zle++; console.log('BŁĄD ' + nazwa + ': ' + e.message.split('\n').slice(0, 3).join(' ')); await zrzut('blad'); }
  await c.close();
}
const ok = (w, o) => { if (!w) throw new Error('nie zgadza się: ' + o); };
const zapis = p => p.evaluate(k => Object.values(JSON.parse(localStorage.getItem(k)).melodie).filter(Boolean).map(x => JSON.parse(x)), K);
const wczytaj = async (p, n) => { await p.setInputFiles('#zdjecie', plik(n)); await p.getByRole('heading', { name: 'Sprawdź nuty' }).waitFor(); };
const bezPoziomu = async p => ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'strona nie przewija się w bok');
const calosc = async (p, zrzut) => {
  await bezPoziomu(p); await zrzut('start'); await wczytaj(p, 'proste.jpg'); await bezPoziomu(p); await zrzut('popraw');
  await p.fill('#tytul', 'Próba'); await p.getByRole('button', { name: 'Tylko zapisz' }).click(); await p.getByRole('heading', { name: 'Próba' }).waitFor(); await zrzut('lista');
  const [[t, znaki, nuty]] = await zapis(p), P = PRAWDA['proste.jpg'];
  ok(t === 'Próba' && znaki === P.znaki, 'tytuł i znaki: ' + znaki); ok(nuty.replace(/\|/g, '') === P.nuty, 'nuty: ' + nuty);
  await p.getByRole('button', { name: 'Ćwicz', exact: true }).click(); await p.getByRole('heading', { name: 'Próba' }).waitFor(); await bezPoziomu(p); await zrzut('cwicz');
};
await Promise.all([
  proba('od zdjęcia do ćwiczenia na telefonie', { szer: 390 }, calosc),
  proba('od zdjęcia do ćwiczenia na tablecie', {}, calosc),
  proba('zdjęcie z telefonu trzymanego pionowo i zdjęcie na boku', {}, async p => {
    for (const n of ['obrot-exif.jpg', 'na-boku.jpg']) { await p.goto(url + '#zdjecie'); await p.reload(); await wczytaj(p, n); await p.getByRole('button', { name: 'Tylko zapisz' }).click(); await p.getByRole('heading', { name: 'Moje melodie' }).waitFor(); }
    const z = await zapis(p); ok(z.length === 2, 'dwie melodie'); for (const x of z) ok(x[2].replace(/\|/g, '') === PRAWDA['proste.jpg'].nuty, x[2]);
  }),
  proba('poprawianie nut', { melodie: { a1: '["Kotek",2,"8q 6q 7q| 5h 4h"]' } }, async (p, zrzut) => {
    await p.getByRole('button', { name: 'Popraw', exact: true }).click(); const nuta = i => p.getByRole('button', { name: new RegExp(`^Nuta ${i}:`) });
    await nuta(2).click(); await p.getByRole('button', { name: 'Wyżej' }).click(); ok(await p.getByRole('button', { name: 'Nuta 2: G' }).count() === 1, 'wyżej to G');
    await p.selectOption('#dlugosc', 'h'); await nuta(3).focus(); await p.keyboard.press('Enter'); await p.selectOption('#znak', '1'); await zrzut('znak');
    await nuta(5).click(); await p.getByRole('button', { name: 'Usuń nutę' }).click(); await nuta(1).click(); await p.getByRole('button', { name: 'Dodaj nutę obok' }).click();
    await p.selectOption('#przyklucz', '-1'); await p.getByRole('button', { name: 'Tylko zapisz' }).click(); await p.getByRole('heading', { name: 'Kotek' }).waitFor();
    const [z] = await zapis(p); ok(z[1] === -1 && z[2] === '8q 8q 7h 7q#| 5h', z.join(' / '));
    await p.getByRole('button', { name: 'Usuń', exact: true }).click(); await p.getByRole('button', { name: 'Tak, usuń' }).click(); await p.getByText('Tu pojawią się').waitFor(); ok(!(await zapis(p)).length, 'usunięta');
  }),
  proba('zdjęcie bez nut i zły plik', {}, async p => {
    await p.setInputFiles('#zdjecie', plik('bez-nut.jpg')); await p.getByText('Nie widzę tu nut').waitFor();
    await p.setInputFiles('#zdjecie', { name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('to nie obraz') }); await p.getByText('Nie udało się otworzyć').waitFor();
  }),
]);
await b.close(); srv.close(); process.exit(zle ? 1 : 0);
