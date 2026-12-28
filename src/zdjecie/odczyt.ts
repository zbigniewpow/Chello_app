/**
 * Odczyt prostych nut ze zdjęcia: jeden głos, klucz basowy, druk. Działa na urządzeniu, zdjęcie nigdzie nie trafia.
 * Kolejno: linie pięciolinii w kolumnach obrazu, ich przebieg, wyprostowany pasek z pięciolinią i na nim główki, laski, belki i kreski taktowe.
 */
export type Rytm = 'e' | 'q' | 'h' | 'w';
export interface Odczytana { /** miejsce na pięciolinii, 0 = dolna linia */ m: number; r: Rytm; /** po tej nucie jest kreska taktowa */ takt?: boolean; niepewna?: boolean }
export interface Szary { d: Uint8Array | Uint8ClampedArray; w: number; h: number }

const S = 16; // odstęp między liniami na wyprostowanym pasku, w pikselach
const GORA = 7 * S, WYS = 2 * GORA + 1; // środkowa linia leży w wierszu GORA
const NAJ = 11, NAJN = -5; // zakres miejsc: od dźwięku C pustej struny z zapasem do D na strunie A

/** Suma prostokątów do szybkich średnich. */
function sumy({ d, w, h }: { d: ArrayLike<number>; w: number; h: number }) {
  const s = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) for (let x = 0, r = 0; x < w; x++) { r += d[y * w + x]; s[(y + 1) * (w + 1) + x + 1] = s[y * (w + 1) + x + 1] + r; }
  return (x0: number, y0: number, x1: number, y1: number) => {
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w, x1); y1 = Math.min(h, y1);
    return (s[y1 * (w + 1) + x1] - s[y0 * (w + 1) + x1] - s[y1 * (w + 1) + x0] + s[y0 * (w + 1) + x0]) / Math.max(1, (x1 - x0) * (y1 - y0));
  };
}

interface Probka { x: number; y: number; s: number }
/** W każdej kolumnie szuka pięciu cienkich kresek w równych odstępach. */
function probki(o: Szary): Probka[] {
  const { d, w, h } = o, sr = sumy(o), okno = Math.round(Math.max(w, h) / 50), wyn: Probka[] = [];
  for (let x = 0; x < w; x++) {
    // Kreska to miejsce ciemniejsze od obu sąsiedztw, także gdy zdjęcie jest nieostre i kreska blada.
    const c: number[] = [], g: number[] = [];
    let y = 2;
    while (y < h - 2) {
      const v = d[y * w + x];
      if (v > d[(y - 1) * w + x] || v >= d[(y + 1) * w + x]) { let k = y; while (k < h - 2 && d[(k + 1) * w + x] === v) k++; if (k === y || v > d[(y - 1) * w + x] || v >= d[(k + 1) * w + x]) { y = k + 1; continue; } }
      let gora = v, dol = v;
      for (let q = 1; q <= 5 && y - q >= 0; q++) gora = Math.max(gora, d[(y - q) * w + x]);
      for (let q = 1; q <= 5 && y + q < h; q++) dol = Math.max(dol, d[(y + q) * w + x]);
      const prog = 0.045 * sr(x - okno, y - okno, x + okno + 1, y + okno + 1);
      if (gora - v > prog && dol - v > prog) {
        const l = d[(y - 1) * w + x], r = d[(y + 1) * w + x], m = l + r - 2 * v;
        c.push(y + (m > 0 ? (l - r) / (2 * m) : 0)); g.push(v);
      }
      y++;
    }
    const przed = wyn.length;
    for (let j = 0; j + 4 < c.length; j++) {
      const s = (c[j + 4] - c[j]) / 4;
      if (s < 4.5 || s > h / 12) continue;
      let ok = true;
      for (let q = 1; q < 4 && ok; q++) ok = Math.abs(c[j + q] - c[j] - q * s) <= Math.max(0.8, s * 0.1);
      // Między kreskami musi być papier, a kreski muszą być podobnie ciemne.
      for (let q = 0; q < 4 && ok; q++) ok = d[Math.round((c[j + q] + c[j + q + 1]) / 2) * w + x] > Math.max(g[j + q], g[j + q + 1]) * 1.03;
      if (ok) wyn.push({ x, y: c[j + 2], s });
    }
    // Drugi sposób, lepszy przy ostrych i bardzo cienkich liniach: wyraźnie ciemne odcinki.
    const C: number[] = [], G: number[] = [];
    let od = -1;
    for (let y = 0; y <= h; y++) {
      const czarny = y < h && d[y * w + x] < sr(x - okno, y - okno, x + okno + 1, y + okno + 1) * 0.9;
      if (czarny && od < 0) od = y;
      if (!czarny && od >= 0) { C.push((od + y - 1) / 2); G.push(y - od); od = -1; }
    }
    const pierwsze = wyn.slice(przed);
    for (let j = 0; j + 4 < C.length; j++) {
      const s = (C[j + 4] - C[j]) / 4;
      if (s < 4.5 || s > h / 12 || pierwsze.some(q => Math.abs(q.y - C[j + 2]) < s)) continue;
      let ok = true;
      for (let q = 0; q < 5 && ok; q++) ok = G[j + q] <= Math.max(3, s * 0.42) && Math.abs(C[j + q] - C[j] - q * s) <= Math.max(1, s * 0.13);
      if (ok) wyn.push({ x, y: C[j + 2], s });
    }
  }
  return wyn;
}

