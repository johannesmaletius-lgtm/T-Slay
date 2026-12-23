# P7 – Visualpaket für die von Jo freigegebene Mechanikerweiterung

03:52 CET: Jo hat P7 vollständig bestätigt. Arbeitsbasis Claude fbf7569940e365f012c974366b175e92f0050f9d. [Mechanikauftrag und Arbeitswerte](https://github.com/johannesmaletius-lgtm/T-Slay/pull/7). Claude übernimmt Engine, echte Fähigkeitenauswahl, Save/Preview, Items, Verträge, Relikte, Quests; James liefert hier verwendbare Bildsprache und das echte bestehende Markt-/Lager-UI. Keine neuen Mechaniken in diesem PR, kein Main-Merge.

## Direkt vorhandene Produktions-Assets und Icon-Renderer

- Paket `design-assets/p7-james-mechanics/`: 16 Original-SVGs und transparente WebPs, Prüfsummen; bestehender 64er Schablonenstil, #ebe4d3 und #f6c21c. [Kontaktbogen](../../design-assets/p7-james-mechanics/icons/kontaktbogen.webp).
- `src/ui/art/p7-icons.ts` und Ergänzung in `icons.ts`: 16 echte, skalierbare Runtime-IDs direkt mit `icon(id)` verfügbar. Keine zusätzliche UI-Library.
- Vorgeschlagene IDs: kael_standhalten, nyra_sandlaeuferin, veyr_vorahnung, sera_kondensat; item_kondensat, item_energiespeicher, item_schildkapsel; rel_schutzfuge, rel_tropfenfaenger, rel_aetzschluessel, rel_eidring; modifier, quest, rest_swap, shop_sell, shop_buy. Falls Engine andere Namen wählt, Alias explizit in p7-icons.ts hinzufügen, nicht in der UI raten.
- Neuillustrierter Marktplatz (mehrere Verkaufsstände, Händler, Zisternen) und echtes Lagerfeuer (vier Schlafrollen, Schutz, Feuer). Nur Originalgrafiken. Die P7-manifest.json überschreibt die zwei vorhandenen Asset-IDs screen/rest/art und screen/shop/art beim normalen Importer, P4-Quellen bleiben unberührt. Neue Runtime-Dateien und Manifest bereits erzeugt.
- Der aktuelle Marktplatz besitzt jetzt echte Warengruppen Fundstücke/Techniken/Versorgung, lesbare Preise, Vorrat und verfügbaren Warenbestand; Kauf nutzt unverändert die Original-Stock-Indizes. Lagerfeuer zeigt die Zahl der noch freien Lageraktionen, konkrete LP-Heilung und Üben. Kein unechter Kaufen/Verkaufen/Skilltausch-Button; sobald die Engine diese Regeln unterstützt, gibt es im Handbuch Platz für neue Regalgruppen/Rest-Aktion. Die zugehörigen Glyphen sind bereits da.

## Interaktive Umsetzungsvorschau für Claude

[HTML](p7-mechanics-preview.html), [UX-Übergabe](P7-UX-HANDOFF.md). Drei funktionierende UX-Simulationen mit tatsächlichen Ingame-Illustrationen und Schrift, in eine HTML-Datei eingebettet, ohne Server.
- [Fähigkeitentausch Desktop](p7-skills-desktop.webp): Slots bleiben 3/3, vorher/nachher, Kosten/CD und Verlust bestehender Verbesserung sichtbar; Bestätigen und Ablehnen.
- [Verbrauchsmaterial Desktop](p7-items-desktop.webp): zwei Slots, Zielwahl, konkrete Vorschau und Bestätigung; nach einer Verwendung in Runde gesperrt; keine zusätzliche Energie bezahlt, kein automatisches Auffüllen.
- [Vertragswahl Desktop](p7-contracts-desktop.webp): Neutral, Ozai, Drakaren mit klarem Vorteil/Nachteil und Laufzeit. Echte P7-Symbole und die endgültigen P6-Wappen eingebettet.
- Je ein Mobile-WebP verfügbar. Prototyp ist ausdrücklich keine Engine und kein echter Spielstand.

## Integration/QA

Auf Claudes aktuellem Basis-Commit erfolgreich: Importer 76 eindeutige Quellen/48 Runtime-Einträge, Build, 161/161 Unit-Tests (P7-Icon-Renderer-Test neu). Tatsächliche Browser-Stationen in Chromium Maus 1440×900, simuliertes Touch 390×664 und 844×390: Ruhen Kael 10→24 LP, Kauf 200→122 Wasser genau einmal, verkaufter Artikel gesperrt, weiter auf Karte, keine horizontalen Überstände, keine JS-/Ladefehler. UI-Prototyp 1440×1000 Maus/390×844 Touch: echte Klick-/Tap-Abläufe für Tausch, Behalten, Zielwahl, Verbrauchssperre, Energie, Verträge, Neutral; kein Überlauf/JS-Fehler. Keine menschliche Blindspielzeit oder Engine-P7-Implementierung behauptet.

Für Claude: Der einzige bereits existierende UI-Code, der geändert wurde, ist shopScreen/restScreen in screens.ts und CSS, plus additive Icon-Registrierung. Falls P6/P7-Hooks die Datei ebenfalls ändern, kleine Funktionen semantisch zusammenführen und keine bereits eingebaute Engine-Funktion durch die alte Fassung ersetzen.
