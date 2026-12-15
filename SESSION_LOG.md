# VollyGuide — dziennik sesji

Wpisy w kolejności chronologicznej. Obowiązujące ustalenia i priorytety zawiera [kontekst projektu](PROJECT_CONTEXT.md).

## 2026-12-14 — stan po zmianach detekcji

Wpis odtworzony z widocznego fragmentu podsumowania użytkownika i historii Git.

- `3b7c7ce` i `a68ab7b` — lokalna analiza CenterNet, wznawianie z JSON i obsługa obu katalogów publikacji GitHub Pages.
- `08b2aeb` — dokładniejsza kalibracja i wizualizacja ruchu zawodników na podstawie MoveNet.
- `a4de5f0` — ograniczenie duplikatów w panoramie, filtrowanie widowni i kontrola pojedynczej klatki AI.
- `4ab66bd` — przypisanie drużyn do połówek i ponawianie detekcji brakujących osób.
- Użytkownik potwierdził znaczną poprawę. Do sprawdzenia pozostały ciągłość śledzenia 12 osób i analiza godzinnego meczu.

## 2026-12-15 — dokumentacja między sesjami

- Dodano [zasady pracy](AGENTS.md), aktualizowany opis projektu i ten dziennik. Źródłami były zrzut podsumowania, README i historia Git do `4ab66bd`. Pełna treść załącznika była niedostępna.
- Po instalacji zależności przez `npm ci` wszystkie 15 testów `node --test` przeszło pomyślnie. Bez zmian w kodzie aplikacji. Nie przeprowadzono testu na nagraniu meczu.
- Następny krok to porównanie wykryć i tożsamości zawodników na kolejnych próbkach rzeczywistej akcji.

## 2026-12-15 — uzupełnienie na podstawie pełnego podsumowania

- Pobrano z gałęzi `main` [pełne podsumowanie](VollyGuide-podsumowanie.md) z commitu `6f2b7ef`. Zachowano oryginał i dodano odnośniki w README.
- Uzupełniono kontekst o wyniki poprzedniej sesji, ustawienie drużyn i cele obu faz. Doprecyzowano zasady pracy z danymi demonstracyjnymi.
- Sprawdzono lokalne odnośniki dokumentacji i format zmian. Pomiary wykryć pochodzą z poprzedniej sesji. Kolejny krok to porównanie śledzenia na tych samych klatkach jednej wymiany.
