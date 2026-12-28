import type { Klucz } from './nuty';
export interface Lekcja {
  t: string; d: string;
  /** graj = z mikrofonem, znajdz = wskaż na gryfie, lista = sprawdź postawę */
  tryb: 'graj' | 'znajdz' | 'lista';
  nuty: Klucz[];
  /** rytm: q ćwierćnuta, h półnuta, e ósemka, w cała nuta */
  rytm?: string;
  /** po których nutach stoi kreska taktowa */
  takty?: number[];
  /** znaki przy kluczu: dodatnie krzyżyki, ujemne bemole */
  znaki?: number;
  metrum?: [string, string];
  /** szarpanie palcem: dźwięk szybko gaśnie, więc wystarczy krócej */
  pizz?: boolean;
}
const g = (t: string, d: string, nuty: string, x: Partial<Lekcja> = {}): Lekcja => ({ t, d, tryb: 'graj', nuty: nuty.split(' '), ...(nuty.includes('is') ? { znaki: 2 } : {}), ...x });
const KOTEK = 'A3 Fis3 Fis3 G3 E3 E3 D3 Fis3 A3';
const kot: Partial<Lekcja> = { rytm: 'qqqqqqeeh', takty: [2, 5], metrum: ['3', '4'] };
export const ROZDZIALY: { t: string; lekcje: Lekcja[] }[] = [
  { t: 'Poznaj wiolonczelę', lekcje: [
    { t: 'Siad i smyczek', d: 'Jak siedzieć i trzymać smyczek', tryb: 'lista', nuty: [] },
    g('Cztery struny', 'Szarpiemy palcem: C, G, D, A', 'C2 G2 D3 A3', { pizz: true }),
    g('Długi smyczek', 'Spokojny dźwięk na D i G', 'D3 D3 G2 G2', { rytm: 'hhhh' })] },
  { t: 'Czytam nuty', lekcje: [
    g('Klucz basowy', 'Gdzie mieszkają nuty strun', 'D3 G2 A3 C2', { tryb: 'znajdz' }),
    g('Znajdź nutę', 'Pokaż ją na gryfie', 'G2 A2 D3 E3 A3', { tryb: 'znajdz' }),
    g('Krótko i długo', 'Ćwierćnuty i półnuty', 'D3 D3 D3 A3 A3 A3', { rytm: 'qqhqqh', takty: [2] })] },
  { t: 'Pierwsza pozycja', lekcje: [
    g('Palec 1 na strunie D', 'Nowa nuta: E', 'D3 E3 D3 E3'),
    g('Palce 3 i 4', 'Nowe nuty: Fis i G', 'E3 Fis3 G3 Fis3 E3'),
    g('Struna G', 'Nuty A, H i C', 'G2 A2 H2 C3 G2')] },
  { t: 'Pierwsze melodie', lekcje: [
    g('Gama D-dur', 'Osiem dźwięków w górę', 'D3 E3 Fis3 G3 A3 H3 Cis4 D4'),
    g('Wlazł kotek na płotek', 'Pierwsza cała melodia', KOTEK, kot),
    g('Mały koncert', 'Zagraj kotka dla rodziny', KOTEK, kot)] },
];
export const LEKCJE: Lekcja[] = ROZDZIALY.reduce<Lekcja[]>((a, r) => a.concat(r.lekcje), []);
