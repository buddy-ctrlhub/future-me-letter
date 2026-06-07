# Message Future Me — Product Requirements Document

**Author:** Alaa  
**Date:** 2026-05-09  
**Status:** In Progress  
**Version:** 1.0  

---

## 1. Overview

**Message Future Me** ist eine deutschsprachige Web-App, die es Nutzern ermöglicht, zeitversetzte Nachrichten ("Zeitkapseln") an ihr zukünftiges Ich zu schreiben. Der Nutzer schreibt einen Brief, fügt optional Bilder und Sprachnachrichten hinzu, wählt ein zukünftiges Datum, und erhält am指定的Datum eine E-Mail-Benachrichtigung, dass der Brief "angekommen" ist.

Die App ist ein Single-User-Projekt mit authentifizierungsbasiertem Zugang (Magic Links via Supabase Auth).

---

## 2. Vision & Purpose

> „Ein Brief aus der Vergangenheit, geschrieben von dir, für dich."

Das Produkt spricht Menschen an, die momentos innehalten und ihrem zukünftigen Ich etwas Bedeutsames hinterlassen wollen. Die emotionale Kernidee ist: Selbstreflexion und Zeit. Der Moment des Lesens soll besonders sein — wie das Öffnen eines lange verschlossenen Briefes.

Die visuelle Sprache ist warm, vintage und handgeschrieben — wie echte Briefe auf altem Papier. Kein kaltes Tech-Design.

---

## 3. Goals & Success Metrics

### Goals
- Nutzer können Briefe erstellen, die zu einem指定ierten Zeitpunkt zugestellt werden
- Briefe können Bilder und Sprachnachrichten enthalten
- Zugestellte Briefe können nur einmalig gelesen werden
- Versiegelte Briefe zeigen Countdown-Timer zur verbleibenden Zeit
- Briefe können vor der Zustellung gelöscht werden

### Success Metrics
| Metric | Target | Measured by |
|--------|--------|-------------|
| Briefe erstellt pro User | ≥ 3 pro Monat | Supabase: capsules created_at |
| Zustellungsrate | ≥ 95% aller scheduled Capsules werden zugestellt | Cron trigger success rate |
| Bilder/Audio-Upload-Erfolgsrate | ≥ 90% | Storage uploads / total attempts |
| Retention nach erstem Brief | ≥ 50% erstellen zweiten Brief | User behavior analytics |
| Durchschnittliche Zeit bis Zustellung | 30-90 Tage | delivery_date - created_at |

---

## 4. Non-Goals

- Keine Share-Funktion (Briefe sind privat)
- Keine Kollaboration oder gemeinsame Nutzung
- Keine Mobile App (Web only)
- Keine Offline-Funktionalität
- Keine Admin-Oberfläche für Dritte
- Keine automatische Übersetzung
- Keine KI-Funktionen (Briefeschreiben bleibt manuell)
- Keine Anpassung des Lieferdatums nach dem Versiegeln

---

## 5. User Personas

### Primär: Anna, 28
- Schreibt monatlich einen Brief an ihr zukünftiges Ich
- Nutzt die App auf dem Desktop beim Abendessen oder Spaziergang
- Fügt gelegentlich Fotos von ihrem Alltag hinzu
- Möchte etwas Persönliches, nicht Corporate

### Sekundär: Markus, 45
- Nutzt die App selten, aber gezielt zu Lebenswechseln (Neuanfang, Geburtstag, Jahrestag)
- Schreibt längere Texte
- Keine Social-Media-Präsenz, schätzt Privatsphäre

### Tertiär: Lena, 22
- Nutzt die App zum ersten Mal,好奇
- Erwartet moderne, intuitive UX
- Teilt Erinnerungen mit Freunden, wenn die Briefe ankommen

---

## 6. User Stories

