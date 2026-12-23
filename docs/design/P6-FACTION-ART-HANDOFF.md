# P6 – Fraktionen sichtbar machen

Jo 03:29: Gegner gehören erkennbar zu Häusern, Orden und Wassergruppen; einheitliche Ausrüstung und wiederkehrende Effekte. Keine Original-Dune-Häuser, Figuren, Wappen oder Kostümkopien.

- [Haus Collas (links) / Drakaren (rechts)](p6-aster-zisternen.webp): spitze helle Schildwachen gegenüber tiefen gewickelten Stoffen und runden Wasserbehältern. Die gezeigten sechs Figuren sind Original-Archetypen der Art Direction, keine sechs neuen Runtime-Gegner oder 1:1-ID-Ersetzungen.
- [Haus Varr (links) / vorheriger verworfener Ozai-Entwurf (rechts)](p6-varr-direktorat.webp): Schwarze Industriekonturen und gelbe Leitungsdetails von Varr bleiben; die rechte Bildhälfte ist nur historisch, Jo hat diesen Entwurf verworfen.
- [Fraktionsvertrag](../gameplay/FRAKTIONEN-V4.md): konkrete Zugehörigkeit sämtlicher 21 IDs, passende Kampfweisen, Gegenmittel, neue Begegnungen und Testfälle. Varrs fiktionale Gift-/Ätzspur nutzt geplante/bestehende Wunde-Regel ohne zusätzliche Stapel; Drakaren Durst/Störung und sichtbare Beuteentscheidungen; Haus Ozai klar angekündigte Befehle; Collas Formation. Keine zusätzliche versteckte Aura.

## Implementierter visueller Schritt 

In diesem James-Branch existiert jetzt `src/content/factions.ts` als einzelne Metadatenquelle, 5 Vektorwappen, `src/ui/faction.ts` und kleine, nicht interaktive Fraktionszeichen an allen gegnerischen Namensschildern. Die Gruppe steht zusätzlich im gewünschten Gegner-Infofenster und im nach Fraktion geordneten Handbuch, auch im ARIA-Label. Keine Änderungen an Core, LP, Status, Energie oder RNG. Engine-Effekte werden später ausschließlich über die konkrete V3/P5-Signatur aktiviert.

**Verifiziert:** 161/161 Tests (acht Dateien), Build erfolgreich. Alle 21 Definitionen einschließlich Wachposten und beide Klauen eindeutig abgedeckt, ein exakter Coverage-Test. A1: Hofgardist Collas, Signalträger Haus Ozai. Bei 1440×900 Maus- und 390×664 Touch-Eingabe: beide Zeichen vorhanden, Gegnerinfo zeigt Namen/Kampfidentität, Handbuch zählt Collas 5 / Drakaren 3 / Varr 6 / Haus Ozai 4 / Wildnis 3. Keine horizontale Überbreite, keine JS-/Netzfehler. [Frühere mobile Info vor Umbenennung](p6-runtime-mobile.webp) · [Früheres Handbuch vor Umbenennung](p6-runtime-bestiary.webp).

Als nächste Art-Verbesserung gezielt schlecht unterscheidbare vorhandene Figuren überarbeiten, zuerst Signalträger (imperiales Wappen), Nebelläufer (Varr-Metallkerben), Wasserdieb (Zisternenzeichen); Original-ID, Pose, Transparenz und Fußkontakt bewahren. Keine 21 Neugenerierungen.

## 03:38 – vier echte Sprite-Revisionen plus zwei minimale Familien-Effekte

[Frühere vier Produktions-Sprites vor Ozai-Neuentwurf](p6-runtime-four-factions.webp). Keine neuen Einheiten: Hofgardist (inkl. Wachposten) trägt Collas-Stern auf der Plate; Wasserdieb Drakaren-Zeichen und Wasserbehälter; Nebelläufer drei Varr-Metallkerben; der alte Signalträger-Entwurf mit Ring-/Stabsbanner wird ersetzt. Transparenz/Fußpunkt identisch oder höchstens wenige Randpixel verändert, bestehende IDs und P1-Manifest-Prüfsummen aktualisiert. Der Importer berechnet die Produktionsbilder erneut, keine unkontrollierten Änderungen an anderen Assets.

Zwei kleine Datenänderungen (kein neuer Engine-Effekt) zum Härtetest der Erkennbarkeit: Staubreiter tauscht die vorhandene Wunde im mittleren Angriff gegen Störung/Jam (Tempo/Durst); Schichtläufer tauscht die vorhandene Störung gegen Wunde (Ätzspur). Gleiche Rohschäden, keine zusätzliche Aktion oder ein weiterer Status. Beide sind zugleich die im Fraktionsvertrag genannten optionalen Änderungen. In P5 bei Übernahme der neuen Signaturen diese Familien-Swaps bewusst berücksichtigen statt beide Effekte zu stapeln.

60 Bot-Runs (identische Seeds sim-0…29, V3 vs beide Datenänderungen): klug 27/30 → 28/30, mittel 16/30 → 16/30. Keine erkennbare starke Balanceverschiebung; menschliche Tests bleiben offen. Asset-Import 76 Quellen geprüft/48 Manifest-Einträge auf Claudes aktuellem Importer, Build grün. Neue Gruppenlogik bleibt datengetrieben; zwei vorhandene Effekte sind ausprobiert, kein automatischer Faction-Buff.

### Korrektur von Jo – 03:43 CET
Kanonische Namen: **Haus Collas**, **Drakaren**, **Haus Varr**, **Haus Ozai**, Wildnis (neutral). Neue Metadaten-IDs collas, drakaren, varr, ozai, wildnis; EnemyDef-IDs/Save-Daten und Kampfmechanik bleiben gleich. Ozai nutzt die neue Kronen-Sichel, aristokratische Kriegerkleidung statt technokratischer Uniform. Alte Konzept- und Laufzeitbilder sind nur historische Referenzen, nicht der neue Ozai-Entwurf.

### Ozai-Neuentwurf
[Neuer 3er-Entwurf Haus Ozai](p6-haus-ozai.webp): aristokratischer Signalträger, eleganter Duellant, königliche Kommandeurin. Goldene dreizackige Sichelkrone, schwarzgraue Umhänge, gravierte silberne Rüstung als Zusammengehörigkeit. Das neue Zeichen entspricht dem Bildmotiv. Der Signalträger ist als tatsächlicher Produktionssprite ausgetauscht (768 × 1024, transparente WebP-Datei, Fuß-Baseline exakt 949, Originalpivot 0.5/0.927). Das Konzept ist die Art Direction der anderen Ozai-Figuren, nicht drei neue Gegner.

Verifiziert nach Umbau: Asset-Import 76 Quellen / 48 Spiel-Motive, Build und 162/162 Tests grün. Desktop 1440×900 Maus sowie mobil simuliert 390×664 Touch: korrekte Namen und Zeichen, Gegnerinfo, Bestiarium (5/3/6/4/3), keine horizontalen Überstände, keine JS-/Ladefehler. [Spielansicht mit neuem Signalträger](p6-runtime-ozai.webp) · [Handbuch mit endgültigen Namen](p6-runtime-bestiary-renamed.webp).
