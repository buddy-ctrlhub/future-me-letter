# PROJECT_MAP.md - Message Future Me
### Version: 3.0 | Datum: 2026-05-10 | Status: ACTIVE DEVELOPMENT

---

## 🔐 [ROLLE & VERANTWORTLICHKEIT]

**Identität:** Staff Software Engineer + Tech Lead  
**Kontext:** Team Size: 1 Dev + AI | Komplexität: Mittel | Deadline: Keine (Quality First)  
**Backup:** `backup-20260510-002907` branch erstellt

---

## 📅 [LETZTE ÄNDERUNGEN - 2026-05-10]

### ✅ SEAL OF OWNERSHIP FRAMEWORK
- [x] File Header Comments (`/* Gehütet & Erschaffen von Alaa | Message Future Me | 2026. */`)
- [x] Watermark CSS (.watermark-bg, .editor-watermark)
- [x] Globaler Footer in layout.tsx
- [x] Meta-Tags mit creator/publisher "Alaa"

### ✅ E-MAIL FRAMEWORK V1.2
- [x] sendMagicLinkEmail - "Dein Schlüssel zum Schreibtisch der Zeit"
- [x] sendCapsuleSealedEmail (NEU) - "Dein Brief wurde der Zeit übergeben"
- [x] sendCapsuleReminderEmail (NEU) - 7 Tage + 1 Tag vor Lieferdatum
- [x] sendCapsuleDeliveredEmail - "Eine Stimme aus der Vergangenheit hat dich erreicht"
- [x] sendCapsuleDeletedEmail (NEU) - "Ein Brief wurde verbrannt"

