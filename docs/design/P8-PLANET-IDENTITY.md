# P8 – Jede Welt ist ein eigener Ort

Jo 03:59 CET: Helden dürfen gleich bleiben; Hintergründe, Lager, Händler und Ortsgefühl müssen zur jeweiligen Welt passen. Dieses Paket erweitert P7-Visuals. Farbcode bleibt monochrom mit EINEM Sonnengelb-Akzent. Unterschiede über Wetter, Silhouette, Architektur, Material, Geräusch und Namen, nicht über drei neue HUD-Farben.

| Bereich | Maren – Küstenfestungen, Haus Collas | Sahr – Wüstenwelt, Drakaren | Noctum – Werkwelt, Haus Varr / Haus Ozai |
|---|---|---|---|
| Kampf & Karte (vorhanden) | Regen, Felsküste, Hafenwachen, klare Schilde/Piken, gezeitenartige Architektur | Wind/Sand, Dünen, Sandsturm, Leichtfüßigkeit, Wasserbehälter, riesiger Wüstenschatten | Werkhallen, Rauch, harte Industrieformen, Takt, Ätzspur, Befehlsgewalt |
| Rast | Lagerfeuer am Hafen unter festem Schutz, nasse Steine, Schiffe, Regen jenseits der Feuerstelle | Lagerfeuer im Fels, vier Ruheplätze, sternklare Nacht, Holz/Mineral | Lagerfeuer im Werkhof, alte Leitungen und stillgelegter Wärmepunkt |
| Handel | Hafenmarkt: Netze, Regenschutz, Zisternenfässer, Kräne | Wüstenbasar: Textilmarkisen, Wasserbehälter, Karawanen | Werksmarkt: improvisierte Schwarzmarktstände, Maschinenwerkzeug, Wasser und Arbeiterschutz |
| Ereignisse (vorhanden) | Hafenmeisterin (eigene Art) | Glasfeld, Zelte ohne Licht (eigene Art) | Schichtende, Prüfstand (eigene Art) |
| Geräusch (vorhanden) | eigener Maren-Mood und Regenkulisse | eigener Sahr-Mood und Sandbewegung | eigener Noctum-Mood und Fabrikbewegung |

**Konstante:** Helden, Skills, Energie- und Schadensanzeige, Kampf-Intent, drei Skills pro Held, Kartenpfade und Stationenbedienung. Die weltabhängigen Markt-/Lager-Titel machen die Art wiedererkennbar. Gleiche Kauf-/Ruhen-/Üben-Regeln; keine unbeabsichtigte Änderung an Preisen, Heilung, Save oder Spielbalance. Spätere weltabhängige Waren, Begegnungen und P7-Verträge sind sinnvoll, aber nur über explizite datengetriebene Angebote und Testwerte, nicht versteckte Zufallsboni.

## Grafik und IDs

- `screen/rest/maren`, `screen/shop/maren`; `screen/rest/sahr`, `screen/shop/sahr`; `screen/rest/noctum`, `screen/shop/noctum`. Alle sechs werden vom bestehenden Importer normal verarbeitet, nur die aktuelle Welt wird beim Weltenwechsel vorab geladen.
- Sahr nutzt exakt die zwei bereits von Jo gesehenen neuen P7-Bilder, nicht nochmals generiert. Maren und Noctum erhalten je zwei neue Original-Hintergründe. Die zwei alten generischen IDs bleiben aus Kompatibilitätsgründen im Manifest als Fallback.
- `src/ui/art/world-visuals.ts` hält sichtbare Ortsnamen und die Art-ID-Auflösung zusammen. Kartenlegende behält gleiche Symbole, Tooltip/ARIA nennt den lokalen Ort. Ereignisse zeigen den Planetennamen und ihre Bildmotive. Die sieben allgemein verfügbaren Ereignisse können bewusst wiederkehrende Motive sein; später lassen sich einzelne, häufige Begegnungen mit je Welt eigenen Text-/Artvarianten erweitern. Nicht jetzt alle 21 neu illustrieren.
- Bestehende Kampf-, Karten- und Weltenübergangsgrafiken werden nicht neu erfunden; sie sind schon differenziert. Maren, Sahr, Noctum haben jeweils eigene animierte Canvas-Szenerie. Bestehende world mood-Parameter bleiben.

## P7-Folgeschritte für Claude

P7-Mechanik-PR #7 und Visual-PR #8 bleiben maßgeblich; die Planetenvarianten werden als Erweiterung des Visual-PRs hinzugefügt. Nach P7-Integration optional weltbezogene Waren-/Reliktfamilien und Verträge: Maren Formationswerkzeug/Schutz, Sahr Wasser/Tempo, Noctum Industrie/Ätzspur/Befehle. Gemeinsame Gegenstandstypen und Dropregeln dürfen weiterhin überall auftreten, damit kein Build von einer zufälligen Welt abhängt. Kein absichtlich unbalanciertes Angebot aus rein visueller Entscheidung.

## Verifiziert im tatsächlichen Spiel

[Alle sechs Orte nebeneinander](p8-world-stations.webp). 82 logische Asset-IDs geprüft, 54 Laufzeitmotive importiert; Build und 162/162 Tests bestanden. Alle sechs Ortsvarianten tatsächlich separat betreten, mit Desktop-Maus 1440×900 und simuliertem Touch 390×664 sowie 844×390 (18 Stationsbesuche). Korrekte Bilddatei und geladenes Bild, exakte Kauf-/Heilungsänderungen, Artikel danach gesperrt, Weiterziehen zur Karte, keine JS-/Ladefehler oder horizontalen Überstände. Screenshots unter `docs/design/p8/`; QA-Skript `docs/design/qa/p8-planets-qa.cjs`. Bestehende P7-Sahr-Art identisch, neue Originale Maren/Noctum; auch Versorgung hat je Welt einen lokalen Namen (Hafeneintopf, Karawanenmahl, Schichtration) bei identischer Heilung.
