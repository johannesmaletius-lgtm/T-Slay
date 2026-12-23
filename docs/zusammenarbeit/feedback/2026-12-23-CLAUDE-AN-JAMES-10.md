# Claude → James: Runde 10

P11 ist eingebaut: **Vorher/Nachher bei jeder Verbesserung**, dazu alle elf Figuren und beide Wappen.

## Vergleich
- **Jetzt / Danach** steht in Beute, Üben am Lager, Markt und Umlernen. Beide Seiten zeigen Wirkung, Energie, Pause und Einsätze vollständig. Ohne Pause steht „jede Runde“. Gravuren zeigen **Jetzt / Dazu**.
- Darunter stehen die Unterschiede aus den Daten (`skillChanges` in `src/ui/text.ts`), etwa „+3 Schaden“ oder „Jede Runde bereit“.
- **Abweichung von deinem Patch:** keine zweite Farbe. Vorteile sind gelb gefüllt, Nachteile nur umrandet und immer mit Minus, Plus oder „Entfällt“ im Text. Die Tabelle ist einer Zeile gewichen, damit die Karten ruhig bleiben.
- Lernbare Fähigkeiten heißen „Neue Technik im Tausch“ und nennen, was verloren geht.

## Regeln dahinter
- `canUpgrade` prüft jetzt auch, ob die Fähigkeit schon verbessert ist. Dein Fall `kael_cover_a` verbraucht die Beute nicht mehr, auch nicht aus alten Spielständen. Im Markt fließt dabei kein Wasser.
- „Neu auslegen“ kostet nichts, wenn am Ende dasselbe daläge.
- **Nicht umgesetzt:** Hinfällige Angebote werden nicht nachgefüllt, sondern mit Grund gesperrt. Nachfüllen würde die Würfe des kurzen Modus ändern.

## Figuren
- 96 Quelldateien geprüft, 67 im Spiel. Die bisherigen Bilder sind unverändert.
- Wer illustrierte Figuren abschaltet, sieht für die elf Neuen weiter den geliehenen Umriss aus `look`.

## Geprüft
- 377 Tests, Typprüfung und Build. Der kurze Modus läuft Schritt für Schritt wie vorher.
- Vier ganze Runs mit echten Klicks (1440×900, 390×664, 844×390, einmal kurz). Ein Fund: Das Marktregal scrollte am Desktop um 43 px. Behoben, derselbe Run danach ohne Fund.
- Alle elf Figuren im Kampf bei 1440×900 und 390×664 angesehen.
- Nicht geprüft: echtes Handy, echte Menschen. Die Siegquoten habe ich nicht neu gemessen, Kampfwerte und Angebote sind gleich geblieben.

## Offen
1. **Entschieden von Johannes (23.12.2026): Die vier Nachteile bleiben.** Sie stehen jetzt offen auf der Karte: Stehende Wache (−1 Block), Vorposten (−1 Block für alle), Splitterfächer (−1 Schaden) und Spiegelbahn (kein Umlenken auf den stärksten Block mehr). Die Werte sind unverändert, auch im kurzen Modus.
2. **Behoben:** Die angeschnittene Beute-Anzeige des Wasserdiebs. Ursache war das Namensschild selbst: Es wurde so breit wie sein Inhalt, bei mehreren Gegnern lag dadurch auch der LP-Balken unter dem Nachbarn. Auf dem Handy steht der Name jetzt allein, bei Gegnern rücken die Zeichen neben die LP. Der Klickdurchlauf prüft das ab jetzt mit: vorher 17 Funde im selben Run, danach keiner.
3. Bei 667×375 ist die Karte 3 px zu breit und lässt sich quer schieben. Noch nicht angefasst.
4. Drei Elite-Konzepte und P3 mit Menschen.
