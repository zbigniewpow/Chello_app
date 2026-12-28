// Tworzy animacje maskotek w formacie Lottie (src/animacje/*.json). Uruchom: npm run animacje
// Pliki można otworzyć i poprawić w LottieFiles. Aplikacja szuka warstw po nazwach "smyczek", "muszka" i "kapelusz",
// żeby pokazać je dopiero na dalszych etapach wzrostu, więc tych nazw nie należy zmieniać.
import { mkdirSync, writeFileSync } from 'node:fs';

// Zapas wokół postaci na podskok, kapelusz i smyczek. Taki sam ma rysunek zapasowy w src/widoki/rysunki.ts.
const ZX = 24, ZY = 56;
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
const kreska = (d, f, w, o = 100) => grupa(sciezki(d), { ty: 'st', c: st(kolor(f)), o: st(o), w: st(w), lc: 2, lj: 2 });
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
const przesun = (d, x, y, q = 1) => sciezki(d).map(s => { const k = s.ks.k; k.v = k.v.map(([a, b]) => [r2(a * q + x), r2(b * q + y)]); for (const z of ['i', 'o']) k[z] = k[z].map(([a, b]) => [r2(a * q), r2(b * q)]); return s; });
const ksztalt = (d, x, y, f, q) => grupa(przesun(d, x, y, q), { ty: 'fl', c: st(kolor(f)), o: st(100), r: 1 });
const SERCE = 'M0 10C-20-6-9-20 0-9 9-20 20-6 0 10Z', GWIAZDA = 'M0-10 3-3 10-3 4.500 1.500 6.500 9 0 4.500-6.500 9-4.500 1.500-10-3-3-3Z';
const leci = (od, ile, dx, dy) => ({ o: kl([[0, 0], [od, 0], [od + 4, 100], [od + ile - 6, 100], [od + ile, 0]]), p: [[0, [0, 0]], [od, [0, 0]], [od + ile, [dx, dy]]] });
const nuta = (x, y, f) => [kolo(x, y, 8, 6, f), kreska(`M${x + 7} ${y}v-26q10 3 9 13`, f, 4)];
const klatkiSciezki = p => ({ a: 1, k: p.map(([t, d], j) => { const e = { t, s: [sciezki(d)[0].ks.k] }; if (j < p.length - 1) { e.i = { x: 0.6, y: 1 }; e.o = { x: 0.4, y: 0 }; } return e; }) });
const gietka = (p, f, w, o = 100) => grupa([{ ty: 'sh', ks: p.length > 1 ? klatkiSciezki(p) : sciezki(p[0][1])[0].ks }], { ty: 'st', c: st(kolor(f)), o: st(o), w: st(w), lc: 2, lj: 2 });
/** Kończyna zaczepiona w (sx, sy), która naprawdę się zgina. Pozy: [klatka, zgięcie x, y, koniec x, y]. */
function konczyna([sx, sy], pozy) {
  const [, , , ex, ey] = pozy[0];
  return { linia: pozy.map(([t, cx, cy, x, y]) => [t, `M${sx} ${sy}Q${cx} ${cy} ${x} ${y}`]), koniec: [ex, ey], ruch: pozy.length > 1 ? { p: pozy.map(([t, , , x, y]) => [t, [x - ex, y - ey]]) } : {} };
}
const cykl = (n, poza, ...reszta) => [[0, ...poza], ...reszta, [n, ...poza]];
const DLUGOSC = { radosc: 144, sluchanie: 96, podpowiedz: 84, tesknota: 120, sen: 120, taniec: 48, gra: 96, machanie: 56, jedzenie: 72, skok: 44 };

