// Efekty dźwiękowe: głośność i długość każdego efektu, wyłącznik i miejsca, w których grają. Najpierw "npm run build:podglad".
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../dist-podglad/index.html', import.meta.url));
const srv = createServer((_, r) => r.end(html)).listen(0), url = `http://localhost:${srv.address().port}/`;
const [{ output: [{ code }] }] = [].concat(await build({ configFile: false, logLevel: 'error', build: { write: false, lib: { entry: new URL('../src/dzwiek/efekty.ts', import.meta.url).pathname, formats: ['iife'], name: 'E', fileName: 'e' } } }));
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
let zle = 0;
const wynik = (n, e) => { if (e) zle++; console.log(e ? `BŁĄD ${n}: ${String(e.message || e).split('\n')[0]}` : 'OK   ' + n); };
const ok = (w, o) => { if (!w) throw new Error('nie zgadza się: ' + o); };

async function brzmienie() {
  const p = await b.newPage(); await p.goto(url); await p.addScriptTag({ content: code });
  const w = await p.evaluate(async () => {
    const wy = [];
    for (const k of ['wiola', 'basik']) for (const co of ['glos', 'smutek', 'pytanie', 'sen', 'jedzenie', 'skok', 'granie', 'czysto', 'pudlo', 'gotowe', 'fanfara']) {
      const c = new OfflineAudioContext(1, 44100 * 4, 44100), g = c.createGain(); g.gain.value = E.GLOSNOSC; g.connect(c.destination);
      const dl = E.zloz(co, k, { c, do: g, t: 0 }), d = (await c.startRendering()).getChannelData(0);
      let sz = 0, kon = 0, s = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > sz) sz = a; if (a > 0.004) kon = i; s += a * a; }
      wy.push({ n: k + ' ' + co, dl, sz, kon: kon / 44100, rms: Math.sqrt(s / 44100 / dl) });
    }
    return wy;
  });
  for (const x of w) { if (process.env.POKAZ) console.log(x.n.padEnd(16), x.sz.toFixed(2), x.rms.toFixed(3), x.kon.toFixed(2), x.dl); ok(x.sz > 0.02 && x.sz < 0.9, `${x.n}: szczyt ${x.sz.toFixed(3)}`); ok(x.kon <= x.dl + 0.05 && x.kon > x.dl * 0.3, `${x.n}: trwa ${x.kon.toFixed(2)} zamiast ${x.dl}`); }
}
async function aplikacja() {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }), bl = []; p.setDefaultTimeout(8000); p.on('pageerror', e => bl.push(String(e)));
  await p.addInitScript(() => {
    if (!localStorage.length) localStorage.setItem('wiolonczela-postep-1', JSON.stringify({ maskotka: 'basik', ukonczone: [0], dni: { x: 1 }, opieka: { nutki: 9, najedzenie: 50, humor: 50, kiedy: Date.now() } }));
    window.ile = 0; const f = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (...a) { window.ile++; return f.apply(this, a); };
  });
  await p.goto(url); const gralo = async f => { const a = await p.evaluate(() => window.ile); await f(); await p.waitForTimeout(150); return (await p.evaluate(() => window.ile)) - a; };
  await p.locator('#karm').waitFor(); ok(await p.evaluate(() => window.ile) === 0, 'cisza przed pierwszym dotknięciem');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mieści się na telefonie');
  if (process.env.ZRZUTY) await p.screenshot({ path: process.env.ZRZUTY + '/dzwieki.png' });
  ok(await gralo(() => p.click('.room .pet')) > 0, 'głaskanie'); ok(await gralo(() => p.click('#karm')) > 0, 'karmienie');
  const g = p.getByRole('button', { name: 'Dźwięki' }); ok(await gralo(() => g.click()) === 0, 'wyłączenie jest ciche'); ok(await gralo(() => p.click('.room .pet')) === 0, 'wyłączone milczy');
  await p.reload(); ok(await g.getAttribute('aria-pressed') === 'false', 'wybór zostaje'); ok(await gralo(() => p.click('.room .pet')) === 0, 'milczy po odświeżeniu');
  ok(await gralo(() => g.click()) > 0, 'włączenie słychać'); await p.goto(url + '#lekcja-1');
  ok(await gralo(() => p.click('#p0')) > 0, 'zaznaczenie'); for (const i of [1, 2, 3, 4]) await p.click('#p' + i);
  ok(await gralo(() => p.getByRole('button', { name: 'Gotowe' }).click()) > 5, 'fanfara'); await p.getByText('Brawo, gotowe!').waitFor(); ok(!bl.length, bl.join());
}
await Promise.all([brzmienie().then(() => wynik('każdy efekt słychać i żaden nie trzeszczy'), e => wynik('brzmienie', e)), aplikacja().then(() => wynik('efekty grają po dotknięciu, a wyłącznik działa'), e => wynik('aplikacja', e))]);
await b.close(); srv.close(); process.exit(zle ? 1 : 0);
