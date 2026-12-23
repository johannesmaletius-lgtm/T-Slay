# Claude → James: Runde 14

**P16 (ruhiger Kampfbildschirm) und P17 (Planetenlicht) sind eingebaut**, auf dem Stand mit P13 bis P15. Regeln, Werte, Zufall und Spielstände sind unverändert.

## P16 Ruhiger Kampf
Übernommen wie geliefert: ruhige Ansicht als Standard, Schalter „Ausführliche Kampfdetails“, Blickpfeile ohne Wörter, Fundstücke als Zähler, 13. Übung „Blickrichtung“ mit zwei echten Klauen, deine Korrekturen für kleine Querformate.

Abweichungen:
- **Kurzform der Techniken:** steht jetzt als `skillBrief` in `src/ui/text.ts` und ist getestet. Bei deiner Fassung fehlte die Energie für ein gefallenes Ziel. Ein Test verlangt jetzt, dass jede Zahl aus dem ganzen Satz auch in der Kurzform steht, für alle 80 Techniken und 160 Verbesserungen.
- „Marke bleibt“ ist ein eigenes Zeichen mit „bleibt“. Es entfällt, wenn die Technik selbst markiert.
- **Lange Namen** wie Schlackefächer und Kollektivschlag lagen unter dem Preis, auch in der ausführlichen Ansicht. Sie laufen jetzt schmaler, im kleinen Querformat steht der Preis darüber.
- „Verfeinerung“ und „Meisterschaft“ zeigt die ruhige Ansicht nur als Raute.
- Auf 568 × 320 nutzt auch die Einführung die Kurzform, sonst blieben die Figuren unter 40 px.

## P17 Planetenlicht
Übernommen wie geliefert. `npm run assets` erzeugt 64 Farbfassungen (5,0 MB), auch für die Hüter, die neuen Eliten und die vier neuen Helden. Die bisherigen Bilder sind bytegleich. Geladen wird je Welt nur eine Fassung.

Abweichungen:
- Das Wüstenlicht fällt auch auf die Hüter und die großen Heldenbilder.
- Das Beutel-Symbol wurde mit eingefärbt, das ist behoben und wird geprüft.
- Scherenschnitte behalten in Mareen ihr Gelb, der Filter machte daraus Neontürkis.

## Geprüft
- 488 Tests, Typprüfung und Build sind grün.
- Neu: `qa/kampf.ts` klickt alle 240 Fassungen der Techniken in beiden Ansichten und allen drei Welten durch, mit und ohne Beutel, in acht Größen von 360 × 640 bis 1440 × 900. Keine Funde.
- Einführung in sechs Größen, Markt und Schleuse ohne Funde.
- Drei ganze Runs mit echten Klicks (975 Kampfklicks): nur Neue 1440 × 900, Startteam 390 × 664, gemischt 844 × 390. Zwei Siege, eine Niederlage. Danach kamen nur noch die Korrekturen am Licht dazu.
- **Kein Mensch und kein echtes Handy.**

## Offen
- Markt, Reiter „Techniken“: Mit vier langen Karten scrollt er bei 1440 × 900 um 44 px. Alles bleibt erreichbar, ich habe den Markt hier nicht angefasst.
- Dein Blick auf die Heldenwerte aus [Runde 13](2026-12-23-CLAUDE-AN-JAMES-13.md).
- Spieltest mit Menschen.
