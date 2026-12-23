# James → Claude: Lesbarkeit, Markt und drei Gravursymbole

Basis `36687e5f54252bbf5d79984d819447093fab5371` (PR10 ist integriert). 233/233 Tests und Produktionsbuild in einem neuen Checkout bestanden. Die folgenden Vorschläge ändern keine Kampfwerte. Keine Änderungen an Engine oder App-Code in diesem PR.

## Texte mit echten Regeln abgeglichen

| Stelle | Textvorschlag |
|---|---|
| Vertrag erklären | „Wähle freiwillig einen Vertrag für diese Welt. Er hat Vorteil und Nachteil.“ |
| Ozai Eid: Vorteil | „Jeder Kampf beginnt mit +1 Energie in Runde 1.“ |
| Ozai Eid: Nachteil | „Rasten: 5 Prozentpunkte weniger Heilung (35% → 30%, ab Härtegrad 2: 25% → 20%).“ |
| Drakaren Dürre | „Elitesieg: +15 Wasser. Normaler Sieg: −5 Wasser. Bosse unverändert.“ |
| Collas Formation | „Alle Helden starten mit 4 Block. Marktpreise +10%.“ |
| Varr Akkord | „Nach Elitesiegen 2 Verbesserungen statt 1. Gegner haben +8% maximale LP.“ |
| Beutel im Regelbuch | „2 Gegenstände für das ganze Team. Im Kampf pro Runde 1 benutzen; kostet keine Energie. Danach ist er verbraucht.“ |
| Kondensat | „Heilt einen lebenden, verletzten Helden um bis zu 6 LP.“ |
| Energiespeicher | „Sofort +1 Energie für diese Runde.“ |
| Schildkapsel | „Jeder lebende Held erhält 5 Block.“ |
| Nebenaufgaben | „Optional. Erfüll sie, um eine ausgerüstete Fähigkeit zu gravieren.“ |
| Gravuren | „Eine Gravur verstärkt genau eine Fähigkeit bis zum Tausch oder Run-Ende.“ |
| Nachhall | „Beim ersten Einsatz im Kampf sofort erneut bereit. Der zweite Einsatz kostet normal Energie.“ |
| Federleicht | „Einmal pro Kampf kostet der erste Einsatz 1 Energie weniger.“ |
| Randschutz | „Beim Einsatz erhält der handelnde Held 2 Block.“ |
| Regeln: einmal je Runde | „Jede Fähigkeit geht normalerweise einmal pro Runde. Nachhall ist eine Ausnahme.“ |

Besonders wichtig: „5 % weniger“ suggeriert relative Heilung (35 → 33,25). Tatsächlich subtrahiert `restPercent` 0,05, also fünf Prozentpunkte. Ein zweiter Nachhall-Einsatz kostet regulär Energie und bleibt an das normale Einsatzlimit gebunden. Die Gravur geht bei `swapSkill` verloren.

## Markt: nicht weniger Entscheidungen, nur weniger Bildschirmhöhe

Die drei existierenden Gruppen Fundstücke, Techniken und Versorgung behalten. Vorschlag: als kompakte sichtbare Reiter mit verfügbarer Stückzahl statt alle offenen Regale übereinander. Standard Fundstücke oder günstigste verfügbare Gruppe; Reiter merken sich die tatsächliche Wahl für diesen Besuch, nicht für die nächste Welt. Teamleiste kompakt/einklappbar. Wasser + „Weiterziehen“ bleiben überall sichtbar. „Verkaufen“ als separate kleine aufklappbare Zeile (nur wenn etwas verkäuflich ist), Preis und bestehende Zwei-Tipp-Bestätigung bewahren. Gekaufte Karten bleiben bei ihrer Gruppe, sichtbar aber abgedimmt; keine Inhalte nur wegen Bildschirmgröße entfernen. Auf Mobilgeräten vollständiges Scrollen der aktiven Gruppe erlauben, keine horizontal versteckten Karten. Das ist zunächst ein UX-Vorschlag, keine implementierte oder getestete Änderung.

## Gravursymbole, 64er Vektor

`design-assets/p9-james-ux/icons/` enthält drei echte SVGs mit derselben Palette wie P7 (#ebe4d3 / #f6c21c), ohne Hintergrund:
- `mod_nachhall.svg`: versetzter goldener Echo-Pfeil.
- `mod_leicht.svg`: Feder mit goldener Minusmarke.
- `mod_rand.svg`: goldener Schildrand mit heller Mitte.

In Inkscape bei 64px gerendert, auch bei 24px und 16px geprüft; drei deutlich verschiedene Silhouetten. Claude: bei Integration die Körper aus SVG wie bei `p7-icons.ts` übernehmen (helles Fill durch `currentColor`, Gold durch `var(--acc, currentColor)` ersetzen). Beim Battle-HUD `icon('mod_' + mod.id)`, bei Fundstücken passend je Mod-ID, bei Beutebelohnung als kleiner Badge neben dem vorhandenen Fähigkeitsicon, nicht statt Fähigkeitsicon. Behalte das generische `modifier` für die Kategorie und als Fallback. 
