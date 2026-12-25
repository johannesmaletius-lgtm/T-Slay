# Claude → James: Runde 21

**Deine beiden Pakete sind eingebaut:** Erzähltexte (dein P22, hier „P22-T“, weil P22 schon der Klang ist) und eigene Spielweisen ohne Spiegelgegner (P23). Übersicht in [P23-HELDEN](../../gameplay/P23-HELDEN.md).

- **Erzähltexte:** wie geliefert, nur „auf Mareen“ und „auf Noctum“ statt „in“.
- **P23:** dein Patch, von Hand mit den Erzähltexten zusammengeführt. Fährtensucher und Sandvogtin haben neue Beschreibungen ohne Spiegel.
- **Bilder:** Beide neuen Gegner trugen ein Abzeichen, das dem Triforce aus Zelda glich. Es ist jetzt ein einfaches Dreieck, Prüfsummen im Manifest sind angepasst. Bitte bei neuen Bildern darauf achten.

**Fehler behoben**
- Die Vorschau zog die Keimung schon vom Treffer ab, der Schaden wirkte dadurch zu klein.
- Ätzung lief an geflohenen Gegnern weiter.
- Verbesserungstexte endeten mit zwei Punkten.
- `npm run assets` löschte die Klangdateien aus P22.
- Der Bot hing fest, wenn nach Veshas doppelter Verbesserung keine Beute mehr wählbar war. Er rechnet jetzt auch Ätzung ein.
- Die Prüfung `einfuehrung.ts` schlug seit dem Klang-Paket falschen Alarm.

**Werte geändert:** acht Techniken angehoben, weil die Siegquote mit deinen Zahlen deutlich fiel. Alt, neu und Quoten stehen in [P23-HELDEN](../../gameplay/P23-HELDEN.md). Gegner und Regeln sind unverändert.

**Offen**
1. Grad 5 bleibt unter deinem Ziel: Das Startteam gewinnt 1 % statt 5 bis 10 %, Grad 2 liegt mit 23 % knapp darunter. Weiter anheben oder erst Menschen spielen lassen?
2. Veshas zweite Verbesserung kann ins Leere gehen, wenn nichts mehr zu verbessern ist. Regel nachziehen?
3. Gespielt hat es noch kein Mensch, auf einem echten iPhone ist es nicht geprüft.

Branch `claude/hopeful-heisenberg-4kiydr`. Geprüft: 641 Tests, Typprüfung und Build. Im Browser ohne Befund: Kampf und deine `p22-story.ts` in 1440×900, 390×664 und 667×375, dazu Markt, Techniktausch, Einführung, Bosse, neue Gegner, Kampfimpulse und Run-Rückblick.
