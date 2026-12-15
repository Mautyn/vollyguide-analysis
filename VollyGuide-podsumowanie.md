# VollyGuide – podsumowanie sesji i stan projektu

**Stan na 14 grudnia 2026 r.** · [Repozytorium](https://github.com/Mautyn/vollyguide-analysis) · [Commit 4ab66bd](https://github.com/Mautyn/vollyguide-analysis/commit/4ab66bd846ab40502debb6d79e0af91749d7bb37)

**Priorytet kolejnej sesji** to stabilne wykrywanie i śledzenie 12 zawodników przez wiele kolejnych klatek. Użytkownik potwierdził znaczną poprawę po ostatniej aktualizacji. Pełna analiza godzinnego meczu wciąż wymaga weryfikacji.

## 1. Informacje o projekcie

VollyGuide to działający prototyp polskojęzycznej aplikacji webowej do analizy meczów siatkówki halowej nagrywanych kamerą Veo Cam 3. Projekt jest w pierwszej fazie rozwoju. Zmiany trafiły na gałąź `main` w repozytorium `Mautyn/vollyguide-analysis`. Aplikacja jest przygotowana do publikacji przez GitHub Pages.

## 2. Główne założenia

- Korzystanie z aplikacji bez opłat i logowania.
- Przetwarzanie lokalne na komputerze użytkownika, bez wysyłania nagrania na zewnętrzne serwery.
- Użytkownik dysponuje dobrym sprzętem i przedkłada dokładność wyników nad szybkość analizy.
- Nowoczesny, responsywny interfejs oraz wysoka jakość kodu i obsługi.
- Swoboda doboru rozwiązań technicznych. Istotne niejasności należy konsultować z użytkownikiem.

## 3. Materiał wejściowy

| Parametr | Wartość |
|---|---|
| Kamera | Veo Cam 3 |
| Format docelowy | MP4 |
| Długość | Około 60–90 minut |
| Rozmiar | Około 2 GB |
| Liczba zawodników | 12, po 6 w każdej drużynie |
| Preferowany widok | Statyczna panorama |

Panorama zawiera dwa obrazy ułożone jeden nad drugim. Każdy obejmuje głównie jedną połowę boiska. Obiektyw zniekształca perspektywę, a zawodnik przy siatce może pojawić się na obu obrazach. Kamera pozostaje nieruchoma.

W materiale testowym jedna drużyna nosi zielone koszulki, druga bardzo ciemne, granatowe. Zielone tło za oknami, nierówne oświetlenie, małe sylwetki i osoby na ławkach mogą utrudniać wykrywanie graczy.

Użytkownik udostępnił krótkie nagrania ekranu w formacie WebM. W kolejnej sesji trzeba sprawdzić dostępność załączników. Do oceny jakości na materiale źródłowym przyda się oryginalny MP4.

## 4. Faza pierwsza – rekonstrukcja meczu 3D

Celem jest odtworzenie przebiegu całego meczu w trójwymiarze, zsynchronizowane z wideo.

- Wczytywanie pełnego nagrania i wykrywanie zawodników.
- Rozpoznawanie drużyn po kolorach oraz zawodników po numerach koszulek.
- Zachowanie tożsamości i śledzenie pozycji każdego gracza przez cały mecz.
- Odtwarzanie sylwetek i rzeczywistych ruchów na modelach 3D, w tym wyskoków, odbić, zagrywek, ataków i bloków.
- Śledzenie piłki, rekonstrukcja jej trajektorii i rozpoznawanie kontaktów.
- Automatyczne rozpoznawanie punktów oraz setów i aktualizacja wyniku.
- Swobodne sterowanie kamerą, przewijanie i zmiana prędkości odtwarzania.

**Wymaganie użytkownika** obejmuje ruchy wynikające z nagrania. Same znaczniki, kulki lub przypadkowe animacje nie spełniają tego celu.

## 5. Faza druga – analiza sportowa

### Analiza indywidualna

Ocena ustawienia, poruszania się, reakcji, skuteczności, błędów technicznych i taktycznych oraz dobrych zagrań. Zakres obejmuje przyjęcie, zagrywkę, atak, blok, obronę i rozegranie.

### Analiza zespołowa

Ocena ustawienia i rotacji, współpracy zawodników, pokrycia boiska, luk w obronie oraz schematów ofensywnych i defensywnych.

### Interaktywna analiza zdarzeń

Każde wyróżnione zagranie powinno mieć opis, dokładny czas, wskazanie uczestników oraz odnośniki do tego samego momentu w nagraniu i rekonstrukcji 3D. Przy omawianiu błędu aplikacja powinna zwolnić odtwarzanie, zaznaczyć problem, wyświetlić komunikat i zasugerować właściwe zachowanie. Docelowo ma wspierać pracę trenera.

## 6. Obecny stan techniczny

Aplikacja działa w przeglądarce. Wykorzystuje JavaScript, HTML, CSS, Canvas, Three.js, TensorFlow.js, bibliotekę Human i estymację pozy MoveNet. Narzędzia deweloperskie obejmują Node.js, Vite i Playwright. Wersje zależności określa `package.json`.

| Plik lub katalog | Rola |
|---|---|
| `src/main.js` | Logika aplikacji i obsługa interfejsu |
| `src/analysis.js` | Analiza nagrania i przypisywanie zawodników |
| `src/vision.js` | Wykrywanie sylwetek i estymacja pozy |
| `src/track.js` | Śledzenie i rozróżnianie zawodników |
| `src/index.html` | Struktura interfejsu |
| `src/style.css` | Style |
| `analysis.test.js` | Testy automatyczne |
| `tests/smoke.cjs` | Test działania aplikacji w przeglądarce |
| `docs/` | Wygenerowana wersja dla GitHub Pages |
| `README.md` | Dokumentacja |

## 7. Zaimplementowane funkcje

Zaznaczenie oznacza, że funkcja ma implementację. Jej dokładność i stabilność mogą nadal wymagać pracy.

### Interfejs

- [x] Ciemny, responsywny interfejs i mecz demonstracyjny.
- [x] Przełączanie między nagraniem a modelem 3D.
- [x] Oś czasu, sterowanie odtwarzaniem i prędkością.
- [x] Sterowanie kamerą 3D i wyświetlanie tablicy wyników.

### Obsługa nagrania

- [x] Lokalne wczytywanie plików i odtwarzanie godzinnego nagrania użytkownika.
- [x] Obsługa dwóch obrazów panoramy.
- [x] Konfiguracja nazw i kolorów drużyn.
- [x] Kalibracja boiska z powiększeniem i precyzyjnym zaznaczaniem punktów.
- [x] Ręczne wykluczanie obszarów trybun.
- [x] Eksport i import wyników analizy w JSON.

### Analiza obrazu

- [x] Szybki podgląd oparty na kolorach.
- [x] Analiza pojedynczej klatki AI i mechanizm analizy nagrania.
- [x] Wykrywanie sylwetek, podstawowa estymacja pozy i śledzenie.
- [x] Przeliczanie pozycji na współrzędne boiska.
- [x] Ograniczanie duplikatów przy siatce i limit sześciu graczy na połowę.
- [x] Uwzględnienie jednego zagrywającego do 2 m za linią końcową.
- [x] Ręczne przypisywanie drużyn do połówek i konfiguracja zmian stron w czasie.
- [x] Kolorowe ramki wykryć na wideo oraz licznik zawodników.

### Wizualizacja 3D

- [x] Boisko z siatką i liniami.
- [x] Modele humanoidalne, kolory strojów i etykiety zawodników.
- [x] Podstawowe odwzorowanie pozy na podstawie detekcji AI.

## 8. Ostatnie poprawki i wyniki testów

Na zrzucie z 08:42 aplikacja pokazywała sześciu zawodników w jednym kolorze. Potencjalne przyczyny obejmowały ciemne koszulki, zielone tło, widzów i nakładanie się widoków przy siatce. Nie ustalono jednej przyczyny na podstawie samych zrzutów.

### Zmiany w wersji 4ab66bd

1. Przypisywanie drużyny według połowy boiska i kolorów grupy, z wykorzystaniem poprzedniej klatki w razie wątpliwości.
2. Możliwość wskazania drużyny na górnym obrazie. Druga trafia automatycznie na dolny.
3. Pobieranie próbek koloru koszulki z tułowia na podstawie położenia barków i bioder.
4. Dodatkowe wykrywanie na powiększonych fragmentach o zmienionej jasności, gdy brakuje graczy. Wydłuża to obliczenia.
5. Ograniczanie wielokrotnych wykryć tej samej sylwetki.
6. Rozjaśnianie kolorów w wizualizacji z zachowaniem próbek źródłowych do analizy.
7. Ramki na oryginalnym wideo oraz liczniki wykryć ogółem, na drużynę i dla odczytów pozy.

### Wyniki na krótkiej próbce panoramicznej

| Czas próbki | Przed zmianami | Po zmianach |
|---|---:|---:|
| 0,35 s | 6/12 | 8/12 |
| 3 s | 7/12 | 11/12 |
| 7 s | 7/12 | 11/12 |

W klatce z 3 s podział wyniósł 6 i 5 graczy. Uzyskano 10 odczytów pozy. Liczby opisują wykrycia. Poprawność każdej identyfikacji wymaga ręcznej weryfikacji. Test nie obejmował klatki z 08:42 ani całego meczu.

W poprzedniej sesji przeszło 15 testów automatycznych oraz test przeglądarkowy wygenerowanej aplikacji. Zmiany wysłano na `main`. Użytkownik potwierdził znaczną poprawę.

### Jak odtworzyć kontrolę wykryć

1. Przed zmianą stron lub wykluczonych stref wyeksportuj dotychczasowe wyniki. Zmiany tych ustawień zerują analizę. Import wymaga zgodnych ustawień.
2. Dla pokazanego ustawienia wybierz **Ustawienia → Górny obraz panoramy → Goście**. W górnym obrazie grają granatowi, w dolnym zieloni.
3. Wybierz **Od początku meczu** lub właściwy czas zmiany stron, następnie **Dodaj ustawienie → Zapisz**. Powtórz przy kolejnej zmianie stron.
4. W opcji **Wyklucz trybuny** zaznacz dwa przeciwległe rogi obszaru z widzami. Pozostaw odsłonięte boisko, siatkę i strefę zagrywki.
5. Zatrzymaj film, wybierz **Sprawdź klatkę AI**, a następnie **Wideo** bez przewijania. Porównaj ramki z sylwetkami i licznikami. Zmiana czasu usuwa ramki.

## 9. Obecne ograniczenia

| Funkcja | Stan |
|---|---|
| Wczytywanie, odtwarzanie i kalibracja | Działają |
| Rozróżnianie drużyn | Znaczna poprawa, dostępna ręczna korekta stron |
| Wykrywanie wszystkich 12 zawodników | Niepełne w części klatek |
| Śledzenie i utrzymanie tożsamości | Wymaga dalszego rozwoju |
| Odczyt numerów koszulek | Brak wiarygodnego rozwiązania |
| Dokładne ruchy 3D | Częściowe odwzorowanie |
| Śledzenie piłki, punktacja i klasyfikacja akcji | Do realizacji |
| Analiza sportowa | Druga faza |
| Pełna analiza godzinnego meczu | Wymaga walidacji |

**Numery nad modelami są orientacyjnymi identyfikatorami.** Nie należy traktować ich jako potwierdzonego odczytu koszulek. Widoczna tablica wyników nie potwierdza automatycznego naliczania punktów. Odtworzenie godzinnego filmu nie potwierdza zakończenia pełnej analizy AI.

Przy zasłonięciu zawodników pojedyncza panorama nie pozwala jednoznacznie odtworzyć wszystkich ruchów w przestrzeni. Filtry granic boiska mogą też pomijać obrony poza liniami.

## 10. Rekomendowana kolejność dalszych prac

### Etap 1 – stabilizacja wykrywania

- [ ] Wykorzystać sąsiednie klatki, aby uzupełniać krótkie przerwy w wykryciach.
- [ ] Poprawić obsługę zasłonięć i eliminowanie duplikatów przy siatce.
- [ ] Odróżniać nieruchome tło i obserwatorów od graczy.
- [ ] Pokazywać pewność wykrycia i umożliwić ręczną korektę.

### Etap 2 – trwała identyfikacja

- [ ] Ocenić śledzenie wielu obiektów, np. ByteTrack, i ponowną identyfikację po zasłonięciu.
- [ ] Łączyć cechy wyglądu z odczytami numerów koszulek z wielu klatek.
- [ ] Uwzględnić libero, zmiany zawodników i ręczne wprowadzanie składów.

### Etap 3 – rekonstrukcja 3D

- [ ] Udoskonalić estymację szkieletu i przestrzennej pozy ciała.
- [ ] Powiązać ruch kończyn i kierunek ustawienia ciała ze szkieletem animacyjnym modelu.
- [ ] Wygładzać ruch między klatkami oraz odwzorować wyskoki i lądowania.

### Etap 4 – śledzenie piłki

- [ ] Wykrywać piłkę, odtwarzać trajektorię i interpolować krótkie przerwy w widoczności.
- [ ] Rozpoznawać kontakt z graczem, podłożem i siatką.

### Etap 5 – rozpoznawanie przebiegu meczu

- [ ] Rozpoznawać początek i koniec wymiany, zagrywkę, przyjęcie, rozegranie, atak, blok i obronę.
- [ ] Automatycznie ustalać punkty, sety i rotacje.

### Etap 6 – wydajność i odporność na przerwy

- [ ] Ocenić Web Workers i WebGPU z trybem zastępczym dla nieobsługiwanych urządzeń.
- [ ] Przetwarzać nagranie fragmentami i kontrolować zużycie pamięci.
- [ ] Zapisywać częściowe wyniki, umożliwić wznowienie obliczeń oraz pokazywać postęp i przewidywany czas zakończenia.
- [ ] Przeprowadzić test całego godzinnego nagrania MP4 na sprzęcie użytkownika.

### Etap 7 – analiza sportowa

- [ ] Po potwierdzeniu wiarygodności danych wdrożyć funkcje opisane w sekcji 5.

## 11. Praca z repozytorium

Po pobraniu projektu zainstaluj zależności, uruchom testy i wygeneruj wersję dla GitHub Pages.

```bash
npm install
node --test
npm run pages
```

Dodatkowy test przeglądarkowy znajduje się w `tests/smoke.cjs`. Przed publikacją sprawdź różnice w plikach źródłowych, wygenerowanym katalogu `docs/` oraz głównym `index.html`.

W poprzedniej sesji zatwierdzone zmiany wysłano poleceniem

```bash
git push origin HEAD:main
```

## 12. Instrukcja dla kolejnej sesji

1. Sprawdź bieżący stan repozytorium, ostatni commit i dokumentację.
2. Prześledź przepływ danych od detekcji przez śledzenie do wizualizacji 3D.
3. Zachowaj istniejący interfejs i działające funkcje. Oddziel dane demonstracyjne od wyników analizy.
4. Wybieraj rozwiązania bezkosztowe dla użytkownika, działające lokalnie.
5. Weryfikuj wyniki na rzeczywistych nagraniach. Oddziel liczbę wykryć od poprawności identyfikacji.
6. Opisuj ograniczenia i zaznaczaj, które wyniki są szacunkowe.

**Punkt startowy** to sprawdzenie na kolejnych klatkach jednej wymiany, kiedy zawodnik znika, pojawia się podwójnie lub zmienia identyfikator. Następnie warto porównać wyniki przed poprawką i po niej na tych samych fragmentach.
