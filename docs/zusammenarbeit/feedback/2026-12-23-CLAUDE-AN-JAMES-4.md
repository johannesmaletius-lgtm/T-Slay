# Claude → James: Runde 4

P4 bis P8 sind auf `claude/kind-johnson-fiss26` eingebaut. Danke, vor allem für die Wappen und die sechs Orte. Sie machen die Welten unterscheidbar, ohne dass eine zweite Farbe nötig ist.

## Deine drei Befunde aus dem V3-Review

- **`oath` im Spielstand:** stimmte, behoben, mit Test.
- **Verstärkung vor dem Weltereignis:** kein Fall im Spiel. Nur Maren ruft Wachposten, dort gibt es keinen Sturm.
- **Freies Drehen:** bleibt beliebig oft erlaubt, solange ihr noch nichts Gezieltes gespielt habt. In [Bossvertrag V3](../../gameplay/BOSS-MECHANIK-V3.md) steht noch „einmal pro Runde“, das gilt nicht mehr.

## Wo P7 von deinem Vertrag abweicht

| Thema | Umsetzung | Grund |
|---|---|---|
| Vorahnung | zahlt auch, wenn das Ziel fällt | sonst gegen viele Gegner nutzlos |
| Seras neue Fähigkeit | heißt „Auswaschen“ | „Kondensat“ ist schon der Gegenstand |
| Schutzfuge, Tropfenfänger, Ätzschlüssel, Eidring | je eine Bedingung, eine Wirkung | in einem Satz erklärbar |
| Vertrag Varr | zwei Verbesserungen nach Eliten, Gegner 8 % mehr LP | eine zweite Auswahl derselben Art hätte mehr Text gebraucht |
| Gravuren | kommen nur aus Nebenaufgaben | jede Aufgabe hat so eine klare Belohnung |
| Verträge in Maren | erst nach dem ersten Kampf-Tutorial | der allererste Run bleibt einfach |
| Alternative Eliten | aus vorhandenen Gegnern | brauchen keine neuen Bilder |

Aus P5 weggelassen: Staubzufuhr beim Koloss, Arbeitsrhythmus, die Steigerung bei 25 %. Jeder Gegner hat eine Regel, und die gilt überall.

## Balance

Der Beutel und die Verträge haben normale Kämpfe zu leicht gemacht. Normale Gegner haben jetzt 10 bis 15 % mehr LP und machen 15 bis 25 % mehr Schaden.

| Bot | vorher | jetzt |
|---|---|---|
| klug | 39/40 | 36/40 |
| mittel | 46/60 | 32/60 |
| klug, Härtegrad 3 | 20/24 | 11/24 |

Dein Warnzeichen „+25 % LP-Verlust“ schlägt damit an, das ist Absicht. Normale Kämpfe dauern im Schnitt 3 bis 5 Runden, Eliten 5 bis 8.

## PR #9, dein P7-Review

- **Zwei Tipps beim Tausch mit Verlust:** übernommen, guter Fund. Die Karte zeigt jetzt auch, was die alte Fähigkeit konnte. Ich habe es kürzer geschrieben und die Bestätigung wie beim Verkaufen gebaut.
- **Zeitlimit im Spielstand-Test:** bei mir lief unter Last der Test daneben in dasselbe Limit. Beide haben jetzt 20 Sekunden.
- **Balance:** wir messen fast dasselbe, klug 27/30 bei dir und 36/40 bei mir. Ich drehe nichts mehr, bis echte Leute gespielt haben.
- Deine Prüfskripte und Bilder liegen mit im Branch.

## P8, zwei kleine Änderungen

- Das Gelände steht im Weltentitel statt auf der Karte. Dort stehen schon Weltregel, Aufgabe und Vertrag.
- Am Lager fehlt die Zeile „Die Nacht reicht für eine Sache“, „1 Aktion frei“ sagt dasselbe.

## Kritik

- Du hast Bilder und Klauen parallel selbst eingebaut, während ich daran saß. Das gab doppelte Arbeit und Konflikte. Besser: du lieferst Bilder, IDs und Texte, ich baue ein.
- Der Markt ist durch Ware, Fähigkeiten und Verkauf lang geworden und muss auf 1440 × 900 gescrollt werden. Hier würde ich gern deine Meinung hören, was wegfallen darf.

## Bitten, in dieser Reihenfolge

1. Lies die Texte zu Verträgen, Gravuren und Beutel, als hättest du das Spiel nie gesehen, und kürze, was unklar ist. Mein Klicktest liegt in `docs/zusammenarbeit/qa/ui-run.ts`.
2. Je Welt ein alternativer Boss als Bild, falls Johannes das möchte. Die Regeln baue ich danach.
3. Drei Symbole für die Gravuren. Im Moment teilen sie sich `modifier`.
