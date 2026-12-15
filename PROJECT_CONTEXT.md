# VollyGuide — aktualny stan projektu

Stan dokumentacji na 15 grudnia 2026 r. Wersja aplikacji `4ab66bd`.
Historię prac zawiera [dziennik sesji](SESSION_LOG.md).

## Priorytet

Utrzymać stabilne wykrywanie i śledzenie 12 zawodników przez wiele kolejnych klatek, po sześciu w każdej drużynie. Użytkownik potwierdził znaczną poprawę po ostatniej aktualizacji. Pełna analiza godzinnego meczu na rzeczywistym nagraniu pozostaje do zweryfikowania.

## Cel i wymagania

VollyGuide to polskojęzyczny prototyp aplikacji webowej do analizy siatkówki halowej 6 na 6. Aplikacja ma działać bez opłat i konta. Nagranie pozostaje na komputerze użytkownika. Użytkownik dysponuje wydajnym sprzętem i preferuje dokładność analizy nawet kosztem czasu obliczeń. Ważne są responsywny interfejs, wygodna obsługa i jakość kodu.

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

Repozytorium `Mautyn/vollyguide-analysis`. Node.js 22.12+ lub 24, następnie `npm ci` i `npm run dev`. Projekt jest przygotowany do publikacji przez GitHub Pages z gałęzi `main`. Szczegóły uruchomienia, testów i wdrożenia zawiera [README](README.md).
