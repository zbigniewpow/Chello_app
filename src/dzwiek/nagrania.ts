/** Nagrania z src/dzwieki. Skąd pochodzą: src/dzwieki/ZRODLA.md. */
const PLIKI = import.meta.glob('../dzwieki/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const adres = (n: string) => PLIKI[`../dzwieki/${n}.mp3`];
export const NAZWY = Object.keys(PLIKI).map(p => p.replace(/^.*\/|\.mp3$/g, ''));

const bajty: Record<string, Promise<ArrayBuffer>> = {}, gotowe: Record<string, AudioBuffer> = {}, wTrakcie: Record<string, Promise<AudioBuffer>> = {};
function pobierz(n: string): Promise<ArrayBuffer> {
  if (!bajty[n]) {
    const a = adres(n), dane = /^data:[^,]*base64,/.exec(a);
    // W wersji jednoplikowej nagranie jest częścią strony.
    if (dane) { const s = atob(a.slice(dane[0].length)), t = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) t[i] = s.charCodeAt(i); bajty[n] = Promise.resolve(t.buffer); }
    else bajty[n] = fetch(a).then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); });
    bajty[n].catch(() => { delete bajty[n]; }); // przy następnej okazji spróbuje jeszcze raz
  }
  return bajty[n];
}
/** Zwraca nagranie, jeśli jest już gotowe do grania. */
export const nagranie = (n: string): AudioBuffer | undefined => gotowe[n];
export function wczytaj(c: BaseAudioContext, n: string): Promise<AudioBuffer> {
  if (!wTrakcie[n]) {
    // Starsze Safari zna tylko wersję z funkcjami zwrotnymi, a dekodowanie zabiera mu bufor, stąd kopia.
    wTrakcie[n] = pobierz(n).then(b => new Promise<AudioBuffer>((ok, zle) => { void c.decodeAudioData(b.slice(0), ok, zle); })).then(b => (gotowe[n] = b));
    wTrakcie[n].catch(() => { delete wTrakcie[n]; });
  }
  return wTrakcie[n];
}