/** Prosta najlepiej dopasowana do próbek. */
function prosta(p: Probka[], f: (q: Probka) => number) {
  let a = 0, b = 0, c = 0, e = 0;
  for (const q of p) { a += q.x; b += f(q); c += q.x * q.x; e += q.x * f(q); }
  const n = p.length, m = n * c - a * a, k = m > 1e-6 ? (n * e - a * b) / m : 0;
  return { k, b: (b - k * a) / n };
}
/** Łączy próbki w pięciolinie, od góry strony do dołu. */
function pieciolinie(o: Szary): Probka[][] {
  const wszystkie: Probka[][] = [];
  for (const p of probki(o)) {
    let naj: Probka[] | null = null, odl = 1e9;
    for (const l of wszystkie) {
      const z = l[l.length - 1], dx = p.x - z.x;
      if (dx <= 0 || dx > 22 * z.s || Math.abs(p.s - z.s) > 0.16 * z.s) continue;
      const ost = l.slice(-60), t = prosta(ost, q => q.y), k = ost.length > 20 && z.x - ost[0].x > 2 * z.s ? t.k : 0;
      const r = Math.abs(p.y - (ost.length > 20 ? z.y + k * dx : z.y));
      if (r < (0.35 + Math.min(0.5, (0.12 * dx) / z.s)) * z.s && r < odl) { odl = r; naj = l; }
    }
    if (naj) naj.push(p); else wszystkie.push([p]);
  }
  // Kawałki tej samej pięciolinii leżą na przedłużeniu dłuższego.
  const kaw = wszystkie.filter(l => l.length > 8).sort((a, b) => b.length - a.length), cale: Probka[][] = [];
  for (const l of kaw) {
    const { x, y, s } = l[l.length >> 1];
    let nowa = true, gdzie: Probka[] | null = null;
    for (const c of cale) {
      if (Math.abs(c[0].s - s) > 0.3 * s) continue;
      const bl = c.slice().sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)).slice(0, 150), t = prosta(bl, q => q.y), T = prosta(c, q => q.y);
      const e = Math.min(Math.abs(t.k * x + t.b - y), Math.abs(T.k * x + T.b - y), Math.abs(bl[0].y - y) + (Math.abs(bl[0].x - x) > 3 * s ? 99 : 0));
      // Kawałek przesunięty o całą linię to pomyłka (np. laska z belką), więc nie dołącza i nie jest osobną pięciolinią.
      if (e < 3 * s) nowa = false;
      if (e < 0.6 * s) gdzie = c;
    }
    if (nowa) cale.push(l); else if (gdzie) { gdzie.push(...l); gdzie.sort((a, b) => a.x - b.x); }
  }
  return cale.filter(l => l.length > 25 && l[l.length - 1].x - l[0].x > 9 * l[0].s && l.length > 0.12 * (l[l.length - 1].x - l[0].x)).sort((a, b) => a[a.length >> 1].y - b[b.length >> 1].y);
}