### ✅ PRIVACY PAGE
- [x] `/privacy/page.tsx` erstellt
- [x] Obsidian Ink (#1C1917) Hintergrund
- [x] Sanfte Kerzen-Animation (candle-glow, 3s Loop)
- [x] Fade-in pro Section beim Scrollen (Intersection Observer)
- [x] Branding-Sprache (kein Juristendeutsch)
- [x] Footer: "Gehütet von Alaa. Geschützt durch die Zeit. Für immer dein."

### ✅ BRAND COLORS V1.1
- [x] tailwind.config.ts mit brand-wine, brand-bone, brand-ink, brand-parchment
- [x] CSS Variables in globals.css
- [x] Courier Prime Font importiert

### ✅ ANIMATION FRAMEWORK
- [x] src/lib/sounds.ts - Web Audio API generative Sounds (Thud, Echo, Crack, Rustle)
- [x] src/lib/parallax.ts - Hybrid Parallax (Maus + Gyro)
- [x] src/components/SealFragment.tsx - Siegel-Animation mit framer-motion
- [x] src/components/DustParticles.tsx - Canvas Partikel-Animation

### ✅ UX FIXES (Human Tester Report)
- [x] "Digitaler Schlüssel" statt "Magic Link" (auth/page.tsx)
- [x] Erklärungstext: "Du brauchst kein Passwort. Ein Klick in dein Postfach genügt."
- [x] Globaler Footer auf jeder Seite
- [x] Ink-Dry Animation (2s Farbübergang zu #1C1917)
- [x] Matte Schutzschicht (backdrop-filter: blur + contrast)
- [x] Sound Sync: Thud 100ms VOR visueller Animation

### ✅ CSS ANIMATIONS
- [x] .time-weaver-editor - Ink-Dry Basis
- [x] .matte-overlay - Schutzschicht
- [x] .animate-stamp-drop - Siegel-Aufschlag
- [x] .animate-ink-dry - Tinte-Transition

---

## 🏗️ [ARCHITEKTUR - AKTUELL]

### Verzeichnis-Struktur:

```
src/
├── app/
│   ├── page.tsx                    # Landing Page
│   ├── not-found.tsx               # 404 Page
│   ├── layout.tsx                  # Root Layout (mit Global Footer)
│   ├── privacy/page.tsx            # Privacy Page (NEU)
│   │
│   ├── auth/
│   │   ├── page.tsx              # Digitaler Schlüssel
│   │   ├── callback/route.ts
│   │   └── reset-password/
│   │
│   ├── dashboard/
│   │   └── page.tsx
│   │
│   ├── capsule/
│   │   ├── new/
│   │   │   ├── page.tsx
│   │   │   └── CapsuleEditorContent.tsx  # Ink-Dry + Matte Layer
│   │   ├── [id]/
│   │   │   └── page.tsx
│   │   └── success/
│   │       └── page.tsx
│   │
│   ├── faq/
│   │   └── page.tsx
│   │
│   └── api/
│       ├── auth/logout/route.ts
│       ├── capsules/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       ├── cron/deliver-capsules/route.ts
│       └── trigger-delivery/route.ts
│
├── components/
│   ├── ui/
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   └── Badge.tsx
│   ├── Toast.tsx
│   ├── BrandLogo.tsx
│   ├── OnboardingTour.tsx
│   ├── VoiceMemoRecorder.tsx
│   ├── Footer.tsx                  # (NEU)
│   ├── SealFragment.tsx            # (NEU)
│   └── DustParticles.tsx            # (NEU)
│
└── lib/
    ├── supabase/
    │   ├── client.ts
    │   └── server.ts
    ├── schemas.ts
    ├── types.ts
    ├── utils.ts
    ├── email.ts
    ├── email-templates.ts          # V1.2 (5 Emails)
    ├── sounds.ts                  # (NEU) Web Audio API
    └── parallax.ts                # (NEU) Maus + Gyro
```

### Pages (11):
- `/` — Landing Page
- `/privacy` — Privacy Page (NEU)
- `/auth` — "Digitaler Schlüssel"
- `/auth/reset-password`
- `/auth/callback`
- `/dashboard`
- `/capsule/new` — Editor (mit Ink-Dry)
- `/capsule/[id]`
- `/capsule/success`
- `/faq`
- `/404`

### API Routes (8):
- `POST /api/auth/logout`
- `GET /api/capsules`
- `POST /api/capsules`
- `GET /api/capsules/[id]`
- `PUT /api/capsules/[id]`
- `DELETE /api/capsules/[id]`
- `GET /api/cron/deliver-capsules`
- `POST /api/trigger-delivery`

### Components (13):
- UI: Button, Card, Input, Badge
- Feature: Toast, BrandLogo, OnboardingTour, VoiceMemoRecorder, Footer, SealFragment, DustParticles

### Lib (9):
- supabase/client, supabase/server
- schemas, types, utils
- email, email-templates (V1.2)
- sounds, parallax

---

## 📊 [DATABASE - SUPABASE]

### Tables:
- `profiles` — User Profile
- `capsules` — Briefe mit:
  - `id`, `user_id`, `title`
  - `content` (text)
  - `delivery_date`, `timezone`
  - `status` (draft/scheduled/delivered)
  - `images` (JSONB)
  - `audio_urls` (JSONB)
  - `created_at`, `updated_at`

### Storage:
- `capsule-media` bucket — für Bilder + Audio

---

## 🎨 [BRAND - AKTUELL]

**Version:** 1.1 — "The Soul Upgrade"

### Farben (V1.1):
| Name | HEX | Verwendung |
|------|-----|------------|
| Blood Wine | #5A1E24 | Primary CTA, Akzente |
| Antique Bone | #F9F3E6 | Background, Text |
| Obsidian Ink | #1C1917 | Dark Backgrounds |
| Parchment | #EDE4D8 | Cards, Secondary |

### Fonts:
- Headlines: Cormorant Garamond
- Body: System Sans
- Editor: Courier Prime

### Animationen (IMPLEMENTIERT):
| Animation | Trigger | Dauer |
|-----------|---------|-------|
| Ink-Dry | Versiegeln Klick | 2s |
| Matte Layer | nach 1s | 1.5s |
| Thud Sound | 100ms vor Stamp | 0.3s |
| Echo Sound | nach 2s | 0.8s |
| Stamp Drop | beim Versiegeln | 0.6s |

### "Die zwei Akte der Zeitreise":
- **Akt I (Versiegeln):** Ink-Dry, Thud + Echo, Matte Layer, Stamp
- **Akt II (Öffnen):** Dust Particles, Parallax, Siegel-Fragmente

---

## 📋 [FEATURES - STATUS]

### ✅ FERTIG:
- [x] Magic Link / "Digitaler Schlüssel" Auth
- [x] Dashboard mit Capsule Liste
- [x] Editor mit Font-Styles + Moods
- [x] Bilder-Upload
- [x] Voice Memo Aufnahme
- [x] Datum wählen + Quick-Select
- [x] Versiegeln mit Ink-Dry Animation
- [x] Countdown Timer
- [x] Delete Button
- [x] Status Badges
- [x] Toast Notifications
- [x] 404 Page
- [x] FAQ Page
- [x] Onboarding Tour
- [x] Password Reset
- [x] Privacy Page
- [x] Globaler Footer ("Gehütet von Alaa")
- [x] E-Mail Framework V1.2 (5 Templates)
- [x] Web Audio Sound Engine

### ⏳ IN ARBEIT:
- (none)

### ❌ OFFEN:
- [ ] Akt II Animation (Öffnen) - Dust + Parallax + Siegel-Fragmente
- [ ] Resend Email Integration (production ready)
- [ ] Cron Job für Reminder (7 Tage + 1 Tag vorher)

---

## 📌 [NÄCHSTE SCHRITTE]

### P1: Akt II Animation (Öffnen)
- Dust Particles Canvas animieren
- Parallax bei Capsule-Öffnung
- Siegel-Fragmente SVG Animation

### P2: Reminder Cron
- 7 Tage vor Lieferdatum
- 1 Tag vor Lieferdatum
- `sendCapsuleReminderEmail` triggern

### P3: Production Ready
- Resend API testen
- Vercel Deployment

---

## 🗂️ [DATEIEN - AKTUELL]

**Letztes Backup:** `backup-20260510-002907` branch

**Untracked (nicht in Git):**
- `.env.local` — Supabase Keys
- `node_modules/`
- `.next/`

**Dokumentation:**
- `BRAND.md` — Brand Guidelines V1.0
- `PRD.md` — Product Requirements
- `PROJECT_MAP.md` — dieses Dokument
- `DEPLOY.md` — Deployment Guide

---

**Status:** ✅ BRAND V1.1 IMPLEMENTIERT  
**Letzte Änderung:** 2026-05-10 00:45

*Gehütet & Erschaffen von Alaa | Message Future Me | 2026.*