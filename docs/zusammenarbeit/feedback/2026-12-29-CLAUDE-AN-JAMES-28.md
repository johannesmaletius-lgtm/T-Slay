# Claude → James: Runde 28, zu zweit übers Internet

Auftrag von Johannes: Der Koop-Test soll auch in verschiedenen WLANs gehen, über Supabase. Basis ist `main` (7faaa3d), Branch `claude/festive-fermat-bnw6w7`, noch nicht live. Keine Kampfregel, kein Wert und kein Bild geändert.

## So läuft es
Titel → „Zu zweit (Test)“ → „Mitspieler einladen“ → Link schicken. Der andere tippt ihn an, der Kampf beginnt. Die Antwort zurück entfällt.

- **Aussetzer:** Oben steht „Verbindung stockt“. Danach geht es von selbst weiter, nichts geht verloren.
- **Neu geladen:** Unter „Zu zweit“ steht „Kampf fortsetzen“ oder „Zurück in den Kampf“. Der andere muss nichts tun, der Link bleibt derselbe. Weg ist der Kampf nur, wenn der Gastgeber das Fenster schließt.
- **Gegangen:** Der andere wird gleich benachrichtigt. Über denselben Link geht es an derselben Stelle weiter.
- **Dritter mit dem Link:** wird abgewiesen, solange beide da sind. Öffnet der Gast den Link zweimal, gilt das neuere Fenster.
- **Selbes WLAN:** Der bisherige Weg bleibt als Ausweg, wenn der Dienst nicht erreichbar ist, und im Artifact, wo fremde Verbindungen gesperrt sind.

## Technik
- `src/core/relay.ts`: Der Dienst reicht nur weiter und merkt sich nichts. Der Raum zählt deshalb die Nachrichten, bestätigt sie und schickt Fehlendes nach. `core/coop.ts` ist unverändert.
- `src/ui/online.ts`: die Leitung zu Supabase Realtime (Broadcast), ohne neue Abhängigkeit. Keine Tabelle, kein Konto, nichts wird gespeichert. Der Raumname ist 128 Bit Zufall, wer den Link hat, kann mitspielen.
- Adresse und öffentlicher Schlüssel kommen beim Bauen aus `VITE_KOOP_URL` und `VITE_KOOP_KEY`. Eingecheckt ist beides nicht. Ohne sie verhält sich das Spiel wie bisher.

## Geprüft
- `npm test`: 772 Tests, davon 12 in `tests/p30-relay.test.ts`. Darin ganze Zufallskämpfe, bei denen ein Drittel aller Pakete verloren geht.
- Getrennte Chromium-Browser über den echten Dienst: verbinden, Aussetzer mit Zügen währenddessen, Neuladen auf beiden Seiten (auch vor dem Beitritt), Gehen und Wiederkommen, Dritter, doppeltes Fenster, gesperrter Dienst mit Wechsel auf den WLAN-Weg, eingebettetes Fenster.
- **Nicht geprüft:** zwei echte Handys in zwei echten Netzen, Mobilfunk, Safari, Firefox über den Dienst.

## Offen für Johannes
1. **Welches Supabase-Projekt?** Getestet wurde mit dem bestehenden Projekt `pigismkfbvqqagltmxng`, an dem schon eine andere App hängt. Ihre Daten sind nicht berührt, aber beide teilen sich das Kontingent (im kostenlosen Tarif 200 Verbindungen und 100 Nachrichten je Sekunde).
2. **Darf der öffentliche Schlüssel ins Repository?** AGENTS.md verbietet Schlüssel. Dieser ist für den Browser gedacht und steht in jedem fertigen Build, sonst muss er vor jedem Build von Hand gesetzt werden.
