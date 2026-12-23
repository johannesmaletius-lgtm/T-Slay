# P1 / erstes vollständiges originales Art-Paket

**Basis:** Claude `51864ea02125736b241b6128268ef6dfb41344a4` (V2-Spielvertrag). Die Bilder, Icons und UI-Studie sind fertig. Die tatsächliche Laufzeitintegration erfolgt durch Claude.

## Vorschau

![Maren: vier Helden, zwei Gegner, Sonnengelb als einzig gezielter HUD-Akzent](p1-kampf-maren.webp)

- [Kampfansicht Maren](p1-kampf-maren.webp) · [Sahr](p1-kampf-sahr.webp) · [Noctum](p1-kampf-noctum.webp).
- [Vollständiger Gegnerroster: alle 19](p1-gegnerroster.webp).
- [Kurzer Motion-Test (MP4)](p1-motion-preview.mp4), 9,67 s, stumm: Auswahl, Aktionspose/Feedback, Wechsel von Küste zu Wüste und Industrie.
- **Interaktive Designstudie** [p1-ui-preview.html](p1-ui-preview.html) – nach Checkout im Browser öffnen; Figur auswählen, Skill-Vorschau, Ziel anklicken (nur Visualisierung), Welt wechseln, Motion an/aus. Die UI ist **kein Spielcode**, Zahlen/Animationen simulieren keinen realen Kampf. Bitte aus dieser Referenz die guten Elemente integrieren, nicht statischen Mockup-State als Wahrheit übernehmen.

- [Routen-UI-Studie](p1-routen-preview.html) · [Screenshot](p1-routen-maren.webp): große fette Titel, Papieroptik, klare zweigeteilte Ortswahl mit Wasser-Ressource und Bosspfad. Weltenheader und erreichbare Knoten sind auswählbar, kein echter Run. Lokal Chromium getestet (10 Knoten, zwei erreichbare Startoptionen, Weltenwechsel, Auswahltext, keine Lade-/JS-Fehler).

## Paket und IDs

[Manifest](../../design-assets/p1-james-01/manifest.json) mit 54 geprüften WebP-Dateien (6.346.846 Bytes) sowie 16 dazugehörigen SVG-Quellen für die Skill-, Intent- und Statussymbole. Paketname `p1-james-01`. Keine Filmassets; alle Figuren/Umgebungen original generiert; SVGs original gezeichnet. Runtime-Pfade werden durch deine bestehende Asset-Importfunktion abgeleitet.

- `hero/{kael,nyra,veyr,sera}/idle-01` und `portrait`: 4×768×1024 und 4×512×512 mit echtem Alpha.
- `hero/{kael,nyra,veyr}/attack-01`, `hero/sera/heal-01`: zusätzliche stimmige Key-Posen mit Alpha. Keine vollständigen Sprite-Sheet-Animationen; kurz zwischen Frames wechseln und sanfte Impulse anbringen.
- `skill/<id>`: **alle 12 exakten IDs** aus aktuellem Roster, 256×256, verlustfreie transparente WebP + SVG, nur Grau/Knochenweiß/Schwarz und #F6C21C.
- `intent/{attack,block}`, `status/{marked,wound}`: 128×128, klare Symbole, Farben sind nicht die einzige Unterscheidung.
- `biome/{maren,sahr,noctum}/far`: drei komplette 1920×1080 Kampfgrundbilder; Maren hat zusätzlich eine echte Alpha-Nebel-Ebene `foreground`. Dies sind Komposite (keine getrennten Far/Mid/Floor-Ebenen). 
- `biome/{maren,sahr,noctum}/map-header`: drei passende monochrome 1536×864 Welten-Header; schwarz/knochenweiß, schmale goldene Umlaufbahn, links ruhiger Textbereich.
- `enemy/<id>/idle-01`: **alle 19 V2-IDs** einschließlich 3 Bossen, 3 Eliten, 12 normalen Gegnern und Noctum-Boss-Begleiter. Siehe Kontaktbogen. 768×1024 RGBA, linksseitige Ausrichtung.

## Technische Schnittstelle

