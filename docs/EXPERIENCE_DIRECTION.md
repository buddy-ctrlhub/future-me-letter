# Experience Direction — Message Future Me

Verbindliche kreative Richtung für den Kern der Website: das Schreiben, Versiegeln und Öffnen eines Briefs an das zukünftige Ich. Dieses Dokument schlägt jede andere Referenz (BRAND.md, alte Ritual-Specs), wo sie sich widersprechen.

---

## 1. Creative Direction Statement

**Die Website ist kein Interface. Sie ist ein Gegenstand.**

Ein Brief, der ein Jahr wartet, ist im echten Leben nichts Spektakuläres: Papier, ein Umschlag, ein Datum. Seine Kraft liegt nicht in Dramatik, sondern in Verbindlichkeit — er ist zu, und er bleibt zu. Genau diese Eigenschaft übersetzen wir: **Die Experience behandelt den Brief wie ein physisches Objekt mit Gewicht, Widerstand und Material.** Nichts Wichtiges geschieht von selbst. Wer den Brief öffnen will, muss ihn öffnen.

Drei Leitsätze:

1. **Verdient, nicht geliefert.** Der Moment des Lesens ist das Produkt. Er wird durch Handlung erreicht, nie durch Zuschauen. Jeder automatische Übergang an einer bedeutsamen Stelle ist ein Designfehler.
2. **Zurückhaltung ist die Ästhetik.** Wenig UI, wenig Text, keine konkurrierenden Elemente. Papier, Wachs, Licht und Schatten tragen die Szene. Was nicht zum Brief gehört, verschwindet.
3. **Editorial, nicht Poesiealbum.** Die Sprache beschreibt präzise, was ist — und lässt die Emotion beim Leser entstehen, statt sie ihm vorzuschreiben. Kein Satz darf klingen, als stünde er auf einem Kalenderblatt.

Referenzgefühl: das Auspacken eines gut gebundenen Buchs; das Aufziehen einer alten Schreibtischschublade. Nicht: App-Onboarding, Marketing-Landingpage, Spiel.

---

## 2. Tonalität

### Regeln

- Kurze Hauptsätze. Konkrete Substantive (Brief, Datum, Siegel, Papier) statt abstrakter (Reise, Moment, Selbst).
- Emotion durch Faktum, nicht durch Adjektiv: *„Der Brief bleibt zu. Ein Jahr lang."* schlägt *„Ein magischer Moment nur für dich."*
- Nie den Leser über sein eigenes Gefühl belehren („du wirst überrascht sein", „ein anderer du"). Der Leser weiß selbst, was mit ihm passiert.
- Imperative im Ritual sind knapp und ruhig: „Brich das Siegel." — nicht „Jetzt darfst du das Siegel brechen!"
- Kein Ausrufezeichen im Kern-Flow. Keine rhetorischen Fragen als Überschrift im Ritual.
- Du-Anrede, durchgängig. Erwachsen, auf Augenhöhe.

### Beispieltexte (DE — EN/AR werden nach Freigabe im selben Ton nachgezogen)

**Hero (Landing)**

> **Schreib etwas, das wartet.**
> Ein Brief an dich selbst. Versiegelt bis zu dem Tag, den du bestimmst. Dann kommt er an — per E-Mail, ungeöffnet.