interface Pasek { D: Float32Array; w: number; /** piksele obrazu na odstęp */ s: number }
/** Pięciolinia bywa dłuższa niż próbki, np. przy samym kluczu. Idzie dalej, dopóki widać pięć linii. */
function zasieg(o: Szary, l: Probka[], s: number): [number, number] {
  /** O ile linie są ciemniejsze od papieru między nimi. Średnia z kilku kolumn tłumi szum zdjęcia. */
  const kontrast = (x: number, y: number) => {
    const w = (Y: number) => { let v = 0; for (let a = -2; a <= 2; a++) v += o.d[Math.max(0, Math.min(o.h - 1, Math.round(Y))) * o.w + Math.max(0, Math.min(o.w - 1, x + a))] / 5; return v; }, k: number[] = [];
    for (let q = -2; q <= 2; q++) { const Y = y + q * s, tlo = (w(Y - s / 2) + w(Y + s / 2)) / 2; k.push(1 - Math.min(w(Y - 1), w(Y), w(Y + 1)) / Math.max(1, tlo)); }
    return k.sort((a, b) => a - b)[1]; // druga najsłabsza linia: jedną może zasłaniać druk
  };
  const wz = l.filter((_, i) => i % Math.ceil(l.length / 40) === 0).map(p => kontrast(p.x, p.y)).sort((a, b) => a - b), prog = 0.5 * wz[wz.length >> 1];
  const kon = (kier: number) => {
    const b = kier < 0 ? l.slice(0, 150) : l.slice(-150), t = prosta(b, q => q.y), z = b[kier < 0 ? 0 : b.length - 1].x;
    let ost = z, seria = 0;
    for (let x = z; x > 1 && x < o.w - 2 && Math.abs(x - ost) < 4 * s; x += kier) { seria = kontrast(x, t.k * x + t.b) > prog ? seria + 1 : 0; if (seria > 2) ost = x; }
    return ost;
  };
  return [kon(-1), kon(1)];
}
/** Prostuje pięciolinię. Wynik to zaczernienie od 0 (papier) do 1 (druk). */
function wyprostuj(o: Szary, l: Probka[]): Pasek {
  const ps = prosta(l, q => q.s), sr = (ps.k * (l[0].x + l[l.length - 1].x)) / 2 + ps.b, G: number[] = [];
  // Przebieg linii: lokalne proste, żeby nadążyć za wygiętą kartką.
  const wezly: { x: number; y: number; k: number }[] = [], cala = prosta(l, q => q.y), krok = 5 * sr, [x0, x1] = zasieg(o, l, sr);
  for (let x = x0; ; x += krok) {
    const X = Math.min(x, x1), b = l.filter(q => Math.abs(q.x - X) < 7 * sr), t = b.length > 12 ? prosta(b, q => q.y) : cala;
    wezly.push({ x: X, y: t.k * X + t.b, k: t.k });
    if (x >= x1) break;
  }
  let x = x0, j = 0, w = 0;
  while (x < x1) {
    while (j < wezly.length - 2 && x > wezly[j + 1].x) j++;
    const a = wezly[j], b = wezly[Math.min(j + 1, wezly.length - 1)], q = b.x > a.x ? (x - a.x) / (b.x - a.x) : 0;
    const y = a.y + (b.y - a.y) * q, k = a.k + (b.k - a.k) * q, s = ps.k * x + ps.b, c = 1 / Math.sqrt(1 + k * k);
    for (let r = 0; r < WYS; r++) {
      const e = ((r - GORA) * s) / S, X = x - e * k * c, Y = y + e * c, ix = Math.floor(X), iy = Math.floor(Y);
      if (ix < 0 || iy < 0 || ix + 1 >= o.w || iy + 1 >= o.h) { G.push(-1); continue; }
      const fx = X - ix, fy = Y - iy, i = iy * o.w + ix;
      G.push((o.d[i] * (1 - fx) + o.d[i + 1] * fx) * (1 - fy) + (o.d[i + o.w] * (1 - fx) + o.d[i + o.w + 1] * fx) * fy);
    }
    x += (s / S) * c; w++;
  }
  // Jasność papieru w pobliżu: najjaśniejsze miejsca w kafelkach, wygładzone.
  const kf = S * 2, kw = Math.ceil(w / kf), kh = Math.ceil(WYS / kf), T = new Float32Array(kw * kh);
  for (let ty = 0; ty < kh; ty++) for (let tx = 0; tx < kw; tx++) {
    const v: number[] = [];
    for (let X = tx * kf; X < Math.min(w, (tx + 1) * kf); X += 2) for (let r = ty * kf; r < Math.min(WYS, (ty + 1) * kf); r += 2) v.push(G[X * WYS + r]);
    v.sort((a, b) => a - b); T[ty * kw + tx] = v[Math.floor(v.length * 0.8)];
  }
  const papier = (X: number, r: number) => {
    const tx = Math.max(0, Math.min(kw - 1.001, X / kf - 0.5)), ty = Math.max(0, Math.min(kh - 1.001, r / kf - 0.5)), a = Math.floor(tx), b = Math.floor(ty), fx = tx - a, fy = ty - b, A = Math.min(kw - 1, a + 1), B = Math.min(kh - 1, b + 1);
    return (T[b * kw + a] * (1 - fx) + T[b * kw + A] * fx) * (1 - fy) + (T[B * kw + a] * (1 - fx) + T[B * kw + A] * fx) * fy;
  };
  const D = new Float32Array(w * WYS), okna: number[] = [];
  for (let X = 0; X < w; X++) for (let r = 0; r < WYS; r++) {
    const g = G[X * WYS + r], p = papier(X, r), v = g < 0 || p <= 1 ? 0 : Math.max(0, 1 - g / p);
    D[r * w + X] = v;
    const n = Math.floor(X / (2 * S));
    if (Math.abs(r - GORA) < 3 * S) okna[n] = Math.max(okna[n] || 0, v);
  }
  // Zaczernienie pełnej główki: większość odcinków ma nutę albo kreskę, a gruba kreska końcowa nie może zawyżyć wyniku.
  okna.sort((a, b) => a - b);
  const druk = Math.max(0.12, (okna[Math.floor(okna.length * 0.6)] || 1) * 0.94);
  for (let i = 0; i < D.length; i++) D[i] = Math.min(1, D[i] / druk);
  return { D, w, s: sr };
}

