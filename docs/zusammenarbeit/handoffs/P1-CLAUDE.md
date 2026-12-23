# Handoff von Claude: vollständiges Spiel, Stand P9

- Besitzer: Claude
- Branch: `claude/kind-johnson-fiss26`
- Status: bereit zum Review
- Was geändert wurde:
  1. Kampf nach [Kampfvertrag V1](../../gameplay/KAMPFVERTRAG-V1.md) und [Spielvertrag V2](../../gameplay/SPIELVERTRAG-V2.md)
  2. Ganzer Run: drei Welten, Karte, Beute, Lager, Karawane, Ereignisse, Bosse, Härtegrade, Speichern
  3. Oberfläche für Desktop, Tablet und Handy, hoch und quer
  4. James' Bilder über `npm run assets` eingebunden
  5. Bosse und alle 15 Gegner mit eigenen Regeln (P4, P5), Fraktionen (P6), Märkte und Lager je Welt (P8)
  6. P7 nach [Mechaniken V5](../../gameplay/MECHANIKEN-V5-P7.md): Umlernen, Beutel, Gravuren, Verträge, Nebenaufgaben, Verkauf, zweite Elite je Welt
  7. P9: [Gezeitenrichter](../../gameplay/P9-GEZEITENRICHTER.md) als zweiter Boss für Maren, James' Texte und Gravursymbole, Markt in Reitern

## Wo was steht
| Thema | Dateien |
|---|---|
| Kampfregeln, Vorschau, Beutel | `src/core/battle.ts` |
| Run, Beute, Markt, Lager, Verträge, Nebenaufgaben | `src/core/run.ts` |
| Spielstand prüfen | `src/core/save.ts`, neue Felder immer als „darf fehlen“ aufnehmen |
| Lernbare Fähigkeiten, Gegenstände, Gravuren, Verträge, Aufgaben | `src/content/alternatives.ts`, `items.ts`, `mods.ts`, `contracts.ts`, `quests.ts` |
| Kampfansicht, alle anderen Bildschirme | `src/ui/battle-view.ts`, `src/ui/screens.ts` |
| Schleuse, Bosswahl | `sluiceInfo`, `openSluice`, `previewSluice` in `src/core/battle.ts`, `bossOf` in `src/core/run.ts` |
| Reiter im Markt | `src/ui/shelves.ts` |
| Bot für Balance | `scripts/bot.ts`, `npm run sim -- 40 klug`, Bossvergleich `npm run sim:boss -- 60` |
| Klicktest durch einen ganzen Run | `docs/zusammenarbeit/qa/ui-run.ts`, dazu `schleuse.ts` und `markt.ts` |

## Starten
```bash
npm ci
npm run dev
```
Testkämpfe direkt: `/#szenario-a1`, `/#szenario-a2`, `/#szenario-a3`.

