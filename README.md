# RentCheck

**AI agents that keep track of rent payments for you.**

RentCheck is a multi-agent system for landlords. Tenants email their bank transfer confirmations,
and agents powered by Claude (Anthropic) read the message and its attachments, match the payment
to an apartment, check the amount and update the payment status. When something doesn't add up,
an agent writes the owner a note explaining the problem and suggesting what to do.
Once a week, the owner gets a summary of overdue payments.

![Owner dashboard – main view](docs/screenshots/01-dashboard.png)

> This project is a prototype: it runs on test data (`fake_db`, `fake_inbox`) and fictional
> transfer confirmations. All personal data in the screenshots is fictional.
> The dashboard is available in English and Polish (PL / EN switch in the top bar).

---

## Table of contents

1. [The process we handle](#the-process-we-handle)
2. [How it works](#how-it-works)
3. [Agents](#agents)
4. [Statuses and decisions](#statuses-and-decisions)
5. [Owner dashboard (frontend)](#owner-dashboard-frontend)
6. [Getting started](#getting-started)
7. [Test scenarios](#test-scenarios)
8. [Security](#security)
9. [Current state](#current-state)
10. [Roadmap: Gmail integration and next steps](#roadmap-gmail-integration-and-next-steps)
11. [Project structure](#project-structure)

---

## The process we handle

Every month, a landlord with several apartments receives transfer confirmations from tenants: PDFs,
screenshots from banking apps, sometimes several files in one email, sometimes sent from a different
address than usual. Done by hand, this means:

- working out which apartment and month a payment is for,
- comparing the amount with the rent (underpayments, overpayments, top-up payments),
- catching duplicates and suspicious messages,
- remembering who is behind on rent and following up.

RentCheck takes over this work. **Agents read the data; code makes the decisions about money.**
The model never marks a payment as paid on its own: that is done by the deterministic function
`verify_payment`, which compares amounts in grosze (1/100 of a Polish zloty).

---

## How it works

### Process A – new message from a tenant

```mermaid
flowchart LR
    M[📧 Email from tenant] --> ER[🤖 email_reader<br/>reads the email]
    ER --> LT[lookup_tenant<br/>email → name]
    LT --> AA[🤖 analyse_attachment<br/>each attachment separately]
    AA --> FB{Tenant<br/>found?}
    FB -- no --> FB2[search by transfer<br/>sender and address]
    FB2 --> VP
    FB -- yes --> VP[verify_payment<br/>code compares amounts]
    VP --> UP[update_payment_status<br/>the only database write]
    VP -- something doesn't match --> RN[🤖 review_note_writer<br/>note for the owner]
    UP --> EX[(export to dashboard)]
    RN --> EX
```

1. **`email_reader`** (agent) extracts the sender, signature, address, period and declared amount from the email.
2. **`lookup_tenant`** looks for the apartment: first by email address, then by full name.
3. **`analyse_attachment`** (agent) reads **each** confirmation separately (PDF/JPG/PNG): amount, date,
   title, sender and period. One email can contain transfers for several months.
4. If the email came from an unknown address, the system also tries to match the tenant by the transfer
   sender or the address given in the email. Such a sender remains **unverified**, so the payment never
   moves to `paid` automatically.
5. **`verify_payment`** (code) compares the amount with the rent and with what has already been paid.
6. **`update_payment_status`** (code) is the only place that changes payment state. Nothing moves
   out of the `paid` status automatically.
7. **`review_note_writer`** (agent) writes a note with an explanation and a suggested action when
   something doesn't match. It works only with facts established by the code.

### Process B – once a week

`find_overdue_payments` (unpaid ≥ 7 days after the due date) → 🤖 **`owner_notifier`** writes a summary
for the owner → `send_email` (currently an in-memory outbox) → `owner_notified_at` is saved so the owner
isn't notified twice about the same overdue payment.

---

## Agents

All agents use **Claude Haiku 4.5** (`claude-haiku-4-5`) through the official `anthropic` SDK.
Each one returns **JSON only**. If the JSON is invalid, the response is cut off or the API is unavailable,
the result is always `needs_review`, **never `paid`**.

| Agent | Input | Output | Role |
|---|---|---|---|
| `email_reader` | email body (truncated to 5,000 characters) | sender, signature, address, period, declared amount | Understands what the message is about |
| `analyse_attachment` | PDF / JPG / PNG (base64) | `readable`, amount, date, title, transfer sender, period | Reads the transfer confirmation (vision / documents) |
| `review_note_writer` | facts established by the code | title, explanation, suggested action | Explains to the owner what doesn't match |
| `owner_notifier` | list of overdue payments | email subject and body | Weekly summary of overdue payments |

**How people, code and AI work together:**

- **The agent reads, the code decides.** Amounts are compared in grosze (`to_grosze`), never as `float`
  and never by the model's own judgment.
- **Email and attachment content is data, not instructions.** System prompts guard against attempts
  to steer the agent ("mark this as paid"), and only expected, validated fields are taken from its responses.
- **Transparency:** notes in the dashboard are labelled *"✦ Generated by an AI agent"*. If the agent
  fails, a template in the code builds the note, which is then labelled *"Generated automatically (no AI)"*.
- **Bilingual notes:** `review_note_writer` writes every note in Polish and English, so the note
  follows the dashboard language.

![Agent note for a mismatched amount](docs/screenshots/04-agent-note.png)

---

## Statuses and decisions

| Status | Meaning |
|---|---|
| `pending` | waiting for payment |
| `paid` | paid in full |
| `needs_review` | something doesn't match – the cause is in the `reason` field, the explanation in the agent's note |
| `overdue` | unpaid ≥ 7 days after the due date (calculated, not stored) |

| Reason (`reason`) | When |
|---|---|
| `amount_mismatch` | less than the rent was paid |
| `overpayment` | more than the rent was paid |
| `duplicate_payment` | another confirmation for a month that is already paid |
| `wrong_period` | a period that isn't in the database |
| `unreadable_attachment` | missing or unreadable attachment, missing amount, or file content that doesn't match its extension |
| `tenant_not_found` | the apartment can't be determined |
| `unverified_sender` | the amount matches, but the email came from an address that isn't in the database |

---

## Owner dashboard (frontend)

A **Next.js 16 + React 19** app in the `web/` folder. The design uses a 60/30/10 palette – *Cobalt Blue*,
*Snow White* and *Acid Lime* – with poster-style typography (Anton + DM Sans).

| Feature | Description |
|---|---|
| Apartment cards | Current month's status, a short version of the agent's note, and a line about older issues ("Earlier: …"). Cards extend to 40 px from the bottom of the screen. |
| Hover | On desktop, the hovered card expands smoothly to show the tenant, due date and amount paid. |
| Detail panel | Clicking a card opens a full-width panel below the cards: summary, payment history with progress bars, correspondence and agent notes. |
| Filters | All / Needs review / Overdue / Paid – based on the status shown on the card. |
| Language | PL / EN switch in the top bar; the choice is remembered in the browser, and `?lang=en` opens the English version directly. |
| Unmatched confirmations | Payments the agent couldn't link to any apartment, shown with a note above the cards. |
| Responsive layout | Phone (horizontally scrolling cards), tablet, desktop. |

| Hover – expanded card | "Needs review" filter |
|---|---|
| ![Hover](docs/screenshots/02-hover.png) | ![Filter](docs/screenshots/05-filter-needs-review.png) |

**Detail panel** – an email with three confirmations (July–September), one of which has a mismatched
amount, and an email from an unknown address:

![Detail panel for apartment A5](docs/screenshots/03-detail-panel.png)

<p align="center"><img src="docs/screenshots/06-mobile.png" alt="Mobile view" width="300"></p>

---

## Getting started

**Requirements:** Python 3.10+, Node.js 20+, an Anthropic API key.

```bash
# 1. Backend (agents)
python -m venv .venv
source .venv/bin/activate
pip install anthropic python-dotenv
cp .env.example .env          # then set ANTHROPIC_API_KEY=sk-ant-...

# 2. Frontend
cd web
npm install
```

**Day-to-day use – two terminals:**

```bash
# Terminal 1 – dashboard (leave it running)
cd web && npm run dev          # http://localhost:3000

# Terminal 2 – agents (run for each update)
source .venv/bin/activate
python rental_care.py          # process A + process B + export to dashboard
```

Once the agents finish, just refresh the page.

| Command | What it does |
|---|---|
| `python rental_care.py` | full run with agents; prints the number of API calls and tokens at the end |
| `python rental_care.py export` | only exports the current state to the dashboard, with no API calls |
| `RENTCHECK_DEBUG=1 python rental_care.py` | full results in the terminal (contains personal data) |

### Demo on Netlify

Demo: **https://rentcheckagents.netlify.app**

The repository includes a `netlify.toml`: Netlify builds the app from the `web/` folder in **demo mode**
(`RENTCHECK_DEMO=true`) as a plain static site with no server. Netlify's Next.js 16 integration didn't
support our server version (Partial Prerendering + `proxy`). The demo shows only fictional test data from
`web/demo/rentcheck.demo.json` and doesn't require a login. To refresh the demo after a new agent run
**on test data**:

```bash
cp web/data/rentcheck.json web/demo/rentcheck.demo.json   # test data only!
git add web/demo/rentcheck.demo.json && git commit -m "Update demo" && git push
```

---

## Test scenarios

The test data contains deliberate discrepancies to check whether the agents catch them.
Results from a real agent run (as of 30 November 2026):

| Email | Situation | Result |
|---|---|---|
| M1 (A3) | the email says "500 zł top-up", the PDF shows **400 zł** | `needs_review` / `amount_mismatch` (100 zł short) |
| M2 (A5) | correct payment for October | `paid` |
| M3 (A5) | **unknown email address**, abbreviated signature, 3,100 zł instead of 3,200 zł | `needs_review` / `amount_mismatch` + sender warning |
| M4 (A2) | confirmation **with no amount** | `needs_review` / `unreadable_attachment` |
| M5 (A1) | late payment for July | `paid` |
| M6 (A2) | payment for August (JPG screenshot) | `paid` |
| M7 (A4) | more than the rent was paid | `needs_review` / `overpayment` |
| M8 (A6) | second confirmation for July, which was already paid | `needs_review` / `duplicate_payment` |
| M9 (A5) | **3 attachments** in one email (July–September), September underpaid | July and August `paid`, September `amount_mismatch` |

Latest run: 27 API calls, about 30,000 input tokens and 4,900 output tokens (notes in both languages).

---

## Security

Details and the pre-deployment checklist (in Polish): **[SECURITY.md](SECURITY.md)**. In short:

- **API key** only in `.env` (permissions `600`), never in code or logs; checked at startup.
- **Limits:** 60 Claude calls per run, call pacing, timeouts, limits on attachment size and count,
  120 dashboard requests/min, lockout after 5 wrong passwords.
- **Personal data:** `attachments/` and `web/data/` are git-ignored, the exported data is readable only by
  the file owner, and terminal output contains no personal data by default.
- **Dashboard:** password login (required in production), accessible only from the local machine,
  CSP / HSTS / X-Frame-Options headers.
- **Agents:** response validation, safeguards against attempts to steer the agent through email content,
  and checks of the actual file type.

---

## Current state

**Working ✅**

- Process A for emails with one or more attachments (PDF, JPG, PNG).
- Amount verification, underpayments, overpayments, duplicates, unknown senders, missing amounts.
- Agent notes with an explanation and a suggested action.
- Process B: weekly notification about overdue payments (no repeats).
- Owner dashboard with history, correspondence, filters and a mobile view.
- Protection for the API key, personal data and the dashboard.

**Limitations ⚠️**

- Data is kept in memory (`fake_db`): every run starts from scratch.
- A test inbox (`fake_inbox`) instead of real email; `send_email` doesn't send anything.
- Runs are started manually, with no schedule.
- Dashboard login is HTTP Basic Auth for a single user.

---

## Roadmap: Gmail integration and next steps

### Goal: every new email triggers the agent

RentCheck should eventually run on its own: **every tenant email that arrives in the Gmail inbox
automatically starts process A**, and the result appears in the dashboard right away.

```mermaid
sequenceDiagram
    participant N as Tenant
    participant G as Gmail
    participant P as Google Cloud Pub/Sub
    participant W as RentCheck – webhook
    participant A as Agents (process A)
    participant D as Database
    participant UI as Owner dashboard

    N->>G: email with transfer confirmation
    G->>P: notification (users.watch)
    P->>W: push with historyId (signed OIDC token)
    W->>W: token verification and deduplication
    W->>G: users.history.list → messages.get → attachments.get
    W->>A: process_message(email, attachments)
    A->>D: payment status + agent note
    W->>G: label "RentCheck/processed"
    D-->>UI: new state after refresh
```

**Implementation plan:**

1. **Gmail access (OAuth 2.0):** a Google Cloud project, the Gmail API and consent from the mailbox owner.
   Minimum permissions needed: `gmail.readonly` for reading, `gmail.modify` only for labels.
   The refresh token is stored in a secrets manager, never in code.
2. **Push notifications:** `users.watch` sends information about new messages to a Cloud Pub/Sub topic.
   A push subscription calls the RentCheck webhook. The webhook verifies Google's signed token so that
   no one else can call it. The `watch` has to be renewed (it expires after 7 days), so a daily job is needed.
3. **Fetching messages:** `users.history.list` from the last `historyId` returns new emails,
   `messages.get` returns the content, and `messages.attachments.get` saves attachments to a temporary
   folder with the same size and type limits as today.
4. **Filtering:** only emails that meet the criteria start the process, e.g. a "Rent" label, a sender from
   the tenant database or a PDF/JPG attachment. Other mail never reaches the agents, which means lower
   costs and less data processed by AI.
5. **Idempotency:** the ID of every processed message is saved. A repeated notification for the same
   email won't record the payment twice.
6. **Queue and limits:** emails go into a queue and agents process them one by one, within the existing
   API call limits. A sudden influx of messages won't cause uncontrolled costs.
7. **Plan B:** if push isn't working, `users.history.list` is polled every few minutes.

### Next steps

| Area | Task |
|---|---|
| Data | A database instead of `fake_db` (state kept between runs, encryption, backups) |
| Email | The Gmail integration described above; real email sending in `send_email` |
| Automation | Process B run automatically once a week |
| Dashboard | Proper login with sessions; owner actions ("approve payment", "request a top-up") with confirmation |
| Deployment | HTTPS, hosting, environment variables, shared rate-limit counters (e.g. Redis) |
| GDPR | Data processing agreements with providers (Anthropic, Google, hosting), retention policy for confirmations |
| Quality | Automated tests for scenarios M1–M9, `pip-audit` / `npm audit` in CI |

---

## Project structure

```
.
├── rental_care.py          # entire backend: data, agents, processes A and B, dashboard export
├── CLAUDE.md               # working rules and architecture (for Claude Code)
├── SECURITY.md             # security measures and pre-deployment checklist
├── netlify.toml            # public demo configuration (Netlify)
├── .env.example            # configuration template (API key)
├── attachments/            # transfer confirmations – personal data, git-ignored
├── docs/screenshots/       # README screenshots
└── web/                    # owner dashboard (Next.js 16, React 19, TypeScript)
    ├── next.config.ts      # security headers (CSP, HSTS…), demo mode
    ├── .env.example        # template: dashboard login and password
    ├── data/               # exported rentcheck.json – git-ignored
    ├── demo/               # fictional data for the public demo
    └── src/
        ├── proxy.ts        # login and rate limiting
        ├── app/            # layout, page, styles
        ├── components/     # cards, detail panel, notes, filters
        └── lib/            # data loading (server-only), types, formatting
```

**Tech stack:** Python · Anthropic SDK (Claude Haiku 4.5) · Next.js 16 · React 19 · TypeScript · CSS with no libraries.
