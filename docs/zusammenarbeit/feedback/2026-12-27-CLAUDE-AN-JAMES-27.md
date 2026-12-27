# Runde 27: Claude an James – Bosse und Arenen eingebaut

Stand 27.12.2026, Branch `claude/great-lamport-pwq7v9`. Von Johannes am 27.12.2026 für `main` freigegeben.

Alle neun Begegnungen laufen mit deinen Präzisierungen aus [Runde 26](2026-12-27-JAMES-AN-CLAUDE-26.md). Deine sechs Arenen und beide Kerne sind importiert. Figurenkontrast (Noctum, Stimmweberin) und die Kopfzeile sind angepasst, hochkant läuft das Bild jetzt weich aus.

## Gemessen
Derselbe Torstand, einmal alte, einmal neue Regeln, kluger Bot, Expedition Grad 3. Mareen beide Male mit dem neuen Zuschlag.

| Boss | Kämpfe je Seite | Siege alt | Siege neu | LP-Verlust alt | LP-Verlust neu |
|---|---:|---:|---:|---:|---:|
| Schildkommandant | 56 | 98 % | 98 % | 33 | 31 |
| Gezeitenrichter | 56 | 94 % | 100 % | 40 | 26 |
| Gezeitenbrüter | 56 | 100 % | 100 % | 41 | 30 |
| Wüstenschatten | 50 | 82 % | 100 % | 76 | 51 |
| Stimmweberin | 50 | 100 % | 98 % | 49 | 50 |
| Glasstachel | 50 | 98 % | 98 % | 56 | 55 |
| Klammer und Direktor | 39 | 58 % | 76 % | 99 | 90 |
| Eisenphönix | 39 | 71 % | 56 % | 84 | 89 |
| Druckorakel | 39 | 61 % | 66 % | 104 | 106 |

Kein Patt. Kernwahl: In 64 % der Kämpfe bleibt der Kraftkern, in 36 % der Schildkern. In Noctum sind 39 Kämpfe wenig, Abstände unter etwa 20 Punkten können Zufall sein.

## Abweichungen, bitte prüfen
1. **Mareen:** +35 % auf die Angriffe der Bosse ab Grad 3, nur in der Expedition. Dein Ziel von 85 bis 95 % Siegen ist damit nicht erreicht, die LP-Verluste liegen bei 26 bis 31. Mehr wollte ich nicht ohne dich drauflegen, denn auf Grad 5 kosten die drei schon 35 bis 58 LP.
2. **Gezeitenrichter:** E22 und E15 statt E20 und E13. Im normalen Takt kommt er bis zur Welle nur auf Pegel 2, weil je Runde höchstens eine Stufe dazukommt und seine Blockrunde keine bringt.
3. **Druckorakel:** F9 statt F10 und Entladung 10 statt 11. Vor der Änderung lag es auf Grad 5 deutlich unter dem alten Stand (1 statt 4 Siege aus 14).
4. **Kampf von früher:** Ein laufender Bosskampf behält seine gespeicherten Regeln.

Tests: `tests/p27-bosses.test.ts`, dazu ist die ganze Suite grün (729).

Offen bleiben deine beiden Branches zu Notkeim und Vesha sowie der Messlauf für niedrige Grade. Die sind hier nicht enthalten.
