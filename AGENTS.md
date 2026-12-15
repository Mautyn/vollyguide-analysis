# Praca nad VollyGuide

## Na początku sesji

1. Przeczytaj [aktualny kontekst](PROJECT_CONTEXT.md) i ostatnie wpisy w [dzienniku](SESSION_LOG.md).
2. Sprawdź gałąź, lokalne zmiany i ostatnie commity. Zachowaj niezwiązane zmiany użytkownika. Jeśli opis odbiega od kodu, sprawdź przyczynę.
3. Komunikuj się po polsku. Dobieraj rozwiązania techniczne samodzielnie. Uzgadniaj z użytkownikiem istotne niejasności dotyczące celu, prywatności lub działania aplikacji.

## Podczas pracy

- Zachowaj istniejący interfejs i działające funkcje. Oddziel dane demonstracyjne od wyników analizy. Przed zmianą śledzenia prześledź przepływ danych od detekcji do modelu 3D.
- Zachowaj lokalne przetwarzanie nagrań, bezpłatny dostęp i brak logowania. Nie dodawaj prywatnych nagrań, wyników z danymi użytkownika ani sekretów do repozytorium.
- Rozwijaj gałąź `desktop` dla Windows 11 x64 i RTX 5050 Laptop. Archiwum `archive/web-2026-12-15` pozostaw bez zmian. Nie publikuj kompilacji desktopowej przez GitHub Pages.
- Interfejs jest w `src/`, host w `src-tauri/`, silnik Pythona w `engine/`. Testuj według README. Sprawdź wynik kompilacji Windows w Actions. Odróżniaj wykrycie CUDA od udanego uruchomienia modelu na GPU. Oznaczaj testy z symulowanym sprzętem.
- Przy zmianach śledzenia osobno oceniaj liczbę wykryć, przypisanie drużyn i ciągłość tożsamości. Opisz rodzaj materiału i długość sprawdzonego odcinka.

## Na koniec sesji

- **Aktualizuj PROJECT_CONTEXT.md w miejscu**, gdy zmieniają się ustalenia, funkcje, ograniczenia, wyniki weryfikacji lub priorytety. Zastępuj nieaktualne informacje. Zachowaj nadal obowiązujące wymagania.
- Po wykonaniu prac dopisz na końcu SESSION_LOG.md datę, decyzje i zmiany, wykonane testy z wynikami, ograniczenia oraz następny krok. Zachowaj wcześniejsze wpisy. Rozróżniaj obserwacje użytkownika, własne pomiary i plany.
- Sprawdź spójność obu dokumentów z kodem i przejrzyj różnice przed zakończeniem. AGENTS.md zmieniaj przy zmianie zasad współpracy.
