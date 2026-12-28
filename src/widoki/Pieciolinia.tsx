import { NUTY, odKlucza } from '../muzyka/nuty';
import type { Lekcja } from '../muzyka/lekcje';
const INK = '#2a1b4a', y = (m: number) => 134 - m * 8;
const Krzyzyk = ({ x, m }: { x: number; m: number }) => <path d={`M${x - 4} ${y(m) - 14}v30M${x + 4} ${y(m) - 17}v30M${x - 9} ${y(m) - 3}l18-6M${x - 9} ${y(m) + 8}l18-6`} stroke={INK} stroke-width="2.6" />;
const Bemol = ({ x, m }: { x: number; m: number }) => <path d={`M${x - 5} ${y(m) - 24}v33c8-5 14-10 13-15-1-5-8-5-13 0`} fill="none" stroke={INK} stroke-width="2.6" />;
const Kasownik = ({ x, m }: { x: number; m: number }) => <path d={`M${x - 5} ${y(m) - 17}v25l10-4M${x + 5} ${y(m) + 17}v-25l-10 4`} fill="none" stroke={INK} stroke-width="2.6" />;
const Znak = ({ z, x, m }: { z: number; x: number; m: number }) => (z > 0 ? <Krzyzyk x={x} m={m} /> : z < 0 ? <Bemol x={x} m={m} /> : <Kasownik x={x} m={m} />);
const PRZY_KLUCZU = { 1: [6, 3, 7, 4], [-1]: [2, 5, 1, 4] } as Record<number, number[]>;

/** Szerokość rysunku i środki nut. Długa melodia robi się szersza, zamiast się ściskać. */
export function uklad(l: Lekcja) {
  const x0 = 112 + (l.znaki ? Math.abs(l.znaki) * 20 : 0), x1 = l.metrum ? x0 + 34 : x0, w = Math.max(640, x1 + 24 + 50 * l.nuty.length), krok = (w - x1 - 24) / Math.max(1, l.nuty.length);
  return { x0, w, X: (i: number) => x1 + krok * (i + 0.45) };
}
type P = { l: Lekcja; teraz: number; nazwy: boolean; /** poprawianie: dotknięcie nuty */ wybierz?: (i: number) => void; niepewne?: number[] };

