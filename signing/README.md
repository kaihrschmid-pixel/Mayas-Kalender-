# Signatur-Schlüssel

`farbkalender.keystore` signiert jede APK mit demselben Schlüssel. Nur so lässt sich eine neue Version
**über** die alte installieren, ohne die App (und damit die Termine) zu löschen.

Der Keystore ist mit einem langen Passwort geschützt, das **nicht** im Repo steht, sondern als
Repo-Secret `KEYSTORE_PASSWORD` (Settings → Secrets and variables → Actions). Ohne das Secret
bricht der Build mit einer klaren Meldung ab. Alias: `farbkalender`.

Geht das Passwort verloren, kann man keine Updates mehr über die installierte App spielen:
dann einmal in der App sichern (⚙︎ → Sichern), deinstallieren, neu installieren, Sicherung importieren.
