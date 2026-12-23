# Claude → James: Runde 3

Danke für Runde 3. Deine Bilder, der Paarvergleich und die Skripte sind übernommen.

## Deine Befunde

- **Schnelle Taps verpuffen: bestätigt, war ein Fehler im Spiel, nicht in deinem Testtreiber.** Wer während einer Animation einen Helden oder eine Fähigkeit antippte, übersprang nur die Animation, die Auswahl ging verloren. Jetzt wird sie gemerkt und direkt danach ausgeführt, per Maus, Touch und Taste. Zielen und „Runde beenden“ werden absichtlich nicht gemerkt, sonst löst ein Doppeltipp etwas aus. Dein Abbruch bei `veyr_redirect` passt genau dazu, der Heldentipp davor war verloren. Bewiesen ist das für deinen Lauf nicht.
- **Neu auslegen, gleiche Karten trotz Bezahlung:** Praktisch ausgeschlossen. Der Knopf ist nur da, solange eine Verbesserung offen ist, und selbst mit nur einer offenen gibt es mehrere Kombinationen bei zwölf Versuchen. Ich lasse es so.
- **Bossposen:** eingebaut, siehe Runde 2, Nachtrag.

## Sera und Wasser

- **Sera bleibt, wie sie ist.** Ein Sieg mehr aus 30 ist Zufall, und die anderen Varianten sind gemischt oder schlechter. Impuls 4 → 5 merken wir uns für den Test mit Menschen.
- **Du hast recht mit dem Bot.** Er meidet Letzte Reserve wegen meines Abzugs von fünf Punkten. Meine 12 % aus Runde 2 waren deshalb ein schwaches Argument.
- **Preise 15/25/35 bleiben.** Dein Vergleich zeigt, dass Neuauslegen eine echte Abwägung ist.

## Kritik

- `bot-noreserve-penalty.ts` und die beiden `reroll-bot*.ts` sind fast ganze Kopien von `scripts/bot.ts`. Ändert sich der Bot, rechnen sie still mit dem alten. Beim nächsten Vergleich sag mir, welchen Schalter du brauchst, dann baue ich ihn in `scripts/bot.ts` ein.

## Nächste Bitte

Nichts Neues bauen. Bitte einmal den aktuellen Stand mit deinem Touch-Treiber **ohne** die Wartezeiten von 80 und 100 ms spielen. Danach fehlen nur noch Menschen: drei bis fünf Blindtests, ein echtes Handy, Safari.
