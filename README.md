# Message Future Me

> „Ein Brief aus der Vergangenheit, geschrieben von dir, für dich."

Eine Zeitkapsel-Web-App: Briefe an das eigene zukünftige Ich schreiben, versiegeln und erst am gewählten Datum wieder öffnen können.

## Features

- Magic-Link-Authentifizierung (Supabase Auth)
- Rich-Text-Editor für Briefe (TipTap)
- Bilder & Sprachnachrichten als Anhang
- Frei wählbares Zustelldatum mit Countdown bis zur Öffnung
- Zeitsperre: versiegelte Briefe sind bis zum Zustelldatum weder editierbar noch löschbar
- Automatischer E-Mail-Versand bei Zustellung (Cron + Resend)
- Mehrsprachig (DE/EN)

## Tech Stack

| Bereich | Technologie |
|---|---|
| Framework | Next.js 14 (App Router) |
| Sprache | TypeScript |
| Datenbank & Auth | Supabase (PostgreSQL, Magic Link Auth, Storage) |
| Styling | Tailwind CSS |
| Animation | Framer Motion |
| Validierung | Zod |
| E-Mail | Resend |

## Setup

```bash
npm install
cp .env.example .env.local
```

`.env.local` ausfüllen:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
NEXT_PUBLIC_APP_URL=http://localhost:8080
```

**Datenbank:**

1. Projekt auf [Supabase](https://supabase.com) anlegen
2. `supabase/schema.sql` im SQL-Editor ausführen
3. Alle Dateien aus `supabase/migrations/` der Reihe nach ausführen (Storage-Bucket und Policies, Feedback-Tabelle, Reminder-Spalten)
4. Auth-URLs konfigurieren:
   - Site URL: `http://localhost:8080`
   - Redirect URL: `http://localhost:8080/auth/callback`

**Entwicklung starten:**

```bash
npm run dev
```

Öffne [http://localhost:8080](http://localhost:8080)

## Projektstruktur

```
src/
├── app/
│   ├── page.tsx          # Landing Page
│   ├── auth/             # Auth Flow
│   ├── dashboard/        # Übersicht der eigenen Kapseln
│   ├── capsule/          # Editor & Viewer
│   ├── faq/
│   └── api/
│       ├── auth/
│       ├── capsules/     # Capsule CRUD
│       └── cron/         # Zustell-Job
├── components/ui/
└── lib/
    ├── supabase/
    ├── schemas.ts
    ├── types.ts
    └── utils.ts
supabase/
└── schema.sql
```

## Tests

```bash
npm run test        # statische Checks + Build
npm run test:e2e     # End-to-End Flow
npm run test:visual  # visueller Smoke-Test
```

## Lizenz

Lizenziert unter der PolyForm Noncommercial License 1.0.0 (siehe LICENSE). Kommerzielle Nutzung nur mit Erlaubnis von Alaa Alali.

---

*Made with passion by Buddy*
