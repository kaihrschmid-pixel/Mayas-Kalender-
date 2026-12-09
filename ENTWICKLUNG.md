# Farbkalender – Entwicklung


```bash
npm install
npm test                        # Logik-Tests (Wiederholungen, Erinnerungen, Feiertage, ICS)
node test/browser-smoke.js      # klickt die App im Browser durch, Screenshots nach ./screenshots
node tools/make-icons.js        # App-Icons neu rendern
```

- `www/` – die App (reines HTML/JS, kein Build-Schritt). Läuft auch im Browser; dort kommen Erinnerungen
  aber nur, solange die Seite offen ist.
- `www/js/core.js` – Logik ohne DOM · `www/js/app.js` – Oberfläche · `www/js/notify.js` – Erinnerungen
- Android-Hülle: Capacitor 9, wird in CI frisch erzeugt (`npx cap add android`), Icons aus `android-res/`.
  Jede Erinnerung wird ein exakter System-Alarm (Local Notifications, bis 90 Tage im Voraus, max. 400 Stück;
  beim Öffnen der App wird nachgeplant).
- Schriften: Open Font License, aus `@fontsource` (Caveat, Dancing Script, Pacifico, Playfair Display, Comfortaa).

## Neue Version veröffentlichen

Jeder Push auf `main` baut die APK, signiert sie (Repo-Secret `KEYSTORE_PASSWORD`, siehe `signing/`) und
legt ein Release `v1.<Nummer>` an. Der Link
`https://github.com/kaihrschmid-pixel/Mayas-Kalender-/releases/latest/download/Farbkalender.apk`
zeigt immer auf die neueste Version; die App meldet neue Versionen selbst.

## Sicherungsformat

Die Sicherung ist reines iCalendar (`.ics`, RFC 5545) – jede Kalender-App kann sie importieren. Was es dort
nicht gibt, steckt in `X-`-Eigenschaften, die fremde Apps laut Standard ignorieren:

| Eigenschaft | Ebene | Inhalt |
|---|---|---|
| `X-FARBKALENDER-RUBRIK` | VCALENDAR (je Rubrik) | JSON `{id,name,icon,color}` |
| `X-FARBKALENDER-EINSTELLUNGEN` | VCALENDAR | JSON der Einstellungen |
| `X-FARBKALENDER` | VEVENT | JSON `{categoryId,color,style}` |
| `UID` | VEVENT | `<id>@farbkalender` – beim Wiederherstellen wird die ID übernommen |

Alles andere (Titel, Zeiten, Ort, Notizen, Wiederholung, Ausnahmen, beliebig viele `VALARM`) steht in
Standardfeldern. `parseICSFull()` erkennt eigene Dateien an `PRODID:-//Farbkalender//DE` und stellt dann
Rubriken, Einstellungen und IDs exakt wieder her; fremde Dateien werden wie bisher zusammengeführt.
Zeilen werden nach 75 Byte gefaltet, ohne UTF-8-Zeichen (Emoji) zu zerschneiden.

Auto-Sicherung (nur App): 2,5 s nach jeder Änderung → `Dokumente/Farbkalender/farbkalender-sicherung.ics`,
plus eine Tageskopie in `Verlauf/` (10 behalten). Nach Neuinstallation darf Android 11+ die alte Datei
weder lesen noch überschreiben → die App schreibt in eine neue Datei und bietet zum Wiederherstellen den
Dateiauswahl-Dialog an. Alte JSON-Sicherungen werden weiterhin importiert.

## Feedback direkt als GitHub-Issue (optional)

Ohne Einrichtung läuft Feedback über Teilen/Telegram. Mit zwei Einträgen im Repo geht es direkt als Issue
in ein (privates) Feedback-Repo, ohne dass Maya etwas weiterleiten muss:

1. Privates Repo anlegen, z. B. `Mayas-Kalender-Feedback` (privat, weil Issues sonst öffentlich wären).
2. Fine-grained Token: github.com → Settings → Developer settings → Fine-grained tokens → *Generate*.
   *Repository access:* nur das Feedback-Repo. *Permissions:* **Issues: Read and write**, sonst nichts.
   Ablauf: so lang wie möglich (läuft er ab, fällt die App automatisch auf Telegram zurück).
3. In **diesem** Repo unter Settings → Secrets and variables → Actions:
   - *Secrets:* `FEEDBACK_TOKEN` = der Token
   - *Variables:* `FEEDBACK_REPO` = `kaihrschmid-pixel/Mayas-Kalender-Feedback`
4. Einmal neu bauen (Actions → *Android-App bauen* → *Run workflow*) oder einfach den nächsten Push abwarten.

Der Token steckt im APK. Wer das APK auseinandernimmt, kann damit Issues im Feedback-Repo lesen und anlegen,
mehr nicht. Bei Missbrauch: Token löschen, neuen anlegen, Secret tauschen.
Ohne Netz landet Feedback in einer Warteschlange und geht beim nächsten Öffnen der App raus.

## Einrichtungs-Assistent

`android-src/SetupPlugin.java` (wird im CI in das generierte Android-Projekt kopiert, `MainActivity`
registriert es) liefert `status()` (Akku-Ausnahme, Xiaomi ja/nein) und öffnet Akku-Dialog,
Xiaomi-Autostart-Liste und App-Info. Der Assistent erscheint beim ersten Start und unter ⚙︎ ganz oben.
Autostart kann Android nicht auslesen, deshalb bestätigt Maya das per „Ist an“.
