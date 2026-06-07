# SPEC.md - Message Future Me

> **"Write to yourself. Receive from the past."**
> **"Schreib dir selbst. Empfange von der Vergangenheit."**

---

## 1. KERN-IDEE

Eine Web-App mit der du **Briefe an dein zukünftiges Ich** schreibst. Diese werden sicher gespeichert und dir **per Email in der Zukunft zugestellt** - genau am Tag den du wählst.

**Das Besondere:**
- Keine komplizierte Registrierung
- Email eingeben → sofort starten
- Alle Briefe an einem Ort sehen
- Countdown bis du lesen darfst

---

## 2. USER JOURNEY

```
┌─────────────────────────────────────────────────────────────────┐
│                         FLOW                                    │
└─────────────────────────────────────────────────────────────────┘

[1] BESUCHER KOMMT AUF SEITE
    ↓
[2] SIEHT LANDING PAGE
    "Schreib dir selbst eine Nachricht aus der Zukunft"
    ↓
[3] KLICKT "JETZT STARTEN"
    ↓
[4] GIBT EMAIL EIN
    "Deine Email für den Brief"
    ↓
[5] BEKOMMT MAGIC LINK
    Email mit Link zum Dashboard
    ↓
[6] KLICKT LINK → DASHBOARD
    ↓
[7] SIEHT ALLE SEINE BRIEFE
    ┌─────────────────────────────────────────┐
    │  DEINE ZEITKAPSELN                     │
    │  ├── Brief "Meinem zukünftigen Ich"     │
    │  │   📅 Öffnet in 30 Tagen              │
    │  ├── Brief "Was ich heute weiß"         │
    │  │   ✅ Angekommen - JETZT LESEN        │
    │  └── Brief "Meine Ziele für 2027"       │
    │      📅 Öffnet in 2 Jahren             │
    └─────────────────────────────────────────┘
    ↓
[8] KLICKT "NEUEN BRIEF SCHREIBEN"
    ↓
[9] SCHREIBT IM EDITOR
    - Titel eingeben
    - Text schreiben (TipTap Editor)
    - Datum wählen wann Brief ankommt
    ↓
[10] KLICKT "VERSIEGELN"
    ↓
[11] SIEHT ERFOLGS-MELDUNG
    "Dein Brief ist versiegelt!"
    Countdown bis Delivery
    ↓
[12] BRIEF WIRD IN ZUKUNFT GELIEFERT
    Per Email, mit schönem Design
```

---

## 3. PFLICHT-FEATURES

### 3.1 Auth (Magic Link)
- Email eingeben → Link per Email
- Link klicken → Dashboard
- 1 Account pro Email
- Passwort: NICHT NÖTIG

### 3.2 Dashboard
- Alle Capsules anzeigen
- Status: Unterwegs 🔵 | Angekommen ✅ | Entwurf 📝
- Countdown: "Öffnet in X Tagen"
- Button: "Neuen Brief schreiben"
- Empty State wenn keine Briefe

### 3.3 Capsule Editor
- TipTap Rich Text Editor
- Titel Eingabe
- Datum wählen (Date Picker)
- Quick-Options (1 Woche, 1 Monat, 1 Jahr)
- Preview
- "Versiegeln" Button

### 3.4 Capsule Ansehen
- Voller Inhalt
- Metadata (erstellt, geliefert)
- Teilen-Option (optional)

### 3.5 Email Delivery
- Per Cron Job (stündlich)
- Schönes HTML Template
- Retry bei Fehler (3x)

### 3.6 Time Locks
- Edit: Gesperrt nach 1 Tag
- Delete: Gesperrt nach 3 Tagen
- Preview: Gesperrt 1 Tag vor Lieferung

---

## 4. SEITEN-STRUKTUR

```
/                    → Landing Page
/auth                → Email eingeben + Magic Link
/dashboard           → Alle Capsules (nach Login)
/capsule/new         → Brief schreiben
/capsule/[id]        → Capsule ansehen (nach Login)
/faq                 → FAQ
```

---

## 5. DATABASE SCHEMA

```sql
-- profiles (von Supabase Auth)
id: uuid
email: text

-- capsules
id: uuid (PK)
user_id: uuid (FK → auth.users)
title: text
content: text
status: enum ['draft', 'scheduled', 'sent', 'delivered', 'failed']
delivery_date: timestamptz
timezone: text
is_public: boolean
share_token: text
created_at: timestamptz
lock_edit_at: timestamptz
lock_delete_at: timestamptz
lock_preview_at: timestamptz
```

---

## 6. DESIGN SYSTEM

### Farben
```
Primary:    #722F37 (Burgundy)
Secondary: #8B5CF6 (Violet)
Background: #FDF8F3 (Warm Cream)
Surface:    #FFFBF7 (Paper White)
Text:       #4A3428 (Dark Brown)
Text Light: #6B5B4F (Medium Brown)
Success:    #10B981 (Green)
Warning:    #F59E0B (Amber)
```

### Typografie
```
Headings: Georgia, serif
Body: System UI, sans-serif
```

### Animationen
```
Page: fade + slide (300ms)
Buttons: scale(1.02) on hover
Loading: skeleton shimmer
Success: subtle bounce
```

---

## 7. TECH STACK

```
Frontend:    Next.js 14 (App Router)
Styling:     Tailwind CSS
Animations:  Framer Motion
Editor:      TipTap
Database:    Supabase (PostgreSQL)
Auth:        Supabase Auth (Magic Link)
Email:       Resend
State:       Zustand (falls nötig)
Validation:  Zod
```

---

## 8. MILESTONES

### M1: Core Flow ✅
- [x] Landing Page
- [x] Auth Flow
- [x] Dashboard
- [x] Capsule Editor
- [x] Capsule Speichern
- [x] Email Delivery

### M2: Features
- [ ] Voice Memos
- [ ] Datei-Upload
- [ ] Onboarding Tour

### M3: Polish
- [ ] Loading States
- [ ] Error Handling
- [ ] Mobile Optimierung

---

**Status:** 🟡 IN ARBEIT