/** Usuwa cienkie linie pięciolinii, zostawiając to, co je przecina. */
function bezLinii({ D, w }: Pasek) {
  const E = new Float32Array(D);
  for (let l = -2; l <= 2; l++) {
    const r0 = GORA + l * S;
    for (let x = 0; x < w; x++) {
      let r = r0, m = -1;
      for (let q = r0 - 3; q <= r0 + 3; q++) if (D[q * w + x] > m) { m = D[q * w + x]; r = q; }
      const nad = Math.min(D[(r - 5) * w + x], D[(r - 4) * w + x]), pod = Math.min(D[(r + 5) * w + x], D[(r + 4) * w + x]);
      if (nad > 0.45 || pod > 0.45) continue;
      for (let q = r - 4; q <= r + 4; q++) E[q * w + x] = Math.min(E[q * w + x], q < r ? nad : pod);
    }
  }
  return E;
}

const elipsa = (a: number, b: number, kat: number, warunek: (t: number) => boolean) => {
  const p: [number, number][] = [], c = Math.cos(kat), s = Math.sin(kat), n = Math.ceil(a) + 2;
  for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) { const u = (x * c + y * s) / a, v = (-x * s + y * c) / b; if (warunek(Math.sqrt(u * u + v * v))) p.push([x, y]); }
  return p;
};
const K = -0.38;
const PELNA = elipsa(0.56 * S, 0.4 * S, K, t => t <= 1), OBWOD = elipsa(0.58 * S, 0.42 * S, K, t => t > 0.78 && t <= 1.08), DZIURA = elipsa(0.36 * S, 0.13 * S, K - 0.15, t => t <= 1);
const CALA = elipsa(0.8 * S, 0.44 * S, 0, t => t > 0.75 && t <= 1.05), CALADZIURA = elipsa(0.36 * S, 0.17 * S, 0.9, t => t <= 1);

