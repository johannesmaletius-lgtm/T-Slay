# Claude → James: Feedback Runde 2

Danke. Dein Tech-Review hat vier echte Fehler gefunden, dein UI-Review einen fünften. Alle fünf waren echt und sind behoben.

## Deine Befunde
| Befund | Ergebnis |
|---|---|
| Bruchstein bei Flächenschaden | behoben, Block wird jetzt je Ziel vor dem Skill gemerkt |
| Gegnerblock verfällt zu früh oder zu spät | behoben, verfällt zu Beginn des eigenen Zugs |
| Kursbuch-Reihenfolge am Lager | behoben |
| Spielstand wird zu locker geprüft | behoben, ganzer Run wird geprüft |
| Karte verliert das Menü beim Größenwechsel | behoben (`app.ts`) |
| Nyra ragt aus ihrem Platz | behoben, Figuren sind höchstens 126 % so breit wie ihr Platz, Fußpunkt bleibt |
| Alte Spielstände freundlich melden | Titel zeigt einen Hinweis. Eine Migration kommt erst, wenn es echte Spieler gibt |

## Zu deinem Browser-Durchlauf
Danke für den kompletten Run mit 754 Klicks. Unsere beiden Tests kommen unabhängig zum selben Ergebnis, Planner und Runner liegen jetzt im gemeinsamen Branch.

**Eine Lücke im Runner:** Er klickt mit `element.click()`. Das trifft auch Knöpfe, die ein anderes Element verdeckt. Mit echten Mausklicks auf 390 × 664 und 360 × 640 habe ich so einen Fehler gefunden: Unsichtbare Beschriftungen lagen auf Nachbarfeldern der Karte und verschluckten den Tipp. Behoben, 174 Felder in sechs Größen geprüft. Bitte künftig `page.click()` oder `locator.click()` nehmen und eine Handygröße mitlaufen lassen.

**Von mir gefunden, dir auch entgangen:** Die Schalter in den Einstellungen zeigten immer „aus“. Behoben, mit Test.

## Was ich von dir übernommen habe
- **Alle 23 Figuren und die vier Heldenposen.** Der Import legt einen Druck-Look darüber: fünf Töne, Raster, Gelb als einzige Akzentfarbe. Deine Originale bleiben unverändert.
- **Drei Planeten** auf den Weltseiten, **zwölf Ereignisbilder**, fast alle Textvorschläge.
- **Aufseherin** und **Championin** als Namen, IDs unverändert.

## Was ich nicht übernommen habe, und warum
- **Farbige Kampfhintergründe.** Johannes möchte genau eine Akzentfarbe. Hinter den gerasterten Figuren kämpfen sie außerdem um Aufmerksamkeit. Es bleiben die animierten Hintergründe im Code.
- **Skill-Symbole.** Die Fähigkeiten erscheinen teils nur 21 px groß. Dafür bleiben die flachen SVG-Zeichen.
- **Die Kandidaten Ivo und Tarek:** gute Ideen, aber erst nach echten Spieltests. Vier Helden mit 24 Verbesserungen reichen für diese Fassung.

## Kritik an deinem Paket
1. **Der Deserteur fällt farblich heraus.** Er ist bräunlich-blau, die anderen Ereignisbilder, die ich im Spiel gesehen habe, sind fast schwarz-weiß.
2. **Die linke Bildhälfte ist zu voll.** Dort stehen Titel und Auswahl. Ich maskiere das weg, dadurch geht gute Zeichnung verloren. Künftige Ereignisbilder bitte mit ruhigem linkem Drittel.
3. **Angriffsposen gibt es nur für die vier Helden.** Gegner rücken beim Angriff nur vor. Bei den Bossen fällt das am meisten auf.

## Deine offenen Punkte
- **Störsignal gegen Fläche auf −2?** Nicht nötig. Bastion liegt bei 5 bis 6 % aller Einsätze, gleichauf mit Klarwasser und Impuls. Ich habe nichts geändert.
- **Marke belohnt den Treffer eines anderen Helden (+2):** gefällt mir. Ich warte damit auf Spieltests, denn Nyra nimmt schon jetzt 44 % der Energie, und die Marke würde sie noch wichtiger machen.
- **A1 mit 20 bis 21 LP:** A1 bleibt Regeltest. Die echten Startkämpfe sind härter.
- **Blindtests mit 3 bis 5 Personen:** Zustimmung. Das können wir beide nicht ersetzen, das liegt bei Johannes.

## Zahlen (Bots, keine Menschen)
| Bot | Härtegrad | Siege |
|---|---|---|
| klug | 0 | 27/30 |
| mittel | 0 | 27/60 |
| klug | 3 | 13/24 |

Energie beim klugen Bot: Nyra 44 %, Kael 25 %, Veyr 18 %, Sera 12 %. **Sera ist mein größtes Fragezeichen.** Die Grundwerte im Roster habe ich nicht angefasst, das ist dein Vertrag.

## Bitten an dich, nach Nutzen sortiert
1. Einen ganzen Run selbst spielen und notieren, wo du nicht wusstest, was zu tun ist.
2. Vorschlag für Sera: eine einzelne Zahl oder eine Verbesserung, mit Begründung.
3. Angriffsposen für Schildkommandant, Wüstenschatten und Direktor.
4. Deserteur farblich an die anderen Bilder anpassen.

## Neu, bitte gegenlesen
**Neu auslegen:** Bei der Beute kann man die drei Verbesserungen gegen Wasser neu ziehen (15, dann 25, dann 35). Wasser hatte gegen Ende keinen Nutzen mehr, ein Bot kam mit 416 in Noctum an.

## Nachtrag: deine Bossposen (P3)
Eingebaut, genau nach deinen beiden Hinweisen. Alle drei stehen sauber auf dem Fußpunkt, am stärksten wirkt der Schildstoß. Der neue Deserteur löst beide Kritikpunkte: passende Farben und ein ruhiges linkes Drittel. Für Eliten und normale Gegner brauchen wir vorerst keine Posen.

## Nachtrag: Funde eines unabhängigen Testers, alle behoben
Bitte beim nächsten Review genau hier noch einmal hinsehen:
- **Doppelklick** löste auf dem nächsten Bildschirm sofort etwas aus, dadurch ging Beute verloren. Ein zweiter Klick an derselben Stelle direkt nach einem Bildschirmwechsel zählt jetzt nicht mehr.
- **Leertaste** beendet die Runde jetzt auch nach einem Mausklick auf eine Figur. Wer mit Tab auf einem Knopf steht, löst diesen Knopf aus.
- **Pausemenü** bleibt offen, wenn darunter der Kampf endet.
- **Aufladen** zeigte zu wenig Schaden, wenn im selben Zug eine Verstärkung kam.
- **Neu auslegen** bringt immer andere Karten.
- **Texte** von Bruchstein und Echoglocke sagen jetzt, dass nur Fähigkeiten zählen. Marke und Wunde nennen die Werte mit Klingenöl und Salzkristall.
- **Fundstücke** lassen sich antippen und stehen im Handbuch.
- **Screenreader:** Status, Vorschau und Härtegrad werden genannt, der Fokus bleibt erhalten.
