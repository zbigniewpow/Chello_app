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

- `npm run test:maskotka` – karmienie, głaskanie i animacje w Chrome (najpierw `build:podglad`)
- `npm run test:zdjecie` – nuty ze zdjęcia: odczyt, poprawki i zapis w Chrome (najpierw `build:podglad`)
- `npm run test:dzwieki` – efekty dźwiękowe i ich wyłącznik w Chrome (najpierw `build:podglad`)
- `npm run animacje` – tworzy od nowa pliki Lottie w `src/animacje/`
- `npm run test:reguly` – reguły bazy na lokalnym emulatorze Firebase (wymaga Javy 25)
- `npm run test:konta` – konto rodzica i synchronizacja na emulatorze (wymaga Javy 25 i Chrome)
- `npm run test:google` – logowanie przez Google na emulatorze (wymaga też dostępu do `apis.google.com`)

## Wdrożenie

```
npx firebase login
npx firebase deploy --only firestore:rules,hosting
```

Wdrożenie samo buduje aplikację. Jeśli zmieniły się reguły bazy, najpierw opublikuj `firestore.rules`, bo inaczej zapis na konto zostanie odrzucony. Adres: https://chelloapp-8165b.web.app

## Układ kodu

- `src/muzyka/` – nuty, palcowanie i treść 12 lekcji
- `src/zdjecie/` – odczyt nut ze zdjęcia
- `src/dzwiek/` – mikrofon, rozpoznawanie wysokości (YIN) i ocena czystości, efekty (`efekty.ts`)
- `src/widoki/` – pięciolinia, gryf, ćwiczenia i maskotki
- `src/opieka.ts` – nutki, najedzenie, humor i samopoczucie maskotki
- `src/animacje/` – 20 animacji Lottie (10 na maskotkę)
- `src/postep.ts` – zapis postępu na urządzeniu
- `src/konto.ts`, `src/chmura.ts` – konto rodzica i kopia postępu w Firebase
- `firestore.rules` – reguły dostępu; po zmianie trzeba je opublikować w konsoli Firebase

## Animacje w LottieFiles

Plik z `src/animacje/` można otworzyć w LottieFiles, poprawić, wyeksportować jako Lottie JSON i podmienić pod tą samą nazwą.
Nie zmieniaj nazw warstw `smyczek`, `muszka` i `kapelusz`: aplikacja pokazuje je dopiero na dalszych etapach wzrostu.
Przejścia między animacjami tworzy `src/widoki/przejscie.ts`: łączy warstwy o tych samych nazwach, więc nie zmieniaj też pozostałych nazw.
Po ręcznej zmianie nie uruchamiaj `npm run animacje`, bo nadpisze ona pliki.
Aplikacja używa lekkiego odtwarzacza `lottie-web` (ok. 48 kB po kompresji), dobranego pod stary sprzęt.

## Nuty ze zdjęcia

Zdjęcie jest czytane w przeglądarce (`src/zdjecie/odczyt.ts`), bez serwera i bez wysyłania. Zapisywane są tylko odczytane nuty.
Czyta drukowane nuty na jeden głos w kluczu basowym: wysokość, długość, kreski taktowe i znaki przy kluczu.
Nie czyta: znaków przy pojedynczych nutach, pauz, kropek, metrum, łuków i pisma ręcznego. Znak przy nucie można dodać na ekranie poprawek.
Na 64 sztucznych zdjęciach wysokość zgadzała się w ok. 97% nut. Na prawdziwych zdjęciach nie był jeszcze mierzony.

## Ustalenia

- Dźwięki to darmowe nagrania z `src/dzwieki/`. Autorzy i licencje: `src/dzwieki/ZRODLA.md`. Gdy gra efekt, ocena z mikrofonu czeka, bo filtr echa jest wyłączony.
- Logowanie przez Google wymaga włączenia dostawcy Google w Firebase Authentication.
- Dźwięk z mikrofonu jest oceniany na urządzeniu. Nie jest nagrywany ani wysyłany.
- Baza danych: Firebase, projekt `chelloapp-8165b`, Firestore w Warszawie. Konto zakłada rodzic, dziecko ma tylko pseudonim.
- Klucz w `src/chmura.ts` jest jawny z założenia. Danych pilnują reguły. Google Analytics nie jest używane.
- Konto jest opcjonalne. Bez niego postęp zostaje w przeglądarce.
- Maskotka po przerwie tęskni, ale nie choruje i nie znika.
- Każde dziecko może wybrać dowolną maskotkę.
