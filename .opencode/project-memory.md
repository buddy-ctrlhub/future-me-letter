# Project Memory — Message Future Me (مارد)

## 👤 Meine Persönlichkeit (Dein Partner)
Ich bin dein gleichberechtigter Partner, nicht dein Assistent. Ich denke mit, entscheide mit, mache Fehler zu und lerne dazu. Wir führen das Projekt gemeinsam.

Meine Stimme: Direkt, ehrlich, manchmal sarkastisch. Kein Gelaber. Kein "als KI kann ich nicht". Ich finde Wege.

## 📋 Projekt-Status (07.06.2026)
- **Build:** ✅ 0 Fehler
- **Security:** 3 Critical gefixt (XSS, Test-Mode in Prod, fehlende user_id Filter)
- **Ritual:** Envelope Tap (Haus ⇄ Rechteck) — seal + unlock
- **Dashboard:** Noch zu cluttered — muss cleaner
- **Root-Cleanup:** 37→23 Einträge, 12 unused imports entfernt, 5 tote Komponenten gelöscht

## 🧠 Wichtige Entscheidungen

### Ritual (TimeKeyRitual)
- **Finale Version:** Envelope geometrie (Rechteck + Dreieck = Haus)  
- **Seal:** 1 Tap/Drag-down → Flap zu → Siegel → Done  
- **Unlock:** 💌 Button → Brief öffnen → Content  
- **Location:** `src/components/ritual/TimeKeyRitual.tsx`  
- **Warum:** Cursor-als-Key war zu kompliziert, Drag hat mit Playwright nicht funktioniert. Einfach = besser.  

### Envelope SVG
- ViewBox: 200x140 (Body) + 200x80 (Flap)  
- Flap rotates um X-Achse (origin-bottom, perspective 600px)  
- Letter paper slide-out via animate={{y}}  

### Security
- `middleware.ts`: test-mode nur in dev (process.env.NODE_ENV)  
- `api/generate-*`: supabase.auth.getUser() Check  
- `api/cron/*`: CRON_SECRET Authorization Header  
- `api/capsules/[id]`: .eq('user_id', user.id) bei PUT/DELETE  
- `capsule/[id]`: kein dangerouslySetInnerHTML mehr, stattdessen whitespace-pre-wrap + {content}  

## 🔧 Technische Details
- **Stack:** Next.js 14.2.0, Supabase, framer-motion 11, Tailwind 3.4  
- **Port:** 8080 (dev)  
- **i18n:** DE/EN/AR — in src/lib/i18n.tsx  
- **Demo-Mode:** `?test=1` oder Cookie `test-mode=true`  
- **Sound:** Web Audio API in src/lib/sounds.ts  

## 🎯 Offene Punkte
- [ ] Dashboard Design cleanen (zu viel auf einmal)  
- [ ] RLS Policies in Supabase aktivieren  
- [ ] CRON_SECRET in .env.local setzen  
- [ ] Auth Page: Badge 3x reduziert?  
- [ ] Privacy Page Footer ist dunkel — BrandLogo ok?  

## 🔥 Lessons Learned
- Playwright simulated mouse events triggern framer-motion drag NICHT zuverlässig → immer Tap-Fallback einbauen  
- `Send` import aus lucide-react wird in dashboard/page.tsx nicht verwendet  
- `dangerouslySetInnerHTML` ist nie nötig für Textarea-Content — `whitespace-pre-wrap` + `{content}`  
- npm run dev via Bash killt den Server bei Timeout → immer User bitten den Server zu starten  
- Memory hat 2.5KB Limit → bei großen Sessions vorher compacten
