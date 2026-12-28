// Tworzy animacje maskotek w formacie Lottie (src/animacje/*.json). Uruchom: npm run animacje
// Pliki można otworzyć i poprawić w LottieFiles. Aplikacja szuka warstw po nazwach "smyczek" i "muszka",
// żeby pokazać je dopiero na dalszych etapach wzrostu, więc tych nazw nie należy zmieniać.
import { mkdirSync, writeFileSync } from 'node:fs';

// Zapas wokół postaci na podskok i ruch smyczka. Ten sam ma nieruchomy rysunek w src/widoki/rysunki.ts.
const ZX = 20, ZY = 30;
const FPS = 24, INK = '#2a1b4a';
const kolor = h => [1, 3, 5].map(i => +(parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).concat(1);
const r2 = n => Math.round(n * 100) / 100;

/** Zamienia ścieżkę SVG na krzywe Lottie. */
function sciezki(d) {
  const t = d.match(/[a-zA-Z]|-?\d*\.?\d+/g), wyn = [];
  let i = 0, c = '', x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, k = null;
  const n = () => +t[i++];
  const nowa = () => { k = { c: false, v: [[x, y]], i: [[0, 0]], o: [[0, 0]] }; wyn.push(k); };
  const krzywa = (a, b, e, f, g, h) => { k.o[k.o.length - 1] = [a - x, b - y]; k.v.push([g, h]); k.i.push([e - g, f - h]); k.o.push([0, 0]); px = e; py = f; x = g; y = h; };
  while (i < t.length) {
    if (/[a-zA-Z]/.test(t[i])) c = t[i++];
    const R = c === c.toLowerCase(), X = R ? x : 0, Y = R ? y : 0, C = c.toUpperCase();
    if (C === 'Z') { k.c = true; const l = k.v.length - 1; if (Math.hypot(k.v[l][0] - sx, k.v[l][1] - sy) < 0.01) { k.i[0] = k.i[l]; k.v.pop(); k.i.pop(); k.o.pop(); } x = sx; y = sy; continue; }
    if (C === 'M') { x = X + n(); y = Y + n(); sx = x; sy = y; px = x; py = y; nowa(); c = R ? 'l' : 'L'; }
    else if (C === 'L') { const a = X + n(), b = Y + n(); krzywa(x, y, a, b, a, b); }
    else if (C === 'H') { const a = X + n(); krzywa(x, y, a, y, a, y); }
    else if (C === 'V') { const b = Y + n(); krzywa(x, y, x, b, x, b); }
    else if (C === 'C') krzywa(X + n(), Y + n(), X + n(), Y + n(), X + n(), Y + n());
    else if (C === 'S') krzywa(2 * x - px, 2 * y - py, X + n(), Y + n(), X + n(), Y + n());
    else if (C === 'Q') { const a = X + n(), b = Y + n(), g = X + n(), h = Y + n(); krzywa(x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, g + (a - g) * 2 / 3, h + (b - h) * 2 / 3, g, h); }
    else throw new Error('Nieznane polecenie ' + c);
  }
  for (const s of wyn) for (const q of ['v', 'i', 'o']) s[q] = s[q].map(p => p.map(r2));
  return wyn.map(s => ({ ty: 'sh', ks: { a: 0, k: s } }));
}
const st = v => ({ a: 0, k: v });
const grupa = (it, farba) => ({ ty: 'gr', it: [...it, farba, { ty: 'tr', p: st([0, 0]), a: st([0, 0]), s: st([100, 100]), r: st(0), o: st(100) }] });
const pole = (d, f, o = 100) => grupa(sciezki(d), { ty: 'fl', c: st(kolor(f)), o: st(o), r: 1 });
const kreska = (d, f, w) => grupa(sciezki(d), { ty: 'st', c: st(kolor(f)), o: st(100), w: st(w), lc: 2, lj: 2 });
const kolo = (x, y, rx, ry, f, o = 100) => grupa([{ ty: 'el', p: st([x, y]), s: st([rx * 2, ry * 2]) }], { ty: 'fl', c: st(kolor(f)), o: st(o), r: 1 });

/** Klatki kluczowe: [[klatka, wartość], ...] z łagodnym ruchem. */
function kl(p, przestrzen) {
  return { a: 1, k: p.map(([t, v], j) => { const s = Array.isArray(v) ? v : [v], e = { t, s }; if (j < p.length - 1) { const w = q => (przestrzen ? q : s.map(() => q)); e.i = { x: w(0.6), y: w(1) }; e.o = { x: w(0.4), y: w(0) }; } return e; }) };
}
/** Warstwa obracana i skalowana wokół (x, y). Współrzędne są wspólne dla wszystkich warstw. */
const warstwa = (nm, ksztalty, [x, y], ruch = {}, rodzic) => ({ nm, ksztalty, x, y, ruch, rodzic });

const miejsce = (w, dx = 0, dy = 0) => (w.rodzic ? [w.x + dx, w.y + dy, 0] : [w.x + dx + ZX, w.y + dy + ZY, 0]);
function zloz(nazwa, klatki, war) {
  const ind = {}; war.forEach((w, j) => { ind[w.nm] = war.length - j; });
  return { v: '5.7.0', fr: FPS, ip: 0, op: klatki, w: 240 + 2 * ZX, h: 290 + ZY, nm: nazwa, ddd: 0, assets: [], layers: war.map(w => ({
    ddd: 0, ind: ind[w.nm], ty: w.ksztalty ? 4 : 3, nm: w.nm, sr: 1, ...(w.rodzic ? { parent: ind[w.rodzic] } : {}),
    ks: { o: w.ruch.o || st(100), r: w.ruch.r || st(0), a: st([w.x, w.y, 0]), s: w.ruch.s || st([100, 100, 100]),
      p: w.ruch.p ? kl(w.ruch.p.map(([t, [dx, dy]]) => [t, miejsce(w, dx, dy)]), true) : st(miejsce(w)) },
    ao: 0, ...(w.ksztalty ? { shapes: w.ksztalty.slice().reverse() } : {}), ip: 0, op: klatki, st: 0, bm: 0 })).reverse() };
}
const oddech = (n, ile = 1.6) => kl([[0, [100, 100, 100]], [n / 2, [100 + ile, 100 - ile, 100]], [n, [100, 100, 100]]]);
const mrug = (n, ...gdzie) => kl([[0, [100, 100, 100]], ...gdzie.flatMap(t => [[t, [100, 100, 100]], [t + 2, [100, 8, 100]], [t + 5, [100, 100, 100]]]), [n, [100, 100, 100]]]);
const waha = (n, a, b = -a) => kl([[0, 0], [n / 4, a], [n * 3 / 4, b], [n, 0]]);
const SERCE = 'M0 10C-20-6-9-20 0-9 9-20 20-6 0 10Z';
const przesun = (d, x, y) => sciezki(d).map(s => { s.ks.k.v = s.ks.k.v.map(([a, b]) => [r2(a + x), r2(b + y)]); return s; });
const serce = (x, y) => [grupa(przesun(SERCE, x, y), { ty: 'fl', c: st(kolor('#c9321c')), o: st(100), r: 1 })];
const leci = (od, ile, dx, dy) => ({ o: kl([[0, 0], [od, 0], [od + 4, 100], [od + ile - 6, 100], [od + ile, 0]]), p: [[0, [0, 0]], [od, [0, 0]], [od + ile, [dx, dy]]] });

function postac(kto, stan) {
  const kot = kto === 'wiola', c = kot ? '#4a56c8' : '#b9482a', d = kot ? '#3640a0' : '#94351c', l = kot ? '#dfe2ff' : '#ffdcc2';
  const n = { radosc: 72, sluchanie: 72, podpowiedz: 60, tesknota: 96, sen: 96, jedzenie: 60, skok: 36 }[stan];
  const wGore = ['radosc', 'podpowiedz', 'jedzenie', 'skok'].includes(stan), wesole = ['radosc', 'skok'].includes(stan);

  const cialo = { radosc: { s: oddech(n) }, sluchanie: { s: oddech(n, 1), r: waha(n, 1.5) }, podpowiedz: { s: oddech(n) }, tesknota: { s: oddech(n, 1), r: waha(n, 1) }, sen: { s: oddech(n, 3) },
    jedzenie: { s: kl([[0, [100, 100, 100]], [22, [98, 102, 100]], [28, [104, 96, 100]], [36, [100, 100, 100]], [n, [100, 100, 100]]]) },
    skok: { p: [[0, [0, 0]], [5, [0, 0]], [12, [0, -26]], [19, [0, 0]], [25, [0, -10]], [31, [0, 0]], [n, [0, 0]]], s: kl([[0, [100, 100, 100]], [5, [106, 93, 100]], [12, [96, 104, 100]], [19, [106, 94, 100]], [25, [99, 101, 100]], [31, [102, 98, 100]], [n, [100, 100, 100]]]) } }[stan];
  const glowa = { radosc: { r: waha(n, 2.5) }, sluchanie: { r: kl([[0, 5], [n / 2, 9], [n, 5]]) }, podpowiedz: { r: kl([[0, 0], [15, -4], [30, 2], [45, -3], [n, 0]]) }, tesknota: { r: kl([[0, -4], [n / 2, -7], [n, -4]]) },
    sen: { r: kl([[0, 6], [n / 2, 9], [n, 6]]), p: [[0, [0, 0]], [n / 2, [0, 3]], [n, [0, 0]]] }, jedzenie: { r: kl([[0, 0], [14, 5], [24, 0], [n, 0]]) }, skok: { r: kl([[0, 0], [12, -4], [25, 3], [n, 0]]) } }[stan];
  const reka = { radosc: kl([[0, 0], [9, -12], [18, 4], [27, -12], [36, 0], [n, 0]]), sluchanie: waha(n, 2), podpowiedz: kl([[0, 0], [12, -10], [22, 4], [34, -10], [46, 0], [n, 0]]), tesknota: st(0), sen: waha(n, 1), jedzenie: kl([[0, 0], [16, -8], [28, 6], [n, 0]]), skok: kl([[0, 0], [12, -16], [19, 6], [25, -8], [n, 0]]) }[stan];

  const oczy = wesole ? [kreska('M78 96q11-14 22 0', INK, 6), kreska('M140 96q11-14 22 0', INK, 6)]
    : stan === 'sen' ? [kreska('M78 94q11 11 22 0', INK, 6), kreska('M140 94q11 11 22 0', INK, 6)]
      : [kolo(89, 93, 11, 14, INK), kolo(151, 93, 11, 14, INK), ...[93, 155].map(x => kolo(stan === 'tesknota' ? x - 8 : x, 87, 4.5, 4.5, '#ffffff'))];
  const usta = wesole ? [pole('M104 121q16 24 32 0Z', INK), pole('M112 129q8 7 16 0Z', '#ff8f7d')]
    : stan === 'tesknota' ? [kreska('M111 131q9-8 18 0', INK, 5)]
      : stan === 'podpowiedz' || stan === 'jedzenie' ? [kolo(120, 128, 8, 9, INK)] : [kreska('M109 124q11 9 22 0', INK, 5)];
  const ruchUst = { podpowiedz: kl([0, 6, 12, 18, 24, 30, 36, 42, n].map((t, j) => [t, [100, j % 2 ? 45 : 100, 100]])),
    jedzenie: kl([[0, [40, 40, 100]], [12, [130, 130, 100]], [22, [130, 130, 100]], [26, [90, 30, 100]], [31, [100, 80, 100]], [36, [90, 30, 100]], [41, [100, 80, 100]], [46, [90, 30, 100]], [n, [40, 40, 100]]]) }[stan];
  const ruchOczu = { sluchanie: mrug(n, 18, 50), podpowiedz: mrug(n, 26), tesknota: mrug(n, 30, 72), jedzenie: mrug(n, 30) }[stan];

  const war = [
    warstwa('cien', [kolo(120, 280, 78, 8, INK, 22)], [120, 280], stan === 'skok' ? { s: kl([[0, [100, 100, 100]], [5, [100, 100, 100]], [12, [78, 100, 100]], [19, [100, 100, 100]], [25, [90, 100, 100]], [31, [100, 100, 100]], [n, [100, 100, 100]]]) } : {}),
    warstwa('cialo', null, [120, 284], cialo),
    kot ? warstwa('ogon', [kreska('M168 250c44 4 58-28 42-58', d, 17)], [168, 250], { r: stan === 'sen' ? waha(n, 2) : waha(n, stan === 'tesknota' ? 3 : 8) }, 'cialo') : warstwa('ogon', [kolo(180, 240, 15, 15, d)], [170, 244], { r: waha(n, stan === 'sen' ? 2 : 9) }, 'cialo'),
    warstwa('lewa reka', [kreska('M80 156Q48 176 60 222', d, 22)], [80, 156], { r: stan === 'skok' ? kl([[0, 0], [12, 24], [19, 0], [25, 10], [n, 0]]) : waha(n, 2) }, 'cialo'),
    ...(wGore ? [] : [warstwa('smyczek', [kreska('M66 224 26 122', '#7a3f17', 6), kreska('M60 226 20 125', '#ffffff', 3)], [66, 224], {}, 'lewa reka')]),
    warstwa('nogi', [kolo(90, 272, 27, 13, d), kolo(150, 272, 27, 13, d)], [120, 272], {}, 'cialo'),
    warstwa('tulow', [pole('M120 140c-36 0-52 18-48 38 3 13 10 14 8 24-3 10-22 14-20 40 2 24 28 32 60 32s58-8 60-32c2-26-17-30-20-40-2-10 5-11 8-24 4-20-12-38-48-38Z', c),
      pole('M120 168c-20 0-28 9-26 20 2 8 7 9 5 16-3 8-15 10-14 28 1 18 17 24 35 24s34-6 35-24c1-18-11-20-14-28-2-7 3-8 5-16 2-11-6-20-26-20Z', l),
      kreska('M114 182v62M120 182v62M126 182v62', d, 1.6), kreska('M106 206c-8 0-7 8-3 13s5 14-3 14M134 206c8 0 7 8 3 13s-5 14 3 14', INK, 4)], [120, 270], {}, 'cialo'),
    warstwa('prawa reka', [kreska(stan === 'sluchanie' ? 'M160 178Q206 156 190 104' : wGore ? 'M160 178Q198 168 206 136' : 'M160 178Q188 196 176 220', d, 22)], [160, 178], { r: reka }, 'cialo'),
    ...(wGore ? [warstwa('smyczek', [kreska('M206 146 222 34', '#7a3f17', 6), kreska('M212 146 228 36', '#ffffff', 3)], [206, 146], {}, 'prawa reka')] : []),
    warstwa('glowa', [pole('M120 32c-50 0-78 28-78 66 0 36 30 56 78 56s78-20 78-56c0-38-28-66-78-66Z', c)], [120, 150], glowa, 'cialo'),
  ];
  // Uszy leżą pod głową, ale ruszają się razem z nią.
  const ucho = (nm, k, piv, r) => warstwa(nm, k, piv, { r }, 'glowa'), drga = s => (stan === 'sen' ? st(0) : kl([[0, 0], [n * 0.55, 0], [n * 0.6, 9 * s], [n * 0.66, -4 * s], [n * 0.72, 0], [n, 0]]));
  war.splice(war.length - 1, 0,
    ucho('lewe ucho', kot ? [pole('M58 78 54 18 104 48Z', c), pole('M68 62 65 36 88 50Z', l)] : [kolo(66, 46, 25, 25, c), kolo(66, 46, 12, 12, l)], [78, 62], drga(-1)),
    ucho('prawe ucho', kot ? [pole('M182 78 186 18 136 48Z', c), pole('M172 62 175 36 152 50Z', l)] : [kolo(174, 46, 25, 25, c), kolo(174, 46, 12, 12, l)], [162, 62], drga(1)));
  war.push(
    warstwa('pyszczek', [kolo(120, 124, 37, 24, l), ...(kot ? [kreska('M44 108 20 102M45 118 22 122M196 108 220 102M195 118 218 122', d, 4)] : []), kolo(66, 118, 10, 10, '#ff8f7d', 75), kolo(174, 118, 10, 10, '#ff8f7d', 75), ...(stan === 'tesknota' ? [kreska('M74 74 98 66M166 74 142 66', INK, 5)] : [])], [120, 124], {}, 'glowa'),
    warstwa('usta', usta, [120, 126], ruchUst ? { s: ruchUst } : {}, 'glowa'),
    warstwa('nos', [pole('M111 108h18l-9 10Z', INK)], [120, 112], {}, 'glowa'),
    warstwa('oczy', oczy, [120, 93], ruchOczu ? { s: ruchOczu } : {}, 'glowa'),
    warstwa('muszka', [pole('M120 162 92 148v28ZM120 162l28-14v28Z', '#c9321c'), kolo(120, 162, 7, 7, '#8f1f0e')], [120, 162], {}, 'cialo'));
  if (stan === 'sluchanie') war.push(warstwa('dzwiek 1', [kreska('M210 84q14 14 4 32', INK, 5)], [200, 100], { o: kl([[0, 20], [12, 100], [36, 20], [48, 100], [n, 20]]) }), warstwa('dzwiek 2', [kreska('M223 74q20 24 6 54', INK, 5)], [200, 100], { o: kl([[0, 10], [8, 10], [22, 100], [44, 10], [58, 100], [n, 10]]) }));
  if (stan === 'tesknota') war.push(warstwa('serce', serce(34, 58), [34, 56], { s: kl([[0, [130, 130, 100]], [n / 2, [165, 165, 100]], [n, [130, 130, 100]]]) }));
  if (stan === 'sen') [[196, 62, 1], [206, 60, 0.8]].forEach(([x, y, s], j) => war.push(warstwa('z' + j, [kreska(`M${x} ${y}h${16 * s}l${-16 * s} ${18 * s}h${16 * s}`, INK, 5)], [x, y], leci(j * 44, 50, 8, -44))));
  if (stan === 'jedzenie') war.push(warstwa('nutka', [kolo(212, 60, 11, 8, '#c9321c'), kreska('M222 60V24q14 4 12 18', '#c9321c', 5)], [212, 60], { p: [[0, [0, 0]], [6, [0, -8]], [23, [-92, 66]], [n, [-92, 66]]], s: kl([[0, [100, 100, 100]], [16, [90, 90, 100]], [24, [0, 0, 100]], [n, [0, 0, 100]]]) }));
  if (stan === 'skok') [[40, 70, 8, -12], [204, 60, 12, 10]].forEach(([x, y, od, dx], j) => war.push(warstwa('serce ' + j, serce(x, y), [x, y], leci(od, 22, dx, -34))));
  return zloz(`${kto} ${stan}`, n, war);
}
mkdirSync(new URL('../src/animacje/', import.meta.url), { recursive: true });
for (const kto of ['wiola', 'basik']) for (const stan of ['radosc', 'sluchanie', 'podpowiedz', 'tesknota', 'sen', 'jedzenie', 'skok'])
  writeFileSync(new URL(`../src/animacje/${kto}-${stan}.json`, import.meta.url), JSON.stringify(postac(kto, stan)) + '\n');
