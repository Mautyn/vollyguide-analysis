# VollyGuide — aktualny stan projektu

Stan dokumentacji na 15 grudnia 2026 r. VollyGuide Desktop 0.1, gałąź `desktop`. Punkt odniesienia dla analizy to `4ab66bd`.
Historię prac zawiera [dziennik sesji](SESSION_LOG.md).

## Migracja na Windows 11

Użytkownik zaakceptował samodzielną aplikację dla laptopa z RTX 5050. Ubuntu służy pomocniczo do rozwoju. Nie zakładamy wspólnej sieci. Archiwum webowe na GitHubie to `archive/web-2026-12-15` (commit `1cff1b6`).

Tauri 2 osadza dotychczasowy interfejs Vite i Three.js. Nowy panel React i TypeScript wywołuje w Rust lokalny proces Pythona. Sterownik CUDA raportuje nazwę i pamięć GPU. Nie ma jeszcze inferencji CUDA, biblioteki SQLite ani natywnego dekodowania FFmpeg. Aktualny silnik TensorFlow.js działa na CPU. GitHub Actions buduje instalator NSIS dla Windows x64.

Najbliższy cel to test instalacji na laptopie oraz pomiar tego samego fragmentu filmu na CPU i GPU. Najpierw zweryfikować operację tensorową na CUDA w PyTorch ze wsparciem Blackwell, potem porównać detektory przy tej samej kalibracji. Rejestrować czas dekodowania, inferencji i całego przebiegu, zużycie VRAM oraz jakość wykryć. Rozważyć NVDEC, ONNX Runtime i TensorRT po pomiarach. Zaplanować lokalny zapis wyników etapami w SQLite i wznowienie po przerwaniu.

## Priorytet analizy

Utrzymać stabilne wykrywanie i śledzenie 12 zawodników przez wiele kolejnych klatek, po sześciu w każdej drużynie. Użytkownik potwierdził znaczną poprawę po ostatniej aktualizacji. Pełna analiza godzinnego meczu na rzeczywistym nagraniu pozostaje do zweryfikowania.

## Cel i wymagania

VollyGuide to polskojęzyczna aplikacja desktopowa w fazie prototypu do analizy siatkówki halowej 6 na 6. Aplikacja ma działać bez opłat i konta. Nagranie pozostaje na komputerze użytkownika. Użytkownik dysponuje wydajnym sprzętem i preferuje dokładność analizy nawet kosztem czasu obliczeń. Ważne są responsywny interfejs, wygodna obsługa i jakość kodu.

## Nagranie i geometria boiska

- Docelowy materiał z Veo Cam 3 to MP4, około 60–90 minut i 2 GB. Preferowany jest nieruchomy widok panoramiczny.
- Panorama składa się z dwóch równych obrazów jeden nad drugim. Górny obejmuje głównie lewą połowę, dolny prawą. Zniekształcenia optyczne i nakładanie się widoków przy siatce utrudniają lokalizację zawodników.
- Na każdym obrazie użytkownik wskazuje po dwa punkty na linii końcowej, linii ataku i linii pod siatką. Aplikacja przelicza położenie stóp na boisko 18 × 9 m osobno dla pasów 6 m i 3 m. Dla pojedynczego kadru dostępna jest kalibracja czterema narożnikami.

## Działające funkcje i granice

