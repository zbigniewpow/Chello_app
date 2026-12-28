import { NUTY } from '../muzyka/nuty';
import type { Lekcja } from '../muzyka/lekcje';
const INK = '#2a1b4a', W = 640, y = (m: number) => 134 - m * 8;
const Krzyzyk = ({ x, m }: { x: number; m: number }) => <path d={`M${x - 4} ${y(m) - 14}v30M${x + 4} ${y(m) - 17}v30M${x - 9} ${y(m) - 3}l18-6M${x - 9} ${y(m) + 8}l18-6`} stroke={INK} stroke-width="2.6" />;

export function Pieciolinia({ l, teraz, nazwy }: { l: Lekcja; teraz: number; nazwy: boolean }) {
  const { nuty, rytm = '', takty = [], metrum } = l;
  const krzyzyki = nuty.some(k => k.includes('is')), x0 = krzyzyki ? 152 : 112, x1 = metrum ? x0 + 34 : x0;
  const krok = (W - x1 - 24) / nuty.length, X = (i: number) => x1 + krok * (i + 0.45);
  const belka = Math.max(...nuty.map((k, i) => (rytm[i] === 'e' ? y(NUTY[k].miejsce) : 0))) + 50;
  return <svg class="staff" viewBox={`0 0 ${W} 256`} role="img" aria-label={nazwy ? 'Pięciolinia: ' + nuty.map(k => NUTY[k].nazwa).join(', ') : `Pięciolinia, nuta ${teraz + 1} z ${nuty.length}`}>
    {[0, 2, 4, 6, 8].map(m => <path key={m} d={`M14 ${y(m)}H${W - 14}`} stroke={INK} stroke-width="2" />)}
    <g transform={`translate(26 ${y(8)})`} fill={INK}><circle cx="10" cy="17" r="7" /><path d="M6 15C6-3 42-5 42 20c0 22-18 34-40 45 14-13 27-26 27-45C29 2 12 2 8 14Z" /><circle cx="53" cy="8" r="4" /><circle cx="53" cy="24" r="4" /></g>
    {krzyzyki && <><Krzyzyk x={108} m={6} /><Krzyzyk x={130} m={3} /></>}
    {metrum && <g font-family="Baloo 2,sans-serif" font-weight="700" font-size="38" text-anchor="middle" fill={INK}><text x={x0 + 12} y={y(4) - 3}>{metrum[0]}</text><text x={x0 + 12} y={y(0) - 3}>{metrum[1]}</text></g>}
    {nuty.map((k, i) => {
      const m = NUTY[k].miejsce, r = rytm[i] || 'q', cx = X(i), cy = y(m), dol = m >= 4, sx = cx + (dol ? -8.6 : 8.6);
      const c = i === teraz ? '#c9321c' : i < teraz ? '#13795b' : INK, dodane: number[] = [];
      for (let t = -2; t >= m; t -= 2) dodane.push(t);
      for (let t = 10; t <= m; t += 2) dodane.push(t);
      return <g key={i}>
        {i === teraz && <rect x={cx - 24} y="22" width="48" height="196" rx="14" fill="#ffcb3d" opacity=".5" />}
        {dodane.map(t => <path key={t} d={`M${cx - 17} ${y(t)}h34`} stroke={INK} stroke-width="2" />)}
        {r === 'e' && rytm[i + 1] === 'e' && <path d={`M${sx - 1} ${belka - 3}H${X(i + 1) - 7.6}`} stroke={c} stroke-width="7" />}
        <ellipse cx={cx} cy={cy} rx="9.5" ry="7" transform={`rotate(-20 ${cx} ${cy})`} fill={r === 'h' ? '#fff' : c} stroke={c} stroke-width="3" />
        <path d={`M${sx} ${cy}V${r === 'e' ? belka : cy + (dol ? 50 : -50)}`} stroke={c} stroke-width="3" />
        {nazwy && <text x={cx} y="244" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="19" fill={c}>{NUTY[k].nazwa}</text>}
        {takty.includes(i) && <path d={`M${(X(i) + X(i + 1)) / 2} ${y(8)}V${y(0)}`} stroke={INK} stroke-width="2" />}
      </g>;
    })}
    <path d={`M${W - 20} ${y(8)}V${y(0)}`} stroke={INK} stroke-width="2" /><path d={`M${W - 15} ${y(8) - 1}V${y(0) + 1}`} stroke={INK} stroke-width="5" />
  </svg>;
}
