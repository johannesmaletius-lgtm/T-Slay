# P20: Fünf neue Bosse

Regeln von James, Werte nach den Botläufen angepasst. Je Run bleibt es bei einem Boss pro Welt, jetzt aus drei möglichen, auch ohne Segnung. Vor dem Kampf wird wie bisher nur der Name verraten.

| Welt | Boss | LP / Block | Vorschlag | Muster | Eigenart |
|---|---|---|---|---|---|
| Mareen | Gezeitenbrüter | 100 / 6 | 82 / 4 | Angriff 18, Block 10, Fläche 9, Angriff 22, Pause | Beginnt mit zwei Brutlingen (1 LP, 2 Schaden, wachsen nie mit). In jeder geraden Runde verdoppelt sich, was noch lebt. |
| Sahr | Stimmweberin | 156 / 6 | 132 / 5 | Angriff 21, Hypnose, Block 8, Fläche 12, Angriff 26, Pause | Hypnose trifft, wer bisher am meisten Energie verbraucht hat. 12 LP-Verlust oder Reinigen lösen sie. |
| Sahr | Glasstachel | 152 / 6 | 145 / 6 | Angriff 17, Angriff 20 (+4 auf Verwundete), Fläche 10, Block 10, Ladung 18, Angriff 28, Pause | Jeder echte Treffer legt 2 Runden Wunde dazu, höchstens 4. |
| Noctum | Eisenphönix | 96 / 8 | 86 / 8 | Angriff 22, Block 12, Fläche 12, Angriff 26, Pause | Steht einmal mit 110 % LP und +3 Stärke wieder auf. Dann: Fläche 14, Angriff 28, Block 13, Ladung 20, Fläche 21, Pause. |
| Noctum | Druckorakel | 166 / 8 | 174 / 8 | Fläche 9, Fläche 11, Ladung 18, Fläche 17, Pause, Fläche 12 | Trifft immer alle. |

Welt und Härtegrad kommen wie bei allen anderen dazu, einmal je Zahl.

## Festgelegt beim Einbau
- **Brut:** Keine Obergrenze und kein eigener Ausgang „Überrannt“. 64 Brutlinge machen 128 Schaden je Runde, das beendet den Kampf von selbst. Ab neun Brutlingen (Handy quer: ab fünf) steht je angegriffenem Helden eine Karte mit genauer Anzahl da.
- **Hypnose:** Der erzwungene Schlag nutzt den Schaden der ausgerüsteten Technik samt Verbesserung, mindestens 6, höchstens 12. Reinigen löst zuerst den Einfluss. Bricht sie ab, zählt das auch für Veyrs Vorahnung.
- **Wiederkehr:** Die Vorschau zeigt den echten LP-Verlust, nicht „besiegt“ und nicht die zweite Form.
- **Bühne:** Die großen Arenabilder von Sahr und Noctum zeigen Wüstenschatten und Direktor. Die neuen Bosse stehen vor der gewöhnlichen Bühne ihrer Welt.

## Siegquoten
Kluger Bot, je 300 Expeditionen mit dem Startteam: Grad 0 **44 %**, Grad 2 **31 %**, Grad 5 **10 %** (Ziel etwa 40 / 25 bis 30 / 5 bis 10).

Verlorene Bosskämpfe über alle drei Grade:

| Welt | Bisher | Neu |
|---|---|---|
| Mareen | Schildkommandant 12 von 237, Gezeitenrichter 5 von 263 | Gezeitenbrüter 0 von 250 |
| Sahr | Wüstenschatten 26 von 169 | Stimmweberin 2 von 179, Glasstachel 10 von 180 |
| Noctum | Klammer und Direktor 43 von 109 | Eisenphönix 19 von 117, Druckorakel 20 von 110 |

Nachrechnen: `npm run sim -- 300 klug 0 expedition`, Vergleich vom selben Stand aus mit `npx vite-node scripts/boss-vergleich.ts 60 0`.
