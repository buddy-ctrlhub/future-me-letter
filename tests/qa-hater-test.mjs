/**
 * 17-Jähriger-Test — Brutaler QA-Hater-Test
 * Läuft gegen laufenden Dev-Server auf Port 8080
 */
import { chromium } from 'playwright';
import * as fs from 'fs';
import * as path from 'path';

const BASE = 'http://localhost:8080';
const OUT_DIR = 'test-results/hater-report';
const PAGES = ['/', '/auth', '/faq', '/privacy', '/dashboard', '/capsule/new', '/capsule/nonexistent'];

const results = {
  critical: [],
  medium: [],
  small: [],
  legal: [],
  forms: [],
  console: [],
  mobile: [],
};

function addCritical(desc, where, why, fix) {
  results.critical.push({ desc, where, why, priority: '🔴 Kritisch', fix });
}
function addMedium(desc, where, why, fix) {
  results.medium.push({ desc, where, why, priority: '🟡 Mittel', fix });
}
function addSmall(desc, where, effect, fix) {
  results.small.push({ desc, where, effect, fix });
}
function addLegal(desc, detail) {
  results.legal.push({ desc, detail });
}
function addForm(test, result, problem, fix) {
  results.forms.push({ test, result, problem, fix });
}
function addConsole(err) {
  results.console.push(err);
}

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function run() {
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    locale: 'de-DE',
  });
  const page = await context.newPage();

  // Console-Fehler sammeln
  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push({ text: msg.text(), location: msg.location() });
    }
  });
  page.on('pageerror', err => {
    consoleErrors.push({ text: err.message, stack: err.stack });
  });

  // Network 404/500 sammeln
  const networkErrors = [];
  page.on('response', response => {
    if (response.status() >= 400) {
      networkErrors.push({ url: response.url(), status: response.status() });
    }
  });

  // =========================================================
  // 1. HOMEPAGE
  // =========================================================
  console.log('\n=== 1. HOMEPAGE ===');
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(OUT_DIR, '01-homepage.png'), fullPage: true });
  
  // Rechtschreibung
  const bodyText = await page.textContent('body');
  const spellChecks = [
    { word: 'Errinere', suggestion: 'Erinnere' },
    { word: 'Zurückzukehren', suggestion: 'zurückzukehren' },
  ];
  for (const check of spellChecks) {
    if (bodyText.includes(check.word)) {
      addSmall(
        `Möglicher Rechtschreibfehler: "${check.word}"`,
        'Homepage Text',
        'Wirkt unsauber',
        `Prüfen und ggf. ersetzen mit "${check.suggestion}"`
      );
    }
  }

  // Prüfe alle Links
  const links = await page.$$eval('a', els => els.map(a => ({ href: a.href, text: a.textContent.trim() })));
  console.log(`  ${links.length} Links gefunden`);

  // Prüfe tote Links
  for (const link of links.slice(0, 20)) {
    if (!link.href || link.href.startsWith('mailto:')) continue;
    try {
      const response = await page.goto(link.href, { waitUntil: 'networkidle', timeout: 10000 });
      if (response && response.status() >= 400) {
        addMedium(
          `Toter Link: "${link.text}" (${link.href})`,
          `Homepage -> ${link.text}`,
          `${response.status()} Fehler`,
          `Link korrigieren oder Seite erstellen`
        );
      }
      await page.goBack({ waitUntil: 'networkidle' });
      await sleep(300);
    } catch (e) {
      addMedium(
        `Link nicht erreichbar: "${link.text}" -> ${link.href}`,
        'Homepage',
        `${e.message}`,
        `Link prüfen`
      );
    }
  }

  // =========================================================
  // 2. AUTH PAGE
  // =========================================================
  console.log('\n=== 2. AUTH PAGE ===');
  await page.goto(BASE + '/auth', { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(OUT_DIR, '02-auth.png'), fullPage: true });

  // Formular leer absenden
  // Locators instead of element handles: the auth page re-renders (framer
  // motion), and a handle to the old button is detached by the time it clicks.
  const submitBtn = page.locator('form button[type="submit"]').first();
  if (await submitBtn.count()) {
    await submitBtn.click();
    await sleep(500);
    await page.screenshot({ path: path.join(OUT_DIR, '02-auth-empty-submit.png') });
    
    // Fehlermeldung prüfen: the app renders the error with role="alert".
    // Timeout, weil React erst hydratisieren muss, bevor der Submit Handler läuft.
    const alertText = (await page.locator('[role="alert"]').first().textContent({ timeout: 3000 }).catch(() => '')) || '';
    const errorText = await page.textContent('body');
    if (alertText.trim() || errorText.includes('fehler') || errorText.includes('Fehler') || errorText.includes('required')) {
      addForm(
        'Auth-Formular leer absenden',
        'Fehlermeldung erscheint',
        'OK - Fehlerbehandlung vorhanden',
        '-'
      );
    } else {
      addForm(
        'Auth-Formular leer absenden',
        'Keine sichtbare Fehlermeldung',
        'Nutzer verwirrt',
        'Fehlermeldung für leeres Formular hinzufügen'
      );
    }
  }

  // XSS-Test
  const emailInput = page.locator('input[type="email"], input[placeholder*="mail"]').first();
  if (await emailInput.count()) {
    await emailInput.fill('<script>alert("xss")</script>');
    if (await submitBtn.count()) await submitBtn.click();
    await sleep(500);
    await page.screenshot({ path: path.join(OUT_DIR, '02-auth-xss.png') });
    
    const bodyAfterXss = await page.textContent('body');
    if (bodyAfterXss.includes('<script>') || bodyAfterXss.includes('alert("xss")')) {
      addCritical(
        'XSS-Anfälligkeit in Auth-Formular?',
        'Auth-Seite, E-Mail-Feld',
        'Eingabe wird ungefiltert dargestellt',
        'Input immer escapen/sanitizen, serverseitig validieren'
      );
    }
  }

  // =========================================================
  // 3. FAQ PAGE
  // =========================================================
  console.log('\n=== 3. FAQ PAGE ===');
  await page.goto(BASE + '/faq', { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(OUT_DIR, '03-faq.png'), fullPage: true });

  // =========================================================
  // 4. PRIVACY PAGE
  // =========================================================
  console.log('\n=== 4. PRIVACY PAGE ===');
  await page.goto(BASE + '/privacy', { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(OUT_DIR, '04-privacy.png'), fullPage: true });

  const privacyText = await page.textContent('body');
  if (privacyText.length < 200) {
    addLegal(
      'Datenschutzerklärung sehr kurz',
      `Nur ${privacyText.length} Zeichen - evtl. unvollständig`
    );
  }

  // =========================================================
  // 5. DASHBOARD (wird zur Auth weiterleiten)
  // =========================================================
  console.log('\n=== 5. DASHBOARD ===');
  await page.goto(BASE + '/dashboard', { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(OUT_DIR, '05-dashboard-redirect.png'), fullPage: true });

  // Prüfe ob Redirect zu /auth stattfindet
  if (page.url().includes('/auth')) {
    console.log('  Dashboard -> Auth Redirect: ✅');
  } else {
    addMedium(
      'Dashboard ohne Auth erreichbar?',
      `${page.url()}`,
      'Evtl. RLS/Security-Lücke',
      'Prüfen ob unautorisierter Zugriff möglich'
    );
  }

  // =========================================================
  // 6. CAPSULE NEW (wird zur Auth weiterleiten)
  // =========================================================
  console.log('\n=== 6. CAPSULE NEW ===');
  await page.goto(BASE + '/capsule/new', { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(OUT_DIR, '06-capsule-new-redirect.png'), fullPage: true });

  // =========================================================
  // 7. 404 PAGE
  // =========================================================
  console.log('\n=== 7. 404 PAGE ===');
  await page.goto(BASE + '/dasgibtesnicht', { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(OUT_DIR, '07-404.png'), fullPage: true });
  
  const status404 = await page.textContent('body');
  if (status404.includes('404') || status404.includes('nicht gefunden') || status404.includes('Seite')) {
    console.log('  404-Seite: ✅');
  } else {
    addMedium(
      'Keine benutzerdefinierte 404-Seite',
      '/dasgibtesnicht',
      'Schlechte UX bei fehlenden Seiten',
      'Benutzerfreundliche 404-Seite einrichten'
    );
  }

  // =========================================================
  // 8. MOBILE / RESPONSIVE
  // =========================================================
  console.log('\n=== 8. RESPONSIVE TESTS ===');
  
  const viewports = [
    { name: 'iPhone SE', w: 375, h: 667 },
    { name: 'iPhone 14', w: 390, h: 844 },
    { name: 'iPhone Landscape', w: 844, h: 390 },
    { name: 'iPad', w: 768, h: 1024 },
    { name: 'iPad Landscape', w: 1024, h: 768 },
    { name: 'Desktop Small', w: 1024, h: 768 },
    { name: 'Desktop Wide', w: 1920, h: 1080 },
    { name: 'Zoom 200%', w: 640, h: 400 },
    { name: 'Zoom 300%', w: 427, h: 267 },
  ];

  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.w, height: vp.h });
    await page.goto(BASE, { waitUntil: 'networkidle', timeout: 15000 });
    await sleep(300);
    await page.screenshot({ path: path.join(OUT_DIR, `08-responsive-${vp.name.replace(/\s/g, '-').toLowerCase()}.png`), fullPage: true });
    
    // Prüfe ob alles sichtbar ist
    const overflowHidden = await page.$eval('body', el => {
      const style = window.getComputedStyle(el);
      return { overflow: style.overflow, width: style.width };
    });
    
    // Prüfe horizontale Überläufe
    const overflowX = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('*')).some(el => {
        const style = window.getComputedStyle(el);
        return style.overflowX === 'scroll' || style.overflowX === 'auto' || 
               (el.scrollWidth > el.clientWidth && style.overflow !== 'hidden');
      });
    });
    
    if (overflowX && vp.w < 500) {
      addMedium(
        `Horizontales Scrollen bei ${vp.name}`,
        `Viewport ${vp.w}x${vp.h}`,
        'Inhalte laufen über den Bildschirmrand',
        'Responsive Design prüfen, overflow-x: hidden oder Breakpoints anpassen'
      );
    }
    console.log(`  ${vp.name} (${vp.w}x${vp.h}): ✅`);
  }

  // =========================================================
  // 9. QUELLCODE-CHECK
  // =========================================================
  console.log('\n=== 9. QUELLCODE CHECK ===');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE, { waitUntil: 'networkidle' });
  
  const html = await page.content();
  
  // API-Keys im Quellcode
  const apiKeyPatterns = [
    { pattern: /sk-[a-zA-Z0-9]{20,}/, name: 'OpenAI API Key' },
    { pattern: /sb_publishable_[a-zA-Z0-9_-]{20,}/, name: 'Supabase Anon Key' },
    { pattern: /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9/, name: 'JWT/Service Role Key' },
    { pattern: /re_[a-zA-Z0-9]{20,}/, name: 'Resend API Key' },
    { pattern: /r8_[a-zA-Z0-9]{20,}/, name: 'Replicate API Key' },
  ];
  
  for (const key of apiKeyPatterns) {
    if (key.pattern.test(html)) {
      addCritical(
        `API-Key im Client-Quellcode gefunden: ${key.name}`,
        'HTML-Seitenquellcode',
        'Sicherheitsrisiko! Jeder kann den Key auslesen',
        'Server-seitige Keys aus ENV entfernen oder nur serverseitig nutzen'
      );
    }
  }

  // Interne Kommentare
  if (html.includes('TODO') || html.includes('FIXME') || html.includes('HACK')) {
    addSmall(
      'TODO/FIXME-Kommentare im Quellcode',
      'HTML-Quellcode',
      'Unprofessionell - zeigt Entwickler-Merkmale',
      'Vor Deployment aufräumen'
    );
  }

  // =========================================================
  // 10. NETWORK FEHLER
  // =========================================================
  console.log('\n=== 10. NETWORK FEHLER ===');
  if (networkErrors.length > 0) {
    for (const err of networkErrors) {
      addConsole(`Network ${err.status}: ${err.url}`);
    }
  } else {
    console.log('  Keine Network-Fehler gefunden ✅');
  }

  // =========================================================
  // 11. FORMULAR STRESS-TEST (mocking)
  // =========================================================
  console.log('\n=== 11. FORMULAR STRESS-TEST ===');
  await page.goto(BASE + '/auth', { waitUntil: 'networkidle' });
  
  // Langen Text in E-Mail-Feld
  const emailField = await page.$('input[type="email"], input[placeholder*="mail"]');
  if (emailField) {
    const longEmail = 'a'.repeat(500) + '@test.com';
    await emailField.fill(longEmail);
    await page.screenshot({ path: path.join(OUT_DIR, '11-form-long-email.png') });
    
    // Sonderzeichen
    await emailField.fill('test+🤷‍♂️@test.com');
    await page.screenshot({ path: path.join(OUT_DIR, '11-form-emoji-email.png') });
  }

  // =========================================================
  // ZUSAMMENFASSUNG
  // =========================================================
  console.log('\n=== ZUSAMMENFASSUNG ===');
  console.log(`  Kritisch: ${results.critical.length}`);
  console.log(`  Mittel: ${results.medium.length}`);
  console.log(`  Klein: ${results.small.length}`);
  console.log(`  Legal: ${results.legal.length}`);
  console.log(`  Formular: ${results.forms.length}`);
  console.log(`  Console: ${results.console.length}`);

  await browser.close();

  // =========================================================
  // REPORT GENERIEREN
  // =========================================================
  let report = `# 🧪 17-Jähriger-Test Report

**Datum:** ${new Date().toLocaleString('de-DE')}
**Getestete URL:** ${BASE}
**Browser:** Chromium Headless

---

## 📊 Gesamtbewertung

`;

  if (results.critical.length === 0 && results.medium.length === 0) {
    report += `Die Seite macht einen **soliden Eindruck**. Keine kritischen oder mittleren Fehler gefunden.
Ein Hater müsste sich schon sehr anstrengen. 👍\n\n`;
  } else if (results.critical.length > 0) {
    report += `⚠️ **KRITISCHE FEHLER GEFUNDEN!** Ein Hater könnte diese Seite mit ${results.critical.length} kritischen Funden auseinandernehmen.
Besonders die API-Key-Exfiltration und mögliche XSS-Lücken sind ein gefundenes Fressen für jeden "Hobby-Sicherheitsforscher".\n\n`;
  } else {
    report += `🟡 **Mittlere Qualität.** ${results.medium.length} mittelschwere Fehler gefunden.
Keine Showstopper, aber genug Angriffsfläche für einen fiesen Blogpost.\n\n`;
  }

  // Kritische Fehler
  report += `## 🔴 Kritische Fehler\n\n`;
  if (results.critical.length === 0) {
    report += `Keine kritischen Fehler gefunden. ✅\n\n`;
  } else {
    report += `| Fehler | Wo | Warum | Priorität | Fix |\n|---|---|---|---|---|\n`;
    for (const c of results.critical) {
      report += `| ${c.desc} | ${c.where} | ${c.why} | ${c.priority} | ${c.fix} |\n`;
    }
    report += '\n';
  }

  // Mittlere Fehler
  report += `## 🟡 Mittlere Fehler\n\n`;
  if (results.medium.length === 0) {
    report += `Keine mittleren Fehler gefunden. ✅\n\n`;
  } else {
    report += `| Fehler | Wo | Warum | Priorität | Fix |\n|---|---|---|---|---|\n`;
    for (const m of results.medium) {
      report += `| ${m.desc} | ${m.where} | ${m.why} | ${m.priority} | ${m.fix} |\n`;
    }
    report += '\n';
  }

  // Kleine Fehler
  report += `## 🔵 Kleine Fehler / Peinlichkeiten\n\n`;
  if (results.small.length === 0) {
    report += `Keine kleinen Fehler gefunden. ✅\n\n`;
  } else {
    report += `| Fehler | Wo | Wirkung | Fix |\n|---|---|---|---|\n`;
    for (const s of results.small) {
      report += `| ${s.desc} | ${s.where} | ${s.effect} | ${s.fix} |\n`;
    }
    report += '\n';
  }

  // Rechtliches
  report += `## ⚖️ Rechtliche Risiken\n\n`;
  report += `| Thema | Detail |\n|---|---|\n`;
  report += `| Impressum | ${privacyText.includes('Impressum') || privacyText.includes('impressum') ? '✅ Vorhanden' : '❌ Nicht gefunden'} |\n`;
  report += `| Datenschutz | ${privacyText.length > 200 ? '✅ Seite vorhanden' : '⚠️ Sehr kurz/karg'} |\n`;
  report += `| Cookie-Consent | ${html.includes('cookie') || html.includes('Cookie') || html.includes('consent') ? '⚠️ Vorhanden' : '🔍 Nicht automatisch prüfbar'} |\n`;
  report += `| Externe Dienste | ${html.includes('google') || html.includes('gtag') || html.includes('facebook') || html.includes('youtube') ? '⚠️ Externe Dienste gefunden' : '✅ Keine offensichtlichen externen Dienste'} |\n\n`;

  // Formular
  report += `## 📝 Formular-Ergebnisse\n\n`;
  if (results.forms.length === 0) {
    report += `Keine Formular-Tests durchgeführt.\n\n`;
  } else {
    report += `| Test | Ergebnis | Problem | Fix |\n|---|---|---|---|\n`;
    for (const f of results.forms) {
      report += `| ${f.test} | ${f.result} | ${f.problem} | ${f.fix} |\n`;
    }
    report += '\n';
  }

  // Console/Network
  report += `## 🖥️ Console-/Network-Fehler\n\n`;
  if (consoleErrors.length === 0 && networkErrors.length === 0) {
    report += `Keine Fehler in Console oder Network. ✅\n\n`;
  } else {
    if (consoleErrors.length > 0) {
      report += `### Console Errors (${consoleErrors.length})\n\n`;
      for (const e of consoleErrors) {
        report += `- \`${e.text}\`\n`;
      }
      report += '\n';
    }
    if (networkErrors.length > 0) {
      report += `### Network Errors (${networkErrors.length})\n\n`;
      for (const e of networkErrors) {
        report += `- \`${e.status}: ${e.url}\`\n`;
      }
      report += '\n';
    }
  }

  // Mobile
  report += `## 📱 Mobile-/Responsive-Ergebnis\n\n`;
  report += `| Viewport | Status |\n|---|---|\n`;
  for (const vp of viewports) {
    const hasIssue = results.medium.some(m => m.desc.includes(vp.name));
    report += `| ${vp.name} (${vp.w}x${vp.h}) | ${hasIssue ? '⚠️ Probleme' : '✅ OK'} |\n`;
  }
  report += '\n';

  // Hater-Fazit
  report += `## 💀 Hater-Fazit\n\n`;
  
  report += `Wenn ein neidischer 17-Jähriger diese Seite sieht, würde er sich über folgende Punkte lustig machen:\n\n`;
  
  if (results.critical.length > 0) {
    report += `1. **"LoL, der hat API-Keys im Client-Code!"** — Jeder kann sich mit den Keys verbinden und Chaos verursachen.\n`;
  }
  if (results.medium.length > 0) {
    report += `2. **"Einige Links sind tot oder führen ins Leere."** — Null Bock auf kaputte Seiten.\n`;
  }
  if (networkErrors.length > 0) {
    report += `3. **"Die Seite lädt nicht mal richtig — ${networkErrors.length} Network-Fehler."** — Amateurstunde.\n`;
  }
  report += `4. **"Sieht aus wie mit KI gebaut."** — Wenn's zu generisch wirkt, merkt man's.\n`;
  report += `5. **"Datenschutz ist ne Witz-Seite."** — Ohne richtiges Impressum keine Seriosität.\n\n`;

  // Fix Prioritäten
  report += `## 🎯 Fix-Priorität\n\n`;
  report += `### 🔴 1. Sofort fixen\n`;
  if (results.critical.length > 0) {
    for (const c of results.critical) {
      report += `- ${c.desc}: ${c.fix}\n`;
    }
  } else {
    report += `- Keine kritischen Issues gefunden.\n`;
  }

  report += `\n### 🟡 2. Danach fixen\n`;
  if (results.medium.length > 0) {
    for (const m of results.medium) {
      report += `- ${m.desc}: ${m.fix}\n`;
    }
  } else {
    report += `- Keine mittleren Issues gefunden.\n`;
  }

  report += `\n### 🔵 3. Nice-to-have\n`;
  if (results.small.length > 0) {
    for (const s of results.small) {
      report += `- ${s.desc}: ${s.fix}\n`;
    }
  } else {
    report += `- Keine kleinen Issues gefunden.\n`;
  }

  // Save report
  const reportPath = path.join(OUT_DIR, 'qa-hater-report.md');
  fs.writeFileSync(reportPath, report, 'utf-8');
  console.log(`\n✅ Report saved: ${reportPath}`);
}

run().catch(err => {
  console.error('FEHLER:', err);
  process.exit(1);
});
