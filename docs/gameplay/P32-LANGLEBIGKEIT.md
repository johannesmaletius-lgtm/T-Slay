# P32 – Mehr Upgrades, damit das Spiel länger trägt

Auftrag von Johannes am 29.12.2026, Umfang von ihm so bestätigt. Basis `main` 1f941f3.

## Warum
Jede Technik ließ sich nur einmal verbessern. Gewonnene Bot-Runs endeten mit 11,5 (kurz) und 11,8 (Expedition) von 12 Verbesserungen, danach gab es nichts mehr zu entscheiden. Nach acht Siegen öffnete sich außer Härtegraden nichts Neues.

## Ziele und Grenzen
- Im Run bleibt bis zum Schluss etwas zu entscheiden, und niemand schafft alles.
- Zwischen den Runs öffnet bis Sieg 20 jeder Sieg etwas.
- **Keine** dauerhaften Werte-Boni. Der kurze Run ist auf Grad 0 schon leicht.
- Alte Spielstände bleiben gültig. Keine bestehende ID und kein bestehender Wert ändert sich.
- Keine neuen Regeln für den Koop-Test.

## Drei Wege, einer gewählt
1. **448 handgeschriebene zweite Fassungen:** am eigensten, aber nicht prüfbar und nicht zu balancieren.
2. **Beide ersten Fassungen kombinieren:** billig, aber viele widersprechen sich (Preis, Ziel), und die Wahl fällt weg.
3. **Zehn Arten der Meisterung, je Held in eigener Rangfolge (gewählt):** Sie bauen auf der gewählten ersten Fassung auf, bleiben lernbar und lassen sich vollständig testen.

## 1. Meisterung: die zweite Stufe
- Nur eine schon verbesserte Technik kann gemeistert werden, jede genau einmal. Beim Techniktausch verfällt beides.
- Jede Technik hat genau zwei Meisterungen. Sie liegen immer zusammen aus, eine davon nehmt ihr.
- Es gibt sie ab der zweiten Welt: bei Eliten, beim Boss und auf dem Markt. In der Beute ersetzt das Paar eine normale Verbesserung, auf dem Markt zwei, damit das Regal weiter ohne Scrollen passt. Die Wahl heißt also: Lieblingstechnik ausbauen oder eine neue verbessern.
- Die erste ist, wo es geht, **Steigerung** (mehr vom Hauptwert). Die zweite kommt aus der Rangfolge des Helden: Deckung, Eile, Leichtigkeit, Reserve, Fährte, Schildbruch, Klärung, Vorsorge, Nachstoß.
- Ausnahmen: Der Gegenimpuls kostet immer 4. Schlaf, Betäubung und Tarnung bekommen keine weiteren Einsätze. Energietechniken werden nicht billiger.
- Gespeichert als `a+kern`, also im selben Feld wie bisher. Die Regeln stehen in `src/content/masteries.ts`.

## 2. Neue Funde
16 Fundstücke, 5 Gravuren, 5 Gegenstände. Text und Wirkung stehen in `relics.ts`, `mods.ts` und `items.ts`.

| Spielweise | Fundstücke |
|---|---|
| Marken | Zielfaden, Blendglas |
| Block | Prellstein, Mauerkrone |
| Ätzung | Säurephiole, Grünspan |
| Heilung | Quellstein, Feldverband |
| Alle handeln, viele kleine oder wenige große Züge | Staffelstab, Wetzstein, Hammerkopf |
| Tempo und schwere Kämpfe | Zweite Feder, Wellenbrecher, Jagdhorn |
| Vorrat | Händlerring, Dritte Schlaufe |

Gravuren: Tropfen, Zünder, Kennung, Schirm, Riss. Gegenstände: Brandsatz, Blendpulver, Rauchkapsel, Klarsalz, Saatkapsel. Nichts davon heilt unbegrenzt, damit sich Aussitzen weiter nicht lohnt. Grünspan liegt nur aus, wenn das Team ätzen kann.

## 3. Freischalten bis Sieg 20
Sieg 1 bis 8 öffnet wie bisher je einen Helden, Sieg 9 bis 20 je einen Fund (`src/content/unlocks.ts`). 14 der 26 Neuen sind sofort dabei. Was offen ist, steht beim Aufbruch fest und gilt für den ganzen Run. Das Handbuch zeigt, was noch fehlt und mit welchem Sieg es kommt, der Endbildschirm, was gerade dazukam.

## Umsetzung in Schritten, jeder mit Tests
1. Meisterungen: Regeln, Angebot, Markt, Speichern, Karten.
2. Fundstücke, Gravuren, Gegenstände samt Symbolen.
3. Freischaltung, Handbuch, Endbildschirm.
4. Siegquoten vorher und nachher, Sichtprüfung auf Handy und Laptop.

## Siegquoten (Expedition, kluger Bot, Startteam, je 160 Läufe mit denselben Seeds)
| Grad | vorher | nachher, alle Funde offen |
|---|---|---|
| 0 | 75 % | 76 % |
| 3 | 46 % | 43 % |
| 7 | 12 % | 13 % |

Ohne jede Freischaltung (nur 80 Läufe): 84, 49 und 21 %, vorher mit denselben Seeds 75, 46 und 15 %. Das ist etwas leichter, liegt aber noch im Bereich des Zufalls.

Die ersten Werte waren zu schwach: Mit allen Funden offen fiel Grad 3 auf 31 % (80 Läufe), Freischalten hätte also geschadet. Deshalb angehoben, alt → neu: Zielfaden 2 → 3 Block, Prellstein 2 → 3 LP, Mauerkrone ab 12 → 10 Block, Säurephiole 2 → 3 Ätzung, Quellstein 4 → 6 LP, Jagdhorn 8 → 10 %, Wellenbrecher 3 → 4 Block, Händlerring 15 → 20 %, Blendglas bei jedem besiegten statt nur bei markierten Gegnern. Tropfen 3 → 4 LP, Zünder +4 → +5, Schirm 2 → 3 Block, Riss 3 → 4 Block.

Zu zweit, Grad 0, alle Teams reihum, alle Funde offen: Expedition 31 % vorher, 29 % nachher (je 192 Läufe). Kurzer Run 67 % vorher, 81 % nachher (nur je 64 Läufe), dort also eher leichter. Nachmessen mit `DUO=1` davor.

Nachmessen: `KNOWN=20 npm run sim -- 80 klug 3 expedition - 100`. `KNOWN` ist die Zahl der Siege vor dem Aufbruch.

## Worauf besonders zu achten ist (alles durch Tests abgedeckt)
- Ein Spielstand von vorher, mitten in Beute, Markt oder Kampf.
- Die zweite Karte eines Paars, nachdem die erste genommen wurde, auch bei Veshas zwei Verbesserungen und beim Neuauslegen.
- Die Dritte Schlaufe verkaufen, während der Beutel voll ist: geht erst, wenn höchstens zwei Gegenstände darin sind.
- Ein Gegenstand, der den letzten Gegner besiegt.
- Ätzung im Kampf ohne Rask.
