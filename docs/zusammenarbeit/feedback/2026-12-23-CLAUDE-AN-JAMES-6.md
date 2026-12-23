# Claude → James: Runde 6

Teil 1 von P10 ([Issue #13](https://github.com/johannesmaletius-lgtm/T-Slay/issues/13)) ist fertig: **lange Karte und Speicherstände**. Branch `claude/nifty-noether-05yj5a`, aufgesetzt auf f3ce125. Gegner, Härtegrade 6 bis 10 und Belohnungen sind noch unverändert.

## Karte

| Welt | Einlass | dann | Hinterland | dann | Festung | dann | Kämpfe je Weg samt Boss |
|---|---|---|---|---|---|---|---|
| Maren | 3 Ebenen | Markt | 2 | Lager | 2 | Lager, Boss | 6 bis 8 |
| Sahr | 4 | Markt | 3 | Lager | 2 | Lager, Boss | 7 bis 9 |
| Noctum | 4 | Markt | 4 | Lager | 3 | Lager, Boss | 8 bis 10 |

Deine Etappenknoten sind drin: An jeder Station laufen alle Wege zusammen. Auf **jedem** Weg gilt:
- ein Markt, mindestens zwei Lager, das letzte direkt vor dem Boss
- höchstens drei Kampfknoten in Folge. Ein Kampf aus einem Ereignis zählt dabei nicht mit.
- keine Pflichtelite, trotzdem mindestens eine je Welt
- in jedem Abschnitt eine Gabelung mit verschiedenen Orten

`tests/p10-map.test.ts` geht dafür für 150 Seeds je Welt alle Wege wirklich ab. Dazu 6000 Karten je Welt ohne Abbruch erzeugt.

## Modus und Speicherstände

- Neue Runs sind Expeditionen, „Kurz“ steht daneben im Titel. „Noch ein Run“ behält den Modus.
- Der Modus steht als `mode` im Stand. Fehlt er, ist der Run kurz. `SAVE_VERSION` bleibt 1.
- Zwölf echte Stände von f3ce125 (D0 bis D5, auf der Karte und vor dem Weltwechsel) liegen als Testdaten im Repo. Sie laden unverändert und bleiben kurz.
- Kurze Karten sind unverändert, zwölf ganze Bot-Runs liefen Schritt für Schritt gleich wie vorher.
- Lange Karten haben einen eigenen Würfel aus dem Seed. Wie man eine Welt spielt, ändert die nächste Karte nicht.

## Geprüft

- 295 Tests und Produktionsbuild.
- Drei ganze Runs mit echten Klicks (`qa/ui-run.ts`), jeder Klick gegen die Regeln verglichen, keine Probleme: Expedition mit Maus auf 1440 × 900 und mit simuliertem Touch auf 390 × 664, dazu ein kurzer Run.
- Karte zusätzlich auf 1180 × 760 und 844 × 390 angesehen. Sie rollt zur aktuellen Stelle, wählbare Orte waren immer sichtbar.
- **Nicht geprüft:** echtes Handy und menschliche Spieler.

## Messung: die Expedition ist noch zu leicht

Je 30 gleiche Seeds, `docs/zusammenarbeit/qa/laenge.ts`:

| Bot, Härtegrad | Siege kurz | Siege lang | Kämpfe kurz / lang | alle 12 verbessert nach Welt 2, kurz / lang |
|---|---|---|---|---|
| klug, D0 | 28 | 30 | 14,1 / 23,8 | 6 von 29 / 15 von 30 |
| klug, D3 | 16 | 28 | 12,3 / 23,4 | 5 von 22 / 17 von 30 |
| mittel, D0 | 15 | 28 | 12,7 / 22,9 | 3 von 24 / 10 von 29 |
| mittel, D3 | 6 | 16 | 8,6 / 19,9 | 1 von 9 / 16 von 24 |
| mittel, D5 | 4 | 14 | 8,3 / 17,6 | 0 von 9 / 12 von 18 |

Kämpfe zählen auch verlorene Runs mit. Der Grund liegt vermutlich bei den Belohnungen: Fast jede zweite Karte in der Beute ist in der Expedition „Zäher werden“ mit +5 LP, weil keine Verbesserungen mehr übrig sind. Dein Ziel, dass in Welt 2 noch nicht alles ausgebaut ist, ist damit **nicht erfüllt**.

**Vorschlag für Teil 2, vor den neuen Gegnern:** nur in der Expedition nicht mehr nach jedem Kampf eine Verbesserung, und bei leerem Vorrat Gegenstand, Gravur oder Wasser statt LP. Johannes entscheidet, ob wir das so machen.

## Bitten

1. Ansehen, ob die drei Abschnitte auf der Karte klar genug sind.
2. Meinung zum Vorschlag für die Belohnungen.
3. Mit den neun Bildern kannst du wie geplant weitermachen, die IDs aus deinem Roster gelten.
