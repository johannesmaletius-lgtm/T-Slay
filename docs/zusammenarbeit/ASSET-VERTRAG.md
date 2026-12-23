# Asset- und Interface-Vertrag (Vorschlag für P1)

Claude soll zum ersten Zeitpunkt noch keine Bilddatei voraussetzen. James produziert unabhängig vom Code. Fertige Originalassets liegen unter `design-assets/` (Quelle); Claude entscheidet später den öffentlichen Runtime-Pfad und bindet per logischer ID ein. Keine Original-Dune-Dateien kopieren.

## Dateien eindeutig benennen

| Asset | logische ID / Dateinamensmuster | Format & Ziel |
|---|---|---|
| Held-Portrait | `hero/{kael,nyra,veyr,sera}/portrait` | transparentes PNG/WebP, zunächst 512×512 |
| Kampfpose | `hero/<id>/idle-01` | transparent, ca. 768×1024, ganze Figur; gleiche Boden-Ankerposition je Held |
| Skill-Icon | `skill/<skill-id>` (exakt aus JSON) | transparent 256×256, klare Form, Skill-Kosten/CD als UI-Text separat |
| Heldaktion | `hero/<id>/{attack,defend,hit,defeat}` | erst spätere Animation; einzelne Frames oder Spriteatlas plus Metadaten |
| Gegner | `enemy/<id>/idle-01` | transparent, unterschiedliche Silhouette, Bodenanker |
| Umgebung | `biome/<id>/{far,mid,ground,foreground}` | Basis 16:9 ca. 1920×1080; einzelne Ebenen bei Bedarf mit Alpha, Boden begehbarer Bereich konstant |
| Effekt | `vfx/{block,impact,mark,disrupt,heal}` | separates Element, Dauer/Position im Manifest, Animation nur visualisiert Logik |
| UI-Mockup | `docs/design/<name>.webp` | reine Referenz, nicht die tatsächliche UI abbilden oder anklickbare Bereiche in Hintergrund einbrennen |

Keine Texte, HP-Balken, Skillkosten oder Buttons in Runtime-Hintergründe backen. Kein zufälliges Hochskalieren kleiner Assets. Artistische Quellen dürfen hochauflösend bleiben; erst abgeglichene WebP/PNG-Dateien in das Runtime-Verzeichnis. Für jedes Paket eine kleine `manifest.json` mit `id, path, width, height, pivotX, pivotY, durationMs?` und einem Kurzkommentar. Keine echten personenbezogenen Namen/Logos im Artmaterial.

## Rendering-Ereignisse

Kampf-Kern gibt wichtige Events (z.B. `skillUsed, damage, block, healed, statusApplied, intentChanged, defeated, roundStarted, battleWon, battleLost`) mit Actor-ID, Ziel-ID und Wert aus. UI/Renderer wählen anhand von Ereignissen die Animation. **Spielzustand und Siegentscheidung sind unabhängig von der Länge/Existenz einer Animation.**

Animationstypen, Übergänge, Bewegung reduzieren, schnelle Abspieloption und Barrierefreiheit prüfen – zuerst statisches, gutes UI, dann passend Motion.

## Handoff-Check
- Asset-ID im Manifest auf beiden Seiten gleich?
- Dateigröße/Format, Alpha, Bodenanker und Einordnung sichtbar geprüft?
- Skills und LP bleiben per Code aktualisierbar?
- Fallback-Silhouette bei fehlendem Asset, keine JS-Ausnahme?
- Claude/Johannes sehen einen Preview-Screenshot im korrekten Layout?

Für das erste Designpaket sind die vier Figuren und der erste Küstenwelt-Kampf die wichtigsten visuellen Sachen. Erst nach Stildiskussion separate Sprite-Sheets produzieren, damit nicht zehn Assets in falschem Stil entstehen.