function postac(kto, stan) {
  const kot = kto === 'wiola', n = DLUGOSC[stan];
  const c = kot ? '#4a56c8' : '#b9482a', d = kot ? '#3640a0' : '#94351c', l = kot ? '#dfe2ff' : '#ffdcc2', jasny = kot ? '#7c88ee' : '#d96c48', tecza = kot ? '#2fb59a' : '#d8912c', kant = kot ? '#aeb6f2' : '#eeb592';
  const J = [100, 100, 100], radosne = ['skok', 'taniec', 'gra'].includes(stan), spi = stan === 'sen';

  // Całe ciało
  const cialo = {
    radosc: { s: kl([[0, J], [36, [101.5, 98.5, 100]], [72, J], [108, [101.5, 98.5, 100]], [n, J]]), r: kl([[0, 0], [40, 0], [58, -2.5], [84, 2.5], [104, 0], [n, 0]]) },
    sluchanie: { s: kl([0, 12, 24, 36, 48, 60, 72, 84, n].map((t, j) => [t, j % 2 ? [101.5, 98.5, 100] : J])), r: kl([[0, 2], [48, -2], [n, 2]]) },
    podpowiedz: { s: kl([[0, J], [6, [103, 96, 100]], [12, [98, 103, 100]], [20, J], [n, J]]), r: kl([[0, 0], [30, -2], [60, 1], [n, 0]]) },
    tesknota: { s: kl([[0, J], [30, [98.5, 102, 100]], [52, [102.5, 96.5, 100]], [80, J], [n, J]]), r: kl([[0, 0], [60, -2], [n, 0]]) },
    sen: { s: kl([[0, J], [n / 2, [102, 97.5, 100]], [n, J]]), r: kl([[0, 3], [n / 2, 4.5], [n, 3]]) },
    taniec: { r: kl([[0, -6], [24, 6], [n, -6]]), p: [[0, [-9, 0]], [6, [-5, -9]], [12, [0, 0]], [18, [5, -9]], [24, [9, 0]], [30, [5, -9]], [36, [0, 0]], [42, [-5, -9]], [n, [-9, 0]]], s: kl([0, 6, 12, 18, 24, 30, 36, 42, n].map((t, j) => [t, j % 2 ? [98, 102.5, 100] : [103, 97, 100]])) },
    gra: { r: kl([[0, -3], [24, 3], [48, -3], [72, 3], [n, -3]]), s: kl([[0, J], [24, [101, 99, 100]], [48, J], [72, [101, 99, 100]], [n, J]]) },
    machanie: { r: kl([[0, 0], [10, -4], [44, -4], [n, 0]]), s: kl([[0, J], [5, [103, 97, 100]], [11, [98, 103, 100]], [18, J], [n, J]]) },
    jedzenie: { s: kl([[0, J], [6, [103, 97, 100]], [13, [98, 103, 100]], [28, [99, 102, 100]], [33, [105, 95, 100]], [40, J], [56, J], [60, [103, 97, 100]], [66, [99, 101, 100]], [n, J]]) },
    skok: { p: [[0, [0, 0]], [6, [0, 0]], [14, [0, -26]], [22, [0, 0]], [28, [0, -13]], [34, [0, 0]], [n, [0, 0]]], s: kl([[0, J], [6, [109, 89, 100]], [11, [96, 104, 100]], [18, [97, 103, 100]], [22, [109, 90, 100]], [28, [98, 102, 100]], [34, [104, 96, 100]], [n, J]]), r: kl([[0, 0], [14, 7], [22, 0], [28, -4], [34, 0], [n, 0]]) } }[stan];
  const glowa = {
    radosc: { r: kl([[0, 0], [30, -5], [54, -5], [72, 5], [100, 5], [120, 0], [n, 0]]) }, sluchanie: { r: kl([[0, 6], [24, 10], [48, 5], [72, 10], [n, 6]]) },
    podpowiedz: { r: kl([[0, 0], [10, 6], [24, -4], [42, 3], [62, -3], [n, 0]]) }, tesknota: { r: kl([[0, -7], [40, -9], [70, 3], [96, 3], [n, -7]]), p: [[0, [0, 2]], [30, [0, -1]], [52, [0, 5]], [80, [0, 2]], [n, [0, 2]]] },
    sen: { r: kl([[0, 7], [n / 2, 11], [n, 7]]), p: [[0, [0, 6]], [n / 2, [0, 10]], [n, [0, 6]]] }, taniec: { r: kl([[0, 9], [24, -9], [n, 9]]) }, gra: { r: kl([[0, 7], [24, -4], [48, 9], [72, -4], [n, 7]]) },
    machanie: { r: kl([[0, 0], [12, 7], [24, 3], [36, 7], [n, 0]]) }, jedzenie: { r: kl([[0, 0], [10, 9], [20, -4], [30, -6], [36, 2], [44, -2], [52, 2], [60, 0], [n, 0]]), p: [[0, [0, 0]], [18, [0, -3]], [32, [0, 4]], [40, [0, 0]], [n, [0, 0]]] }, skok: { r: kl([[0, 0], [14, -9], [22, 4], [28, 5], [n, 0]]) } }[stan];

  // Łapki: [klatka, zgięcie x, y, koniec x, y]
  const LD = [54, 184, 60, 218], PD = [186, 184, 180, 218], PG = [204, 178, 206, 136];
  const lewa = {
    radosc: cykl(n, LD, [40, 50, 184, 56, 214], [58, 40, 176, 44, 200], [66, 44, 182, 56, 206], [74, 40, 176, 44, 200], [90, ...LD]), sluchanie: cykl(n, [54, 190, 82, 214], [24, 52, 192, 80, 220], [48, 54, 190, 82, 214], [72, 52, 192, 80, 220]),
    podpowiedz: cykl(n, [44, 190, 74, 226], [12, 34, 180, 40, 206], [30, 44, 190, 74, 226]), tesknota: cykl(n, [58, 196, 98, 216], [30, 58, 192, 98, 213], [52, 60, 198, 101, 219]), sen: [[0, 62, 190, 92, 212]],
    taniec: cykl(n, [40, 158, 28, 118], [12, 42, 172, 32, 160], [24, 44, 186, 46, 204], [36, 42, 172, 32, 160]), gra: cykl(n, [54, 194, 100, 184], [12, 56, 200, 102, 200], [24, 56, 200, 102, 200], [36, 54, 190, 100, 178], [48, 54, 190, 100, 178], [60, 55, 197, 101, 192], [72, 55, 197, 101, 192], [84, 56, 202, 102, 204]),
    machanie: cykl(n, LD, [12, 46, 190, 74, 222], [44, 46, 190, 74, 222]), jedzenie: cykl(n, LD, [30, ...LD], [40, 50, 196, 94, 224], [48, 50, 200, 96, 232], [56, 50, 196, 94, 224], [64, 50, 200, 96, 232]), skok: cykl(n, LD, [6, 50, 190, 48, 224], [14, 36, 150, 34, 108], [22, 40, 176, 38, 190], [28, 38, 160, 34, 140]) }[stan];
  const prawa = {
    radosc: cykl(n, PG, [36, 206, 176, 210, 132], [72, 202, 180, 202, 142], [108, 206, 176, 210, 132]), sluchanie: cykl(n, [214, 168, 196, 106], [24, 216, 170, 200, 110], [48, 214, 168, 196, 106], [72, 216, 170, 200, 110]),
    podpowiedz: cykl(n, PG, [12, 212, 168, 212, 118], [22, 208, 176, 212, 136], [32, 212, 168, 212, 118], [42, 208, 176, 212, 136], [56, ...PG]), tesknota: cykl(n, [182, 196, 142, 216], [30, 182, 192, 142, 213], [52, 180, 198, 139, 219]), sen: [[0, 178, 190, 148, 212]],
    taniec: cykl(n, [196, 186, 194, 204], [12, 200, 172, 208, 160], [24, 200, 158, 210, 118], [36, 200, 172, 208, 160]), gra: cykl(n, [190, 206, 168, 226], [24, 206, 200, 208, 222], [48, 190, 206, 168, 226], [72, 206, 200, 208, 222]),
    machanie: cykl(n, PG, [10, 206, 160, 202, 108], [18, 212, 162, 222, 116], [26, 206, 160, 196, 106], [34, 212, 162, 222, 116], [42, 206, 160, 202, 108]), jedzenie: cykl(n, PG, [6, 200, 188, 204, 156], [12, 206, 166, 206, 116], [28, 204, 178, 208, 144], [40, ...PG]), skok: cykl(n, PG, [6, 200, 190, 208, 166], [14, 206, 146, 208, 104], [22, 204, 180, 210, 152], [28, 206, 160, 210, 120]) }[stan];
  const L = konczyna([84, 160], lewa), R = konczyna([156, 160], prawa);
  const lapa = ([x, y]) => [kolo(x, y, 14, 13, d), kolo(x - 1.5, y - 1.5, 11.5, 10.5, c), kreska(`M${x - 4} ${y + 3}v6M${x + 3} ${y + 3}v6`, d, 2.5)];
  const reka = (nm, K) => [warstwa(nm, [gietka(K.linia, d, 24), gietka(K.linia, c, 17)], [120, 160], {}, 'cialo'), warstwa(nm + ' lapka', lapa(K.koniec), K.koniec, K.ruch, 'cialo')];

  // Smyczek leży w łapce i rusza się razem z nią
  const smyk = (nm, [x, y], kat, obrot) => warstwa('smyczek', [kreska(`M${x} ${y + 12}V${y - 104}`, '#7a3f17', 5.5), kreska(`M${x + 6} ${y + 6}V${y - 98}`, '#fff6e0', 3), kreska(`M${x} ${y + 6}h6M${x} ${y - 100}h6`, INK, 5)], [x, y], { r: obrot || st(kat) }, nm);
  const naBrzuchu = stan === 'gra', prawyTrzyma = !['sluchanie', 'tesknota', 'sen', 'jedzenie', 'machanie'].includes(stan);
  const smyczek = ['tesknota', 'sen'].includes(stan) ? [] : naBrzuchu ? [smyk('prawa lapka', R.koniec, -84, kl([[0, -86], [24, -82], [48, -86], [72, -82], [n, -86]]))]
    : prawyTrzyma ? [smyk('prawa lapka', R.koniec, 8, { radosc: kl([[0, 8], [36, 12], [72, 3], [108, 12], [n, 8]]), podpowiedz: kl([[0, 8], [12, -14], [22, 12], [32, -14], [42, 12], [56, 8], [n, 8]]), taniec: kl([[0, 30], [24, -12], [n, 30]]), skok: kl([[0, 8], [14, -16], [22, 16], [28, -8], [n, 8]]) }[stan])]
      : [smyk('lewa lapka', L.koniec, -22)];

  // Ogon
  const ogonPozy = kot ? (spi ? cykl(n, [214, 262, 206, 236], [60, 214, 262, 208, 230]) : stan === 'tesknota' ? cykl(n, [214, 274, 226, 262], [60, 214, 274, 222, 254])
    : ['taniec', 'skok'].includes(stan) ? cykl(n, [222, 246, 206, 186], [n / 4, 230, 240, 228, 182], [n / 2, 212, 246, 192, 192], [n * 3 / 4, 230, 240, 228, 182]) : cykl(n, [220, 250, 210, 194], [n / 4, 226, 250, 226, 200], [n / 2, 218, 250, 204, 190], [n * 3 / 4, 226, 250, 222, 206])) : null;
  const O = kot && konczyna([166, 252], ogonPozy);
  const ogon = kot ? [warstwa('ogon', [gietka(O.linia, d, 19), gietka(O.linia, c, 12)], [166, 252], {}, 'cialo'), warstwa('koniec ogona', [kolo(...O.koniec, 9.5, 9.5, l)], O.koniec, O.ruch, 'cialo')]
    : [warstwa('ogon', [kolo(182, 242, 16, 16, d), kolo(181, 240, 12, 12, c)], [170, 244], { r: spi ? st(0) : kl([0, 1, 2, 3, 4, 5, 6, 7, 8].map(j => [n * j / 8, j % 2 ? 10 : -4])) }, 'cialo')];

  // Stopy
  const stopa = x => [kolo(x, 272, 28, 14, d), kolo(x, 271, 25, 11.5, c), kolo(x, 274, 11, 6, l), ...[-13, -4.5, 4.5, 13].map(q => kolo(x + q, 265 + Math.abs(q) / 5, 3.2, 3, l))];
  const tup = { sluchanie: kl([0, 12, 24, 36, 48, 60, 72, 84, n].map((t, j) => [t, j % 2 ? -14 : 0])), taniec: kl([[0, 0], [12, -14], [24, 0], [n, 0]]), gra: kl([0, 12, 24, 36, 48, 60, 72, 84, n].map((t, j) => [t, j % 2 ? -10 : 0])) }[stan];
  const tup2 = stan === 'taniec' ? kl([[0, 0], [24, 0], [36, 14], [n, 0]]) : stan === 'tesknota' ? kl([[0, 0], [60, 0], [70, 12], [80, 0], [90, 12], [100, 0], [n, 0]]) : null;

  // Twarz
  const zamkniete = radosne ? 'M77 97q12-17 24 0M139 97q12-17 24 0' : spi ? 'M77 94q12 13 24 0M139 94q12 13 24 0' : null;
  const mruga = (...g) => ({ s: mrug(n, ...g) }), ruchOczu = { radosc: mruga(24, 62, 66 + 6, 116), sluchanie: mruga(20, 66), podpowiedz: mruga(26, 66), tesknota: mruga(44, 88), machanie: mruga(30), jedzenie: { s: kl([[0, J], [27, J], [31, [108, 25, 100]], [40, [108, 25, 100]], [46, J], [n, J]]) } }[stan] || {};
  const oczy = zamkniete ? [kreska(zamkniete, INK, 6)] : [89, 151].map(x => [kolo(x, 93, 14, 17, INK), kolo(x, 94, 12, 14.5, '#ffffff')]).flat();
  const patrzy = { radosc: [[0, [0, 0]], [26, [0, 0]], [32, [-4, 1]], [56, [-4, 1]], [72, [4, 0]], [100, [4, -1]], [114, [0, 0]], [n, [0, 0]]], sluchanie: [[0, [4, -3]], [48, [3, -5]], [n, [4, -3]]], podpowiedz: [[0, [0, 0]], [6, [-3, -5]], [22, [-3, -5]], [32, [0, 0]], [n, [0, 0]]],
    tesknota: [[0, [-4, 2]], [44, [-4, 2]], [66, [1, -2]], [90, [1, -2]], [104, [-4, 2]], [n, [-4, 2]]], jedzenie: [[0, [4, 2]], [6, [4, 0]], [16, [2, -6]], [27, [0, 0]], [n, [0, 0]]], machanie: [[0, [0, 0]], [n, [0, 0]]] }[stan];
  const zrenice = [89, 151].map(x => [kolo(x, 95, 9.5, 11.5, tecza), kolo(x, 95, 6, 8, INK), kolo(x + 3.5, 90, 3.6, 3.6, '#ffffff'), kolo(x - 3, 100, 2, 2, '#ffffff')]).flat();
  const smutne = stan === 'tesknota', brwi = kreska(smutne ? 'M74 74 97 65M166 74 143 65' : 'M78 71q10-7 20-3M162 71q-10-7-20-3', d, kot ? 4 : 6);
  const ruchBrwi = { podpowiedz: [[0, [0, 0]], [8, [0, -6]], [40, [0, -3]], [n, [0, 0]]], jedzenie: [[0, [0, 0]], [14, [0, -6]], [32, [0, 2]], [n, [0, 0]]], radosc: [[0, [0, 0]], [70, [0, 0]], [80, [0, -4]], [96, [0, -4]], [108, [0, 0]], [n, [0, 0]]] }[stan];
  const USM = [kreska('M106 121q7 10 14 0q7 10 14 0', INK, 4.5)], SMIECH = [pole('M103 120q17 30 34 0Z', INK), pole('M111 130q9-5 18 0-9 9-18 0Z', '#ff8f7d'), kreska('M101 119q19 6 38 0', INK, 4)], OTW = [kolo(120, 129, 9, 10, INK), kolo(120, 134, 5.5, 4, '#ff8f7d')];
  const mowi = kl([0, 6, 12, 18, 24, 30, 36, 42, 48, 54, 60, n].map((t, j) => [t, [100, j % 2 ? 45 : 100, 100]]));
  const widac = (a, b) => kl([[0, a === 0 ? 100 : 0], ...(a > 0 ? [[a, 0], [a + 1, 100]] : []), ...(b < n ? [[b, 100], [b + 1, 0]] : []), [n, b < n ? 0 : 100]]);
  const usta = stan === 'jedzenie' ? [warstwa('usta', USM, [120, 124], { o: widac(0, 8) }, 'glowa'), warstwa('usta otwarte', OTW, [120, 126], { o: widac(8, 30), s: kl([[0, [50, 50, 100]], [9, [50, 50, 100]], [18, [150, 150, 100]], [30, [150, 150, 100]], [n, J]]) }, 'glowa'),
    warstwa('usta zuja', [kreska('M108 126q12 8 24 0', INK, 5)], [120, 127], { o: widac(30, 58), s: kl([[0, J], [30, J], [34, [70, 60, 100]], [38, [110, 120, 100]], [42, [70, 60, 100]], [46, [110, 120, 100]], [50, [70, 60, 100]], [54, [110, 120, 100]], [n, J]]) }, 'glowa'), warstwa('usta usmiech', SMIECH, [120, 124], { o: widac(58, n) }, 'glowa')]
    : [warstwa('usta', { tesknota: [kreska('M110 131q10-9 20 0', INK, 5)], sen: [kolo(120, 128, 5, 4, INK)], podpowiedz: OTW, sluchanie: USM, gra: USM }[stan] || SMIECH, [120, 125], { podpowiedz: { s: mowi }, sen: { s: kl([[0, [80, 70, 100]], [60, [120, 130, 100]], [n, [80, 70, 100]]]) }, machanie: { s: mowi } }[stan] || {}, 'glowa')];

  // Uszy
  const uszy = (() => {
    const k = kot ? [[pole('M56 82 50 14Q82 24 106 48Z', c), pole('M66 64 60 32Q78 38 90 50Z', '#f3a9b5'), kreska('M70 56l-4-12M77 52l-5-10', l, 2.5)], [pole('M184 82 190 14Q158 24 134 48Z', c), pole('M174 64 180 32Q162 38 150 50Z', '#f3a9b5'), kreska('M170 56l4-12M163 52l5-10', l, 2.5)]]
      : [[kolo(64, 46, 27, 27, d), kolo(65, 47, 24, 24, c), kolo(66, 49, 14, 14, l), kolo(67, 52, 10, 10, '#f3a9a0')], [kolo(176, 46, 27, 27, d), kolo(175, 47, 24, 24, c), kolo(174, 49, 14, 14, l), kolo(173, 52, 10, 10, '#f3a9a0')]];
    const r = z => smutne ? kl([[0, 16 * -z], [52, 22 * -z], [80, 12 * -z], [n, 16 * -z]]) : spi ? st(10 * -z) : ['skok', 'taniec'].includes(stan) ? kl([0, 1, 2, 3, 4].map(j => [n * j / 4, j % 2 ? 9 * -z : 0])) : kl([[0, 0], [n * 0.3, 0], [n * 0.33, 12 * z], [n * 0.37, -4 * z], [n * 0.41, 0], [n * 0.7, 0], [n * 0.73, 10 * z], [n * 0.78, 0], [n, 0]]);
    return [warstwa('lewe ucho', k[0], [80, 62], { r: r(-1) }, 'glowa'), warstwa('prawe ucho', k[1], [160, 62], { r: r(1) }, 'glowa')];
  })();

  const strunyDrgaja = { gra: 1, jedzenie: 1, skok: 1 }[stan];
  const drgania = strunyDrgaja ? { s: kl(Array.from({ length: Math.floor(n / 4) }, (_, j) => [j * 4, [j % 2 ? 128 : 84, 100, 100]]).concat([[n, [84, 100, 100]]])) } : {};
  const lewaPrzod = ['gra', 'tesknota', 'sen', 'jedzenie', 'sluchanie'].includes(stan);

  const war = [
    warstwa('cien', [kolo(120, 281, 82, 8, INK, 22)], [120, 281], stan === 'skok' ? { s: kl([[0, J], [6, [106, 100, 100]], [14, [68, 100, 100]], [22, [106, 100, 100]], [28, [86, 100, 100]], [34, J], [n, J]]) } : stan === 'taniec' ? { p: [[0, [-8, 0]], [24, [8, 0]], [n, [-8, 0]]] } : {}),
    warstwa('cialo', null, [120, 284], cialo), ...ogon,
    ...(lewaPrzod ? [] : reka('lewa', L)), ...(prawyTrzyma || lewaPrzod ? [] : smyczek),
    warstwa('lewa stopa', stopa(88), [66, 280], tup2 ? { r: tup2 } : {}, 'cialo'), warstwa('prawa stopa', stopa(152), [174, 280], tup ? { r: tup } : {}, 'cialo'),
    warstwa('tulow', [pole('M120 140c-36 0-52 18-48 38 3 13 10 14 8 24-3 10-22 14-20 40 2 24 28 32 60 32s58-8 60-32c2-26-17-30-20-40-2-10 5-11 8-24 4-20-12-38-48-38Z', c), pole('M168 178c-3 13-10 14-8 24 3 10 22 14 20 40-2 24-28 32-60 32-14 0-27-1.500-38-5 40 2 66-8 72-30 4-18-10-26-16-38 2-9 18-12 30-23Z', d, 70),
      kreska('M76 172q0-14 12-21M66 236q2-14 9-20', jasny, 5, 80),
      pole('M120 166c-21 0-29 10-27 21 2 8 8 9 5 17-3 8-16 11-15 29 1 19 18 25 37 25s36-6 37-25c1-18-12-21-15-29-3-8 3-9 5-17 2-11-6-21-27-21Z', l), kreska('M120 171c-17 0-24 8-22 16 2 7 7 9 5 17-3 9-16 12-15 28 1 16 16 21 32 21s31-5 32-21c1-16-12-19-15-28-2-8 3-10 5-17 2-8-5-16-22-16Z', kant, 2),
      kreska('M104 206c-9 0-8 9-3 14s5 15-4 15M136 206c9 0 8 9 3 14s-5 15 4 15', INK, 4), kolo(103, 206, 2.6, 2.6, INK), kolo(137, 206, 2.6, 2.6, INK), pole('M113 232h14l4 20h-22Z', INK), kreska('M109 222h22', '#c98a3a', 5)], [120, 270], {}, 'cialo'),
    warstwa('struny', [kreska('M114.500 176v60M118.200 176v60M121.800 176v60M125.500 176v60', d, 1.5)], [120, 206], drgania, 'cialo'),
    warstwa('glowa', [...(kot ? [pole('M46 104 26 116 48 120 34 134 62 136ZM194 104 214 116 192 120 206 134 178 136Z', c)] : []), pole('M120 32c-50 0-78 28-78 66 0 36 30 56 78 56s78-20 78-56c0-38-28-66-78-66Z', c), pole('M198 98c0 36-30 56-78 56-20 0-37-3.500-50-10 62 6 112-8 128-46Z', d, 65),
      kreska('M60 72q12-22 36-29', jasny, 6, 85), ...(kot ? [kreska('M120 38v18M106 41l3 13M134 41l-3 13', d, 6), kreska('M47 92l12 3M46 104l11 1M193 92l-12 3M194 104l-11 1', d, 4.5)] : [])], [120, 150], glowa, 'cialo')];
  war.splice(war.length - 1, 0, ...uszy);
  war.push(...(kot ? [] : [warstwa('czupryna', [kreska('M120 38q-14-6-10-18M121 36q-1-12 8-19M124 38q8-4 15-14', c, 8)], [121, 38], { r: kl([[0, -3], [n / 4, 5], [n / 2, -3], [n * 3 / 4, 5], [n, -3]]) }, 'glowa')]),
    warstwa('pyszczek', [kolo(120, 125, 39, 25, l), kolo(120, 134, 26, 12, '#ffffff', 45), kolo(64, 119, 11, 9, '#ff8f7d', 80), kolo(176, 119, 11, 9, '#ff8f7d', 80), ...[98, 105, 135, 142].map((x, j) => kolo(x, 122 + (j % 3 ? 5 : 0), 1.7, 1.7, kant))], [120, 125], stan === 'jedzenie' ? { s: kl([[0, J], [30, J], [34, [116, 108, 100]], [38, [106, 100, 100]], [42, [116, 108, 100]], [46, [106, 100, 100]], [50, [114, 106, 100]], [56, J], [n, J]]) } : {}, 'glowa'));
  if (kot) war.push(warstwa('wasy lewe', [kreska('M56 110 22 103M55 120 24 123', '#ffffff', 3)], [58, 115], { r: kl([[0, 0], [n / 4, 4], [n / 2, 0], [n * 3 / 4, -4], [n, 0]]) }, 'glowa'), warstwa('wasy prawe', [kreska('M184 110 218 103M185 120 216 123', '#ffffff', 3)], [182, 115], { r: kl([[0, 0], [n / 4, -4], [n / 2, 0], [n * 3 / 4, 4], [n, 0]]) }, 'glowa'));
  war.push(...usta, warstwa('nos', [pole('M109 106q11-5 22 0-2 10-11 13-9-3-11-13Z', INK), kolo(116, 108, 3, 1.800, '#ffffff', 70)], [120, 112], {}, 'glowa'),
    warstwa('oczy', oczy, [120, 95], zamkniete ? {} : ruchOczu, 'glowa'), ...(zamkniete ? [] : [warstwa('zrenice', zrenice, [120, 95], { p: patrzy }, 'oczy')]), ...(spi ? [] : [warstwa('brwi', [brwi], [120, 70], ruchBrwi ? { p: ruchBrwi } : {}, 'glowa')]),
    warstwa('muszka', [pole('M120 162 90 146q-5 16 0 32ZM120 162l30-16q5 16 0 32Z', '#c9321c'), kreska('M96 156l14 4M96 168l14-4M144 156l-14 4M144 168l-14-4', '#8f1f0e', 2.5), kolo(120, 162, 7.5, 7.5, '#8f1f0e')], [120, 162], stan === 'taniec' || stan === 'skok' ? { r: waha(n, 6) } : {}, 'cialo'));
  if (!spi) war.push(warstwa('kapelusz', [pole('M94 34V-2q26-8 52 0v36Z', INK), pole('M94 34v-12q26 7 52 0v12Z', '#c9321c'), kolo(120, 35, 42, 8, INK), kreska('M102 4v12', '#5b4d78', 4)], [120, 36], stan === 'skok' ? { p: [[0, [0, 0]], [11, [0, 0]], [18, [0, -9]], [25, [0, 0]], [n, [0, 0]]] } : {}, 'glowa'));

  if (stan === 'tesknota') war.push(warstwa('serce', [ksztalt(SERCE, 120, 212, '#8f1f0e', 2.7), ksztalt(SERCE, 119, 210, '#c9321c', 2.45), kreska('M96 196q3-9 11-9', '#ff8f7d', 5)], [120, 214], { s: kl([[0, J], [30, [96, 104, 100]], [52, [110, 92, 100]], [80, J], [n, J]]) }, 'cialo'));
  if (spi) war.push(warstwa('kocyk', [pole('M44 288q-6-60 26-74 50-14 100 0 32 14 26 74Z', '#d8912c'), pole('M46 282q-5-55 26-67 48-13 96 0 31 12 26 67Z', '#ffcb3d'), pole('M66 217q54-19 108 0l3 15q-57-19-114 0Z', '#c9321c'), ...nuta(84, 262, '#c9321c'), ...nuta(150, 258, '#c9321c'), ...nuta(116, 274, '#d8912c')], [120, 286], { s: kl([[0, J], [60, [101.5, 104, 100]], [n, J]]) }));
  if (lewaPrzod) war.push(...reka('lewa', L), ...(!prawyTrzyma ? smyczek : []));
  war.push(...reka('prawa', R), ...(prawyTrzyma ? smyczek : []));
  if (spi) war.push(warstwa('czapka', [pole('M52 62Q92 8 150 14 206 18 214 84 190 52 184 66 120 34 52 62Z', '#c9321c'), kreska('M92 34q8 6 10 14M132 18q8 10 8 24M170 26q4 12 0 26', '#ffcb3d', 6), kreska('M54 64q64-32 130 2', '#fff6e0', 13)], [120, 50], {}, 'glowa'), warstwa('pompon', [kolo(214, 88, 11, 11, '#fff6e0'), kolo(211, 85, 5, 5, '#ffffff')], [214, 80], { p: [[0, [0, 0]], [60, [2, 4]], [n, [0, 0]]] }, 'glowa'),
    warstwa('banka', [kolo(143, 116, 13, 13, '#bfe9f2', 75), kolo(139, 111, 3.5, 3.5, '#ffffff')], [132, 118], { s: kl([[0, [35, 35, 100]], [60, [115, 115, 100]], [n, [35, 35, 100]]]) }, 'glowa'),
    ...[[204, 44, 1, 0], [214, 40, 0.8, 38], [208, 42, 1.2, 74]].map(([x, y, q, od]) => warstwa('z' + od, [kreska(`M${x} ${y}h${15 * q}l${-15 * q} ${17 * q}h${15 * q}`, INK, 5)], [x, y], leci(od, 44, 12, -58))));
  if (stan === 'sluchanie') war.push(...[[0, '#c9321c'], [32, INK], [60, '#c9321c']].map(([od, f], j) => warstwa('nuta ' + j, nuta(232, 60 + j * 16, f), [232, 60 + j * 16], leci(od, 34, -26, 34 - j * 10))));
  if (stan === 'podpowiedz') war.push(warstwa('zarowka', [...[0, 45, 90, 135, 180, 315].map(a => { const q = (a + 180) * Math.PI / 180, x = Math.cos(q), y = Math.sin(q); return kreska(`M${r2(16 + x * 21)} ${r2(6 + y * 21)}L${r2(16 + x * 28)} ${r2(6 + y * 28)}`, '#d8912c', 4); }), kolo(16, 6, 16, 16, '#d8912c'), kolo(16, 6, 13.5, 13.5, '#ffe07a'), pole('M9 19h14v11q-7 4-14 0Z', INK), kreska('M11 10l3-7 4 5 4-6', '#d8912c', 2.5)], [16, 26], { s: kl([[0, [0, 0, 100]], [4, [0, 0, 100]], [11, [125, 125, 100]], [16, [92, 92, 100]], [21, J], [40, [106, 106, 100]], [58, J], [76, J], [n, [0, 0, 100]]]), r: kl([[0, -8], [40, 8], [n, -8]]) }));
  if (stan === 'jedzenie') war.push(warstwa('nutka', [kolo(206, 118, 11, 8, '#8f1f0e'), kolo(205, 117, 9, 6.5, '#c9321c'), kreska('M215 117V82q13 4 12 18', '#c9321c', 5)], [206, 116], { p: [[0, [0, 0]], [6, [0, 18]], [12, [-4, -36]], [19, [-44, -118]], [29, [-86, 12]], [n, [-86, 12]]], r: kl([[0, 0], [12, 0], [29, -300], [n, -300]]), s: kl([[0, J], [23, J], [30, [30, 30, 100]], [31, [0, 0, 100]], [n, [0, 0, 100]]]) }),
    ...[[52, 74, -14], [190, 70, 14], [120, 14, 0]].map(([x, y, dx], j) => warstwa('iskra ' + j, [ksztalt(GWIAZDA, x, y, '#ffcb3d', 1.1)], [x, y], { ...leci(50 + j * 2, 18, dx, -22), r: kl([[0, 0], [50, 0], [n, 120]]) })));
  if (stan === 'skok' || stan === 'taniec') { const F = ['#c9321c', '#ffcb3d', '#13795b', '#ff8f7d']; war.push(...[[30, 110, -26, -66], [206, 100, 26, -70], [60, 40, -34, -40], [180, 36, 32, -42], [24, 170, -20, -50], [218, 176, 16, -56]].map(([x, y, dx, dy], j) => warstwa('konfetti ' + j, [j % 3 === 0 ? ksztalt(SERCE, x, y, F[0], 0.9) : j % 3 === 1 ? ksztalt(GWIAZDA, x, y, F[1], 1) : nuta(x, y, F[2])].flat(), [x, y], { ...leci(stan === 'skok' ? 8 + j : (j * 4) % 24, 22, dx, dy), r: kl([[0, 0], [n, j % 2 ? 60 : -60]]) }))); }
  if (stan === 'gra') war.push(...[[46, 190, -30, -96, 0, '#c9321c'], [206, 180, 20, -104, 20, INK], [40, 170, -14, -110, 44, INK], [212, 190, 14, -120, 60, '#c9321c']].map(([x, y, dx, dy, od, f], j) => warstwa('nuta ' + j, nuta(x, y, f), [x, y], { ...leci(od, 34, dx, dy), r: kl([[0, -8], [n / 2, 12], [n, -8]]) })));
  return zloz(`${kto} ${stan}`, n, war);
}
mkdirSync(new URL('../src/animacje/', import.meta.url), { recursive: true });
for (const kto of ['wiola', 'basik']) for (const stan of Object.keys(DLUGOSC))
  writeFileSync(new URL(`../src/animacje/${kto}-${stan}.json`, import.meta.url), JSON.stringify(postac(kto, stan)) + '\n');
