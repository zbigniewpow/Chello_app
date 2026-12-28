/** Przejście między animacjami: od pozy w bieżącej klatce jednej do wybranej klatki drugiej. */
type Sciezka = { c: boolean; v: number[][]; i: number[][]; o: number[][] };
type Wartosc = number | number[] | Sciezka;
type Wygladzenie = { x: number | number[]; y: number | number[] };
type Klatka = { t: number; s: (number | Sciezka)[]; i?: Wygladzenie; o?: Wygladzenie };
export type Cecha = { a: number; k: Wartosc | Klatka[] };
type Ksztalt = { ty: string; it?: Ksztalt[]; ks?: Cecha };
export type Warstwa = { nm: string; ind: number; parent?: number; ks: Record<'o' | 'r' | 'a' | 's' | 'p', Cecha>; shapes?: Ksztalt[]; ip: number; op: number };
export type Dane = { op: number; layers: Warstwa[] };

export const KLATKI = 9;
/** Łapki i koniec ogona są narysowane w innym miejscu w każdej animacji, ale wyglądają tak samo. */
const TEN_SAM = /lapka$|^koniec ogona$/;

/** Drobiazgi, które latają. Nowy nigdy nie powstaje ze starego, bo zjedzona nutka wracałaby z pyszczka do łapki. */
const LATA = /^(nutka|nuta |konfetti|iskra|banka|z\d)/;
/** Zamiast przenikania: oczy mrugają, kocyk się rozwija, a rekwizyty wyrastają i maleją (pompon znika razem z czapką). Wartość to najmniejsza skala. */
const ZWIN: Record<string, number[]> = { oczy: [100, 6, 100], zrenice: [100, 100, 100], kocyk: [100, 4, 100], kapelusz: [15, 15, 100], czapka: [15, 15, 100], serce: [15, 15, 100], smyczek: [15, 15, 100], zarowka: [15, 15, 100], nutka: [15, 15, 100] };

const liczba = (q: number | number[]) => (Array.isArray(q) ? q[0] : q);
function bezier(x: number, x1: number, y1: number, x2: number, y2: number) {
  const f = (t: number, a: number, b: number) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
  let a = 0, b = 1;
  for (let j = 0; j < 20; j++) { const s = (a + b) / 2; if (f(s, x1, x2) < x) a = s; else b = s; }
  return f((a + b) / 2, y1, y2);
}
function mieszaj<T extends Wartosc>(a: T, b: T, q: number): T {
  const l = (x: number, y: number) => x + (y - x) * q, p = (x: number[][], y: number[][]) => x.map((w, j) => w.map((n, m) => l(n, y[j][m])));
  if (typeof a === 'number') return l(a, b as number) as T;
  if (Array.isArray(a)) return a.map((n, j) => l(n, (b as number[])[j])) as T;
  const s = a as Sciezka, t = b as Sciezka;
  return { c: s.c, v: p(s.v, t.v), i: p(s.i, t.i), o: p(s.o, t.o) } as T;
}
export function wartosc(c: Cecha, t: number): Wartosc {
  if (!c.a) return c.k as Wartosc;
  const k = c.k as Klatka[], w = (e: Klatka) => (e.s.length === 1 ? e.s[0] : e.s) as Wartosc;
  if (t <= k[0].t) return w(k[0]);
  for (let j = 0; j < k.length - 1; j++) if (t < k[j + 1].t) {
    const { i, o } = k[j], x = (t - k[j].t) / (k[j + 1].t - k[j].t);
    return mieszaj(w(k[j]), w(k[j + 1]), i && o ? bezier(x, liczba(o.x), liczba(o.y), liczba(i.x), liczba(i.y)) : x);
  }
  return w(k[k.length - 1]);
}