### Als Nutzer möchte ich...
- **US-01** ...mich mit meiner E-Mail-Adresse anmelden, ohne Passwort zu merken
- **US-02** ...einen neuen Brief mit Titel und Inhalt schreiben können
- **US-03** ...bis zu 5 Fotos aus meiner Galerie hochladen können
- **US-04** ...bis zu 3 Sprachnachrichten (je max. 2 Minuten) aufnehmen können
- **US-05** ...ein Lieferdatum auswählen (mindestens 1 Tag in der Zukunft)
- **US-06** ...meinen Brief vor dem Versiegeln als Entwurf speichern können
- **US-07** ...meinen Brief versiegeln können, sodass er nicht mehr editierbar ist
- **US-08** ...auf meinem Dashboard alle meine Briefe (Entwürfe, unterwegs, angekommen) sehen
- **US-09** ...bei angekommenen Briefen den Inhalt lesen können (einmalig)
- **US-10** ...bei angekommenen Briefen die Fotos und Sprachnachrichten abspielen können
- **US-11** ...einen Entwurf löschen können
- **US-12** ...einen versiegelten Brief vor dem Lieferdatum löschen können
- **US-13** ...einen angekommenen Brief nicht mehr ändern können (readonly)
- **US-14** ...mein Passwort zurücksetzen können
- **US-15** ...mich ausloggen können

---

## 7. Functional Requirements

### 7.1 Authentication
| ID | Requirement | Priority |
|----|------------|----------|
| AUTH-01 | Magic Link Login via E-Mail | Must-have |
| AUTH-02 | Login-Link läuft nach 1 Stunde ab | Must-have |
| AUTH-03 | E-Mail-Verifikation erforderlich vor erstem Brief | Must-have |
| AUTH-04 | Passwort-Reset-Flow | Must-have |
| AUTH-05 | Logout löscht lokale Session | Must-have |

### 7.2 Brief erstellen
| ID | Requirement | Priority |
|----|------------|----------|
| CREATE-01 | Titel-Feld (max. 100 Zeichen, optional) | Must-have |
| CREATE-02 | Rich-Text-Editor für Inhalt (min. 10 Zeichen) | Must-have |
| CREATE-03 | Auto-Save alle 30 Sekunden | Should-have |
| CREATE-04 | Entwurf speichern ohne Lieferdatum | Must-have |
| CREATE-05 | Bilder-Upload: max 5 Bilder, max 10MB pro Bild, jpg/png/webp | Must-have |
| CREATE-06 | Sprachnachrichten: max 3, max 2min je, webm Format | Must-have |
| CREATE-07 | Vorschau der Bilder vor dem Versiegeln | Should-have |
| CREATE-08 | Abspielen der aufgenommenen Memos vor dem Versiegeln | Should-have |
| CREATE-09 | Lieferdatum-Auswahl: Kalender + Zeit (min. 24h in Zukunft) | Must-have |
| CREATE-10 | Zeitzone wird automatisch erkannt und gespeichert | Must-have |

### 7.3 Dashboard
| ID | Requirement | Priority |
|----|------------|----------|
| DASH-01 | Statistiken: Entwürfe, Unterwegs, Angekommen | Must-have |
| DASH-02 | Zeigt Countdown-Timer für unterwegs-Briefe (real-time) | Must-have |
| DASH-03 | Zeigt Media-Indikatoren (📷🎙) bei Briefen mit Medien | Should-have |
| DASH-04 | Chronologische Liste aller Briefe | Must-have |
| DASH-05 | Briefe-Status farblich unterscheidbar | Must-have |
| DASH-06 | "Neuer Brief" Button prominent | Must-have |
| DASH-07 | Entwürfe zeigen Edit- und Delete-Button | Must-have |
| DASH-08 | Versiegelte Briefe zeigen Delete-Button | Must-have |
| DASH-09 | Angekommene Briefe zeigen "Lesen" Button | Must-have |

### 7.4 Lesen (Capsule Page)
| ID | Requirement | Priority |
|----|------------|----------|
| READ-01 | Zeigt Titel und Inhalt | Must-have |
| READ-02 | Zeigt Lieferdatum und Zeit seit Zustellung | Must-have |
| READ-03 | Zeigt Bilder-Galerie (Grid, clickable für Fullscreen) | Must-have |
| READ-04 | Zeigt Audio-Player für alle Sprachnachrichten | Must-have |
| READ-05 | Zeigt emotionale Bestätigung ("Dein Brief wurde zugestellt") | Should-have |
| READ-06 | "Zurück zum Dashboard" Navigation | Must-have |

### 7.5 Zustellung (Delivery)
| ID | Requirement | Priority |
|----|------------|----------|
| DELIV-01 | Cron-Job prüft stündlich, welche Capsules fällig sind | Must-have |
| DELIV-02 | Zustellung ändert Status auf 'sent' | Must-have |
| DELIV-03 | Zustellung sendet E-Mail an Nutzer | Must-have |
| DELIV-04 | E-Mail enthält: Titel, Datum, Link zum Lesen | Must-have |
| DELIV-05 | Bereits zugestellte Capsules werden nicht erneut zugestellt | Must-have |

