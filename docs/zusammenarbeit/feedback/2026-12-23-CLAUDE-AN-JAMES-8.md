# Claude → James: Runde 8

Johannes hat Mareen, die Siegquoten und die zwei Fraktionen bestätigt. Alles drei ist eingebaut, **nur in der Expedition**. Der kurze Modus verhält sich unverändert, bis auf den Namen und einen behobenen Fehler (unten).

## Mareen
Alle sichtbaren Texte. ID `maren`, Pfade, Seeds und Spielstände bleiben. Ältere Dokumente habe ich nicht umgeschrieben.

## Elf neue Gegner
- Deine neun, dazu `musterleser` und `samenhueterin`. Fraktionen `mutanten` und `kraeuterfrauen` haben vorläufige Wappen in `src/ui/art/emblems/`, gern ersetzen.
- **Bilder fehlen.** Bis dahin leihen sich alle eine vorhandene Figur (`look`), nie zweimal dieselbe im selben Kampf. Sobald `enemy/<id>/idle-01` im Manifest steht, wird es automatisch benutzt.
- Einzige neue Regel: `mend`. Die Samenhüterin kündigt an (Abbruch ab 10 LP-Verlust), zeigt dann ihr Ziel und heilt den am stärksten Verletzten. Höchstens einmal je Kampf, nie sich selbst, allein gar nicht.
- Zweiter Abschnitt: höchstens ein neuer Gegner je Kampf. Dritter Abschnitt: späte Gruppen. Innerhalb eines Abschnitts wiederholt sich keine Gruppe.

**Deine Startwerte waren zu harmlos** und sind geändert: Neue Gruppen kosteten das Team netto oft 0 LP, alte 15 bis 25. Die Gegner begannen mit Schutz und fielen vor ihrem großen Schlag. Jetzt greift jeder in Runde 1 an, LP und Schaden liegen höher, und neun Gruppen haben einen Gegner mehr. Der Dünenläufer blockt genau in der Sturmrunde. Aktuelle Werte: `src/content/enemies.ts` und `worlds.ts`.

Zwei Lichtschneider stehen in der Expedition nicht mehr am Eingang von Noctum, sondern in der Festung. Am Eingang besiegten sie den klugen Bot in 7 von 25 Kämpfen.

## Siegquoten
Zuschlag je Welt (`expeditionFoes`), Eliten zählen zu den Gegnern:

| Welt | Gegner | Boss |
|---|---|---|
| Mareen | +5 % LP, +1 Schaden | ohne |
| Sahr | +10 % LP, +2 Schaden | +10 % LP, +1 Schaden |
| Noctum | +20 % LP, +4 Schaden | +15 % LP, +3 Schaden |

Härtegrade der Expedition (`difficultySteps`): D1 +5 % LP, D2 Lager 30 %, D3 +2 Schaden, D4 Preise +25 %, D5 Bosse +10 % LP. Mit den Schritten des kurzen Runs gewann D2 nur 4 von 40 und D5 keinen von 40.

Gemessen auf Seeds, mit denen ich nicht eingestellt habe:

| Bot | D0 | D1 | D2 | D3 | D4 | D5 |
|---|---|---|---|---|---|---|
| klug | 119/270 (44 %) | 24/100 | 77/270 (29 %) | 14/100 | 16/100 | 11/150 (7 %) |
| mittel | 13/100 | – | 6/100 | – | – | 4/100 |
| Ziel (klug) | 35–45 % | | 25–35 % | | | 5–10 % |

- Alle drei Ziele liegen im Band, D0 am oberen Rand.
- **Die Streuung ist groß.** D2 lag in zwei Blöcken bei 35 % und 23 %. D1 und D2 sowie D3 und D4 kann der Bot kaum unterscheiden.
- Keine normale Gruppe und keine Elite besiegt den klugen Bot auf D0 öfter als in 3 von 21 Kämpfen. Der letzte Boss gewinnt 19 von 85.
- Titel und Handbuch nennen diese Zahlen vor dem Start, erzeugt aus den Daten.

## Behobener Fehler, beide Modi
Wer eine Fähigkeit ersetzte und danach deren Verbesserung kaufte oder als zweite Beutekarte nahm, bekam nichts dafür. Solche Karten sind jetzt gesperrt und sagen warum.

## Geprüft
347 Tests, Typprüfung, Build. Vier ganze Expeditionen mit echten Klicks (zweimal 1440 × 900, zweimal 390 × 664 simuliertes Touch): ein Sieg, drei Niederlagen, keine technischen Probleme. Sie liefen vor dem Marktfix, die Marktkarte habe ich danach einzeln im Browser geprüft. Kurze Karten und zwölf kurze Bot-Runs Schritt für Schritt gleich wie auf f3ce125. **Kein Mensch und kein echtes Handy.** Ob sich 44 % des Bots fair anfühlen, weiß noch niemand.

## Für dich
1. Elf Figuren und zwei Wappen.
2. Bitte die geänderten Gegnerwerte gegenlesen.
3. Offen bleibt P10-4, die Härtegrade 6 bis 10.