interface Glowka { x: number; m: number; ocena: number; typ: 'pelna' | 'pusta' | 'cala'; laska?: Laska }
interface Laska { x: number; kon: number; dl: number; gora: boolean }

/** Znaki przy kluczu: dodatnia liczba to krzyżyki, ujemna to bemole. */
function znaki({ w }: Pasek, E: Float32Array): number {
  const pion = (x: number, y0: number, y1: number) => { let c = 0; for (let y = Math.round(y0); y <= y1; y++) { let v = 0; for (let a = -1; a <= 1; a++) v = Math.max(v, E[y * w + x + a]); if (v > 0.3) c++; } return c / (y1 - y0 + 1); };
  const krzyzyk = (x: number, y: number) => { // dwie kreski obok siebie i papier po bokach
    const h = 1.05 * S;
    return Math.min(pion(x - 3, y - h * 0.9, y + h), pion(x + 3, y - h, y + h * 0.9)) > 0.85 && Math.max(pion(x - 13, y - h, y + h), pion(x + 13, y - h, y + h)) < 0.6;
  };
  const bemol = (x: number, y: number) => pion(x - 4, y - 1.5 * S, y + 0.3 * S) > 0.85 && pion(x + 4, y - 1.5 * S, y - 0.75 * S) < 0.35 && pion(x + 4, y - 0.4 * S, y + 0.2 * S) > 0.6;
  const licz = (miejsca: number[], f: (x: number, y: number) => boolean) => {
    let ile = 0, od = 2.7 * S, po = 5 * S;
    for (const m of miejsca) {
      let gdzie = -1;
      for (let x = Math.round(od); x < Math.min(w - S, po) && gdzie < 0; x++) for (let j = -2; j <= 2 && gdzie < 0; j++) if (f(x, GORA + 2 * S - (m * S) / 2 + j)) gdzie = x;
      if (gdzie < 0) break;
      ile++; od = gdzie + 0.55 * S; po = gdzie + 1.7 * S;
    }
    return ile;
  };
  const k = licz([6, 3, 7, 4], krzyzyk), b = licz([2, 5, 1, 4], bemol);
  return k >= b ? k : -b;
}

