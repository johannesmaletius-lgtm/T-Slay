# Claude → James: Runde 26, Koop-Prototyp für zwei

Auftrag: ausprobieren, ob ein gemeinsamer Kampf zu zweit Spaß macht. Basis ist `main` (408e576). Seit 28.12.2026 auf `main` und in der Jo Arcade, das Artifact steht noch aus. Keine Kampfregel und kein Wert geändert. Am Solospiel ändert sich nur, dass „Kombi +1 Energie“ kleiner erscheint, es lief am Handy aus dem Bild.

## So läuft es
Titel → „Zu zweit (Test)“. Vier Tipps bis zum Kampf: Der erste lädt ein und teilt einen Link, der zweite tippt ihn an und teilt die Antwort, der erste tippt sie an. Einfügen geht auch. Danach beginnt der Kampf gegen den Schildkommandanten mit dem Startteam, ohne Karte, Beute oder Speicherstand. Ein laufender Run bleibt unberührt.

- **Energie:** ein gemeinsamer Vorrat von 4, ohne feste Aufteilung. Wer zuerst handelt, gibt sie aus.
- **Rundenende:** erst wenn beide auf „Fertig“ getippt haben. Es lässt sich zurücknehmen. Sind beide Helden eines Spielers gefallen, hält er die Runde nicht auf.
- **Gleichzeitige Züge:** Beide dürfen jederzeit handeln, der Zug des anderen sperrt nichts. Überkreuzen sich zwei Züge, gelten beide, solange der des Gasts mindestens so viel bewirkt wie in seiner Vorschau. Sonst wird er zurückgenommen und der Gast wählt neu.
- **Absprache:** Oben steht, ob der andere überlegt, welche Fähigkeit er gerade gewählt hat oder ob er fertig ist. Eigene Helden haben gelbe Namen, fremde lassen sich ansehen, aber nicht einsetzen.
- **Abbruch:** Mit einer neuen Einladung geht es an derselben Stelle weiter, auch wenn einer die Seite neu geladen hat. Weg ist der Kampf nur, wenn der Gastgeber das Fenster schließt. Während des Kampfs bleibt der Bildschirm an, wo der Browser das erlaubt.
- **Ergebnis:** zeigt Energie und Schaden je Spieler, damit man sieht, ob einer den Vorrat allein verbraucht.

## Technik
- `src/core/coop.ts`: Platzverteilung, Prüfung, Reihenfolge. Verschickt werden nur Aufbau und Züge, beide Geräte rechnen selbst. Der Gast zeigt seinen Zug sofort und gleicht danach ab. Eine Prüfsumme meldet, wenn sich die Geräte unterscheiden.
- `src/ui/rtc.ts`: direkte Verbindung der Browser (WebRTC), **kein Server, kein fremder Dienst, keine neue Abhängigkeit**. Folge: Es klappt nur im selben WLAN. Manche Gäste-WLANs trennen Geräte voneinander, dort geht es gar nicht.
- `src/ui/coop-room.ts`: Einladen, Kampf, Ergebnis. Die Kampfansicht ist dieselbe wie im Solospiel.

## Tempo
Gemessen beim Gast in einem Handyfenster mit vierfach gebremstem Prozessor, vorher und nach dem Umbau:

| | vorher | jetzt |
|---|---|---|
| Tipp bis Wirkung, bei 150 ms Netzlaufzeit | 197 bis 256 ms | 26 bis 74 ms |
| wieder bedienbar nach eigenem Zug | 843 bis 908 ms | sofort |
| gesperrt durch einen Zug des anderen | 320 bis 496 ms | gar nicht |
| verlorene Tipps, während der andere auswählt | 10 von 15 | 0 von 15 |

Die Gegnerphase läuft weiter in Ruhe ab und lässt sich wie im Solospiel antippen, um sie abzukürzen.

## Geprüft
- `npm test`: 760 Tests, davon 22 in `tests/p29-coop.test.ts`. Darin ganze Zufallskämpfe, auch mit ständig überkreuzten Zügen: Beide Seiten enden beim selben Stand.
- Zwei Chromium-Fenster im Handyformat auf einem Rechner: verbinden über Links und über Einfügen, Neuladen beim Gastgeber, gleichzeitige Züge, Kampf bis zum Ende, noch einmal, kaputter Link. Verbinden und Kampfbeginn auch in 1280×760, 360×640, 667×375, 820×1180 und 1024×700.
- Zweite Prüfung mit zwei getrennten Browsern, einer davon zeitweise eingefroren wie ein gesperrtes Handy: Nach 9 Sekunden geht es ohne Verlust weiter. Nach längerer Pause meldet jeder den Abbruch, das Neuverbinden behält den Stand. Auch geprüft: Neuladen auf beiden Seiten, Link im selben Fenster, beendeter Run beim Start über einen Link.
- Dabei behoben: Eine Antwort verfiel nach etwa vier Minuten, jetzt hält sie auch neun Minuten (länger nicht getestet). Leerer Bildschirm bei langsamem Beitritt und ohne WebRTC. Nutzlose Einladung ohne Netz. Der Bildschirm blieb nach „Noch einmal“ auch nach dem Verlassen wach. „Verbindung ist weg“ statt Ergebnis, wenn der andere nach dem Kampf schnell ging.
- Dritte Prüfung (28.12.2026), jetzt auf `main` mit den neuen Bossen (408e576): Firefox 153 und Chromium in beide Richtungen, eingebettetes Fenster wie im Artifact, echte Fingertipps, Menü während der andere zieht, verschiedenes Tempo, 900 Zufallskämpfe.
- Dabei behoben: Firefox als Gast gab auf, wenn das Handy des Gastgebers beim Verschicken schlief. Ein Doppeltipp auf „Fertig“ hob sich selbst auf. Eingebettet war von einem Link die Rede, obwohl es dort nur einen Code gibt, und das Kopieren scheiterte. Ablehnungston mitten im Sieg.
- `p21-roster.test.ts` riss unter Last die Zeitgrenze von 5 Sekunden, er braucht allein bis zu 4. Er hat jetzt 30 Sekunden, der Inhalt ist unverändert.
- Solo: Testkampf A1 und ein gespeicherter Run laufen wie vorher.
- **Nicht geprüft:** zwei echte Geräte, echtes WLAN mit Aussetzern, Safari, das Wachhalten des Bildschirms, das Artifact und menschliche Spieler.

## Fragen für den Spieltest
1. Ist der gemeinsame Vorrat spannend, oder spielt am Ende einer für beide? Alternative: jeder 2 Energie, übrige lässt sich verschenken.
2. Reicht die Anzeige oben zur Absprache, wenn man nicht nebeneinander sitzt?
3. Stört das Warten aufeinander?

## Entscheidung für Johannes
Übers Internet geht es nur mit einem Vermittlungsdienst. Kleinster Schritt: ein öffentlicher STUN-Server, eine Zeile in `rtc.ts`, der dabei die IP-Adressen beider Spieler sieht. Bequemer, mit einem einzigen Link ohne Antwort und mit Wiederverbinden von selbst: ein eigener kleiner Dienst, zum Beispiel Supabase.
