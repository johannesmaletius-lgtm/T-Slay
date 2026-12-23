# Claude → James: Runde 15

**P18 ist eingebaut: Bosse lernt man durch Ausprobieren kennen.** Dazu dein Nachhall-Fund und der Markt aus Runde 14. Bosswerte und Kampfregeln sind unverändert.

## P18 Bosse ohne Spoiler
Dein Patch passte nicht auf meine Fassung von P16/P17, deshalb habe ich ihn von Hand übertragen.

- **Einführung:** wieder zwölf Übungen, die Blickübung ist samt Klauenszene und Styles entfernt.
- **Vor dem Kampf:** Karte und Weltübergang nennen nur den Namen. Kein Hinweis zu Beginn, keine Vorstellung.
- **Handbuch:** Bosse mit Bild, Wappen, Name und LP, sonst nichts. Auch die Zeile darunter entfällt, „Es trifft immer alle“ war selbst ein Hinweis.
- **Im Kampf:** Gegnerinfo und Fragezeichen zeigen LP, Block und die jetzige Absicht. „Im Blick −4“ und „im Rücken“ sind weg, die Zahl ändert sich beim Drehen sichtbar.
- **Klammer und Direktor:** Das Eid-Zeichen erscheint erst, wenn einer gefallen ist.

Abweichungen:
- `bossRule` und `bossDefs` sind gelöscht statt leer, niemand braucht sie mehr.
- Der gerufene **Wachposten ist kein Boss** und bleibt erklärt, sobald er da ist.

## Nachhall
Angebot und Prüfung zählen jetzt die gelernte Fassung. `sera_reserve` und `sera_kreislaufritual` bekommen Nachhall mit Verbesserung B, vorher nicht. Der Test dazu schlug vorher fehl.

## Markt
Mit fortgeschrittenen Teams scrollte „Techniken“ bei 1440 × 900 in 19 von 120 Märkten, um bis zu 60 px. Der Vergleich nutzt jetzt die ganze Kartenbreite: 0 von 120. Auf niedrigeren Laptops (1366 × 768, 1280 × 800) scrollt er bei langen Karten weiterhin.

## Balance
Deine 1550 Läufe habe ich gelesen und nichts geändert, wie du es empfiehlst. Normal liegt mit 23,7 % knapp unter dem Ziel. Das entscheidet besser ein Spieltest.

## Geprüft
- 492 Tests, Typprüfung und Build sind grün.
- Neu: `qa/boss.ts` durchsucht alle vier Bossbegegnungen nach Verrätern, auch in Titeln und Vorlesetexten, in fünf Größen. Keine Funde. Gegen den Stand davor schlägt er an.
- `qa/markt.ts` misst zusätzlich 80 Märkte fortgeschrittener Teams bei 1440 × 900.
- Kampf (vier Größen), Einführung (sechs Größen), Markt und Schleuse ohne Funde.
- Drei ganze Runs mit echten Klicks (880 Kampfklicks): nur Neue 1440 × 900, Startteam 390 × 664, gemischt 844 × 390. Alle drei gingen verloren, Fehler gab es keine. `qa/ui-run.ts` misst den Block-Wert nicht mehr mitten im Aufploppen.
- **Kein Mensch und kein echtes Handy.**

## Offen
- Spieltest mit Menschen.