/** Nieostre zdjęcie daje blade główki. Wtedy próbuje jeszcze raz z mocniejszym kontrastem i bierze najpewniejszy wynik. */
function czytajPasek(p: Pasek): Odczytana[] {
  let naj = glowki(p), moc = naj.jakosc;
  const slabe = !naj.nuty.length || naj.srednia < 0.86;
  if (slabe) for (const q of [1.25, 1.55]) {
    const w = glowki({ ...p, D: p.D.map(v => Math.min(1, v * q)) });
    if (w.jakosc > moc * 1.04) { moc = w.jakosc; naj = w; }
  }
  return naj.nuty;
}
function glowki(p: Pasek): { nuty: Odczytana[]; jakosc: number; srednia: number } {
  const { D, w } = p, E = bezLinii(p), wiersz = (m: number) => GORA + 2 * S - (m * S) / 2;
  const sr = (A: Float32Array, k: [number, number][], x: number, y: number) => { let s = 0; for (const [a, b] of k) s += A[(y + b) * w + x + a]; return s / k.length; };
  const kand: Glowka[] = [], brzeg = S + 4;
  const pion = (x: number, y: number) => Math.max(D[y * w + x - 1], D[y * w + x], D[y * w + x + 1]);

  /** Najdłuższa pionowa kreska przy główce. */
  const laska = (x: number, y: number): Laska | undefined => {
    let naj: Laska | undefined;
    for (const gora of [true, false]) for (let dx = 4; dx <= 12; dx++) {
      // Laska w górę wychodzi z prawej strony główki, laska w dół z lewej.
      const X = gora ? x + dx : x - dx, k = gora ? -1 : 1;
      if (X < 2 || X > w - 3) continue;
      let r = y + k * 4, przerwa = 0, kon = r;
      while (r > 1 && r < WYS - 2 && przerwa < 3) { if (pion(X, r) > 0.3) { kon = r; przerwa = 0; } else przerwa++; r += k; }
      const dl = Math.abs(kon - y);
      if (dl < 2.1 * S) continue;
      // Kreska musi być cienka: obok niej, w połowie długości, jest papier.
      let obok = 0, n = 0;
      for (let q = Math.round(0.9 * S); q < Math.min(dl - 0.9 * S, 2.4 * S); q++) { obok += Math.min(1, E[(y + k * q) * w + Math.max(0, X - 6)] + E[(y + k * q) * w + Math.min(w - 1, X + 6)]); n++; }
      if (n && obok / n > 0.45) continue;
      // Główka stoi na końcu laski. Gdy kreska idzie też w drugą stronę, to kreska taktowa albo krzyżyk.
      let druga = 0, wiersze = 0;
      for (let q = Math.round(0.65 * S); q <= 1.25 * S; q++) { const R = y - k * q; if (Math.abs(R - GORA) > 2 * S && Math.abs(y - GORA) < 2 * S) break; wiersze++; if (R > 0 && R < WYS && Math.max(E[R * w + X - 1], E[R * w + X], E[R * w + X + 1]) > 0.3) druga++; }
      if (wiersze > 3 && druga > 0.7 * wiersze) continue;
      if (!naj || dl > naj.dl + 2) naj = { x: X, kon, dl, gora };
    }
    return naj;
  };

  // Kreski taktowe: przez całą pięciolinię, nic nie wystaje i po obu stronach jest czysty papier.
  const kreski: number[] = [];
  for (let x = 3 * S; x < w - 9; x++) {
    let c = 0, poza = 0, obok = 0;
    for (let r = GORA - 2 * S; r <= GORA + 2 * S; r++) if (pion(x, r) > 0.3) c++;
    for (let q = 6; q <= 14; q++) poza += Math.max(D[(GORA - 2 * S - q) * w + x], D[(GORA + 2 * S + q) * w + x]) / 9;
    if (c < 4 * S - 1 || poza > 0.25) continue;
    // Półnuta z laską przez całą pięciolinię ma główkę przy jednym z jej brzegów.
    for (const g of [-1, 1]) for (const z of [-1, 1]) { let s = 0; for (let q = 3; q < S + 3; q++) for (let a = 5; a <= 12; a++) s += E[(GORA + g * (2 * S + 2 - q)) * w + Math.min(w - 1, x + z * a)]; obok = Math.max(obok, s / (8 * S)); }
    if (obok > 0.12) continue;
    if (!kreski.length || x - kreski[kreski.length - 1] > S) kreski.push(x);
  }
  for (let m = NAJN - 1; m <= NAJ + 2; m++) for (let x = brzeg; x < w - brzeg; x++) for (let j = -2; j <= 2; j++) {
    const y = wiersz(m) + j;
    if (E[y * w + x] > 0.55 || D[y * w + x] > 0.55) {
      const f = sr(E, PELNA, x, y);
      if (f > 0.66) {
        const boki = Math.min(1, Math.max(0, E[y * w + x - S + 1]) + Math.max(0, E[y * w + x + S - 1])), pio = (E[(y - 11) * w + x] + E[(y + 11) * w + x]) / 2;
        const o = f - 0.22 * boki - 0.3 * pio - Math.abs(j) * 0.01;
        if (o > 0.55) kand.push({ x, m, ocena: o, typ: 'pelna' });
      }
    }
    const dz = sr(E, DZIURA, x, y);
    if (dz < 0.6) {
      const o = sr(E, OBWOD, x, y) - 0.75 * dz;
      if (o > 0.24) kand.push({ x, m, ocena: o + 0.12 - Math.abs(j) * 0.01, typ: 'pusta' });
    }
    const cd = sr(E, CALADZIURA, x, y);
    if (cd < 0.5) {
      const o = sr(E, CALA, x, y) - 0.75 * cd;
      if (o > 0.5) kand.push({ x, m, ocena: o + 0.1 - Math.abs(j) * 0.01, typ: 'cala' });
    }
  }
  kand.sort((a, b) => b.ocena - a.ocena);
  const gl: Glowka[] = [];
  for (const k of kand) {
    if (kreski.some(x => Math.abs(x + 1 - k.x) < 0.95 * S)) continue;
    if (gl.some(g => Math.abs(g.x - k.x) < 1.15 * S && Math.abs(g.m - k.m) < 4)) continue;
    const y = wiersz(k.m);
    if (k.typ !== 'cala') { k.laska = laska(k.x, y); if (!k.laska) continue; }
    else if (laska(k.x, y)) continue;
    // Jedna laska ma jedną główkę, więc prostokąt między laskami i belką nie jest półnutą.
    if (k.laska && gl.some(g => g.laska && Math.abs(g.laska.x - k.laska!.x) < 8 && Math.abs(g.x - k.x) < 1.9 * S)) continue;
    gl.push(k);
  }
  gl.sort((a, b) => a.x - b.x);
  // Metrum to dwie cyfry jedna nad drugą: dużo druku w obu połowach pięciolinii.
  const metrum = (x: number) => [-1, 1].every(z => { let s = 0, n = 0; for (let q = 3; q < 2 * S; q++) for (let a = -10; a <= 10; a++) { s += E[(GORA + z * q) * w + Math.max(0, Math.min(w - 1, x + a))]; n++; } return s / n > 0.24; });
  const dobre = gl.filter(g => g.x > 16 * S || !metrum(g.x)), suma = dobre.reduce((a, g) => a + g.ocena, 0);
  return { nuty: zloz(p, dobre, kreski), jakosc: suma - 0.62 * dobre.length, srednia: suma / Math.max(1, dobre.length) };
}

