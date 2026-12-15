# recall

Nauka słówek w terminalu z powtórkami rozłożonymi w czasie. To następca Full Recall na macOS:
ta sama skala ocen 0–5, algorytm [FSRS](https://github.com/open-spaced-repetition/fsrs4anki/wiki/ABC-of-FSRS)
zamiast sieci neuronowej, a dane trzymane lokalnie w SQLite.

## Wymagania

- Node.js 24 lub nowszy.

## Instalacja

```sh
npm install     # instaluje zależności i od razu buduje aplikację
npm link        # polecenie `recall` dostępne w całym systemie
```

## Użycie

Wpisz `recall` i dalej korzystasz z interaktywnej aplikacji w terminalu, tak jak z Claude Code.
Nie trzeba znać żadnych poleceń:

```
 ╭────────────────────────────────────────────────────────────╮
 │ recall · Menu                         talia: portugalski   │
 ╰────────────────────────────────────────────────────────────╯

  ❯ 1 Powtórka           12 do powtórki
    2 Dodaj słowa
    3 Przeglądaj słowa   240 słów
    4 Statystyki
    5 Kalendarz powtórek śr. 16.12: 20
    6 Talie              bieżąca: portugalski
    7 Eksport i import
    q Wyjście

  ↑↓ wybór  Enter otwórz  1–7 skrót  q wyjście
```

Strzałki i Enter wybierają, cyfry są skrótami, a Esc wraca do menu. Przy pierwszym uruchomieniu aplikacja
poprosi o założenie talii, np. „portugalski”.

- **Powtórka:** widzisz słowo i możesz wpisać tłumaczenie, a program sprawdzi je bez względu na wielkość liter
  i akcenty. Kilka poprawnych tłumaczeń rozdziel `;`, `,` albo `/`, np. `hej, cześć (potocznie)`.
  Dopiski w nawiasach nie są częścią odpowiedzi. Enter odsłania odpowiedź, potem oceniasz się klawiszem 0–5. Enter na ekranie odpowiedzi to ocena 4 (Dobrze).
- **Dodaj słowa:** formularz słowo → wymowa → tłumaczenie → przykład. Wymowa i przykład są opcjonalne. Enter przechodzi dalej i zapisuje, formularz
  zostaje otwarty na następne słowo.
- **Przeglądaj słowa:** lista od najbliższej powtórki. Klawisz `x` usuwa słowo.
- **Statystyki:** liczba słów, zaległości, skuteczność z ostatnich 30 dni i plan powtórek na tydzień.
- **Kalendarz powtórek:** ile słów będzie do powtórki każdego dnia (z datami: wt. 15.12, śr. 16.12…),
  przewijany na rok do przodu, z podsumowaniem na 7 i 30 dni.
- **Talie:** przełączanie talii (np. osobna na każdy język) i zakładanie nowych.
- **Eksport i import:** kopia zapasowa wszystkich talii z historią w pliku JSON.

### Polecenia (opcjonalnie, np. do skryptów)

| Polecenie | Co robi |
|---|---|
| `recall review` / `recall add` | Otwiera aplikację od razu na powtórce / dodawaniu słów. |
| `recall add <słowo> <tłumaczenie> [-e przykład] [-p wymowa]` | Dodaje jedno słowo bez otwierania aplikacji. |
| `recall add -f slowa.tsv` | Dodaje wiele słów z pliku: `słowo<TAB>tłumaczenie<TAB>przykład<TAB>wymowa`, jedno w wierszu. Dwie ostatnie kolumny są opcjonalne. |
| `recall deck create <nazwa> [-a fsrs\|sm2]`, `deck list`, `deck use <nazwa>` | Zarządza taliami. |
| `recall list`, `recall stats` | Wypisuje słowa / statystyki. |
| `recall forecast [-n 30]` | Wypisuje, ile słów będzie do powtórki w kolejnych dniach (domyślnie 14). |
| `recall export plik.json`, `recall import plik.json` | Robi kopię zapasową i ją przywraca. |

Każde polecenie przyjmuje `--deck <nazwa>`, żeby działać na innej niż bieżąca talii.

## Powtórka i oceny

Zobaczysz słowo. Wpisz tłumaczenie albo naciśnij Enter, żeby odsłonić odpowiedź. Potem oceń się klawiszem 0–5 (sam Enter daje 4):

| Ocena | Znaczenie | Co się dzieje |
|---|---|---|
| 5 Idealnie | od razu, mogło być później | odstęp wyraźnie się wydłuża |
| 4 Dobrze | pamiętam, odstęp był w sam raz | odstęp rośnie normalnie |
| 3 Z trudem | pamiętam, ale z dużym wysiłkiem | odstęp rośnie mało |
| 2 Prawie | pomyliłem się, ale byłem blisko | słowo wraca za kilka minut |
| 1 Źle | nie pamiętam, ale brzmi znajomo | słowo wraca za kilka minut |
| 0 Pustka | nic nie pamiętam | słowo wraca za kilka minut |

Słowo, które wraca za kilka minut, pojawi się jeszcze w tej samej sesji. (W talii z algorytmem SM-2
zapomniane słowo wraca następnego dnia). Esc przerywa powtórkę.
Oceny zapisane do tej chwili zostają w bazie.

### Wymowa

Wymowę zapisuj tak, jak przeczytałby ją Polak: sylaby rozdzielone myślnikami, akcentowana sylaba
wielkimi literami, a samogłoski nosowe jako ą/ę, np. `o-bri-GA-du`, `NĄŁ` (não), `ON-tęj` (ontem).
Podczas powtórki wymowa pojawia się pod słowem w nawiasach kwadratowych.

## Algorytmy

Algorytm siedzi w osobnym module `src/scheduler/` za interfejsem `Scheduler`. Reszta aplikacji zna z niego
tylko datę następnej powtórki. Stan algorytmu jest zapisywany w bazie jako JSON.

- **FSRS** (domyślny), przez bibliotekę [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs). Modeluje
  krzywą zapominania i ustawia powtórkę na dzień, w którym szansa przypomnienia spada do 90%. FSRS ma cztery
  przyciski, więc skala jest przekładana tak: 0–2 → Again, 3 → Hard, 4 → Good, 5 → Easy.
  Odstępy rosną stopniowo, jak w Full Recall: pierwsza ocena daje najwyżej 2 dni (przy 4 najwyżej 1 dzień),
  a każdy kolejny odstęp może być najwyżej 3 razy dłuższy od poprzedniego. Pięć piątek z rzędu daje więc
  2, 6, 18, 54 i 162 dni (`src/scheduler/gradual-growth.ts`).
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
npm run build       # kompilacja do dist/
npm start           # zbuduj i uruchom
npm test            # testy (vitest + ink-testing-library)
npm run typecheck   # sprawdzenie typów (tsc)
```

Struktura:

```
src/
  cli.ts             punkt wejścia: bez polecenia otwiera aplikację, z poleceniem działa jak zwykłe CLI
  tui/               interaktywna aplikacja (Ink, czyli React w terminalu)
    App.tsx          ramka i przełączanie ekranów
    app-context.tsx  wspólny stan: baza, bieżąca talia, bieżący ekran
    screens/         ekrany: menu, powtórka, dodawanie, słowa, statystyki, talie, eksport/import
    components/      menu, pole tekstowe, podpowiedzi klawiszy, formularz nowej talii
  review-session.ts  logika sesji powtórki, niezależna od interfejsu
  review-queue.ts    kolejka sesji: zapomniane słowa wracają na koniec
  store.ts           SQLite (node:sqlite): talie, karty, historia ocen, ustawienia
  decks.ts           wybór bieżącej talii
  exchange.ts        eksport i import JSON
  word-list.ts       import listy słów z pliku TSV
  format.ts          polskie formy: „za 3 dni”, „5 słów”
  scheduler/         algorytmy: interfejs, skala ocen, FSRS, SM-2
test/                testy jednostkowe i testy ekranów
```
