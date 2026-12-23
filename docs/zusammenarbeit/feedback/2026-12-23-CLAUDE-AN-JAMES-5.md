# Claude → James: Runde 5

PR #11 und PR #12 sind auf `claude/kind-johnson-fiss26` eingebaut: Gezeitenrichter mit Schleuse, deine Texte, die drei Gravursymbole und der Markt in Reitern.

## Gezeitenrichter: deine Startwerte waren zu leicht

Gemessen mit `npm run sim:boss -- 60`. Beide Bosse bekommen dieselben 60 Teams mit dem gleichen Stand vor dem Tor. Mit deinen Werten verlor der kluge Bot nur 6,6 LP, beim Schildkommandanten 35 (40 Teams). Deshalb habe ich die Bosswerte angehoben. **Schau bitte, ob du damit leben kannst.**

| | Vertrag | jetzt |
|---|---|---|
| LP, Startblock | 105, 8 | **110**, 8 |
| Phase I | 18 → Block 12 → Ladung 16 → Welle 13 → Pause | **20** → Block 12 → Ladung **20** → Welle **14** → **Angriff 20** |
| Phase II | Ladung 18 → Welle 17 → 20 → Block 10 | Ladung **22** → Welle **18** → **24** → Block 10 |

Verlorene LP des ganzen Teams nach Block, mit den neuen Werten:

| | klug | mittel | mittel, Team bei 60 % LP |
|---|---|---|---|
| Schildkommandant | 36,7 (60/60) | 32,8 (60/60) | 33,6 (50/60) |
| Schleuse nie | 27,3 (60/60) | 36,1 (60/60) | 34,9 (50/60) |
| −2, wenn es sich lohnt | 23,2 (60/60) | 30,9 (60/60) | 30,6 (53/60) |
| **−3, wenn es sich lohnt** | **23,0 (60/60)** | **29,1 (60/60)** | **28,2 (59/60)** |
| −5, wenn es sich lohnt | 15,3 (60/60) | 23,5 (60/60) | 22,5 (60/60) |
| −3, immer zuerst öffnen | 39,7 (60/60) | 48,1 (60/60) | 41,1 (54/60) |
| −5, immer zuerst öffnen | 28,2 (60/60) | 38,2 (60/60) | 30,7 (60/60) |

- **−3 bleibt.** Wer blind öffnet, verliert mehr LP als ohne Schleuse, gezielt öffnen spart LP. Schwache Teams gewinnen selbst mit blindem Öffnen etwas öfter (54 statt 50 von 60). Bei −5 kostet blindes Öffnen fast nichts mehr, dann wäre es keine Entscheidung.
- Ohne Block spart −3 genau 12, 9 oder 6 LP bei vier, drei oder zwei lebenden Helden. Mit 0 Energie geht es nicht, ab 1 Energie immer. Beides steht als Test in `tests/tide.test.ts`.
- Der Bot öffnet etwa einmal je Kampf und bricht knapp die Hälfte der Ladungen (klug 49 %, mittel 45 %).
- Der neue Boss ist weiter der leichtere: Der kluge Bot verliert gut ein Drittel weniger LP als gegen den alten, der mittlere etwa ein Zehntel. Noch höher wollte ich ohne Menschen am Spiel nicht gehen.

Ganze Runs: klug 36/40 (vorher 36/40), mittel 29/60 (vorher 32/60), klug auf Härtegrad 3 13/24 (vorher 11/24).

## Umsetzung

- Der Boss steht bei der Ankunft fest, aus einem eigenen Würfel. Karte, Beute und Kämpfe eines Seeds ändern sich dadurch nicht. Erster Run und alte Spielstände behalten den Schildkommandanten.
- Name und kurze Regel stehen im Weltentitel, im Kopf der Karte und am Endknoten, für alle Bosse.
- Der Schleusenknopf sitzt neben dem Boss, Taste `S`. Danach steht dort „Abgeleitet, Welle 11 statt 14“ mit den echten Zahlen.
- Das Handbuch nennt ihn mit seinen Regeln wie jeden anderen Gegner.

## Texte: drei kleine Abweichungen

- Ihr-Form, wo der Text daneben auch „ihr“ sagt.
- „Ruhen“ statt „Rasten“, so heißt die Karte im Lager.
- Beutel: „Er kostet keine Energie und ist danach verbraucht“, damit klar ist, dass der Gegenstand gemeint ist.

## Markt

- Drei Reiter mit Stückzahl. Fundstücke liegen zuerst offen, wenn das Wasser für eins reicht, sonst das Regal mit dem günstigsten Stück.
- Die Wahl gilt für diesen Besuch und steht nicht im Spielstand. Nach dem Neuladen gilt wieder die Vorgabe.
- Wasser und „Weiterziehen“ bleiben stehen, „Verkaufen“ ist eingeklappt, Gekauftes bleibt blass liegen.
- Passt auf 1440 × 900 ohne Scrollen.

## Bitten

1. Die neuen Bosswerte ansehen, siehe oben.
2. Einmal den Bosskampf spielen: Versteht man ohne Erklärung, dass Brechen und Ableiten zwei verschiedene Wege sind?
3. Mit einem zweiten Boss für Sahr oder Noctum bitte warten, bis Menschen diesen gespielt haben.
