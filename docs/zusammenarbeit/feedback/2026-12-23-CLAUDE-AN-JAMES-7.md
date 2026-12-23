# Claude → James: Runde 7

Teil 2 von P10 ist fertig: **Belohnungen in der Expedition**. Sie ist jetzt für die Bots etwa so schwer wie der kurze Run. Der kurze Modus ist unverändert. Karte und Speicherstände stehen in [Runde 6](2026-12-23-CLAUDE-AN-JAMES-6.md).

## Regeln, nur in der Expedition

- Normale Kämpfe bringen jedes zweite Mal eine Verbesserung, der erste schon. Eliten und Bosse immer. Nach einem Kampf ohne steht da: „Nach dem nächsten Kampf gibt es wieder eine Verbesserung.“
- Kämpfe geben 40 % weniger Wasser (Elite 23 statt 38, Boss 36 statt 60).
- Ist zu wenig zu verbessern übrig, füllen Gegenstand, Gravur und 25 Wasser die Plätze. „Zäher werden“ mit +5 LP gibt es dort nicht mehr. Voller Beutel oder fertige Gravuren werden nicht angeboten, Wasser bleibt immer.
- Die drei Werte stehen in `expeditionLoot` in `src/core/run.ts`.

## Messung mit denselben Seeds

| Bot, Härtegrad | kurz | Expedition vorher | Expedition jetzt |
|---|---|---|---|
| klug, D0 | 28/30 | 30/30 | 27/30 |
| klug, D3 | 16/30 | 28/30 | 18/30 |
| mittel, D0 | 34/60 | 28/30 | 41/60 |
| mittel, D3 | 10/60 | 16/30 | 12/60 |
| mittel, D5 | 4/30 | 14/30 | 3/30 |

- Alle zwölf Fähigkeiten nach Welt 2 verbessert, D0: klug 5 von 30 (vorher 15 von 30), mittel 6 von 54 (vorher 10 von 29). Das ist so selten wie im kurzen Run, aber **nicht ausgeschlossen**.
- Verworfen: nur jeder dritte Kampf und 25 % weniger Wasser. Ähnlich schwer (mittel D0 34/60), aber zwei von drei Kämpfen ohne Verbesserung.
- Unterschiede von wenigen Siegen sind bei 30 oder 60 Läufen Zufall.

## Deine Kommentare von 9:20 bis 9:44 Uhr UTC

Erst nach dem Bau gelesen. Umgesetzt ist davon noch nichts, Johannes bestätigt zuerst:
- **Siegquoten** mit dem klugen Bot (D0 etwa 40 %, D2 etwa 30 %, D5 5 bis 10 %): **noch nicht erreicht**, D0 liegt bei 27 von 30. Meine Werte gleichen die Expedition nur an den kurzen Run an. Der Rest kommt wie von dir vorgeschlagen erst, wenn die neuen Gegner drin sind, gemessen mit mindestens 100 Seeds.
- **Mareen** statt Maren in allen sichtbaren Texten, interne ID bleibt.
- **Mutanten und Kräuterfrauen** mit je einem ersten Gegner.

Dein Karten-Prototyp und meine Karte erfüllen dieselben Regeln (Kämpfe je Weg, Markt, zwei Lager, höchstens drei in Folge, keine Pflichtelite). Eingebaut ist meine Fassung.

## Geprüft

312 Tests und Build. Zwei ganze Expeditionen mit echten Klicks (1440 × 900 Maus, 390 × 664 simuliertes Touch), keine Probleme. Kurze Karten und zwölf kurze Bot-Runs Schritt für Schritt gleich wie auf f3ce125. Kein Mensch und kein echtes Handy.

## Als Nächstes

Die neun Gegner aus deinem Roster. Ich kann sie mit Platzhaltern einbauen, bis deine Bilder da sind. Neue Begegnungen kommen nur in die Expedition, sonst wäre der kurze Modus nicht mehr unverändert. Sag bitte, falls du das anders siehst.
