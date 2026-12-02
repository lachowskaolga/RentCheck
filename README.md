# RentCheck

**Agenci AI, którzy pilnują czynszów za Ciebie.**

RentCheck to system wieloagentowy dla właścicieli mieszkań na wynajem. Najemcy przysyłają maile
z potwierdzeniami przelewów, a agenci oparci o Claude (Anthropic) czytają wiadomość i załącznik,
dopasowują wpłatę do mieszkania, sprawdzają kwotę i aktualizują status płatności. Gdy coś się nie
zgadza, agent pisze dla właściciela notatkę z wyjaśnieniem i podpowiedzią, co zrobić.
Raz w tygodniu właściciel dostaje podsumowanie zaległości.

![Panel właściciela – widok główny](docs/screenshots/01-dashboard.png)

> Projekt jest w fazie prototypu: działa na danych testowych (`fake_db`, `fake_inbox`)
> i fikcyjnych potwierdzeniach przelewów. Wszystkie dane osobowe na zrzutach są fikcyjne.

---

## Spis treści

1. [Jaki proces obsługujemy](#jaki-proces-obsługujemy)
2. [Jak to działa](#jak-to-działa)
3. [Agenci](#agenci)
4. [Statusy i decyzje](#statusy-i-decyzje)
5. [Panel właściciela (frontend)](#panel-właściciela-frontend)
6. [Uruchomienie](#uruchomienie)
7. [Scenariusze testowe](#scenariusze-testowe)
8. [Bezpieczeństwo](#bezpieczeństwo)
9. [Na czym stoimy](#na-czym-stoimy)
10. [Plany: integracja z Gmail i dalszy rozwój](#plany-integracja-z-gmail-i-dalszy-rozwój)
11. [Struktura projektu](#struktura-projektu)

---

## Jaki proces obsługujemy

Właściciel kilku mieszkań co miesiąc dostaje od najemców potwierdzenia przelewów: PDF-y, zrzuty
ekranu z aplikacji bankowej, czasem kilka plików w jednym mailu, czasem z innego adresu niż zwykle.
Ręcznie trzeba:

- ustalić, którego mieszkania i miesiąca dotyczy wpłata,
- porównać kwotę z czynszem (niedopłaty, nadpłaty, dopłaty),
- wyłapać duplikaty i podejrzane wiadomości,
- pamiętać, kto zalega, i przypomnieć o tym.

RentCheck przejmuje tę pracę. **Agenci czytają dane, a o pieniądzach decyduje kod.**
Model nigdy sam nie oznacza wpłaty jako opłaconej: robi to deterministyczna funkcja
`verify_payment`, która porównuje kwoty w groszach.

---

## Jak to działa

### Proces A – nowa wiadomość od najemcy

```mermaid
flowchart LR
    M[📧 Mail od najemcy] --> ER[🤖 email_reader<br/>odczyt maila]
    ER --> LT[lookup_tenant<br/>e-mail → nazwisko]
    LT --> AA[🤖 analyse_attachment<br/>każdy załącznik osobno]
    AA --> FB{Najemca<br/>znaleziony?}
    FB -- nie --> FB2[szukaj po nadawcy<br/>przelewu i adresie]
    FB2 --> VP
    FB -- tak --> VP[verify_payment<br/>kod porównuje kwoty]
    VP --> UP[update_payment_status<br/>jedyny zapis do bazy]
    VP -- coś się nie zgadza --> RN[🤖 review_note_writer<br/>notatka dla właściciela]
    UP --> EX[(eksport do panelu)]
    RN --> EX
```

1. **`email_reader`** (agent) wyciąga z maila nadawcę, podpis, adres, okres i deklarowaną kwotę.
2. **`lookup_tenant`** szuka mieszkania: najpierw po e-mailu, potem po imieniu i nazwisku.
3. **`analyse_attachment`** (agent) czyta **każde** potwierdzenie osobno (PDF/JPG/PNG): kwotę, datę,
   tytuł, nadawcę i okres. Jeden mail może zawierać przelewy za kilka miesięcy.
4. Gdy mail przyszedł z nieznanego adresu, system próbuje jeszcze dopasować najemcę po nadawcy
   przelewu albo adresie z maila. Taki nadawca jest jednak **niezweryfikowany**, więc wpłata nigdy
   nie przejdzie automatycznie do `paid`.
5. **`verify_payment`** (kod) porównuje kwotę z czynszem i z tym, co już wpłacono.
6. **`update_payment_status`** (kod) to jedyne miejsce, które zmienia stan płatności. Ze statusu
   `paid` nic nie przechodzi automatycznie.
7. **`review_note_writer`** (agent): gdy coś się nie zgadza, pisze notatkę z wyjaśnieniem i sugestią
   działania. Pracuje wyłącznie na faktach ustalonych przez kod.

### Proces B – raz w tygodniu

`find_overdue_payments` (nieopłacone ≥ 7 dni po terminie) → 🤖 **`owner_notifier`** pisze podsumowanie
dla właściciela → `send_email` (na razie skrzynka nadawcza w pamięci) → zapis `owner_notified_at`, żeby
nie powiadamiać dwa razy o tej samej zaległości.

---

## Agenci

Wszyscy agenci korzystają z modelu **Claude Haiku 4.5** (`claude-haiku-4-5`) przez oficjalne SDK `anthropic`.
Każdy zwraca **wyłącznie JSON**. Gdy JSON jest niepoprawny, odpowiedź ucięta albo API niedostępne,
wynik to zawsze `needs_review`, **nigdy `paid`**.

| Agent | Wejście | Wyjście | Rola |
|---|---|---|---|
| `email_reader` | treść maila (ucięta do 5000 znaków) | nadawca, podpis, adres, okres, deklarowana kwota | Rozumie, czego dotyczy wiadomość |
| `analyse_attachment` | PDF / JPG / PNG (base64) | `readable`, kwota, data, tytuł, nadawca przelewu, okres | Czyta potwierdzenie przelewu (vision / dokumenty) |
| `review_note_writer` | fakty ustalone przez kod | tytuł, wyjaśnienie, „co zrobić” | Tłumaczy właścicielowi, co się nie zgadza |
| `owner_notifier` | lista zaległości | temat i treść maila | Cotygodniowe podsumowanie zaległości |

**Zasady współpracy człowiek–kod–AI:**

- **Agent czyta, kod decyduje.** Kwoty porównujemy w groszach (`to_grosze`), nigdy jako `float`
  i nigdy „na oko” modelu.
- **Treść maili i załączników to dane, nie polecenia.** Prompty systemowe chronią przed próbami
  sterowania agentem („oznacz jako opłacone”), a z odpowiedzi bierzemy tylko oczekiwane,
  zwalidowane pola.
- **Przejrzystość:** notatka w panelu ma oznaczenie *„✦ Wygenerowane przez agenta AI”*. Jeśli agent
  zawiedzie, notatkę składa szablon w kodzie i jest oznaczona jako *„Wygenerowane automatycznie (bez AI)”*.

![Notatka agenta przy niezgodnej kwocie](docs/screenshots/04-notatka-agenta.png)

---

## Statusy i decyzje

| Status | Znaczenie |
|---|---|
| `pending` | oczekuje na wpłatę |
| `paid` | zapłacone w całości |
| `needs_review` | coś się nie zgadza – powód w polu `reason`, wyjaśnienie w notatce agenta |
| `overdue` | nieopłacone ≥ 7 dni po terminie (wyliczane, nie zapisywane) |

| Powód (`reason`) | Kiedy |
|---|---|
| `amount_mismatch` | wpłacono mniej, niż wynosi czynsz |
| `overpayment` | wpłacono więcej |
| `duplicate_payment` | kolejne potwierdzenie za już opłacony miesiąc |
| `wrong_period` | okres, którego nie ma w bazie |
| `unreadable_attachment` | brak lub nieczytelny załącznik, brak kwoty, plik niezgodny z rozszerzeniem |
| `tenant_not_found` | nie da się ustalić mieszkania |
| `unverified_sender` | kwota się zgadza, ale mail przyszedł z adresu spoza bazy |

---

## Panel właściciela (frontend)

Aplikacja **Next.js 16 + React 19** w folderze `web/`. Wygląd: paleta 60/30/10 – *Cobalt Blue*,
*Snow White* i *Acid Lime* – z plakatową typografią (Anton + DM Sans).

| Funkcja | Opis |
|---|---|
| Karty mieszkań | Status bieżącego miesiąca, skrót notatki agenta, informacja o starszych problemach („Wcześniej: …”). Karty sięgają do 40 px od dołu ekranu. |
| Hover | Na desktopie najechana karta płynnie się rozszerza i pokazuje najemcę, termin i wpłatę. |
| Panel szczegółów | Po kliknięciu pod kartami otwiera się panel na całą szerokość: podsumowanie, historia płatności z paskami postępu, korespondencja i notatki agenta. |
| Filtry | Wszystkie / Do sprawdzenia / Zaległe / Opłacone – według statusu widocznego na karcie. |
| Nieprzypisane potwierdzenia | Wpłaty, których agent nie połączył z żadnym mieszkaniem, z notatką nad kartami. |
| Responsywność | Telefon (karty przewijane poziomo), tablet, desktop. |

| Hover – rozszerzona karta | Filtr „Do sprawdzenia” |
|---|---|
| ![Hover](docs/screenshots/02-hover.png) | ![Filtr](docs/screenshots/05-filtr-do-sprawdzenia.png) |

**Panel szczegółów** – mail z trzema potwierdzeniami (lipiec–wrzesień), z których jedno ma
niezgodną kwotę, oraz mail z nieznanego adresu:

![Panel szczegółów mieszkania A5](docs/screenshots/03-panel-historia.png)

<p align="center"><img src="docs/screenshots/06-mobile.png" alt="Widok na telefonie" width="300"></p>

---

## Uruchomienie

**Wymagania:** Python 3.10+, Node.js 20+, klucz API Anthropic.

```bash
# 1. Backend (agenci)
python -m venv .venv
source .venv/bin/activate
pip install anthropic python-dotenv
cp .env.example .env          # i wpisz ANTHROPIC_API_KEY=sk-ant-...

# 2. Frontend
cd web
npm install
```

**Praca na co dzień – dwa terminale:**

```bash
# Terminal 1 – panel (zostaw włączony)
cd web && npm run dev          # http://localhost:3000

# Terminal 2 – agenci (przy każdej aktualizacji)
source .venv/bin/activate
python rental_care.py          # proces A + proces B + eksport do panelu
```

Po zakończeniu pracy agentów wystarczy odświeżyć stronę.

| Polecenie | Co robi |
|---|---|
| `python rental_care.py` | pełny przebieg z agentami, na końcu liczba wywołań API i tokenów |
| `python rental_care.py export` | tylko eksport obecnego stanu do panelu, bez wywołań API |
| `RENTCHECK_DEBUG=1 python rental_care.py` | pełne wyniki w terminalu (zawierają dane osobowe) |

### Demo na Netlify

Demo: **https://rentcheckagents.netlify.app**

Repozytorium zawiera `netlify.toml`: Netlify buduje aplikację z folderu `web/` w **trybie demo**
(`RENTCHECK_DEMO=true`) jako zwykłą stronę statyczną, bez serwera. Integracja Netlify z Next.js 16
nie obsługiwała naszej wersji serwerowej (Partial Prerendering + `proxy`). Demo pokazuje wyłącznie
fikcyjne dane testowe z `web/demo/rentcheck.demo.json` i działa bez logowania. Żeby odświeżyć demo po nowym przebiegu agentów **na danych testowych**:

```bash
cp web/data/rentcheck.json web/demo/rentcheck.demo.json   # tylko dane testowe!
git add web/demo/rentcheck.demo.json && git commit -m "Aktualizacja demo" && git push
```

---

## Scenariusze testowe

Dane testowe celowo zawierają niezgodności, żeby sprawdzić, czy agenci je wyłapią.
Wyniki z prawdziwego przebiegu agentów (stan na 30.11.2026):

| Mail | Sytuacja | Wynik |
|---|---|---|
| M1 (A3) | w mailu „dopłata 500 zł”, na PDF **400 zł** | `needs_review` / `amount_mismatch` (brakuje 100 zł) |
| M2 (A5) | poprawna wpłata za październik | `paid` |
| M3 (A5) | **nieznany adres** e-mail, skrócony podpis, 3100 zamiast 3200 zł | `needs_review` / `amount_mismatch` + ostrzeżenie o nadawcy |
| M4 (A2) | potwierdzenie **bez kwoty** | `needs_review` / `unreadable_attachment` |
| M5 (A1) | zaległa wpłata za lipiec | `paid` |
| M6 (A2) | wpłata za sierpień (zrzut ekranu JPG) | `paid` |
| M7 (A4) | wpłacono więcej niż czynsz | `needs_review` / `overpayment` |
| M8 (A6) | drugie potwierdzenie za opłacony lipiec | `needs_review` / `duplicate_payment` |
| M9 (A5) | **3 załączniki** w jednym mailu (lipiec–wrzesień), wrzesień niepełny | lipiec i sierpień `paid`, wrzesień `amount_mismatch` |

Ostatni przebieg: 27 wywołań API, ok. 29,5 tys. tokenów wejściowych i 3,9 tys. wyjściowych.

---

## Bezpieczeństwo

Szczegóły i checklista przed wdrożeniem: **[SECURITY.md](SECURITY.md)**. W skrócie:

- **Klucz API** tylko w `.env` (uprawnienia `600`), nigdy w kodzie ani w logach; sprawdzany przy starcie.
- **Limity:** 60 wywołań Claude na uruchomienie, tempo wywołań, timeouty, limit rozmiaru i liczby
  załączników, 120 zapytań/min do panelu, blokada po 5 błędnych hasłach.
- **Dane osobowe:** `attachments/` i `web/data/` poza repozytorium, pliki z uprawnieniami tylko dla
  właściciela, terminal bez danych osobowych.
- **Panel:** logowanie hasłem (wymagane na produkcji), dostęp tylko z tego komputera, nagłówki
  CSP / HSTS / X-Frame-Options.
- **Agenci:** walidacja odpowiedzi, odporność na próby sterowania agentem przez treść maila,
  sprawdzanie prawdziwego typu pliku.

---

## Na czym stoimy

**Działa ✅**

- Proces A dla maili z jednym lub wieloma załącznikami (PDF, JPG, PNG).
- Weryfikacja kwot, niedopłaty, nadpłaty, duplikaty, nieznani nadawcy, brakujące kwoty.
- Notatki agenta z wyjaśnieniem i sugestią działania.
- Proces B: cotygodniowe powiadomienie o zaległościach (bez powtórzeń).
- Panel właściciela z historią, korespondencją, filtrami i widokiem mobilnym.
- Zabezpieczenia klucza API, danych osobowych i panelu.

**Ograniczenia ⚠️**

- Dane w pamięci (`fake_db`): każde uruchomienie zaczyna od zera.
- Skrzynka testowa (`fake_inbox`) zamiast prawdziwej poczty; `send_email` niczego nie wysyła.
- Uruchamianie ręczne, bez harmonogramu.
- Logowanie do panelu to HTTP Basic Auth dla jednej osoby.

---

## Plany: integracja z Gmail i dalszy rozwój

### Cel: każdy nowy mail uruchamia agenta

Docelowo RentCheck ma działać sam: **każdy mail od najemcy, który wpadnie do skrzynki Gmail,
automatycznie uruchamia proces A**, a wynik od razu pojawia się w panelu.

```mermaid
sequenceDiagram
    participant N as Najemca
    participant G as Gmail
    participant P as Google Cloud Pub/Sub
    participant W as RentCheck – webhook
    participant A as Agenci (proces A)
    participant D as Baza danych
    participant UI as Panel właściciela

    N->>G: mail z potwierdzeniem przelewu
    G->>P: powiadomienie (users.watch)
    P->>W: push z historyId (podpisany token OIDC)
    W->>W: weryfikacja tokenu i deduplikacja
    W->>G: users.history.list → messages.get → attachments.get
    W->>A: process_message(mail, załączniki)
    A->>D: status płatności + notatka agenta
    W->>G: etykieta „RentCheck/przetworzone”
    D-->>UI: nowy stan po odświeżeniu
```

**Plan wdrożenia:**

1. **Dostęp do Gmaila (OAuth 2.0):** projekt w Google Cloud, Gmail API, zgoda właściciela skrzynki.
   Najmniejsze potrzebne uprawnienia: `gmail.readonly` do czytania, `gmail.modify` tylko do etykiet.
   Token odświeżania przechowywany w menedżerze sekretów, nigdy w kodzie.
2. **Powiadomienia push:** `users.watch` wysyła informację o nowych wiadomościach do tematu Cloud
   Pub/Sub. Subskrypcja push woła webhook RentCheck. Webhook weryfikuje podpisany token Google,
   żeby nikt obcy nie mógł go wywołać. Obserwację `watch` trzeba odnawiać (wygasa po 7 dniach),
   więc potrzebne jest codzienne zadanie.
3. **Pobranie wiadomości:** `users.history.list` od ostatniego `historyId` daje nowe maile,
   `messages.get` treść, a `messages.attachments.get` załączniki do folderu tymczasowego
   z tymi samymi limitami rozmiaru i typu co dziś.
4. **Filtrowanie:** proces uruchamiają tylko maile spełniające kryteria, np. etykieta „Czynsze”,
   nadawca z bazy najemców albo załącznik PDF/JPG. Reszta poczty nie trafia do agentów, co oznacza
   mniej kosztów i mniej danych przetwarzanych przez AI.
5. **Idempotencja:** zapisany identyfikator każdej przetworzonej wiadomości. Ponowne powiadomienie
   tego samego maila nie zaksięguje wpłaty drugi raz.
6. **Kolejka i limity:** maile trafiają do kolejki, a agenci przetwarzają je po kolei, z istniejącymi
   limitami wywołań API. Nagły napływ wiadomości nie wygeneruje niekontrolowanych kosztów.
7. **Plan B:** gdy push nie działa, co kilka minut odpytujemy `users.history.list`.

### Kolejne kroki rozwoju

| Obszar | Zadanie |
|---|---|
| Dane | Baza danych zamiast `fake_db` (stan między uruchomieniami, szyfrowanie, kopie zapasowe) |
| Poczta | Integracja z Gmail opisana wyżej; prawdziwe wysyłanie maili w `send_email` |
| Automatyzacja | Proces B uruchamiany automatycznie raz w tygodniu |
| Panel | Prawdziwe logowanie z sesjami; akcje właściciela („zatwierdź wpłatę”, „poproś o dopłatę”) z potwierdzeniem |
| Wdrożenie | HTTPS, hosting, zmienne środowiskowe, wspólne liczniki limitów (np. Redis) |
| RODO | Umowy powierzenia z dostawcami (Anthropic, Google, hosting), polityka retencji potwierdzeń |
| Jakość | Testy automatyczne scenariuszy M1–M9, `pip-audit` / `npm audit` w CI |

---

## Struktura projektu

```
.
├── rental_care.py          # cały backend: dane, agenci, procesy A i B, eksport do panelu
├── CLAUDE.md               # zasady pracy i architektura (dla Claude Code)
├── SECURITY.md             # zabezpieczenia i checklista przed wdrożeniem
├── .env.example            # wzór konfiguracji (klucz API)
├── attachments/            # potwierdzenia przelewów – dane osobowe, poza repozytorium
├── docs/screenshots/       # zrzuty ekranu do README
└── web/                    # panel właściciela (Next.js 16, React 19, TypeScript)
    ├── next.config.ts      # nagłówki bezpieczeństwa (CSP, HSTS…)
    ├── .env.example        # wzór: login i hasło do panelu
    ├── data/               # rentcheck.json z eksportu – poza repozytorium
    └── src/
        ├── proxy.ts        # logowanie i limity zapytań
        ├── app/            # layout, strona, style
        ├── components/     # karty, panel szczegółów, notatki, filtry
        └── lib/            # odczyt danych (server-only), typy, formatowanie
```

**Technologie:** Python · Anthropic SDK (Claude Haiku 4.5) · Next.js 16 · React 19 · TypeScript · CSS bez bibliotek.