*(ersetzt: „Irgendwann später — du weißt nicht wann, nicht wo, nicht wie du dann drauf bist — sitzt ein anderer du da…")*

**Intro / Wie es funktioniert**

> Du schreibst. Du wählst ein Datum. Du versiegelst.
> Danach ist der Brief nicht mehr zu haben — bis zu diesem Tag. Das ist der ganze Mechanismus, und er ist ernst gemeint.

**Vor dem Versiegeln (Editor, letzter Schritt)**

> Lies noch einmal. Danach ist der Brief unterwegs — und du bist nur noch der Empfänger.

**Ritual: Öffnen (Zwischentexte, je Phase)**

> Dein Brief ist da. Nimm ihn auf.
> Das Siegel ist alt geworden. Reib es auf, bis es nachgibt.
> Zieh die Lasche. Langsam reicht.
> Nimm den Brief heraus.
> *(Stille — kein Text zwischen Entfalten und Lesen.)*

**Nach dem Lesen (Abschluss, dezent)**

> Geschrieben am {Datum}. Er hat gewartet.

**Gesperrter Brief (zu früh geöffnet)**

> Noch nicht. Dieser Brief öffnet sich am {Datum} — vorher hält das Siegel.

**Leerer Zustand (Dashboard)**

> Hier liegt noch nichts. Der erste Brief ist der schwerste — er braucht nur einen Satz.

---

## 3. Interaktionskonzept: Das Öffnen

Grundprinzip: **fünf Handlungen, null Automatik.** Jede Phase beginnt erst, wenn der Nutzer die vorherige abgeschlossen hat. Fortschritt innerhalb einer Phase ist kontinuierlich (an die Geste gekoppelt), nicht binär. Loslassen pausiert; nichts springt vorwärts.

**Bühne:** dunkler, ruhiger Raum (bestehende `--ritual-*`-Palette). Eine Lichtquelle von schräg oben. Der Brief liegt im Halbschatten. Kein Header, keine Navigation, kein Fortschrittsbalken — nur ein stiller Ausweg (siehe §7).

### Phase 1 — Aufnehmen
Der Umschlag liegt flach, leicht angeschnitten am unteren Bildrand. Der Nutzer **zieht ihn ins Licht** (Drag nach oben, ~40 % Bildschirmhöhe). Während des Zugs richtet er sich perspektivisch auf und der Schatten wandert. Bei Loslassen unter der Schwelle gleitet er träge zurück (nicht federnd — Papier, kein Gummi). Ab der Schwelle rastet er sanft in Leseposition.
- Maus: Drag. Touch: Drag. Zusätzlich reagiert der gehaltene Umschlag minimal auf Pointer-Position (≤3° Neigung) — er liegt „in der Hand".

### Phase 2 — Siegel brechen
Das Wachssiegel trägt das Prägedatum. Der Nutzer **reibt/kratzt** darüber (wiederholte Wischbewegungen auf dem Siegel). Ein interner Zähler summiert Strichlänge; nötig sind ~3–4 bewusste Striche.
- Nach Strich 1: Haarriss, leiser Knack.
- Nach Strich 2–3: Risse verzweigen sich, feine Wachskrümel lösen sich und fallen (Partikel mit Gravitation).
- Letzter Strich: das Siegel bricht in 2–3 Schollen, die abfallen. Tiefer Knack, spürbare Haptik (Vibration, mobil).
- Zu schnelles „Schrubben" zählt weniger (Velocity-Dämpfung): Sorgfalt schlägt Hektik.

### Phase 3 — Lasche aufziehen
Die Umschlagklappe hat eine greifbare Ecke. Der Nutzer **zieht sie entlang ihres Bogens auf** (Drag folgt einem Pfad, Öffnungswinkel = Fortschritt). Widerstand steigt zur Mitte und löst sich auf den letzten 20 % — das „Nachgeben" von Papier. Loslassen: die Klappe sinkt langsam zurück, Fortschritt bleibt zu 60 % erhalten (kein Bestrafen, aber kein Geschenk).

### Phase 4 — Brief herausziehen
Der Briefbogen schaut einen Fingerbreit heraus. Ein **langer, kontinuierlicher Zug** (eine Geste, ~60 % Bildschirmhöhe) zieht ihn aus dem Umschlag; Papier-Gleitgeräusch koppelt an die Zuggeschwindigkeit. Der leere Umschlag sinkt aus dem Fokus (Tiefenunschärfe), sobald der Bogen frei ist.

### Phase 5 — Entfalten
Der Bogen ist zweifach gefaltet. **Jede Falte wird einzeln aufgezogen** (kurzer Drag von der Falzkante nach außen; zwei Gesten). Mit der letzten Falte kommt Licht auf das Papier, die Schrift wird lesbar. Dann: nichts mehr. Kein Konfetti, keine Auto-Scrolls — nur der Brief, das Datum, die Worte. Die DustParticles steigen einmalig, kaum sichtbar, auf.

**Lesen:** Vollbild-Papier, Typo im Brief-Stil (Serif/Typewriter je nach Verfasser-Wahl), UI komplett ausgeblendet. Erst bei Scroll-Ende oder Pointer-Ruhe > 2 s blendet unten eine stille Leiste ein (zurück, drucken, teilen).

---

## 4. Microinteractions (Spezifikation)

| Geste | Eingabe | Fortschrittslogik | Feedback |
|---|---|---|---|
| Ziehen (Phase 1, 4) | Pointer-Drag vertikal | linear an Weg gekoppelt, Dämpfung 0.85 beim Loslassen | Schattenwurf wandert, Parallaxe ±3°, Papier-Gleiten (Lautstärke ∝ Geschwindigkeit) |
| Kratzen (Phase 2) | Wischstriche auf Hitbox | Σ Strichlänge, Velocity-Dämpfung über 1.5 px/ms | pro Schwellwert: Riss-Sprite + Knack (3 Stufen, Pitch sinkt), Krümel-Partikel, Haptik 10 ms / final 30 ms |
| Aufziehen (Phase 3) | Drag entlang Bogenpfad | Winkel 0–180°, Widerstandskurve easeInOut, Retention 60 % | Klappenschatten auf Briefkörper, Papierknistern bei > 120° |
| Entfalten (Phase 5) | 2 × Drag von Falz nach außen | pro Falte 0–100 %, min. 250 ms Gestendauer | Falz wirft laufenden Schatten, Licht „fällt" mit letzter Falte aufs Papier, ein tiefes Ausatmen im Raumklang (kein Jingle) |
| Hover/Touch-Idle | Pointer über greifbarem Element | — | Element hebt sich 1–2 px, Cursor wird Greifhand; auf Touch: sanftes einmaliges Anheben als Affordance |

**Timing-Grundsatz:** Alles, was der Nutzer bewegt, folgt 1:1 seiner Hand (0 ms Latenz-Anspruch). Alles, was die Szene von sich aus tut (Zurücksinken, Schatten, Licht), ist langsam: 400–900 ms, `cubic-bezier(0.22, 1, 0.36, 1)`. Zwischen Phasen: 300 ms Ruhe, bevor der nächste Hinweis einblendet — Hinweise erscheinen erst nach 1.5 s Inaktivität, nie sofort (wer es selbst herausfindet, wird nicht unterbrochen).

---

## 5. Sound & Haptik

Basis existiert in `sounds.ts` (Web-Audio) — die bislang ungenutzten Exporte (`playCrackSound`, `playRustleSound`, `playPaperReleaseSound`, `playOpenSound` …) sind **genau hierfür** wieder einzusetzen statt zu löschen.

- **Raumton:** sehr leiser Grundpegel (fast unhörbar), der dem Moment Raum gibt; startet erst nach erster Nutzerinteraktion (Autoplay-Regeln, Respekt).
- **Papier:** Gleiten und Knistern koppeln an Gestengeschwindigkeit — nie als fixe Samples „abgefeuert".
- **Wachs:** drei Knack-Stufen mit fallendem Pitch; der finale Bruch ist der lauteste Moment der gesamten Experience — und bleibt trotzdem leise.
- **Stille als Werkzeug:** zwischen letzter Falte und Lesbarkeit des Textes 600 ms völlige Stille. Kein Erfolgs-Sound beim Lesen.
- **Haptik (mobil):** kurze Impulse nur bei Materialereignissen (Riss, Bruch, Falte offen), nie bei UI-Ereignissen.
- Lautstärke-Regel: alles dient der Textur. Wenn ein Sound auffällt, ist er zu laut.

---

## 6. No-Go-Liste

1. **Kein „Click and watch".** Ein Klick, der eine Animationssequenz auslöst, ist an keiner Kernstelle erlaubt.
2. **Keine Auto-Übergänge** zwischen Ritualphasen, kein Auto-Entfalten, kein Auto-Scroll zum Brief.
3. **Keine Kalender-Poesie:** keine Sätze über „ein anderer du", „die Reise zu dir selbst", „magische Momente". Kein Ausrufezeichen im Ritual.
4. **Keine SaaS-Optik im Kern:** keine Cards, Badges, Fortschrittsbalken, Steppers oder Icon-Grids innerhalb der Ritual-Szene.
5. **Kein UI-Lärm:** maximal ein Textelement gleichzeitig sichtbar; Hinweise erscheinen erst nach Inaktivität.
6. **Keine Gamification:** keine Erfolgs-Sounds, Konfetti, Prozentanzeigen, „Geschafft!"-Screens.
7. **Kein Kitsch-Sound:** keine Klaviertöne, kein Streicher-Swell, kein Jingle.
8. **Keine Belehrung:** Texte sagen nie dem Leser, was er fühlen wird.
9. **Kein Tech-Vokabular** im Nutzertext (Session, Storage, Magic-Link-Erklärungen im Ritual).
10. **Nicht mehr Text als nötig:** jede Phase max. eine Zeile Anweisung.

---

## 7. Pflicht-Randbedingungen (nicht verhandelbar)

- **Mobile ist der Primärfall.** Alle Gesten sind zuerst für Touch entworfen (Daumen-Reichweite, keine Hover-Abhängigkeit); Maus erbt die Gesten. Gleiche Qualität auf 390 px wie auf 1440 px.
- **Zugänglicher Ausweg:** dezenter Link „Brief direkt lesen" (nach 5 s Inaktivität einblendend) für Motorik-Einschränkungen, Screenreader und `prefers-reduced-motion`. Das Ritual ist Geschenk, nicht Gatekeeper — der Briefinhalt bleibt für alle erreichbar.
- **`prefers-reduced-motion`:** ersetzt Gesten durch ruhige, klar beschriftete Schritte (je ein Tastendruck pro Phase), ohne Partikel und Parallaxe.
- **Performance:** Gesten laufen auf Transform/Opacity (GPU); Partikel gedeckelt (≤ 60), Canvas DPR-bewusst (Muster: `DustParticles.tsx`).
- **Bestehendes bleibt:** Das Versiegeln-Ritual (Einschieben → Zuklappen → Wachs) wird nach denselben Prinzipien vertieft, nicht ersetzt. Sound-/Haptik-Infrastruktur (`sounds.ts`, `useRitualMachine`) wird weiterverwendet.
- **Dreisprachigkeit:** jede neue Textzeile existiert erst, wenn DE/EN/AR vorliegen; AR wird nicht wörtlich übersetzt, sondern im selben Ton verfasst.

---

## 8. Erfolgskriterium

Ein Besucher, der einen Brief öffnet, soll hinterher nicht sagen „schöne Animation", sondern: **„Ich habe ihn aufgemacht."** Wenn eine Umsetzung diesen Satz nicht verdient, ist sie nicht fertig.