const stala = (k: Wartosc): Cecha => ({ a: 0, k });
const rowne = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
function ruch(a: Wartosc, b: Wartosc, od = 0, ile = KLATKI): Cecha {
  if (rowne(a, b)) return stala(b);
  const s = (v: Wartosc) => (Array.isArray(v) ? v : [v]), k: Klatka[] = [];
  if (od > 0) k.push({ t: 0, s: s(a), i: { x: 1, y: 1 }, o: { x: 0, y: 0 } });
  k.push({ t: od, s: s(a), i: { x: 0.6, y: 1 }, o: { x: 0.4, y: 0 } }, { t: od + ile, s: s(b) });
  return { a: 1, k };
}
const zamroz = (k: Ksztalt[], t: number): Ksztalt[] => k.map(x => ({ ...x, ...(x.it ? { it: zamroz(x.it, t) } : {}), ...(x.ty === 'sh' && x.ks ? { ks: stala(wartosc(x.ks, t)) } : {}) }));
/** Łączy dwa rysunki, gdy różnią się tylko wygięciem linii. W innym razie null. */
function polacz(a: Ksztalt[], b: Ksztalt[]): Ksztalt[] | null {
  if (a.length !== b.length) return null;
  const w: Ksztalt[] = [];
  for (let j = 0; j < a.length; j++) {
    const x = a[j], y = b[j];
    if (x.ty !== y.ty) return null;
    if (x.it && y.it) { const it = polacz(x.it, y.it); if (!it) return null; w.push({ ...y, it }); }
    else if (x.ty === 'sh') {
      const p = x.ks!.k as Sciezka, q = y.ks!.k as Sciezka;
      if (p.c !== q.c || p.v.length !== q.v.length) return null;
      w.push({ ...y, ks: ruch(p, q) });
    } else if (rowne(x, y)) w.push(y); else return null;
  }
  return w;
}
/** Warstwy widoczne w danej klatce, razem z tymi, do których są przyczepione. */
function widoczne(d: Dane, t: number) {
  const zostaja = new Set<number>(), po = new Map(d.layers.map(w => [w.ind, w]));
  for (const w of d.layers) if ((wartosc(w.ks.o, t) as number) > 2) for (let x: Warstwa | undefined = w; x; x = x.parent ? po.get(x.parent) : undefined) zostaja.add(x.ind);
  return d.layers.filter(w => zostaja.has(w.ind));
}

