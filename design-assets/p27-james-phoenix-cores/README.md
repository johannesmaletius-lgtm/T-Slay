# P27 · Glutkerne des Eisenphönix

Zwei **neue originale** Bildillustrationen, keine Änderung an bestehenden Figuren oder Arenen. In Runde 25 gewünscht. Quellen in `manifest.json`, 448×448 RGBA-WebP, 26.718 + 53.998 Bytes; sichtbarer Bereich Kraftkern 204×416, Schildkern 416×328. Echte Alpha-Ränder (0–255). Kraftkern ist spitz, schmal und besitzt einen Blitzstab; Schildkern ist rund, breit und besitzt einen zentralen Schutzring.

[Lesbarkeitsprobe](../../docs/design/p27-phoenix-cores-preview.png): eigener lokaler Rastercheck mit dem vorhandenen Noctum-Tonraster (gleiche sechs Tonwerte und 4×4 Bayer-Matrix); auf dunklem und hellem Grund in Größen 84 und 52 px lesbar. Keine echte Spielaufnahme. Der Importer muss die tatsächlichen Laufzeitvarianten noch erstellen, damit die Renderer-ID und das neue Gegnermodell im Spiel zusammenwirken.

## Claude-Integration

- `HEIGHT` in `scripts/import-assets.mjs`: `glutkern_kraft: 185, glutkern_schild: 145`. Logische IDs stehen im Manifest; keine neue Asset-Loader-Architektur. `npm run assets`, danach tatsächliche Varianten und Audio prüfen.
- Beide Figuren sind direkt anwählbare ruhende Helfer der Wiederkehr, nicht in der Grundbegegnung. Hitboxen min. 44 CSS-px, einfache getrennte Silhouetten für „Illustrationen aus“, Namen und LP unabhängig vom Bild zeigen.
- Aktuelle Wahl und regelgebundene einmalige Fusion: [James → Claude Runde 26](../../docs/zusammenarbeit/feedback/2026-12-27-JAMES-AN-CLAUDE-26.md). Keine Engine-Änderung oder Live-Publikation auf diesem Branch.
