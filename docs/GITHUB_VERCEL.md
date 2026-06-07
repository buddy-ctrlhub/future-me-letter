# GitHub + Vercel Deployment

## SCHRITT 1: GitHub Repository erstellen

### Option A: Über GitHub Website

1. Gehe zu https://github.com
2. Klicke "New repository"
3. Name: `message-future-me`
4. Private oder Public: Private (empfohlen)
5. NICHT "Initialize repository"
6. Klicke "Create repository"

### Option B: GitHub CLI (falls installiert)

```bash
gh auth login
gh repo create message-future-me --private --source=. --push
```

---

## SCHRITT 2: Code zu GitHub pushen

Öffne Terminal (PowerShell) im Projektordner:

```bash
cd "C:\Users\Alaa\Desktop\Message Future Me\message-future-me-ai"

# Git initialisieren
git init

# Alle Dateien hinzufügen
git add .

# Commit erstellen
git commit -m "Message Future Me - Complete AI Build"

# Remote hinzufügen (ERSETZE DEIN-USERNAME)
git remote add origin https://github.com/DEIN-USERNAME/message-future-me.git

# Push zu GitHub
git branch -M main
git push -u origin main
```

---

## SCHRITT 3: Vercel Deployment

1. Gehe zu https://vercel.com
2. Klicke "Add New → Project"
3. Importiere das GitHub Repository `message-future-me`
4. Framework: Next.js (wird automatisch erkannt)
5. **Environment Variables** hinzufügen:

   | Variable | Wert |
   |----------|------|
   | NEXT_PUBLIC_SUPABASE_URL | https://fogtjmfyfdmzdvmmlzls.supabase.co |
   | NEXT_PUBLIC_SUPABASE_ANON_KEY | eyJhbGci... (steht in .env.local) |
   | SUPABASE_SERVICE_ROLE_KEY | eyJhbGci... (steht in .env.local) |
   | RESEND_API_KEY | re_hYYEMA5V_NR5NocJjVBvBHRY8rAwnbzHi |
   | NEXT_PUBLIC_APP_URL | DEINE-VERCEL-URL (nach Deployment) |
   | CRON_SECRET | message-future-me-secret-2026 |

6. Klicke "Deploy"

---

## SCHRITT 4: Nach Deployment

### 4.1 Vercel URL kopieren
Nach Deployment erscheint eine URL wie:
`https://message-future-me-xxx.vercel.app`

### 4.2 Supabase Auth URLs aktualisieren
1. Gehe zu https://supabase.com
2. Projekt `message-future-me` → Authentication → URL Configuration
3. Site URL: `https://message-future-me-xxx.vercel.app` (DEINE URL!)
4. Redirect URLs hinzufügen:
   ```
   https://message-future-me-xxx.vercel.app/auth/callback
   https://message-future-me-xxx.vercel.app/dashboard
   ```

### 4.3 .env.local aktualisieren
Öffne `.env.local` und ändere:
```
NEXT_PUBLIC_APP_URL=https://message-future-me-xxx.vercel.app
```

Dann:
```bash
vercel env pull .env.local
vercel --prod
```

---

## 🎉 FERTIG!

Deine App ist jetzt LIVE unter:
`https://message-future-me-xxx.vercel.app`

Schick den Link an deine Schwester, Mutter und alle die eine Nachricht an sich selbst schreiben wollen! 🚀
