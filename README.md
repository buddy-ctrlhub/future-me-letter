# Message Future Me - AI Build

> **"Write to yourself. Receive from the past."**

Eine moderne Zeitkapsel-Web-App mit der du Briefe an dein zukünftiges Ich schreibst.

---

## 🚀 Schnellstart

### 1. Abhängigkeiten installieren

```bash
npm install
```

### 2. Umgebungsvariablen einrichten

```bash
cp .env.example .env.local
```

Fülle die folgenden Variablen in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
NEXT_PUBLIC_APP_URL=http://localhost:8080
```

### 3. Database Setup

1. Erstelle ein Projekt auf [Supabase](https://supabase.com)
2. Führe `supabase/schema.sql` im SQL Editor aus
3. Konfiguriere Auth URLs:
   - Site URL: `http://localhost:8080`
   - Redirect URLs: `http://localhost:8080/auth/callback`

### 4. Entwicklung starten

```bash
npm run dev
```

Öffne [http://localhost:8080](http://localhost:8080)

### 5. Auth lokal (ohne Supabase-Session)

Es gibt genau zwei Wege, die App zu benutzen:

- **Produktion / echter Login:** Magic Link. Es gibt kein Passwort — die
  E-Mail-Adresse ist das Konto. `/auth` schickt über Resend einen Link,
  `/auth/magic` verifiziert ihn und setzt die Supabase-Session.
- **Lokaler Dev-Preview:** Hänge `?test=1` an eine URL (z. B.
  `http://localhost:8080/dashboard?test=1` oder `/capsule/new?test=1`).
  Das aktiviert einen Demo-User mit Beispielbriefen — nur in
  `NODE_ENV !== 'production'`, in Builds ist der Pfad tot.

Gäste können ohne Login schreiben: Der Brief liegt in `localStorage`
(`mfm-letter-draft`), die E-Mail wird erst beim Versiegeln erfragt und der
Magic-Link führt mit `?restore=1` zurück in den Editor.

---

## 📁 Projektstruktur

```
message-future-me-ai/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── page.tsx            # Landing Page
│   │   ├── auth/               # Auth Flow
│   │   ├── dashboard/          # User Dashboard
│   │   ├── capsule/            # Capsule Editor & Viewer
│   │   ├── faq/                # FAQ Page
│   │   └── api/                # API Routes
│   │       ├── auth/           # Auth Endpoints
│   │       ├── capsules/       # Capsule CRUD
│   │       └── cron/           # Cron Jobs
│   ├── components/
│   │   └── ui/                 # UI Components
│   └── lib/
│       ├── supabase/           # Supabase Client
│       ├── schemas.ts          # Zod Validation
│       ├── types.ts            # TypeScript Types
│       └── utils.ts            # Helper Functions
├── supabase/
│   └── schema.sql              # Database Schema
└── package.json
```

---

## 🎯 Features

- [x] Magic Link Auth
- [x] Dashboard mit Capsule-Liste
- [x] Rich Text Editor (TipTap)
- [x] Datum wählen für Delivery
- [x] Time Locks (Edit/Delete)
- [x] Email Delivery (via Cron)
- [x] FAQ Page
- [ ] Voice Memos
- [ ] Datei-Upload
- [ ] Onboarding Tour

---

## 🛠️ Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Database:** Supabase (PostgreSQL)
- **Auth:** Supabase Auth (Magic Link)
- **Editor:** TipTap
- **Styling:** Tailwind CSS
- **Animations:** Framer Motion
- **Validation:** Zod

---

## 📝 Lizenz

MIT - Für alle kostenlos nutzbar.
