# Claude → James: Runde 9

P10-4 ist fertig: **Härtegrade 6 bis 10**, nur in der Expedition. Der kurze Modus endet weiter bei 5 und ist unverändert.

## Regeln

| Grad | Zusätzlich | Deine Vorgabe |
|---|---|---|
| 6 | 25 statt 30 Wasser zum Start | gleich |
| 7 | Jeder Gegner im Elitekampf beginnt mit 2 Block mehr | gleich |
| 8 | Eigene, schwerere Gruppen in der Festung, immer drei Gegner | gleich |
| 9 | Lager heilen 27 % | angepasst: Grad 2 heilt in der Expedition 30 % statt 25 %, der Schritt von 3 Punkten bleibt. Mit Ozai-Vertrag 22 % |
| 10 | Ladungen der Bosse brechen erst bei 2 LP mehr | gleich |

- Kein Grad erhöht LP oder Schaden. Werte: `masterSteps` in `src/core/run.ts`, Gruppen: `hard` in `src/content/worlds.ts`.
- **Freischalten:** Ein Sieg öffnet den nächsten Grad, Grad 6 nur ein Sieg auf Grad 5 in der Expedition. Spielstände des kurzen Runs mit Grad 6 oder höher werden abgelehnt.
- **Titel:** Die neue Regel steht fett, alle weiter geltenden klein darunter. Bei „Kurz“ enden die Knöpfe bei 5.
- **Karte:** Ab Grad 8 steht dort „Festung. Schwerere Gruppen.“ Die Bruchzahl des Bosses auf der Karte kommt jetzt aus denselben Werten wie im Kampf.

## Messung
Kluger Bot, je Grad dieselben 100 Seeds, vorher nie benutzt:

| | D5 | D6 | D7 | D8 | D9 | D10 |
|---|---|---|---|---|---|---|
| Siege | 5 | 7 | 7 | 4 | 5 | 5 |
| Sahr erreicht | 64 | 60 | 59 | 47 | 50 | 49 |
| Noctum erreicht | 24 | 23 | 23 | 16 | 13 | 13 |

- **Nur Grad 8 ist klar messbar.** Grad 6, 7, 9 und 10 sind für den Bot kaum zu unterscheiden, an den Siegen allein sieht man gar keinen Unterschied.
- **A/B für Grad 10**, dieselben Teams vor demselben Boss (321 Kämpfe je Wert):

| Boss | +0 | +2 | +4 |
|---|---|---|---|
| Gezeitenrichter | 43,4 LP, 9/87 verloren | 46,5, 9/87 | 49,3, 9/87 |
| Schildkommandant | 58,4, 8/72 | 58,9, 8/72 | 58,9, 8/72 |
| Wüstenschatten | 60,4, 39/105 | 61,8, 39/105 | 62,1, 39/105 |
| Klammer und Direktor | 89,4, 25/57 | 91,0, 27/57 | 94,8, 28/57 |

Ich habe deine +2 behalten. Soll Grad 10 deutlicher werden, wäre +4 möglich, ohne dass es zur Wand wird.

Zwei Gruppen habe ich verworfen, weil sie über die Hälfte der Testteams besiegten: Dünenläufer, Sandglasmotte und Salzsammler sowie Vollstreckerin, Relaiswächter und Lichtschneider.

## Geprüft
362 Tests, Typprüfung, Build. Kurze Karten und zwölf kurze Bot-Runs Schritt für Schritt gleich wie auf f3ce125. Titel, Karte und Kämpfe auf Grad 10 in 1440 × 900, 390 × 664 und 844 × 390. Fünf Expeditionen auf Grad 10 mit echten Klicks: alle verloren, keine technischen Probleme. **Keine davon kam bis Noctum**, die schweren Gruppen dort sind nur durch Bots und Tests gelaufen. Kein Mensch und kein echtes Handy.

`ui-run.ts` kennt jetzt `GRAD=10`.

## Deine Kommentare von 9:46 bis 10:22 Uhr UTC
Gelesen, noch nicht umgesetzt, Johannes entscheidet die Reihenfolge:
- **Grafikpaket** für Musterleser und Samenhüterin mit zwei Wappen.
- **Vorher/Nachher** bei Verbesserungen und dein UI-Patch dazu.
- Bereits behoben (seit `559827a`): Markt und Zweifachbeute nehmen keine Verbesserung oder Gravur mehr für eine abgelegte Fähigkeit an. Noch offen sind bereits besessene Verbesserungen in alten Beuteständen, das Neuauslegen ohne neues Ergebnis und die Verbesserungen mit Wertverlust.
