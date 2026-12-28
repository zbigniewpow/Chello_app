import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { polacz, pusty, ustawWlasciciela, wczytaj, wlasciciel, zapisz, type Postep } from './postep';
import type { Konto } from './chmura';

/** Podgląd w jednym pliku nie może łączyć się z siecią, więc nie ma w nim kont. */
export const KONTA = import.meta.env.MODE !== 'podglad';
type Chmura = typeof import('./chmura');
export type Zapis = 'zapisuje' | 'zapisano' | 'blad';

/** Postęp zawsze trafia najpierw na urządzenie, a przy zalogowanym rodzicu także na konto. */
export function usePostep() {
  const [p, setP] = useState<Postep>(wczytaj), [konto, setKonto] = useState<Konto | null>(null), [zapis, setZapis] = useState<Zapis>('zapisano');
  const teraz = useRef(p), ch = useRef<Promise<Chmura> | null>(null), kto = useRef<Konto | null>(null), kolejka = useRef<Promise<unknown>>(Promise.resolve());
  const ustaw = (n: Postep) => { teraz.current = n; setP(n); zapisz(n); };

  const wyslij = useCallback((): Promise<boolean> => {
    const k = kto.current;
    if (!k) return Promise.resolve(true);
    setZapis('zapisuje');
    const w = kolejka.current.then(async () => {
      try {
        const c = await ch.current!, wynik = await c.synchronizuj(k.uid, teraz.current);
        if (kto.current?.uid === k.uid) { ustawWlasciciela(k.uid); ustaw(polacz(teraz.current, wynik)); setZapis('zapisano'); }
        return true;
      } catch { setZapis('blad'); return false; }
    });
    kolejka.current = w;
    return w;
  }, []);

  const chmura = useCallback((): Promise<Chmura> => {
    if (!KONTA) return Promise.reject(new Error('bez kont'));
    if (!ch.current) {
      ch.current = import('./chmura').then(c => {
        c.sluchaj(k => {
          kto.current = k; setKonto(k);
          if (!k) return;
          const w = wlasciciel();
          if (w && w !== k.uid) ustaw(pusty()); // postęp innej rodziny nie może trafić na to konto
          void wyslij();
        });
        return c;
      });
      ch.current.catch(() => { ch.current = null; });
    }
    return ch.current;
  }, []);

  useEffect(() => {
    if (KONTA && wlasciciel()) chmura().catch(() => setZapis('blad'));
    const f = () => { if (KONTA && wlasciciel()) chmura().then(wyslij, () => {}); };
    addEventListener('online', f);
    return () => removeEventListener('online', f);
  }, []);

  return {
    p, konto, zapis, chmura, wyslij,
    zmien: (n: Postep) => { ustaw(n); void wyslij(); },
    async usunPostep() { await kolejka.current; if (kto.current) await (await chmura()).usunPostep(kto.current.uid); ustaw(pusty()); },
    /** Najpierw zapisuje, potem czyści urządzenie. Zwraca false, gdy zapis się nie udał. */
    async wyloguj() {
      if (!(await wyslij())) return false;
      kto.current = null; await (await chmura()).wyloguj(); ustawWlasciciela(''); ustaw(pusty()); return true;
    },
    async usunKonto(haslo: string) { await kolejka.current; await (await chmura()).usunKonto(haslo); kto.current = null; ustawWlasciciela(''); ustaw(pusty()); },
  };
}
export type Stan = ReturnType<typeof usePostep>;
