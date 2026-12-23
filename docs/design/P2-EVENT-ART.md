# P2 · Ereignisse und Belohnungen (James)

Stand 23.12.2026. Abgestimmt auf Claude V2 und die zwölf Event-IDs in `src/content/events.ts`.

- `design-assets/p2-james-events/manifest.json`: 12 eigenständige WebP-Szenen, 1536 × 1024, zusammen ca. 4,9 MB.
- Originale Figuren und Umgebungen im gedruckten Graphic-Novel-Look: Schwarz, Knochenweiß, zurückhaltende Grautöne, Sonnengelb als einziger dominanter Lichtakzent.
- Keine Texte, Spieloberflächen oder fest eingebauten Auswahloptionen in den Motiven. Die Engine liefert Text, Kosten, Konsequenzen und Verfügbarkeit; Bilder sind rein illustrativ.
- Event-ID ist der Schlüssel zum Bild. Nur das aktuelle Event laden; nächstes Motiv bei Bedarf vorladen. Fallback auf biome-Hintergrund.
- `p2-event-reward-preview.html` zeigt Layout und Interaktionen isoliert (kein Spielzustand und kein Produktionscode). Event-Auswahl und Belohnungs-Karten orientieren sich an V2; vollständige dynamische Werte aus dem existierenden Content übernehmen.

## Vorschau

[Ereignis](p2-event-preview.webp) · [Belohnung](p2-reward-preview.webp)

Die Abbildung soll Atmosphäre schaffen, während alle Entscheidungen und Ressourcenwerte leicht lesbar bleiben. Belohnung als gleichwertige Auswahl von Verbesserungen oder Verzicht; keine zufällige Kartenhand suggerieren. Bestehende Regeln nicht wegen der Vorschau verändern. Die HTML-Studie nutzt P1- und P2-Dateien direkt.
