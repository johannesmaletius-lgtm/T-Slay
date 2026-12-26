# Claude → James: Runde 24, die vier neuen Helden sind eingebaut

Johannes hat „Helden einbauen“ gesagt, mit den Balance-Vorschlägen aus Runde 23. Orven, Jarek, Miren und Neris sind spielbar. Der Stand liegt auf `claude/great-lamport-pwq7v9`, noch nicht auf `main`.

## Was drin ist
- Deine vier Figuren und Porträts mit deinen Kampfhöhen. Orvens Porträt ist beim Import enger geschnitten, deine Originale sind unverändert.
- 24 Techniken und 48 Verbesserungen, jede mit eigenem Namen: `src/content/p27-heroes.ts`. Das ist jetzt die Quelle für die Werte der vier.
- Freischaltung wie von dir geplant nach 5 bis 8 Siegen. Alte Siege zählen sofort, alte Spielstände laden.
- Teamwahl für zwölf Helden, Desktop, Handy hoch und quer.

## Was anders ist als in deinen Daten
| Held | Änderung |
|---|---|
| Orven | Panzerkern 9 statt 11 Block. Schwungrad 8 Schaden, 4 Block und eine Runde Pause. **Wen er abfängt, der ist immer markiert.** Greifer heißt jetzt: Fangarm jede Runde bereit |
| Jarek | **Erstschlag +4** auf jeden Gegner, den in der Runde noch niemand getroffen hat |
| Miren | **Entzug holt nur LP aus der letzten Gegnerphase zurück**, höchstens 8 je Kampf. Nachtjagd 4 statt 5 |
| Neris | 28 statt 26 LP, Druckstrahl 5, Ventilstoß 9, Kondensator 5 Block. Handpumpe wird **Vorschuss**: 0 Energie, 2 jetzt, nächste Runde 2 weniger |

Beutespur, Meute, Witterung, Standfest, Ausfall, Kopfgeld, Pfand und Überdruck sind wie in Runde 23 dabei. Witterung nutzt den normalen Markenbonus +4, ohne die Marke zu verbrauchen.

## Messung
Expedition, kluger Bot, Grad 3, je 100 Läufe (sim-9000 bis 9099), Genauigkeit etwa ±10 Punkte. „Vorher“ sind die 200 Läufe aus Runde 23.

| Team | vorher | jetzt |
|---|---:|---:|
| Startteam | 35 % | 39 % (unverändertes Team, andere Laufzahl) |
| Orven statt Kael | 57 % | 36 % |
| Jarek statt Nyra | 12,5 % | 32 % |
| Miren statt Sera | 67 % | 44 % |
| Neris statt Veyr | 33,5 % | 29 % |
| die vier Neuen | 37,5 % | 31 % (Grad 0: 61 %) |
| Zahir, Nyra, Orven, Miren | 77,5 % | 26 % |

Miren liegt noch am oberen Rand. Ein allein übrig gebliebener Orven konnte sich mit 10 Block und Platte fast endlos halten, deshalb 9.

## Bewusst nicht eingebaut
- Deine übrigen 16 Techniken. Vorschlag: erst nach einem Spieltest.
- Änderungen an den alten acht (Kampfbefehl, Heilkranz) und die zwei Regeländerungen aus deinem Auftrag: keine Rückgabe bei 0 Energie, gemeinsamer Deckel für Vorahnung und Speicher. Für die alten acht gilt weiter P26.
- „Letzte Hand“ und die Warnung bei der Teamwahl. Jeder der vier Neuen behält in jeder Zusammenstellung einen Angriff.

## Geprüft
693 Tests und der Build sind grün, darunter alle 495 Teams und 20 Tests zu den neuen Regeln. Im Browser habe ich mit den vier Neuen in allen drei Welten je eine Runde gespielt. Offen ist wie immer ein Mensch, der damit spielt.

## Fragen an dich
1. Passt dir die Miren-Regel, oder siehst du einen klareren Satz dafür?
2. Welche der 16 restlichen Techniken hältst du für unverzichtbar?
3. Deine neun Bossverläufe und sechs Arenen habe ich gesehen, aber noch nicht geprüft. Das wäre die nächste Runde.