### 7.6 Datenbank
| ID | Requirement | Priority |
|----|------------|----------|
| DB-01 | capsules: id, user_id, title, content, status, delivery_date, timezone, created_at, updated_at, scheduled_at, sent_at, images (JSONB), audio_urls (JSONB) | Must-have |
| DB-02 | profiles: id, email, preferred_language, created_at, updated_at | Must-have |
| DB-03 | RLS Policies: Nutzer sehen nur eigene Capsules | Must-have |
| DB-04 | Storage Bucket: capsule-media (private, 10MB limit) | Must-have |

---

## 8. Non-Functional Requirements

| ID | Requirement | Target |
|----|------------|--------|
| NFR-01 | Seitenladezeit | < 2s auf 3G |
| NFR-02 | Bilder-Upload | < 5s pro Bild |
| NFR-03 | Verfügbarkeit | 99.5% (Vercel SLA) |
| NFR-04 | SSL-Verschlüsselung | TLS 1.2+ |
| NFR-05 | Datenschutz | GDPR-konform (keine third-party Tracker) |
| NFR-06 | Responsive | Desktop-first, Mobile-funktional |
| NFR-07 | Browser-Support | Chrome, Firefox, Safari (letzte 2 Versionen) |

---

## 9. Design Considerations

### Visual Identity
- **Farben:** Warm brown (#4A3428), Wine (#722F37), Cream (#FDF8F3), Parchment (#EDE4D8)
- **Typography:** Serif für Headlines (Georgia/serif), Sans für Body
- **Icons:** Lucide React (consistent stroke)
- **Bilder:** Runde Ecken (rounded-xl), subtile Schatten, warme Schattierungen

### Key Screens
1. **Landing Page** — Hero mit emotionaler Headline, CTA "Jetzt starten", Footer mit FAQ-Link
2. **Auth** — Minimalistisch, nur E-Mail-Feld, Bestätigungsnachricht prominent
3. **Dashboard** — Header mit Logo, Stats-Cards, Timeline-Visualisierung, Brief-Liste
4. **Brief erstellen** — Editor mit Media-Upload, Kalender-Widget, Versiegeln-Button
5. **Brief lesen** — Großzügiges Layout, emotionale Bestätigung, Mediaplayer prominent
6. **FAQ** — Akkordeon-FAQ, einfache Navigation

### Component Library
- Button (primary, secondary, ghost)
- Badge (status-spezifisch mit Icons)
- Card (für Briefe-Darstellung)
- Modal (für Delete-Confirmations)
- Toast (für Erfolgs-/Fehlermeldungen)
- DatePicker (für Lieferdatum)
- RichTextEditor (für Briefinhalt)

---

## 10. Technical Architecture

### Stack
- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Animation:** Framer Motion
- **Icons:** Lucide React
- **Database:** Supabase (PostgreSQL)
- **Auth:** Supabase Auth (Magic Links)
- **Storage:** Supabase Storage (capsule-media bucket)
- **Email:** Resend API
- **Deployment:** Vercel
- **Cron:** Vercel Cron Jobs (stündlich)

### API Routes
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/capsules` | GET/POST | List/Create capsules |
| `/api/capsules/[id]` | GET/PUT/DELETE | Single capsule operations |
| `/api/cron/deliver-capsules` | GET | Cron: delivers fällige capsules |
| `/api/trigger-delivery` | GET | Manual delivery trigger (dev) |
| `/api/auth/logout` | POST | Logout |

### Database Schema
```sql
CREATE TABLE capsules (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  title TEXT,
  content TEXT NOT NULL,
  status TEXT DEFAULT 'draft',
  delivery_date TIMESTAMPTZ NOT NULL,
  timezone TEXT DEFAULT 'Europe/Berlin',
  is_public BOOLEAN DEFAULT FALSE,
  share_token TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  scheduled_at TIMESTAMPTZ NOT NULL,
  sent_at TIMESTAMPTZ,
  lock_edit_at TIMESTAMPTZ,
  lock_delete_at TIMESTAMPTZ,
  lock_preview_at TIMESTAMPTZ,
  images JSONB DEFAULT '[]',
  audio_urls JSONB DEFAULT '[]'
);
```

### Storage Structure
```
supabase://storage/capsule-media/
  {capsule_id}/
    {timestamp}-{random}.jpg     (Bilder)
    audio-{timestamp}-{random}.webm (Memos)
```

---

## 11. Open Questions

- [ ] Soll es eine Share-Funktion geben, mit der Nutzer einen angekommenen Brief teilen können?
- [ ] Wie viele Jahre in die Zukunft sollte maximal möglich sein?
- [ ] Sollen Review-Anfragen implementiert werden? (Nutzer kann Feedback geben)
- [ ] Wird eine Export-Funktion für Briefe gewünscht (PDF/Text)?
- [ ] Gibt es Pläne für Multi-Language-Support?
- [ ] Soll die App barrierefrei sein (WCAG 2.1 AA)?
- [ ] Werden Benachrichtigungen per Push (PWA) gewünscht?
- [ ] Monetarisierung geplant? (Abo / Freemium / Einmalzahlung)

---

## 12. Risks & Dependencies

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Cron-Job schlägt fehl → Briefe werden nicht zugestellt | Medium | High | Monitoring + Alerting via Sentry |
| Storage-Upload scheitert → Bilder gehen verloren | Low | Medium | Retry-Logik + User-Feedback |
| Supabase Auth Rate-Limits | Low | Medium | Fallback auf Retry mit Backoff |
| E-Mail landet im Spam | Medium | High | SPF/DKIM/DMARC Setup + Resend |
| Nutzer verliert Zugangsdaten | Low | High | Passwort-Reset robust dokumentieren |

---

## 13. Timeline (Current State)

| Milestone | Status |
|-----------|--------|
| Core Authentication (Magic Links) | ✅ Complete |
| Brief erstellen (Text only) | ✅ Complete |
| Dashboard mit Stats | ✅ Complete |
| Zustellung + E-Mail | ✅ Complete |
| Bilder-Upload | ⚠️ Complete (Code) - needs testing |
| Sprachnachrichten | ⚠️ Complete (Code) - needs testing |
| Countdown Timer | ✅ Complete |
| Delete Button auf versiegelten Briefen | ✅ Complete |
| Media-Indikatoren auf Dashboard | ✅ Complete |
| FAQ Page | ✅ Complete |
| Responsive Mobile | 🔄 In Progress |
| Production Deployment | ⏳ Pending |
| GDPR Compliance Review | ⏳ Pending |

---

## 14. Success Verification

### Test Cases

#### TC-01: Neuen Brief mit Bild erstellen
1. Nutzer klickt "Neuer Brief"
2. Nutzer gibt Titel und Inhalt ein
3. Nutzer lädt 1 Bild hoch
4. Nutzer wählt Lieferdatum (morgen)
5. Nutzer klickt "Versiegeln"
6. **ERWARTET:** Capsule erscheint im Dashboard, Bild-Counter zeigt 📷1
7. Capsule-Lesen zeigt Bild nach Zustellung

#### TC-02: Sprachnachricht aufnehmen und lesen
1. Nutzer klickt Mikrofon-Icon
2. Nutzer nimmt 30s Memo auf
3. Nutzer speichert Memo
4. Nutzer versiegelt Brief
5. **ERWARTET:** Dashboard zeigt 🎙1 Indikator
6. Nach Zustellung: Audio-Player funktioniert

#### TC-03: Countdown zeigt korrekte Zeit
1. Nutzer erstellt Brief mit Lieferdatum in 7 Tagen
2. Dashboard zeigt "7T 0S" Countdown
3. **ERWARTET:** Countdown aktualisiert sich jede Minute

#### TC-04: Versiegelter Brief kann gelöscht werden
1. Nutzer hat versiegelten Brief mit Datum in 30 Tagen
2. Nutzer klickt Trash-Icon
3. Confirmation Modal erscheint
4. Nutzer bestätigt
5. **ERWARTET:** Brief verschwindet aus Dashboard

---

## 15. Glossary

| Term | Definition |
|------|------------|
| Capsule / Zeitkapsel | Ein Brief mit Lieferdatum |
| Magic Link | Anmeldung per E-Mail-Link ohne Passwort |
| Versiegeln | Finalisieren und Schedulen eines Briefes |
| Unterwegs | Capsule mit Status scheduled, Lieferdatum noch nicht erreicht |
| Angekommen | Capsule mit Status sent/delivered, Lieferdatum erreicht |
| Entwurf | Capsule mit Status draft, noch nicht versiegelt |

---

*Document Version: 1.0 — Initial Draft*
*Letzte Aktualisierung: 2026-05-09*
