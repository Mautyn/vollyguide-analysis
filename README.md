# VollyGuide

Polski prototyp analizy siatkówki halowej 6 na 6. Działa bez kont i serwera aplikacji. Uruchom w Node 22.12+ lub 24.

```sh
npm ci
npm run dev
```

## Wdrożenie

Ustaw polecenie budowania na `npm run build` i katalog publikacji na `dist`. Serwuj pod główną ścieżką domeny przez HTTPS. Weryfikacja lokalna przez `npm run preview`.

## Praca z meczem

1. Wczytaj lokalny film w formacie obsługiwanym przez przeglądarkę, np. MP4 H.264. Wybierz klatkę z widocznymi koszulkami i liniami boiska.
2. Kliknij Model 3D. Wybierz kolory z obrazu, wprowadź składy i wybierz układ. Domyślna panorama Veo wymaga dwóch równych rzędów bez dodatkowych pasów. U góry jest lewa połowa, u dołu prawa. W każdym rzędzie wskaż kolejno przecięcia linii końcowej, linii ataku i linii pod siatką z dalszą i bliższą linią boczną. Klikaj na poziomie podłogi. Przy zasłonięciu linii zmień klatkę przed kalibracją. W przypadku prostego pojedynczego kadru użyj trybu czterech narożników.
3. Porównaj znaczniki z filmem. Numery to ręczne etykiety sześciu miejsc w każdej drużynie. Edycja numeru zmienia etykietę również przy historycznych zdarzeniach.
4. Dodawaj zdarzenia przez +. Przyznanie punktu jest niezależne od typu akcji. Progi setów to 25 punktów i 15 w piątym secie przy dwóch punktach przewagi. Wynik zmienia się na podstawie wpisów. Wybierz zdarzenie lub zawodnika, by obejrzeć powtórkę.
5. Ustawienia, kalibracja i zdarzenia pozostają w localStorage według nazwy, rozmiaru i czasu modyfikacji pliku. Usunięcie danych witryny usuwa zapis. Film nie jest wysyłany. Odświeżenie przywraca demo do czasu ponownego wyboru pliku.

## Granice prototypu

Panorama korzysta z osobnych homografii dla pasów 6 m i 3 m każdej połowy. Przy linii ataku wyniki są płynnie łączone. Pozycje za siatką odrzucamy w każdym rzędzie, aby ograniczyć podwójne wykrycia. To przybliżenie lokalne, bez pełnej korekcji optyki. Oryginalny podgląd wideo pozostaje bez zmian. Ruchomy kadr wymaga innej metody.

Kalibracja rzutuje szacowane położenie stóp na płaszczyznę 18 × 9 m. Segmentacja RGB co 250 ms czasu odtwarzania i dopasowanie najbliższych pozycji nie gwarantują ciągłości tożsamości. Przewijanie omija klatki. Pamięć pozycji jest tymczasowa. Kolory tła, libero, zmiany stron, zasłonięcia i dystorsja mogą zafałszować wynik. Piłka i animowane przykładowe pozycje występują tylko w demo. Brak OCR, automatycznej oceny akcji, rekonstrukcji postawy i wysokości skoków.

## Testy

`node --test` sprawdza odwzorowanie perspektywy. Przy działającym serwerze deweloperskim na porcie 5173, z Chromium w /usr/bin i FFmpeg, test przeglądarkowy korzysta z syntetycznego filmu o długości godziny.

```sh
ffmpeg -loglevel error -f lavfi -i "color=gray:s=640x360:r=2:d=3600" -vf "drawbox=x=158:y=100:w=24:h=34:color=blue:t=fill,drawbox=x=440:y=100:w=24:h=34:color=red:t=fill" -c:v libx264 -preset ultrafast /tmp/game.mp4
node tests/smoke.cjs /tmp/game.mp4
```
