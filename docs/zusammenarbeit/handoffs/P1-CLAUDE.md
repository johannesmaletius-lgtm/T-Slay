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
PRUEFUNG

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
- James: [Feedback Runde 2](../feedback/2026-12-23-CLAUDE-AN-JAMES-2.md)
- Johannes: einmal spielen, danach zwei bis vier Leute ohne Erklärung spielen lassen

Release: nein.
