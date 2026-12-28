// Efekty dźwiękowe: głośność nagrań, strojenie wiolonczeli, wyłącznik i miejsca, w których grają. Najpierw "npm run build:podglad".
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../dist-podglad/index.html', import.meta.url));
const srv = createServer((_, r) => r.end(html)).listen(0), url = `http://localhost:${srv.address().port}/`;
const [{ output: [{ code }] }] = [].concat(await build({ configFile: false, logLevel: 'error', build: { write: false, assetsInlineLimit: 1e9, lib: { entry: new URL('dzwieki-wejscie.ts', import.meta.url).pathname, formats: ['iife'], name: 'E', fileName: 'e' } } }));
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
let zle = 0;
const wynik = (n, e) => { if (e) zle++; console.log(e ? `BŁĄD ${n}: ${String(e.message || e).split('\n')[0]}` : 'OK   ' + n); };
const ok = (w, o) => { if (!w) throw new Error('nie zgadza się: ' + o); };

async function brzmienie() {
  const p = await b.newPage(); await p.goto(url); await p.addScriptTag({ content: code });
  const w = await p.evaluate(async () => {
    const wy = [], c = new OfflineAudioContext(1, 44100, 44100);
    for (const n of E.NAZWY) { const b = await E.wczytaj(c, n), d = b.getChannelData(0); let sz = 0, s = 0; for (const x of d) { sz = Math.max(sz, Math.abs(x)); s += x * x; } wy.push({ n, dl: b.duration, sz, rms: Math.sqrt(s / d.length) }); }
    const nuty = [];
    for (let m = 36; m <= 62; m++) { const q = E.probka(m), d = (await E.wczytaj(c, q.nazwa)).getChannelData(0), o = E.rozpoznaj(d.slice(26000, 26000 + 4096), 44100); nuty.push({ m, q, c: 1200 * Math.log2((o.hz * q.tempo) / (440 * 2 ** ((m - 69) / 12))) }); }
    const uzyte = []; for (const k of ['wiola', 'basik']) for (const e of ['glos', 'mruczenie', 'smutek', 'pytanie', 'sen', 'jedzenie', 'skok', 'granie', 'czysto', 'pudlo', 'gotowe', 'fanfara']) for (const x of E.sklad(e, k)) uzyte.push(x[0]);
    return { wy, nuty, brak: uzyte.filter(x => !E.NAZWY.includes(x)) };
  });
  for (const x of w.wy) { if (process.env.POKAZ) console.log(x.n.padEnd(18), x.dl.toFixed(2), x.sz.toFixed(2), x.rms.toFixed(3)); ok(x.sz > 0.1 && x.sz < 0.95 && x.rms > 0.02, `${x.n}: głośność ${x.sz.toFixed(2)} ${x.rms.toFixed(3)}`); }
  if (process.env.POKAZ) console.log(w.nuty.map(x => `${x.m}:${x.c.toFixed(0)}`).join(' '));
  for (const x of w.nuty) ok(Math.abs(x.c) < 15, `nuta ${x.m} (${x.q.nazwa}) odstaje o ${x.c.toFixed(0)} centów`);
  ok(!w.brak.length, 'brak nagrań: ' + w.brak);
}
async function aplikacja() {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }), bl = []; p.setDefaultTimeout(8000); p.on('pageerror', e => bl.push(String(e)));
  await p.addInitScript(() => {
    if (!localStorage.length) localStorage.setItem('wiolonczela-postep-1', JSON.stringify({ maskotka: 'basik', ukonczone: [0], dni: { x: 1 }, opieka: { nutki: 9, najedzenie: 50, humor: 50, kiedy: Date.now() } }));
    window.ile = 0; const f = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.ile++; return f.apply(this, a); };
  });
  await p.goto(url); const gralo = async f => { const a = await p.evaluate(() => window.ile); await f(); await p.waitForTimeout(400); return (await p.evaluate(() => window.ile)) - a; };
  await p.locator('#karm').waitFor(); ok(await p.evaluate(() => window.ile) === 0, 'cisza przed pierwszym dotknięciem');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mieści się na telefonie');
  if (process.env.ZRZUTY) await p.screenshot({ path: process.env.ZRZUTY + '/dzwieki.png' });
  ok(await gralo(() => p.click('.room .pet')) > 0, 'głaskanie'); ok(await gralo(() => p.click('#karm')) > 0, 'karmienie');
  const g = p.getByRole('button', { name: 'Dźwięki' }); ok(await gralo(() => g.click()) === 0, 'wyłączenie jest ciche'); ok(await gralo(() => p.click('.room .pet')) === 0, 'wyłączone milczy');
  await p.reload(); ok(await g.getAttribute('aria-pressed') === 'false', 'wybór zostaje'); ok(await gralo(() => p.click('.room .pet')) === 0, 'milczy po odświeżeniu');
  ok(await gralo(() => g.click()) > 0, 'włączenie słychać'); await p.goto(url + '#lekcja-1');
  ok(await gralo(() => p.click('#p0')) > 0, 'zaznaczenie'); for (const i of [1, 2, 3, 4]) await p.click('#p' + i);
  ok(await gralo(() => p.getByRole('button', { name: 'Gotowe' }).click()) > 1, 'fanfara'); await p.getByText('Brawo, gotowe!').waitFor(); ok(!bl.length, bl.join());
}
await Promise.all([brzmienie().then(() => wynik('nagrania słychać, żadne nie trzeszczy, a wiolonczela stroi'), e => wynik('brzmienie', e)), aplikacja().then(() => wynik('efekty grają po dotknięciu, a wyłącznik działa'), e => wynik('aplikacja', e))]);
await b.close(); srv.close(); process.exit(zle ? 1 : 0);
