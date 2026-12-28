# Wiolonczela z maskotką

Aplikacja w przeglądarce do nauki gry na wiolonczeli dla dzieci ze szkoły podstawowej.

## Uruchomienie

```
npm install
npm run dev
```

Mikrofon działa tylko pod `localhost` albo pod adresem `https://`.

## Polecenia

- `npm test` – testy rozpoznawania dźwięku, oceny i postępu
- `npm run build` – wersja do wdrożenia w `dist/`, z dodatkową paczką dla starszych przeglądarek (nie sprawdzono jeszcze na prawdziwym starym sprzęcie)
- `npm run build:podglad` – całość w jednym pliku `dist-podglad/index.html`
- `npm run test:mikrofon` – pełna próba w Chrome z nagraniem zamiast mikrofonu (najpierw `build:podglad`)

## Układ kodu

- `src/muzyka/` – nuty, palcowanie i treść 12 lekcji
- `src/dzwiek/` – mikrofon, rozpoznawanie wysokości (YIN) i ocena czystości
- `src/widoki/` – pięciolinia, gryf, ćwiczenia i maskotki
- `src/postep.ts` – zapis postępu

## Ustalenia

- Dźwięk z mikrofonu jest oceniany na urządzeniu. Nie jest nagrywany ani wysyłany.
- Baza danych: Firebase (jeszcze niepodłączona). Konto zakłada rodzic, dziecko ma tylko pseudonim.
- Maskotka po przerwie tęskni, ale nie choruje i nie znika.
- Każde dziecko może wybrać dowolną maskotkę.