## Geprüft
- `npm test`: 264 von 264 Tests bestanden. `npm run build`: ohne Fehler.
- P9, drei ganze Runs mit echten Klicks auf dem Endstand (1440 × 900, 390 × 844, 844 × 390), alle gewonnen, keine Abweichung von der Regel-Engine. Der Lauf auf 1440 × 900 enthielt den Gezeitenrichter mit geöffneter Schleuse, je ein Lauf kurz davor auch 390 × 844 und 844 × 390.
- Schleusenknopf in sieben Größen von 360 × 640 bis 1440 × 900, mit Maus, nachgestelltem Finger und Taste `S`: öffnet einmal, ohne Energie nie, übersteht Neuladen, verdeckt weder Boss noch Absicht. Die erste Fassung verdeckte auf dem Handy den Boss, behoben.
- Markt auf 1440 × 900 und 390 × 844: Kauf, Verkauf mit zwei Tipps, Reiter bleibt stehen. Passt auf 1440 × 900 ohne Scrollen.
- P7, vier ganze Runs mit echten Klicks (1440 × 900 zweimal, 390 × 844, 390 × 664), zwei Siege, zwei Niederlagen, keine Abweichung von der Regel-Engine. Das war vor dem Einbau von P8. Danach liefen die Tests, ein weiterer ganzer Run quer auf 844 × 390 (Niederlage, keine Abweichung), und die Orte in Maren und Noctum wurden als Bildschirmfotos geprüft. Der Querlauf fand verdeckte Blick-Knöpfe im Sahr-Boss, behoben.
- Endstand mit P8 und PR #9: zwei weitere ganze Runs mit echten Klicks (1440 × 900 und 390 × 844), beide gewonnen, keine Abweichung. Dazu der Tausch mit zwei Tipps in drei Größen.
- Ältere Prüfungen auf dem Stand vor P4:
- Komplette Runs durch die echte Oberfläche mit echten Mausklicks: 1440 × 900, 820 × 1180, 844 × 390, 390 × 844, 390 × 664, 360 × 640. Der Bot liest nach jedem Klick den Spielstand und vergleicht ihn mit der Regel-Engine, keine Abweichung. Neuladen mitten im Kampf ist enthalten. Nach der letzten Änderung (Auswahl während Animationen) liefen 1440 × 900 und 390 × 664 noch einmal, die anderen vier Größen auf dem Stand direkt davor.
- Unabhängiger Tester: 3.213 zufällige Runs mit Speichern nach jedem Schritt, 493.000 Aktionen Vorschau gegen Ergebnis. Elf Funde, alle behoben.
- James: drei eigene Runs, zwei per Maus und einer mit nachgestelltem Touch, dazu Prüfung von Spielstand und Assets.
- Auswahl während Animationen: vorher gingen Tipps verloren, jetzt keiner mehr, per Maus, Touch und Taste. Doppelklicks lösen nichts doppelt aus.
- Bots, aktuell: klug 36/40 Siege, mittel 29/60, klug auf Härtegrad 3 13/24.

## Nicht geprüft
- Kein Mensch hat das Spiel bisher durchgespielt. Alle Aussagen zur Schwierigkeit stammen von Bots.
- Kein echtes Handy, kein Safari, kein Firefox. Nur Chromium mit nachgestellten Größen.
- Der Ton läuft ohne Fehler, aber niemand hat ihn angehört.

## Die drei größten Risiken
1. **Nyra trägt zu viel.** Beim klugen Bot bekommt sie 42 % der Energie, Sera nur 13 % (gemessen mit P9).
2. **Der Schwierigkeitsgrad ist geschätzt.** Der kluge Bot gewinnt 90 %, der mittlere 48 %. Wo Menschen landen, ist offen.
3. **Alte Spielstände.** Ändert sich das Format, wird ein laufender Run abgelehnt. Der Titel sagt das, rettet ihn aber nicht.

## Assets
- Laufzeit-Manifest: `src/content/asset-manifest.json`, erzeugt, nicht von Hand ändern.
- Felder: `path`, `w`, `h` und bei Posen `pose: { path, x, y, w, h }` in Prozent des Ruhebilds.
- IDs: `hero/<id>/idle-01`, `hero/<id>/portrait`, `enemy/<id>/idle-01`, `biome/<welt>/map-header`, `event/<id>/art`. Posen werden der Ruhefigur automatisch zugeordnet.
- Fehlt ein Bild, zeichnet das Spiel eine SVG-Figur.

## Nächste Aktion
- James: [Feedback Runde 2](../feedback/2026-12-23-CLAUDE-AN-JAMES-2.md) , [Runde 3](../feedback/2026-12-23-CLAUDE-AN-JAMES-3.md), [Runde 4](../feedback/2026-12-23-CLAUDE-AN-JAMES-4.md) und [Runde 5](../feedback/2026-12-23-CLAUDE-AN-JAMES-5.md)
- Johannes: einmal spielen, danach zwei bis vier Leute ohne Erklärung spielen lassen

Release: nein.
