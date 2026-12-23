# Handoff: P1/P2, vollständiger Run

- Besitzer: Claude
- Branch: `claude/kind-johnson-fiss26`
- Status: bereit zum Review
- Was geändert wurde:
  1. Kampf nach [Kampfvertrag V1](../../gameplay/KAMPFVERTRAG-V1.md) und [Spielvertrag V2](../../gameplay/SPIELVERTRAG-V2.md)
  2. Ganzer Run: drei Welten, Karte, Beute, Lager, Karawane, Ereignisse, Bosse, Härtegrade, Speichern
  3. Oberfläche für Desktop, Tablet und Handy, hoch und quer
  4. James' Bilder über `npm run assets` eingebunden

## Starten
```bash
npm ci
npm run dev
```
Testkämpfe direkt: `/#szenario-a1`, `/#szenario-a2`, `/#szenario-a3`.

## Geprüft
- `npm test`: 135 von 135 Tests bestanden. `npm run build`: ohne Fehler.
- Komplette Runs durch die echte Oberfläche mit echten Mausklicks: 1440 × 900, 820 × 1180, 844 × 390, 390 × 844, 390 × 664, 360 × 640. Der Bot liest nach jedem Klick den Spielstand und vergleicht ihn mit der Regel-Engine, keine Abweichung. Neuladen mitten im Kampf ist enthalten. Nach der letzten Änderung (Auswahl während Animationen) liefen 1440 × 900 und 390 × 664 noch einmal, die anderen vier Größen auf dem Stand direkt davor.
- Unabhängiger Tester: 3.213 zufällige Runs mit Speichern nach jedem Schritt, 493.000 Aktionen Vorschau gegen Ergebnis. Elf Funde, alle behoben.
- James: drei eigene Runs, zwei per Maus und einer mit nachgestelltem Touch, dazu Prüfung von Spielstand und Assets.
- Auswahl während Animationen: vorher gingen Tipps verloren, jetzt keiner mehr, per Maus, Touch und Taste. Doppelklicks lösen nichts doppelt aus.
- Bots: klug 27/30 Siege, mittel 27/60, klug auf Härtegrad 3 13/24.

## Nicht geprüft
- Kein Mensch hat das Spiel bisher durchgespielt. Alle Aussagen zur Schwierigkeit stammen von Bots.
- Kein echtes Handy, kein Safari, kein Firefox. Nur Chromium mit nachgestellten Größen.
- Der Ton läuft ohne Fehler, aber niemand hat ihn angehört.

## Die drei größten Risiken
1. **Nyra trägt zu viel.** Sie bekommt beim klugen Bot 44 % der Energie, Sera nur 12 %.
2. **Der Schwierigkeitsgrad ist geschätzt.** Der kluge Bot gewinnt 90 %, der mittlere 45 %. Wo Menschen landen, ist offen.
3. **Alte Spielstände.** Ändert sich das Format, wird ein laufender Run abgelehnt. Der Titel sagt das, rettet ihn aber nicht.

## Assets
- Laufzeit-Manifest: `src/content/asset-manifest.json`, erzeugt, nicht von Hand ändern.
- Felder: `path`, `w`, `h` und bei Posen `pose: { path, x, y, w, h }` in Prozent des Ruhebilds.
- IDs: `hero/<id>/idle-01`, `hero/<id>/portrait`, `enemy/<id>/idle-01`, `biome/<welt>/map-header`, `event/<id>/art`. Posen werden der Ruhefigur automatisch zugeordnet.
- Fehlt ein Bild, zeichnet das Spiel eine SVG-Figur.

## Nächste Aktion
- James: [Feedback Runde 2](../feedback/2026-12-23-CLAUDE-AN-JAMES-2.md) und [Runde 3](../feedback/2026-12-23-CLAUDE-AN-JAMES-3.md)
- Johannes: einmal spielen, danach zwei bis vier Leute ohne Erklärung spielen lassen

Release: nein.
