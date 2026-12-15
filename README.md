# recall

Nauka słówek w terminalu z powtórkami rozłożonymi w czasie. To następca Full Recall na macOS:
ta sama skala ocen 0–5, algorytm [FSRS](https://github.com/open-spaced-repetition/fsrs4anki/wiki/ABC-of-FSRS)
zamiast sieci neuronowej, a dane trzymane lokalnie w SQLite.

## Wymagania

- Node.js 24 lub nowszy. Node uruchamia pliki TypeScript bezpośrednio, więc nie ma kroku budowania.

## Instalacja

```sh
npm install
npm link        # opcjonalnie: polecenie `recall` dostępne w całym systemie
```

Bez `npm link` zamiast `recall` wpisuj `node bin/recall.js` (albo `npm start --`).

## Szybki start

```sh
recall deck create portugalski          # pierwsza talia staje się bieżącą
recall add obrigado dziękuję -e "Muito obrigado!"
recall add                              # dodawanie słów po kolei, pusty wiersz kończy
recall                                  # powtórka (to samo co `recall review`)
recall stats
```

## Polecenia

| Polecenie | Co robi |
|---|---|
| `recall deck create <nazwa> [-a fsrs\|sm2]` | Zakłada talię, np. jedną na każdy język. Domyślny algorytm to FSRS. |
| `recall deck list` | Pokazuje talie. Bieżąca jest oznaczona `*`. |
| `recall deck use <nazwa>` | Ustawia bieżącą talię. |
| `recall add [słowo] [tłumaczenie] [-e przykład]` | Dodaje słowo. Bez argumentów pyta o nie po kolei. |
| `recall add -f slowa.tsv` | Dodaje wiele słów z pliku: `słowo<TAB>tłumaczenie<TAB>przykład`, jedno w wierszu. |
| `recall review [-n 20]` | Uruchamia powtórkę, opcjonalnie z limitem słów na sesję. |
| `recall list` | Pokazuje słowa w kolejności najbliższej powtórki. |
| `recall stats` | Pokazuje liczbę słów, zaległości, skuteczność z ostatnich 30 dni i plan na tydzień. |
| `recall export plik.json` | Zapisuje wszystkie talie z harmonogramem i historią ocen. |
| `recall import plik.json` | Wczytuje eksport. Słowa, które już są w talii, zostają pominięte. |

Każde polecenie przyjmuje `--deck <nazwa>`, żeby działać na innej niż bieżąca talii.

## Powtórka i oceny

Zobaczysz słowo. Wpisz tłumaczenie albo naciśnij Enter, żeby odsłonić odpowiedź. Potem oceń się klawiszem 0–5:

| Ocena | Znaczenie | Co się dzieje |
|---|---|---|
| 5 Idealnie | od razu, mogło być później | odstęp wyraźnie się wydłuża |
| 4 Dobrze | pamiętam, odstęp był w sam raz | odstęp rośnie normalnie |
| 3 Z trudem | pamiętam, ale z dużym wysiłkiem | odstęp rośnie mało |
| 2 Prawie | pomyliłem się, ale byłem blisko | słowo wraca za kilka minut |
| 1 Źle | nie pamiętam, ale brzmi znajomo | słowo wraca za kilka minut |
| 0 Pustka | nic nie pamiętam | słowo wraca za kilka minut |

Słowo, które wraca za kilka minut, pojawi się jeszcze w tej samej sesji. (W talii z algorytmem SM-2
zapomniane słowo wraca następnego dnia). Ctrl+C przerywa powtórkę.
Oceny zapisane do tej chwili zostają w bazie.

## Algorytmy

Algorytm siedzi w osobnym module `src/scheduler/` za interfejsem `Scheduler`. Reszta aplikacji zna z niego
tylko datę następnej powtórki. Stan algorytmu jest zapisywany w bazie jako JSON.

- **FSRS** (domyślny), przez bibliotekę [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs). Modeluje
  krzywą zapominania i ustawia powtórkę na dzień, w którym szansa przypomnienia spada do 90%. FSRS ma cztery
  przyciski, więc skala jest przekładana tak: 0–2 → Again, 3 → Hard, 4 → Good, 5 → Easy.
- **SM-2**: klasyczny algorytm SuperMemo z 1987 roku, który sam używa skali 0–5. Jest prosty i przewidywalny.

Talia ma jeden algorytm przypisany na stałe. Nowy algorytm dodajesz tak:

1. napisz implementację `Scheduler`;
2. dopisz ją w `createScheduler` (`src/scheduler/index.ts`);
3. dodaj ją do listy w `test/scheduler/contract.test.ts`. Te testy sprawdzają zachowanie wspólne dla wszystkich
   algorytmów: wyższa ocena nigdy nie daje krótszego odstępu, a zapomniane słowo wraca w ciągu doby.

## Dane

Baza leży domyślnie w `~/.recall/recall.db`. Inną ścieżkę wskażesz przez `--db <plik>` albo zmienną `RECALL_DB`.
Kopia zapasowa to `recall export backup.json` albo po prostu kopia pliku bazy.

## Rozwój

```sh
npm test            # testy (vitest)
npm run typecheck   # sprawdzenie typów (tsc)
```

Struktura:

```
src/
  cli.ts             polecenia (commander)
  review-session.ts  interaktywna powtórka (@clack/prompts)
  review-queue.ts    kolejka sesji: zapomniane słowa wracają na koniec
  store.ts           SQLite (node:sqlite): talie, karty, historia ocen, ustawienia
  exchange.ts        eksport i import JSON
  word-list.ts       import listy słów z pliku TSV
  format.ts          polskie formy: „za 3 dni”, „5 słów”
  scheduler/         algorytmy: interfejs, skala ocen, FSRS, SM-2
test/                testy jednostkowe
```
