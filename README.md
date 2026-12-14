# VollyGuide

Polski prototyp analizy siatkówki halowej 6 na 6. Działa bez kont i serwera aplikacji. Uruchom w Node 22.12+ lub 24.

```sh
npm ci
npm run dev
```

## Wdrożenie

W GitHub Pages wybierz **Settings → Pages → Deploy from a branch → main**. Działa zarówno folder **/(root)**, jak i **/docs**. Oba warianty korzystają z tych samych zasobów w `docs/assets`.

Edytuj źródła w `src/`. Przed wysłaniem zmian uruchom `npm run pages` i uwzględnij w commicie wygenerowany `index.html` oraz katalog `docs/`. Pliki w `docs/assets/` są generowane automatycznie. Nie umieszczaj tam własnych plików. Na innych hostingach użyj `npm run build` i publikuj `dist/`. Lokalny podgląd kompilacji uruchamia `npm run preview`.

## Praca z meczem

1. Wczytaj lokalny film w formacie obsługiwanym przez przeglądarkę, np. MP4 H.264. Wybierz klatkę z widocznymi koszulkami i liniami boiska.
2. Kliknij Model 3D. Wybierz kolory z obrazu, wprowadź składy i wybierz układ. Domyślna panorama Veo wymaga dwóch równych rzędów bez dodatkowych pasów. U góry jest lewa połowa, u dołu prawa. W każdym rzędzie wskaż kolejno przecięcia linii końcowej, linii ataku i linii pod siatką z dalszą i bliższą linią boczną. Klikaj na poziomie podłogi. Przy zasłonięciu linii zmień klatkę przed kalibracją. W przypadku prostego pojedynczego kadru użyj trybu czterech narożników.
3. Porównaj znaczniki z filmem. Numery to ręczne etykiety sześciu miejsc w każdej drużynie. Edycja numeru zmienia etykietę również przy historycznych zdarzeniach.
4. Dodawaj zdarzenia przez +. Przyznanie punktu jest niezależne od typu akcji. Progi setów to 25 punktów i 15 w piątym secie przy dwóch punktach przewagi. Wynik zmienia się na podstawie wpisów. Wybierz zdarzenie lub zawodnika, by obejrzeć powtórkę.
5. Ustawienia, kalibracja i zdarzenia pozostają w localStorage według nazwy, rozmiaru i czasu modyfikacji pliku. Usunięcie danych witryny usuwa zapis. Film nie jest wysyłany. Odświeżenie przywraca demo do czasu ponownego wyboru pliku.

## Analiza AI na komputerze użytkownika

Po kalibracji kliknij **Analiza AI → Rozpocznij analizę**. Model [MobileNetV3 CenterNet](https://github.com/610265158/mobilenetv3_centernet) w konwersji z pakietu @vladmandic/human działa na procesorze przez TensorFlow.js i WebAssembly. Aplikacja ładuje model z tego samego hosta przy pierwszym użyciu. Nie wymaga konta, płatnego API, Pythona ani wysyłania nagrania.

Program odczytuje kolejne próbki od początku pliku co 250 ms (14 400 dla godziny), niezależnie od położenia odtwarzacza. Analizuje nakładające się wycinki kadru. Łączy wykrycia osób na podstawie odległości na boisku oraz koloru stroju. Brak wykrycia pozostawia lukę. Na przetworzonym odcinku wyniki zastępują szybki podgląd RGB. Liczba znaczników nie mówi o poprawności rozpoznania osób.

Pozostaw kartę otwartą i wyłącz usypianie. **Wstrzymaj → Pobierz wynik JSON** zapisuje postęp ręcznie. Po zakończeniu również pobierz plik. Zawiera pozycje, kalibrację, kolory oraz metadane pliku wraz z nazwą. Nie zawiera nagrania ani listy zdarzeń. Aby kontynuować po odświeżeniu, użyj tej samej przeglądarki i adresu, otwórz niezmieniony film i wybierz **Analiza AI → Wczytaj wynik**. Zmiana kalibracji lub kolorów usuwa wynik z pamięci. Przed zmianą zapisz postęp. Import wymaga zgodnej kalibracji i kolorów.

## Granice prototypu

Panorama korzysta z osobnych homografii dla pasów 6 m i 3 m każdej połowy. Przy linii ataku wyniki są płynnie łączone. Pozycje za siatką odrzucamy w każdym rzędzie, aby ograniczyć podwójne wykrycia. To przybliżenie lokalne, bez pełnej korekcji optyki. Oryginalny podgląd wideo pozostaje bez zmian. Ruchomy kadr wymaga innej metody.

Kalibracja rzutuje szacowane położenie stóp na płaszczyznę 18 × 9 m. Segmentacja RGB co 250 ms czasu odtwarzania i dopasowanie najbliższych pozycji nie gwarantują ciągłości tożsamości. W szybkim podglądzie RGB przewijanie omija klatki. Pamięć pozycji jest tymczasowa. Kolory tła, libero, zmiany stron, zasłonięcia i dystorsja mogą zafałszować wynik. Piłka i animowane przykładowe pozycje występują tylko w demo. Brak OCR, automatycznej oceny akcji, rekonstrukcji postawy i wysokości skoków.

## Testy

`node --test` sprawdza odwzorowanie perspektywy. Przy działającym serwerze deweloperskim na porcie 5173, z Chromium w /usr/bin i FFmpeg, test przeglądarkowy korzysta z syntetycznego filmu o długości godziny.

```sh
ffmpeg -loglevel error -f lavfi -i "color=gray:s=640x360:r=2:d=3600" -vf "drawbox=x=158:y=100:w=24:h=34:color=blue:t=fill,drawbox=x=440:y=100:w=24:h=34:color=red:t=fill" -c:v libx264 -preset ultrafast /tmp/game.mp4
node tests/smoke.cjs /tmp/game.mp4
```