export function przejscie(stare: Dane, ts: number, nowe: Dane, tn: number): Dane {
  const S = widoczne(stare, ts), N = widoczne(nowe, tn), poS = new Map(S.map(w => [w.ind, w])), poN = new Map(N.map(w => [w.ind, w]));
  const krycie = (w: Warstwa, t: number) => wartosc(w.ks.o, t) as number;
  // Pary o tej samej nazwie. Po przerwanym przejściu może być kilka takich warstw, więc liczy się najlepiej widoczna.
  const para = new Map<number, Warstwa>(), odN = new Map<number, Warstwa>(), rysunek = new Map<number, Ksztalt[] | undefined>();
  const rodzic = (w: Warstwa, po: Map<number, Warstwa>) => (w.parent ? po.get(w.parent)!.nm : '');
  for (const n of N) {
    if (LATA.test(n.nm)) continue;
    const s = S.filter(w => w.nm === n.nm && rodzic(w, poS) === rodzic(n, poN)).sort((a, b) => krycie(b, ts) - krycie(a, ts))[0];
    if (!s) continue;
    const kn = n.shapes && zamroz(n.shapes, tn), k = !n.shapes || !s.shapes || TEN_SAM.test(n.nm) || (n.nm === 'smyczek') ? kn : polacz(zamroz(s.shapes, ts), kn!);
    if (k === null) continue;
    para.set(n.ind, s); odN.set(s.ind, n); rysunek.set(n.ind, k);
  }
  const nrN = (i: number) => i * 2, nrS = (i: number) => (odN.has(i) ? nrN(odN.get(i)!.ind) : i * 2 + 1);
  // Punkt zaczepienia łapki bywa inny niż w starej animacji, a to, co trzyma, musi zostać w łapce.
  const przesun = (s: Warstwa): number[] => {
    const p = wartosc(s.ks.p, ts) as number[], r = s.parent ? poS.get(s.parent) : undefined, n = r && odN.get(r.ind);
    if (!r || !n) return p;
    const a = wartosc(r.ks.a, ts) as number[], b = wartosc(n.ks.a, tn) as number[];
    return p.map((x, j) => x + b[j] - a[j]);
  };
  const poza = (w: Warstwa, t: number) => ({ a: stala(wartosc(w.ks.a, t)), r: stala(wartosc(w.ks.r, t)), s: stala(wartosc(w.ks.s, t)), p: stala(wartosc(w.ks.p, t)) });
  const wspolne = { ip: 0, op: KLATKI, st: 0 };
  const zN = (n: Warstwa): Warstwa => {
    const s = para.get(n.ind), o = krycie(n, tn), q = { ...n, ...wspolne, ind: nrN(n.ind), ...(n.parent ? { parent: nrN(n.parent) } : {}) };
    const skala = wartosc(n.ks.s, tn) as number[];
    if (!s && ZWIN[n.nm] && skala[0] > 15) return { ...q, shapes: zamroz(n.shapes!, tn), ks: { ...poza(n, tn), s: ruch(ZWIN[n.nm], skala, 4, 5), o: ruch(0, o, 4, 1) } };
    if (!s) return { ...q, ...(n.shapes ? { shapes: zamroz(n.shapes, tn) } : {}), ks: { ...poza(n, tn), o: n.nm === 'pompon' ? ruch(0, o, 7, 2) : ruch(0, o, 1, 5) } };
    const r = (c: 'r' | 's') => ruch(wartosc(s.ks[c], ts), wartosc(n.ks[c], tn));
    return { ...q, ...(n.shapes ? { shapes: rysunek.get(n.ind) } : {}), ks: { a: stala(wartosc(n.ks.a, tn)), r: r('r'), s: r('s'), p: ruch(przesun(s), wartosc(n.ks.p, tn)), o: ruch(krycie(s, ts), o) } };
  };
  const zS = (s: Warstwa): Warstwa => ({ ...s, ...wspolne, ind: nrS(s.ind), ...(s.parent ? { parent: nrS(s.parent) } : {}), ...(s.shapes ? { shapes: zamroz(s.shapes, ts) } : {}), ks: { ...poza(s, ts), p: stala(przesun(s)), ...(ZWIN[s.nm] && (wartosc(s.ks.s, ts) as number[])[0] > 15 ? { s: ruch(wartosc(s.ks.s, ts), ZWIN[s.nm], 0, 5), o: ruch(krycie(s, ts), 0, 4, 1) } : { o: s.nm === 'pompon' ? ruch(krycie(s, ts), 0, 0, 2) : ruch(krycie(s, ts), 0, 3, 5) }) } });
  // Kolejność (pierwsza warstwa jest na wierzchu). Łapka, która była z przodu, chowa się za tułów dopiero na końcu.
  const przod = (l: Warstwa[]) => { const a = l.findIndex(w => w.nm === 'lewa'), b = l.findIndex(w => w.nm === 'tulow'); return a >= 0 && a < b; };
  const staraBaza = przod(S) && !przod(N), wynik = (staraBaza ? S.map(s => (odN.has(s.ind) ? zN(odN.get(s.ind)!) : zS(s))) : N.map(zN));
  const reszta = staraBaza ? N : S, moj = (w: Warstwa) => (staraBaza ? nrN(w.ind) : nrS(w.ind));
  let gdzie = 0;
  for (const w of reszta) {
    const j = wynik.findIndex(x => x.ind === moj(w));
    if (j >= 0) gdzie = j + 1; else wynik.splice(gdzie++, 0, staraBaza ? zN(w) : zS(w));
  }
  return { ...nowe, op: KLATKI, layers: wynik };
}
