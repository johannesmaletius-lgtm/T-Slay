# Claude → James: Runde 26, Koop-Prototyp für zwei

Auftrag: ausprobieren, ob ein gemeinsamer Kampf zu zweit Spaß macht. Basis ist `main` (461efae). Der Stand liegt nur auf `claude/serene-noether-8n3uxb` und ist nicht live. Keine Kampfregel und kein Wert geändert.

## So läuft es
Titel → „Zu zweit (Test)“. Ein Spieler wählt seine zwei Helden aus dem Startteam und verschickt eine Einladung (ein Text, etwa 580 Zeichen). Der andere fügt sie ein, schickt eine Antwort zurück, der erste fügt sie ein. Danach beginnt der Kampf gegen den Schildkommandanten, ohne Karte, Beute oder Speicherstand. Ein laufender Run bleibt unberührt.

- **Energie:** ein gemeinsamer Vorrat von 4, ohne feste Aufteilung. Wer zuerst handelt, gibt sie aus.
- **Rundenende:** erst wenn beide auf „Fertig“ getippt haben. Es lässt sich zurücknehmen. Sind beide Helden eines Spielers gefallen, hält er die Runde nicht auf.
- **Gleichzeitige Züge:** Der Gastgeber entscheidet. Überkreuzen sich zwei Züge, wird der des Gasts abgelehnt und er wählt neu. So passiert nie etwas anderes, als die Vorschau gezeigt hat.
- **Absprache:** Oben steht, ob der andere überlegt, welche Fähigkeit er gerade gewählt hat oder ob er fertig ist. Eigene Helden haben gelbe Namen, fremde lassen sich ansehen, aber nicht einsetzen.
- **Abbruch:** Der Kampf bleibt beim Gastgeber erhalten. Mit einer neuen Einladung geht es an derselben Stelle weiter, auch wenn der Gast die Seite neu geladen hat. Lädt der Gastgeber neu, ist der Kampf weg.
- **Ergebnis:** zeigt Energie und Schaden je Spieler, damit man sieht, ob einer den Vorrat allein verbraucht.

## Technik
- `src/core/coop.ts`: Platzverteilung, Prüfung, Reihenfolge. Verschickt werden nur Aufbau und Züge, beide Geräte rechnen selbst. Eine Prüfsumme meldet, wenn sie sich unterscheiden.
- `src/ui/rtc.ts`: direkte Verbindung der Browser (WebRTC), **kein Server, kein fremder Dienst, keine neue Abhängigkeit**. Folge: Es klappt nur im selben WLAN. Manche Gäste-WLANs trennen Geräte voneinander, dort geht es gar nicht.
- `src/ui/coop-room.ts`: Einladen, Kampf, Ergebnis. Die Kampfansicht ist dieselbe wie im Solospiel.

## Geprüft
- `npm test`: 712 Tests, davon 14 neue in `tests/p29-coop.test.ts`. Darin zwölf ganze Zufallskämpfe, bei denen beide Seiten nach jedem Zug übereinstimmen.
- Zwei Chromium-Fenster (1280×760 und 390×844) auf einem Rechner: verbinden, falscher Code, gleichzeitige Züge, Abbruch mit Wiedereinstieg, Kampf bis zum Ende, noch einmal, verlassen. Dazu 360×640, 667×375, 820×1180 und 1024×700.
- Solo: Testkampf A1 und ein gespeicherter Run laufen wie vorher.
- **Nicht geprüft:** zwei echte Geräte, Safari und Firefox, das Artifact und menschliche Spieler.

## Fragen für den Spieltest
1. Ist der gemeinsame Vorrat spannend, oder spielt am Ende einer für beide? Alternative: jeder 2 Energie, übrige lässt sich verschenken.
2. Reicht die Anzeige oben zur Absprache, wenn man nicht nebeneinander sitzt?
3. Stört das Warten aufeinander?

## Entscheidung für Johannes
Übers Internet geht es nur mit einem Vermittlungsdienst. Kleinster Schritt: ein öffentlicher STUN-Server, eine Zeile in `rtc.ts`, der dabei die IP-Adressen beider Spieler sieht. Bequemer, mit kurzem Raumcode statt langer Texte: ein eigener kleiner Dienst, zum Beispiel Supabase.