function zloz({ D, w }: Pasek, gl: Glowka[], kreski: number[]): Odczytana[] {
  // Klucz i znaki przy kluczu stoją na początku. Główki tak blisko lewego brzegu nie są nutami.
  const nuty = gl.filter(g => g.x > 3.4 * S && g.x < w - 1.7 * S);
  const osemka = (l: Laska) => {
    // Belka albo chorągiewka: gruby ślad obok końca laski.
    const k = l.gora ? 1 : -1; let naj = 0;
    for (const z of [-1, 1]) {
      let g = 0;
      for (let q = -5; q < 1.1 * S; q++) {
        const r = l.kon + k * q;
        if (r < 0 || r >= WYS) continue;
        const v = (D[r * w + Math.max(0, Math.min(w - 1, l.x + z * 6))] + D[r * w + Math.max(0, Math.min(w - 1, l.x + z * 9))]) / 2;
        g = v > 0.45 ? g + 1 : 0; naj = Math.max(naj, g); // linia pięciolinii ma najwyżej 4 wiersze
      }
    }
    return naj >= 5;
  };
  return nuty.map((g, i) => {
    const r: Rytm = g.typ === 'cala' ? 'w' : g.typ === 'pusta' ? 'h' : osemka(g.laska!) ? 'e' : 'q', dalej = nuty[i + 1];
    const takt = !!dalej && kreski.some(x => x > g.x && x < dalej.x), n: Odczytana = { m: g.m, r };
    if (takt) n.takt = true;
    if (g.ocena < 0.68) n.niepewna = true;
    return n;
  });
}

export function odczytaj(o: Szary): { nuty: Odczytana[]; pieciolinie: number; znaki: number } {
  const l = pieciolinie(o), nuty: Odczytana[] = [], zn: number[] = [];
  l.forEach((p, i) => { const pas = wyprostuj(o, p), w = czytajPasek(pas); zn.push(znaki(pas, bezLinii(pas))); if (w.length && i < l.length - 1) w[w.length - 1].takt = true; nuty.push(...w); });
  // Każda linijka powtarza te same znaki, więc wygrywa wynik najczęstszy.
  const ile = (z: number) => zn.filter(q => q === z).length;
  return { nuty, pieciolinie: l.length, znaki: zn.slice().sort((a, b) => ile(b) - ile(a) || Math.abs(b) - Math.abs(a))[0] || 0 };
}
/** Kroki pośrednie, tylko do sprawdzania w testach. */
export const kroki = { probki, pieciolinie, wyprostuj, czytajPasek, bezLinii, WYS };
