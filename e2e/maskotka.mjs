// Maskotka na ekranie głównym: animacje, karmienie, głaskanie, tęsknota, sen i ograniczony ruch. Najpierw "npm run build:podglad".
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../dist-podglad/index.html', import.meta.url));
const srv = createServer((_, r) => r.end(html)).listen(0), url = `http://localhost:${srv.address().port}/`;
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
const T = new Date(2026, 11, 28, 15), K = 'wiolonczela-postep-1';
let zle = 0;
async function proba(nazwa, { kiedy = T, postep = {}, ...opcje }, f) {
  const c = await b.newContext({ viewport: { width: 1024, height: 768 }, ...opcje }), p = await c.newPage(), bl = [];
  p.setDefaultTimeout(8000); p.on('pageerror', e => bl.push(String(e)));
  await p.clock.install({ time: kiedy });
  await p.addInitScript(([k, v]) => { if (!localStorage.length) localStorage.setItem(k, v); }, [K, JSON.stringify({ pseudonim: '', maskotka: 'wiola', ukonczone: [0, 1, 2, 3], dni: { '2026-12-28': 60 }, opieka: { nutki: 2, najedzenie: 60, humor: 60, kiedy: T.getTime() }, ...postep })]);
  try { await p.goto(url); await f(p); if (bl.length) throw new Error(bl.join()); console.log('OK   ' + nazwa); }
  catch (e) { zle++; console.log('BŁĄD ' + nazwa + ': ' + e.message.split('\n').slice(0, 3).join(' ')); }
  if (process.env.ZRZUTY) await p.screenshot({ path: `${process.env.ZRZUTY}/${nazwa.split(' ')[0]}.png` });
  await c.close();
}
const ok = (w, o) => { if (!w) throw new Error('nie zgadza się: ' + o); };
const stan = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)).opieka, K);
const animacja = p => p.locator('.klatka svg').first().waitFor();
await Promise.all([
  proba('karmienie zużywa nutkę i kończy się samo', {}, async p => {
    await animacja(p); await p.click('#karm'); await p.getByText('Mniam, pyszna nutka!').waitFor(); await p.click('#karm'); await p.getByText('jeszcze przeżuwam').waitFor();
    const s = await stan(p); ok(s.nutki === 1 && Math.round(s.najedzenie) === 75, 'nutki i najedzenie');
    await p.clock.runFor(4000); await animacja(p); ok(await p.locator('.klatka').count() === 1, 'jedna animacja naraz');
    await p.click('#karm'); await p.waitForFunction(() => document.querySelector('#karm').disabled); ok((await stan(p)).nutki === 0, 'zero nutek');
  }),
  proba('głaskanie wiele razy pod rząd', {}, async p => { await animacja(p); for (let i = 0; i < 6; i++) await p.click('.room .pet'); await p.getByText('Jak miło!').waitFor(); await p.clock.runFor(4000); ok(await p.locator('.klatka').count() === 1, 'jedna animacja'); ok(Math.round((await stan(p)).humor) === 84, 'humor'); }),
  proba('tęskni po czterech dniach', { kiedy: new Date(2027, 0, 1, 12) }, async p => { await animacja(p); await p.getByText('Jak dobrze, że jesteś!').waitFor(); }),
  proba('śpi wieczorem i budzi się po dotknięciu', { kiedy: new Date(2026, 11, 28, 22) }, async p => { await p.getByText('śnią mi się nutki').waitFor(); await animacja(p); await p.click('.room .pet'); await p.getByText('O, to Ty! Gramy?').waitFor(); }),
  proba('najedzona nie marnuje nutki', { postep: { opieka: { nutki: 2, najedzenie: 99, humor: 60, kiedy: T.getTime() } } }, async p => { await p.click('#karm'); await p.getByText('Mam pełny brzuszek!').waitFor(); ok((await stan(p)).nutki === 2, 'nutki'); }),
  proba('ograniczony ruch pokazuje nieruchomą maskotkę', { reducedMotion: 'reduce' }, async p => { await p.click('#karm'); await p.getByText('Mniam').waitFor(); await p.clock.runFor(2500); await animacja(p); const obraz = () => p.locator('.klatka').innerHTML(), a = await obraz(); await p.clock.runFor(1000); ok(a === await obraz(), 'bez ruchu'); }),
  proba('sama się bawi, gdy nikt jej nie dotyka', {}, async p => { await animacja(p); await p.clock.runFor(4000); const ile = () => p.evaluate(() => window.__zmiany); await p.evaluate(() => { window.__zmiany = 0; new MutationObserver(m => m.forEach(x => { window.__zmiany += x.addedNodes.length; })).observe(document.querySelector('.ruch'), { childList: true }); }); await p.clock.runFor(16000); await p.waitForTimeout(300); ok(await ile() >= 1, 'nowa animacja'); ok(await p.locator('.klatka').count() === 1, 'jedna animacja'); }),
  proba('scenki ruszają się po dotknięciu', {}, async p => { await p.evaluate(() => { location.hash = 'maskotka'; }); const s = p.locator('.moods button'); await s.nth(7).locator('.klatka svg').waitFor(); ok(await s.count() === 8, 'osiem scenek'); for (const i of [3, 4, 7]) { const x = s.nth(i), ob = () => x.locator('.klatka').last().innerHTML(); const a = await ob(); await x.click(); await p.waitForTimeout(200); await p.clock.runFor(500); ok(a !== await ob(), 'ruch scenki ' + i); } }),
  proba('starszy zapis bez opieki działa', { postep: { opieka: undefined } }, async p => { await animacja(p); await p.getByText('Daj nutkę (masz 3)').waitFor(); }),
]);
await b.close(); srv.close(); process.exit(zle ? 1 : 0);
