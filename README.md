# VollyGuide Desktop

Aplikacja do lokalnej analizy siatkówki 6 na 6. Wersja 0.1 dla Windows 11 x64 przenosi dotychczasowe narzędzia do okna Tauri i dodaje diagnostykę sprzętu. Analiza filmu działa jeszcze na CPU. Obsługa CUDA obejmuje na razie wykrywanie urządzeń.

[Aktualny stan projektu](PROJECT_CONTEXT.md) · [Dziennik sesji](SESSION_LOG.md) · [Zasady pracy](AGENTS.md) · [Archiwum wersji webowej](https://github.com/Mautyn/vollyguide-analysis/tree/archive/web-2026-12-15)

## Instalacja wersji testowej

1. Po zalogowaniu do GitHub otwórz [kompilacje Windows](https://github.com/Mautyn/vollyguide-analysis/actions/workflows/desktop.yml?query=branch%3Adesktop). Wybierz udane uruchomienie dla gałęzi desktop.
2. W sekcji **Artifacts** pobierz **VollyGuide-Windows-x64**. Rozpakuj ZIP i uruchom instalator EXE. Pakiet testowy nie ma podpisu wydawcy. Instalator może potrzebować internetu do instalacji WebView2, jeśli tego składnika brakuje.
3. Uruchom VollyGuide i kliknij **Sprzęt**. Sprawdź nazwę GPU oraz ilość VRAM. Sterownik NVIDIA musi być zainstalowany na laptopie. Python jest dołączony do procesu diagnostycznego.
4. Wybierz **Wczytaj mecz** i sprawdź odtwarzanie lokalnego MP4, kalibrację oraz **Sprawdź klatkę AI**. Dane przeglądarki nie przenoszą się automatycznie do WebView2. Zachowaj poprzednie wyniki i ustawienia.

## Budowanie na Windows 11 x64

Wymagane są Node.js 24, Python 3.12, Rust stable MSVC, Visual Studio Build Tools z C++ i Windows SDK oraz WebView2. W katalogu głównym wykonaj w PowerShell kolejno

```powershell
npm ci
node --test
python -m unittest discover -s engine
python -m pip install pyinstaller==6.16.0
python -m PyInstaller --clean --onefile --distpath src-tauri/bin --name volly-engine engine/diagnostics.py
npm run desktop:build
```

Instalator trafia do `src-tauri/target/release/bundle/nsis/`. Po zbudowaniu procesu Pythona możesz użyć `npm run desktop:dev`. Sam interfejs sprawdzisz przez `npm run desktop:ui`. Diagnostyka wymaga połączenia z Tauri.

## Dotychczasowy interfejs meczu

## Praca z meczem

1. Wczytaj lokalny film w formacie obsługiwanym przez przeglądarkę, np. MP4 H.264. Wybierz klatkę z widocznymi koszulkami i liniami boiska.
2. Kliknij Model 3D. Wybierz kolory z obrazu, wprowadź składy i wybierz układ. Domyślna panorama Veo wymaga dwóch równych rzędów bez dodatkowych pasów. U góry jest lewa połowa, u dołu prawa. W każdym rzędzie wskaż kolejno przecięcia linii końcowej, linii ataku i linii pod siatką z dalszą i bliższą linią boczną. Klikaj na poziomie podłogi. Przy zasłonięciu linii zmień klatkę przed kalibracją. W przypadku prostego pojedynczego kadru użyj trybu czterech narożników.
3. Porównaj znaczniki z filmem. Numery to ręczne etykiety sześciu miejsc w każdej drużynie. Edycja numeru zmienia etykietę również przy historycznych zdarzeniach.
4. Dodawaj zdarzenia przez +. Przyznanie punktu jest niezależne od typu akcji. Progi setów to 25 punktów i 15 w piątym secie przy dwóch punktach przewagi. Wynik zmienia się na podstawie wpisów. Wybierz zdarzenie lub zawodnika, by obejrzeć powtórkę.
5. Ustawienia, kalibracja i zdarzenia pozostają w localStorage według nazwy, rozmiaru i czasu modyfikacji pliku. Usunięcie danych witryny usuwa zapis. Film nie jest wysyłany. Odświeżenie przywraca demo do czasu ponownego wyboru pliku.

## Kalibracja krok po kroku

Patrz od strony kamery. W panoramie zacznij od górnego obrazu. Każda para punktów leży na jednej poprzecznej linii. Najpierw kliknij jej przecięcie z dalszą linią boczną (po drugiej stronie boiska od kamery), potem z bliższą. Wybierz na parkiecie linie do siatkówki w tym samym kolorze.

| Punkty | Linia |
| --- | --- |
| 1 i 2 | Koniec boiska przy zagrywce |
| 3 i 4 | Linia ataku, 3 m od siatki |
| 5 i 6 | Linia środkowa na podłodze pod siatką |

Na dolnym obrazie powtórz od przeciwnego końca w stronę siatki. Przy pojedynczym kadrze wskaż tylko cztery zewnętrzne rogi zgodnie z ruchem wskazówek zegara od lewego górnego. Powiększ kółkiem lub przyciskiem + do 32×. Przeciągnij kadr, kliknij punkt i popraw strzałkami o jeden piksel klatki źródłowej. Szary margines służy wyłącznie do oszacowania punktów poza kadrem.

## Sprawdzenie wykryć przed analizą

Szybki podgląd wykrywa plamy barwne. Cienie i tło mogą wyglądać jak koszulki. Po kalibracji zatrzymaj odtwarzanie na interesującej akcji i wybierz **Sprawdź klatkę AI**. Analiza jednej klatki działa niezależnie od analizy meczu i nie zapisuje wyniku do JSON. Bez historii ruchu numery są orientacyjne. Przejdź do **Wideo** bez przewijania, aby zobaczyć kolorowe ramki odpowiadające zawodnikom na modelu. Po zmianie czasu ramki znikają. Licznik pokazuje wykryte osoby z 12 i z 6 na drużynę, a następnie liczbę odczytów pozy.

W panoramie jedna połowa odpowiada jednej drużynie. Jeśli automat zamieni drużyny, otwórz **Ustawienia → Górny obraz panoramy** i wybierz, kto gra u góry. Dolny obraz otrzyma drugą drużynę. Wybierz **Od początku meczu** lub aktualny czas, następnie **Dodaj ustawienie → Zapisz**. Przy zmianie stron powtórz operację od czasu zmiany. Przed zmianami pobierz wyniki, bo zmiana stron lub stref zeruje wcześniej wyliczoną analizę. Wczytanie wyniku wymaga tych samych ustawień. Kolory wizualizacji mogą być rozjaśnione lub zastąpione kontrastową parą. Nie zmienia to próbek używanych do detekcji.

W **Ustawieniach** wybierz **Wyklucz trybuny**, po czym wskaż dwa przeciwległe rogi prostokąta. Możesz powtórzyć to dla kolejnych stref. Pozostaw odsłonięte boisko, siatkę i strefę zagrywki. Kliknij **Zapisz**. Podgląd pomija zaznaczone piksele, a AI odrzuca sylwetki ze środkiem w tym obszarze. Zmiana stref wymaga ponownego przeliczenia wyników. Import JSON wymaga zgodnych stref.

Pozycje poza liniami bocznymi są odrzucane. Za linią końcową zostaje miejsce dla jednego zagrywającego do 2 m od boiska. Przy siatce aplikacja porównuje położenie i kolory koszulek. Na każdą połowę przypada maksymalnie sześć wykryć. W trybie automatycznym aplikacja porównuje barwy grup graczy na obu połowach i przy niepewności korzysta z poprzedniej klatki. Gdy brakuje graczy, AI dodatkowo analizuje powiększone fragmenty obrazu, co wydłuża obliczenia. Te uproszczenia mogą pomijać obrony poza boiskiem i mylić zawodników w tłoku.

## Analiza AI na komputerze użytkownika

Po kalibracji kliknij **Analiza AI → Rozpocznij analizę**. Modele MoveNet Lightning i [MobileNetV3 CenterNet](https://github.com/610265158/mobilenetv3_centernet) w konwersji z pakietu @vladmandic/human działają na procesorze przez TensorFlow.js i WebAssembly. Aplikacja ładuje model z tego samego hosta przy pierwszym użyciu. Nie wymaga konta, płatnego API, Pythona ani wysyłania nagrania.

Program odczytuje kolejne próbki od początku pliku z wybraną częstotliwością 4, 12 lub 25 Hz (14 400, 43 200 lub 90 000 próbek dla godziny), niezależnie od położenia odtwarzacza. Analizuje nakładające się wycinki kadru. Łączy wykrycia osób na podstawie odległości na boisku oraz koloru stroju. Brak wykrycia pozostawia lukę. Na przetworzonym odcinku wyniki zastępują szybki podgląd RGB. Liczba znaczników nie mówi o poprawności rozpoznania osób.

Pozostaw kartę otwartą i wyłącz usypianie. **Wstrzymaj → Pobierz wynik JSON** zapisuje postęp ręcznie. Po zakończeniu również pobierz plik. Zawiera pozycje, kalibrację, kolory oraz metadane pliku wraz z nazwą. Nie zawiera nagrania ani listy zdarzeń. Aby kontynuować po odświeżeniu, użyj tej samej przeglądarki i adresu, otwórz niezmieniony film i wybierz **Analiza AI → Wczytaj wynik**. Zmiana kalibracji lub kolorów usuwa wynik z pamięci. Przed zmianą zapisz postęp. Import wymaga zgodnej kalibracji i kolorów.

## Granice prototypu

Panorama korzysta z osobnych homografii dla pasów 6 m i 3 m każdej połowy. Przy linii ataku wyniki są płynnie łączone. Pozycje za siatką odrzucamy w każdym rzędzie, aby ograniczyć podwójne wykrycia. To przybliżenie lokalne, bez pełnej korekcji optyki. Oryginalny podgląd wideo pozostaje bez zmian. Ruchomy kadr wymaga innej metody.

Kalibracja rzutuje szacowane położenie stóp na płaszczyznę 18 × 9 m. Segmentacja RGB co 250 ms czasu odtwarzania i dopasowanie najbliższych pozycji nie gwarantują ciągłości tożsamości. W szybkim podglądzie RGB przewijanie omija klatki. Pamięć pozycji jest tymczasowa. Kolory tła, libero, zmiany stron, zasłonięcia i dystorsja mogą zafałszować wynik. Piłka i animowane przykładowe pozycje występują tylko w demo. Wynik MoveNet zawiera punkty 2D głowy i stawów. Modele Three.js pokazują przybliżony ruch kończyn z interpolacją. Głębia wynika z założonych długości kończyn. Stopy są kotwiczone przy podłożu. Nie da się na tej podstawie potwierdzić wysokości skoku, techniki odbicia ani kontaktu z piłką. Bez odczytu pozy zawodnik przyjmuje postawę gotowości. Bez WebGL2 dostępny jest uproszczony rysunek. Starsze wyniki bez stawów wymagają ponownej analizy od początku, aby pokazać ruch kończyn. Brak OCR i automatycznej oceny akcji.

## Testy

`node --test` sprawdza odwzorowanie perspektywy. Przy działającym serwerze deweloperskim na porcie 5173, z Chromium w /usr/bin i FFmpeg, test przeglądarkowy korzysta z syntetycznego filmu o długości godziny.

```sh
ffmpeg -loglevel error -f lavfi -i "color=gray:s=640x360:r=2:d=3600" -vf "drawbox=x=158:y=100:w=24:h=34:color=blue:t=fill,drawbox=x=440:y=100:w=24:h=34:color=red:t=fill" -c:v libx264 -preset ultrafast /tmp/game.mp4
node tests/smoke.cjs /tmp/game.mp4
```
