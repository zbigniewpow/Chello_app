import { NUTY, POLTONY, STRUNY, gdzie, type Klucz } from '../muzyka/nuty';
const GORA = 70, SKALA = 1330;
/** Odległość palca od siodełka wynika z długości struny, tak jak na prawdziwym gryfie. */
const wys = (poltony: number) => (poltony ? GORA + SKALA * (1 - Math.pow(2, -poltony / 12)) : GORA - 26), py = (palec: number) => wys(POLTONY[palec]);
const sx = (i: number) => 78 + i * 54;

export function Gryf({ nuta, zle, wskaz }: { nuta: Klucz; zle?: string; wskaz?: (struna: number, palec: number) => void }) {
  const t = NUTY[nuta];
  return <svg class="fb" viewBox="0 -22 318 492" role={wskaz ? 'group' : 'img'} aria-label={wskaz ? 'Gryf, wskaż miejsce nuty' : 'Gryf: ' + gdzie(nuta)}>
    <path d={`M46 ${GORA}h226l10 390H36Z`} fill="#2a1b4a" /><path d={`M44 ${GORA - 6}h230v9H44z`} fill="#f3e6cf" />
    {STRUNY.map((s, i) => <g key={s}><path d={`M${sx(i)} ${GORA - 14}V460`} stroke="#f3e6cf" stroke-width={5 - i} /><text x={sx(i)} y="4" text-anchor="middle" font-family="Baloo 2,sans-serif" font-weight="700" font-size="24" fill="#2a1b4a">{s}</text></g>)}
    {STRUNY.map((s, i) => (!wskaz && t.struna === i && t.palec === 2 ? [0, 1, 2, 3, 4] : [0, 1, 3, 4]).map(p => {
      const tu = !wskaz && t.struna === i && t.palec === p, blad = zle === `${i}-${p}`, cy = tu ? wys(t.poltony) : py(p);
      if (!wskaz && !p && !tu) return null;
      const kolko = <>
        <circle cx={sx(i)} cy={cy} r={tu || blad ? 21 : 17} fill={tu ? '#ffcb3d' : blad ? '#ffb3a6' : wskaz ? '#fff' : '#5b4d78'} stroke={p ? 'none' : '#2a1b4a'} stroke-width="3" />
        {p > 0 && <text x={sx(i)} y={cy + 7} text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="19" fill={tu || wskaz ? '#2a1b4a' : '#fff'}>{p}</text>}
      </>;
      if (!wskaz) return <g key={s + p}>{kolko}</g>;
      return <g key={s + p} style="cursor:pointer" tabIndex={0} role="button" aria-label={`Struna ${s}, ${p ? 'palec ' + p : 'pusta'}`} data-miejsce={`${i}-${p}`}
        onClick={() => wskaz(i, p)} onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wskaz(i, p); } }}>
        <rect x={sx(i) - 27} y={cy - 27} width="54" height="54" fill="transparent" />{kolko}</g>;
    }))}
  </svg>;
}
