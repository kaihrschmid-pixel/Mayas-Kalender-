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
