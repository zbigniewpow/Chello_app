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
- `npm run build` – wersja do wdrożenia w `dist/`, także dla starszych przeglądarek (iOS 11, Chrome 61)
- `npm run build:podglad` – całość w jednym pliku `dist-podglad/index.html`
- `npm run test:mikrofon` – pełna próba w Chrome z nagraniem zamiast mikrofonu (najpierw `build:podglad`)

- `npm run test:reguly` – reguły bazy na lokalnym emulatorze Firebase (wymaga Javy 25)
- `npm run test:konta` – konto rodzica i synchronizacja na emulatorze (wymaga Javy 25 i Chrome)

## Wdrożenie

```
npx firebase login
npx firebase deploy --only hosting
```

Wdrożenie samo buduje aplikację. Adres: https://chelloapp-8165b.web.app

## Układ kodu

- `src/muzyka/` – nuty, palcowanie i treść 12 lekcji
- `src/dzwiek/` – mikrofon, rozpoznawanie wysokości (YIN) i ocena czystości
- `src/widoki/` – pięciolinia, gryf, ćwiczenia i maskotki
- `src/postep.ts` – zapis postępu na urządzeniu
- `src/konto.ts`, `src/chmura.ts` – konto rodzica i kopia postępu w Firebase
- `firestore.rules` – reguły dostępu; po zmianie trzeba je opublikować w konsoli Firebase

## Ustalenia

- Dźwięk z mikrofonu jest oceniany na urządzeniu. Nie jest nagrywany ani wysyłany.
- Baza danych: Firebase, projekt `chelloapp-8165b`, Firestore w Warszawie. Konto zakłada rodzic, dziecko ma tylko pseudonim.
- Klucz w `src/chmura.ts` jest jawny z założenia. Danych pilnują reguły. Google Analytics nie jest używane.
- Konto jest opcjonalne. Bez niego postęp zostaje w przeglądarce.
- Maskotka po przerwie tęskni, ale nie choruje i nie znika.
- Każde dziecko może wybrać dowolną maskotkę.
