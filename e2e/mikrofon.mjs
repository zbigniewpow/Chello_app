// Sprawdza całą drogę: nagranie podane przeglądarce jako mikrofon -> ocena -> ukończona lekcja.
// Uruchom po "npm run build:podglad". CHROME_PATH wskazuje przeglądarkę, jeśli nie jest w domyślnym miejscu.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SR = 48000, dir = join(tmpdir(), 'wiolonczela-e2e');
mkdirSync(dir, { recursive: true });
/** nuty: [midi, odchyłka w centach, sekundy] */
function wav(plik, nuty) {
  const pr = [];
  const cisza = s => { for (let i = 0; i < SR * s; i++) pr.push(0); };
  cisza(0.4);
  for (const [midi, c, sek] of nuty) {
    const hz = 440 * 2 ** ((midi - 69 + c / 100) / 12), n = SR * sek;
    for (let i = 0; i < n; i++) {
      const t = i / SR, o = Math.min(1, t / 0.05, (sek - t) / 0.05), ph = 2 * Math.PI * hz * t + 0.08 * Math.sin(2 * Math.PI * 5 * t);
      pr.push(o * 0.12 * [0.2, 0.6, 0.5, 0.3, 0.2, 0.1].reduce((s, a, k) => s + a * Math.sin(ph * (k + 1)), 0));
    }
    cisza(0.25);
  }
  cisza(30);
  const b = Buffer.alloc(44 + pr.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + pr.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(pr.length * 2, 40);
  pr.forEach((v, i) => b.writeInt16LE(Math.round(v * 32767), 44 + i * 2));
  writeFileSync(join(dir, plik), b); return join(dir, plik);
}
const html = readFileSync(new URL('../dist-podglad/index.html', import.meta.url));
const srv = createServer((_, r) => r.end(html)).listen(0), url = `http://localhost:${srv.address().port}/`;
const stan = JSON.stringify({ maskotka: 'wiola', ukonczone: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], dni: {} });
let zle = 0;
async function proba(nazwa, plik, lekcja, spr) {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${plik}`] });
  const p = await b.newPage({ viewport: { width: 1024, height: 768 } }), bl = [];
  p.on('pageerror', e => bl.push(String(e)));
  await p.addInitScript(s => { if (!localStorage.length) localStorage.setItem('wiolonczela-postep-1', s); }, stan);
  await p.goto(url + '#lekcja-' + lekcja); await p.click('#mikrofon');
  try { await spr(p); if (bl.length) throw new Error(bl.join()); console.log('OK   ' + nazwa); }
  catch (e) { zle++; console.log('BŁĄD ' + nazwa + ': ' + e.message.split('\n')[0]); await p.screenshot({ path: join(dir, `blad-${lekcja}.png`) }); }
  await b.close();
}
const czekaj = (p, t, ms = 25000) => p.getByText(t).first().waitFor({ timeout: ms });
const kotek = [57, 54, 54, 55, 52, 52, 50, 54, 57];
// Próby są niezależne, więc idą równocześnie.
await Promise.all([
  proba('„Wlazł kotek” zagrany czysto kończy lekcję', wav('kotek.wav', kotek.map((m, i) => [m, i % 2 ? 9 : -9, 1])), 11, p => czekaj(p, 'Brawo, gotowe!')),
  proba('cztery puste struny, także najniższe C', wav('struny.wav', [36, 43, 50, 57].map(m => [m, 0, 1])), 2, p => czekaj(p, 'Brawo, gotowe!')),
  proba('za niskie Fis daje wskazówkę o palcu', wav('nisko.wav', [[57, 0, 1], [54, -55, 8]]), 11, p => czekaj(p, 'w stronę podstawka')),
  proba('inna nuta jest nazwana', wav('inna.wav', [[50, 0, 8]]), 11, p => czekaj(p, 'Słyszę D, a szukamy A')),
]);
srv.close(); process.exit(zle ? 1 : 0);
