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
