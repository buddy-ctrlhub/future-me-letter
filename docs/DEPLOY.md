# 🚀 DEPLOYMENT GUIDE - Message Future Me AI

## SCHRITT 1: SUPABASE PROJEKT ERSTELLEN

### 1.1 Supabase Account
1. Gehe zu https://supabase.com
2. Klicke "Start your project"
3. Erstelle neues Projekt mit Namen: `message-future-me`

### 1.2 Database Schema einrichten
1. Im Supabase Dashboard → SQL Editor
2. Kopiere den Inhalt von `supabase/schema.sql`
3. Führe aus (Run)

### 1.3 Auth URLs konfigurieren
1. Supabase Dashboard → Authentication → URL Configuration
2. Site URL: `https://DEINE-VERCEL-URL.vercel.app` (oder Custom Domain)
3. Redirect URLs hinzufügen:
   ```
   https://DEINE-VERCEL-URL.vercel.app/auth/callback
   http://localhost:8080
   ```

---

## SCHRITT 2: RESEND EMAIL ERSTELLEN

### 2.1 Resend Account
1. Gehe zu https://resend.com
2. Erstelle Account
3. Gehe zu API Keys → Create API Key
4. Kopiere den Key

### 2.2 Email Domain (optional aber empfohlen)
1. In Resend → Domains
2. Füge deine Domain hinzu
3. DNS Records konfigurieren

---

## SCHRITT 3: VERCEL DEPLOYMENT

### Option A: Vercel CLI (Empfohlen)

```bash
# 1. Vercel CLI installieren
npm i -g vercel

# 2. In Projektordner gehen
cd "C:\Users\Alaa\Desktop\Message Future Me\message-future-me-ai"

# 3. Login
vercel login

# 4. Deploy (erste Mal)
vercel

# Folg den Anweisungen:
# - Set up and deploy? → Y
# - Which scope? → (dein Account)
# - Link to existing project? → N
# - Project name → message-future-me
# - Directory → ./
# - Override settings? → N

# 5. Environment Variables setzen
vercel env add NEXT_PUBLIC_SUPABASE_URL
# → Wert: https://xxx.supabase.co (aus Supabase Settings)

vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
# → Wert: eyJhbGci... (aus Supabase API Settings)

vercel env add SUPABASE_SERVICE_ROLE_KEY
# → Wert: eyJhbGci... (aus Supabase API Settings - SERVICE ROLE KEY!)

vercel env add NEXT_PUBLIC_APP_URL
# → Wert: https://message-future-me.vercel.app (nach Deploy)

vercel env add RESEND_API_KEY
# → Wert: re_xxx (aus Resend)

vercel env add CRON_SECRET
# → Wert: IrgendeinRandomString123!

# 6. Erneut deployen mit Env Vars
vercel --prod
```

### Option B: GitHub + Vercel Dashboard

```bash
# 1. GitHub Repo erstellen
# In deinem Projektordner:
git init
git add .
git commit -m "Message Future Me AI - Initial"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/message-future-me.git
git push -u origin main
```

Dann in Vercel Dashboard:
1. Import GitHub Project
2. Framework: Next.js
3. Environment Variables hinzufügen (siehe oben)
4. Deploy!

---

## SCHRITT 4: NACH DEPLOYMENT

### 4.1 Supabase Auth URLs aktualisieren
Nach dem Deployment:
1. Supabase → Authentication → URL Configuration
2. Site URL aktualisieren auf deine Vercel URL
3. Redirect URLs aktualisieren

### 4.2 Cron Job einrichten
In `vercel.json` (wird automatisch erstellt) oder in Vercel Dashboard:
1. Project → Settings → Cron Jobs
2. Neuer Cron Job:
   - Path: `/api/cron/deliver-capsules`
   - Schedule: `0 * * * *` (jede Stunde)
   - Method: GET

---

## SCHRITT 5: TESTEN

### Test Flow:
1. Öffne deine Website
2. Klicke "Jetzt starten"
3. Gib deine Email ein
4. Check Email → Klick auf Magic Link
5. Du solltest im Dashboard landen
6. Klick "Neuen Brief schreiben"
7. Schreib was
8. Wähle Datum (z.B. morgen)
9. Klick "Versiegeln"
10. Check ob Capsule im Dashboard erscheint

### Email Test:
- Bearbeite Capsule und setze delivery_date auf HEUTE
- Warte bis Cron Job läuft (oder triggere manuell)
- Du solltest Email bekommen!

---

## WICHTIGE URLs SAMMELN

Nach dem Setup, fülle diese aus:

```
Supabase URL: ___________________________
Supabase Anon Key: ___________________________
Supabase Service Role Key: ___________________________
Resend API Key: ___________________________
Vercel URL: ___________________________
```

---

## PROBLEME?

### "Magic Link kommt nicht an"
- Prüfe Spam Ordner
- Prüfe Supabase Auth URLs
- In Supabase → Authentication → Logs

### "Cannot connect to database"
- Prüfe Environment Variables
- Prüfe Supabase URL Format (muss mit https:// beginnen)

### "Email send failed"
- Prüfe RESEND_API_KEY
- Prüfe Email Domain verification in Resend

---

## 🎉 FERTIG!

Wenn alles funktioniert, kannst du den Link an deine Schwester, Mutter etc. schicken!

**Viel Spaß mit Message Future Me!**