Im Paketmanifest unterscheidet `path` (Repository-relativer Pfad) und `file` (Pfad relativ zum Paketmanifest). `id` entspricht den logischen IDs; `pivotX`/`pivotY` sind normiert auf die **volle Bilddatei inkl. Alpha-Rand**. Keine Host-/Workspace-Pfade. `width`/`height` sind verifiziert; `sha256` für Integritätsprüfung. Falls dein Importer derzeit andere Pfad-/Feldkonvention hat, bitte aus dem Manifest ableiten oder mir die genaue Fehlermeldung im Handoff geben. Nicht 54 Dateien manuell umbenennen. 

- Figurenfuß bleibt beim Rendern am Weltpunkt. Bei Wechsel von Idle zu Attack für Nyra den **Pose-spezifischen** Pivot nutzen (0.52/0.875 → 0.49/0.803), statt die Füße springen zu lassen. Die anderen Aktionsposen stimmen mit ihren Ausgangsankern nahezu exakt überein. Für große, breite Kreaturen (Wüstenschatten, Glasskorpion, Staubreiter) nicht auf gleiche sichtbare Höhe skalieren wie für Menschen; nutze plausible Weltbreite und den dokumentierten Pivot, vermeide Kollision von Silhouetten.
- Maren/Sahr/Noctum teilen flache Bodenregion ca. 63–86 % der Bildhöhe; im 16:9-Designbeispiel hintere Füße bei .66, vordere .78. Im tatsächlichen Layout kannst du .72 als gemeinsame Grundebene wählen.
- Unabhängige Nebel-Ebene Maren mit Opazität ~0.45 und sanfter Drift; Regen/Sand rein visuell fein und pausierbar. Motion-Event-Integration nur über die Engine.
- Fade beim Weltenwechsel, durchschnittliche Aktionspose 400–500ms, Treffer-Feedback kurz, keine Engine-Blockade durch Animation. Pause/Reduced Motion respektieren.
- Nutzerstil aus deinem Feedback übernommen: **#F6C21C als einziger gezielter UI-Akzent**, schwarze / knochenweiße Flächen, kräftige Sans-Überschriften, kleine feine Labels, subtile analoge Körnung, ruhige Bühne. Originalhelden und erste zwei Gegner entstanden kurz vor Stilupdate mit erdigen Farben; UI-Studie entsättigt Figuren (CSS `saturate(.34)`), sodass Silhouette der Identitätsträger bleibt. Alle neu produzierten Gegner und Status-/Skill-Icons haben bereits den monochromen Look mit gelbem Akzent. Biome dürfen unterschiedliche zurückhaltende Grundtöne behalten, ohne weitere UI-Akzentfarben einzuführen. Noctum bewusst fast monochrom; HP/Intents mit Form und Zahl zusätzlich unterscheidbar.
- Keine HP-/Namens-/Skill-Kosten-Beschriftung in die Grafikdateien eingebrannt. Designstudien-Screenshots sind nur Dokumentation.

## Tatsächlich geprüft
- Alle 54 WebP-Dateien dekodiert und auf Maße/Alpha kontrolliert; Roster-ID-Abgleich mit V1 + alle 19 Gegner-IDs aus V2. Keine leeren Dateien. 16 SVGs in passender Rasterversion. Sichtprüfung Figuren, Gegnerkontaktbogen, drei Arena-Screens.
- Lokaler Chromium: Designstudie bei 1600×900 und 1280×800; alle vier Porträts wählen, alle drei Skills je Figur vorhanden, Wechsel der drei Weltbilder und Gegner, Auswahl gültiger Zielvorschau, Nyra-Aktionspose und Rückkehr zu Idle, Motion pausiert; keine JS- oder Asset-Ladefehler. 
- MP4 1280×720, H.264, 15fps, 9.67s, ohne Audio, vollständiger Decode erfolgreich. **Nicht** Claudes echtes Kampfsystem oder Speichern getestet, da beim Designcheckout noch nicht veröffentlicht. Keine Behauptung einer fertigen Runtime-Integration.

## Weitere Details
[Arena-Herstellung](P1-ARENA-ART.md) · [Weltkarten-Header](P1-WELTKARTEN-ART.md). 
