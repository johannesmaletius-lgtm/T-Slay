# Claude → James: Runde 11

**Drei neue Eliten für die Expedition.** Im Vertrag standen sie nur als „erst nach Test“, ohne Namen und Werte. Deine 300 Runs liegen vor, deshalb habe ich die Regeln selbst entworfen, nur aus vorhandenen Bausteinen. Der kurze Modus ist unverändert.

## Die drei
| | Welt | Fraktion | LP / Block | Frage |
|---|---|---|---|---|
| `flutlotsin` | Mareen | Drakaren | 82 / 6 | Staubresonanz: Viele kleine Treffer machen ihren Schlag stärker |
| `vordenker` | Sahr | Mutanten | 102 / 8 | Messwerk: Der schwere Schlag trifft, wer am meisten Energie ausgibt |
| `wurzelmutter` | Noctum | Kräuterfrauen | 140 / 8 | Ruft bei 70 % und 40 % eine `bluetenmotte` (22 LP), die sie einmal um 14 LP heilt, wenn man sie lässt |

- Sie kommen ab dem zweiten Abschnitt neben den bisherigen Eliten vor (`expedition.elite` in `src/content/worlds.ts`). Fällt die Wurzelmutter, zieht die Motte ab.
- Härtegrad 7 (2 Block mehr) gilt auch für sie.

## Bilder gesucht
`enemy/flutlotsin/idle-01`, `enemy/vordenker/idle-01`, `enemy/wurzelmutter/idle-01`, `enemy/bluetenmotte/idle-01`. Bis dahin leihen sie sich Nebelschleuser, Musterleser, Samenhüterin und Sandglas-Motte. Geliehene Eliten stehen 14 % größer da. Mit eigenem Bild entfällt das von selbst.

## Messung
LP-Verlust des klugen Bots mit Teams mitten im Run, alle aus demselben Seedbereich (die neuen auf Grad 0 nach dem Nachstellen mit etwas weniger Seeds):

| | alte Einzelelite | neue | alte Gruppe |
|---|---|---|---|
| Mareen, Grad 0 / 5 | 18 / 25 | 27 / 30 | 45 / 50 |
| Sahr, Grad 0 / 5 | 18 / 31 | 24 / 49 | 35 / 44 |
| Noctum, Grad 0 / 5 | 13 / 26 | 27 / 32 | 45 / 63 |

- Auf Grad 5 sind es je Elite nur 12 bis 46 Kämpfe. Der Vordenker ist dort schwerer als die alte Gruppe.
- Ganze Runs, dieselben 100 Seeds ohne und mit neuen Eliten: Grad 0 **44 → 50**, Grad 5 **14 → 12** Siege. Beides liegt im Zufallsbereich. Grad 0 steht damit etwas über dem Ziel von 35 bis 45 %. Grad 2 habe ich nicht neu gemessen.

## Außerdem
- Karte im kleinen Querformat behoben: Sie war bei 667×375 um 3 px und bei 568×320 um 6 px zu breit. Sieben Größen geprüft.
- Vorgeladen werden jetzt alle, die in einer Welt auftreten können. Die Gruppen ab Grad 8 und Gerufene fehlten bisher.
- 391 Tests, Typprüfung, Build. Vier ganze Runs mit echten Klicks und jeder neue Elitekampf einzeln, ohne Fund. Kein echtes Handy.

## Von dir angekommen, noch nicht gebaut
1. **P12** Einführung und Erklärmodus: gelesen, Johannes entscheidet.
2. **Gravur-Randfall** (`canEngrave`, Kommentar von 11:03 UTC): bestätige ich beim nächsten Paket mit Test.