- Szybki podgląd wykorzystuje kolory koszulek. Funkcja **Sprawdź klatkę AI** pozwala porównać ramki na filmie z modelem boiska. Pojedyncza klatka nie pozwala ocenić ciągłości śledzenia.
- CenterNet wykrywa osoby, a MoveNet Lightning szacuje pozycje stawów. Modele działają lokalnie przez TensorFlow.js i WebAssembly. Analiza próbkuje film od początku z częstotliwością 4, 12 lub 25 Hz. Przy brakujących wykryciach ponawia próbę na powiększonych fragmentach.
- W panoramie każda połowa odpowiada jednej drużynie. Można ręcznie ustalić strony w czasie meczu i wykluczyć obszary trybun. Filtry ograniczają duplikaty przy siatce i dopuszczają jednego zagrywającego do 2 m za linią końcową. Mogą pomijać obrony poza boiskiem.
- Dopasowanie pozycji i kolorów może zawodzić przy zasłonięciach, zmianach stron i odmiennym stroju libero. Numery są ręcznymi etykietami. Dwanaście znaczników nie potwierdza poprawności identyfikacji.
- Model Three.js przedstawia przybliżony ruch na podstawie punktów 2D. Piłka występuje tylko w demonstracji. Użytkownik ręcznie wpisuje zdarzenia i przyznaje punkty. Dostępne są powtórki.
- Przeglądarka przechowuje ustawienia, kalibrację i zdarzenia w localStorage. Postęp analizy można wyeksportować do JSON i wznowić przy zgodnych ustawieniach i tym samym filmie. Przed zmianą kalibracji, kolorów, stron lub stref należy zapisać wynik. JSON nie obejmuje zdarzeń ani filmu.

## Następna weryfikacja

1. Na rzeczywistym fragmencie z zagrywką, zasłonięciami i grą przy siatce porównać kolejne próbki z filmem. Zapisać częstotliwość analizy i zakres czasu.
2. Osobno odnotować udział próbek z poprawnym układem 6 + 6, długość luk, podwójne wykrycia i zamiany tożsamości. Zachować znaczniki czasu błędów do powtórzenia testu.
3. Na godzinnym meczu sprawdzić ukończenie analizy, czas obliczeń, zużycie pamięci i wznowienie z JSON. Test syntetyczny ma ograniczoną wartość przy ocenie skuteczności detekcji.

## Uruchomienie

Instalację, budowanie na Windows i testy opisuje [README](README.md).

## Wyniki odniesienia i plan rozwoju

Według [podsumowania z 14 grudnia](VollyGuide-podsumowanie.md) po zmianach w `4ab66bd` liczba wykrytych graczy na krótkiej próbce wzrosła z 6 do 8 w chwili 0,35 s oraz z 7 do 11 zarówno w 3., jak i 7. sekundzie. W 3. sekundzie wykryto 6 i 5 graczy oraz odczytano 10 póz. To pomiary pojedynczych klatek. Klatka 08:42 i pełna analiza meczu pozostają do sprawdzenia. Odtwarzanie godzinnego filmu już działało.

Dla opisanego ustawienia goście w granatowych strojach grają na górnym obrazie, zieloni na dolnym. Po wykluczeniu trybun porównaj te same fragmenty jednej wymiany przed poprawką i po niej. Szczegółowa procedura jest w sekcji 8 podsumowania.

### Faza 1 — rekonstrukcja meczu zsynchronizowana z filmem

1. Ograniczyć luki i duplikaty dzięki sąsiednim klatkom. Pokazywać pewność wykryć i umożliwić korektę.
2. Utrzymać tożsamość po zasłonięciach, uwzględniając wygląd, odczyt numerów z wielu klatek, libero i zmiany zawodników. Rozważyć ByteTrack.
3. Odtwarzać rzeczywiste ruchy z nagrania, w tym wyskoki, uderzenia i lądowania. Same znaczniki lub animacje demonstracyjne nie spełniają tego wymagania.
4. Śledzić trajektorię piłki i kontakty, następnie rozpoznawać wymiany, akcje, punkty, sety i rotacje.
5. Sprawdzić przetwarzanie fragmentami, pamięć, postęp i wznowienie na pełnym meczu. Ocenić Web Workers i WebGPU z obsługą urządzeń bez akceleracji.

### Faza 2 — wsparcie trenera

Po potwierdzeniu wiarygodności rekonstrukcji oceniać technikę, decyzje i skuteczność zawodników oraz ustawienie, rotacje i współpracę drużyny. Każde wyróżnione zagranie powinno wskazywać czas, uczestników i ten sam moment w filmie oraz modelu 3D. Przy błędach przewidziano zwolnioną powtórkę, oznaczenie problemu i sugestię poprawy.