export function Pieciolinia({ l, teraz, nazwy, wybierz, niepewne = [] }: P) {
  const { nuty, rytm = '', takty = [], metrum, znaki = 0 } = l, { x0, w: W, X } = uklad(l), rz = znaki > 0 ? 1 : -1;
  // Ósemki łączą się belką po dwie, o ile nie dzieli ich kreska taktowa.
  const para: number[] = [];
  nuty.forEach((_, i) => { if (rytm[i] === 'e' && rytm[i + 1] === 'e' && para[i] === undefined && !takty.includes(i)) { para[i] = i + 1; para[i + 1] = i; } });
  const wys = (i: number) => y(NUTY[nuty[i]].miejsce);
  return <svg class="staff" viewBox={`0 0 ${W} 256`} style={W > 640 ? { minWidth: Math.round(W * 0.85) + 'px' } : undefined} role={wybierz ? 'group' : 'img'} aria-label={wybierz ? 'Odczytane nuty' : nazwy ? 'Pięciolinia: ' + nuty.map(k => NUTY[k].nazwa).join(', ') : `Pięciolinia, nuta ${teraz + 1} z ${nuty.length}`}>
    {[0, 2, 4, 6, 8].map(m => <path key={m} d={`M14 ${y(m)}H${W - 14}`} stroke={INK} stroke-width="2" />)}
    <g transform={`translate(26 ${y(8)})`} fill={INK}><circle cx="10" cy="17" r="7" /><path d="M6 15C6-3 42-5 42 20c0 22-18 34-40 45 14-13 27-26 27-45C29 2 12 2 8 14Z" /><circle cx="53" cy="8" r="4" /><circle cx="53" cy="24" r="4" /></g>
    {PRZY_KLUCZU[rz].slice(0, Math.abs(znaki)).map((m, i) => <Znak key={m} z={rz} x={106 + i * 20} m={m} />)}
    {metrum && <g font-family="Baloo 2,sans-serif" font-weight="700" font-size="38" text-anchor="middle" fill={INK}><text x={x0 + 12} y={y(4) - 3}>{metrum[0]}</text><text x={x0 + 12} y={y(0) - 3}>{metrum[1]}</text></g>}
    {nuty.map((k, i) => {
      const n = NUTY[k], m = n.miejsce, r = rytm[i] || 'q', cx = X(i), cy = y(m), j = para[i], dol = (j === undefined ? m : (m + NUTY[nuty[j]].miejsce) / 2) >= 4, sx = cx + (dol ? -8.6 : 8.6);
      const kon = j === undefined ? cy + (dol ? 50 : -50) : dol ? Math.max(cy, wys(j)) + 46 : Math.min(cy, wys(j)) - 46;
      const c = i === teraz ? '#c9321c' : i < teraz && !wybierz ? '#13795b' : INK, dodane: number[] = [];
      for (let t = -2; t >= m; t -= 2) dodane.push(t);
      for (let t = 10; t <= m; t += 2) dodane.push(t);
      return <g key={i} {...(wybierz ? { class: 'hit', tabindex: 0, role: 'button', 'aria-pressed': i === teraz, 'aria-label': `Nuta ${i + 1}: ${n.nazwa}${niepewne.includes(i) ? ', niepewna' : ''}`, onClick: () => wybierz(i), onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wybierz(i); } } } : {})}>
        {wybierz && <rect x={cx - 25} y="0" width="50" height="256" fill="transparent" />}
        {i === teraz && <rect x={cx - 24} y="22" width="48" height="196" rx="14" fill="#ffcb3d" opacity=".5" />}
        {dodane.map(t => <path key={t} d={`M${cx - 17} ${y(t)}h34`} stroke={INK} stroke-width="2" />)}
        {n.zmiana !== odKlucza(m, znaki) && <Znak z={n.zmiana} x={cx - 21} m={m} />}
        {j === i + 1 && <path d={`M${sx - 1.5} ${kon}H${X(j) + (dol ? -8.6 : 8.6) + 1.5}`} stroke={c} stroke-width="7" />}
        <ellipse cx={cx} cy={cy} rx={r === 'w' ? 11 : 9.5} ry="7" transform={`rotate(-20 ${cx} ${cy})`} fill={r === 'h' || r === 'w' ? '#fff' : c} stroke={c} stroke-width="3" />
        {r !== 'w' && <path d={`M${sx} ${cy}V${kon}`} stroke={c} stroke-width="3" />}
        {r === 'e' && j === undefined && <path d={dol ? `M${sx} ${kon}c3-12 16-14 12-28` : `M${sx} ${kon}c3 12 16 14 12 28`} fill="none" stroke={c} stroke-width="4" />}
        {nazwy && <text x={cx} y="244" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="19" fill={c}>{n.nazwa}</text>}
        {niepewne.includes(i) && <text x={cx} y="18" text-anchor="middle" font-family="Baloo 2,sans-serif" font-weight="700" font-size="24" fill="#c9321c">?</text>}
        {takty.includes(i) && i < nuty.length - 1 && <path d={`M${(X(i) + X(i + 1)) / 2 + (NUTY[nuty[i + 1]].zmiana !== odKlucza(NUTY[nuty[i + 1]].miejsce, znaki) ? -8 : 0)} ${y(8)}V${y(0)}`} stroke={INK} stroke-width="2" />}
      </g>;
    })}
    <path d={`M${W - 20} ${y(8)}V${y(0)}`} stroke={INK} stroke-width="2" /><path d={`M${W - 15} ${y(8) - 1}V${y(0) + 1}`} stroke={INK} stroke-width="5" />
  </svg>;
}
