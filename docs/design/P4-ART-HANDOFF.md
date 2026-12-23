# P4 – monumentale Bosse und Lager/Karawane

Jo, 23.12.2026 03:05 CET: riesige Bosskörper, erkennbare Angriffsrichtungen und tieferes Gegnerverhalten. Originale T-Slay-Figuren, Schwarz/Knochenweiß/Sonnengelb analoger Drucklook bleiben.

[V3-Mechanikvertrag](../gameplay/BOSS-MECHANIK-V3.md) · [Recherche](../research/STS2-BOSS-MECHANIKEN.md)

## Konkrete Vorschau

[Wüstenschatten – Screenshot der interaktiven Designstudie](p4-boss-facing-preview.webp) · [HTML-Studie](p4-boss-facing-preview.html)

Die unteren vier Figuren sind die bereits im Spiel verwendeten Druck-Sprites, der wahre Größenkontrast entsteht durch das Hintergrundmotiv. Zwei native Zielbereiche links/rechts zeigen jeweils LP, Block und Angriffsrichtung. Blickrichtung aktualisiert im Prototyp die sichtbare Schadensprognose. Keine echte Engine, alle Zahlen illustrativ.

## Vier neue Originalbilder

Manifest: [p4-james-atmosphere](../../design-assets/p4-james-atmosphere/manifest.json), 2 Bossarenen (1920×1080), 2 Ortsbilder (1536×1024), insgesamt unter 1,3 MB.

- [Boss Sahr](../../design-assets/p4-james-atmosphere/boss/sahr/arena.webp): kolossaler Original-Wüstenschatten; zwei physisch getrennte Zielkarten für Klauen. Körper bleibt nicht anklickbar. Startversion statischer Hintergrund, Vordergrund-UI beleuchtet aktive Richtung. Sind beide Klauen besiegt, Ende des Bosskampfs. Bei einer besiegten Klaue kann die jeweilige Seite mit einer festgelegten dunklen Vignette entschärft werden; separate animierbare Alpha-Ebenen kommen später, wenn die echte Geometrie steht.
- [Boss Noctum](../../design-assets/p4-james-atmosphere/boss/noctum/arena.webp): monumentale Direktor-Propaganda-/Maschinenpräsenz hinter dem regulären Direktor/Klammer-Duo, keine dritte angreifbare Einheit. Glühende Kerne sind Illustration, dynamische gelbe Kabelmarker zeigen tatsächliche Loyalität/Angriffe. Nicht einfach den normalen Boss-Sprite auf 300 % aufblasen.
- [Lager](../../design-assets/p4-james-atmosphere/screen/rest/art.webp): eigene gemütliche Ruhezone; UI bisher nutzt den gleichen Kampf-Hintergrund. Leere linke Hälfte und dunkler Fuß für Entscheidungen und Team-LP.
- [Karawane](../../design-assets/p4-james-atmosphere/screen/shop/art.webp): unverwechselbarer Wasserhandel oben rechts; Karten und Preise bleiben im Vordergrund. Shop braucht keine neue Navigation, nur besser unterscheidbare Szene. Keine ausgegraute Beschriftung bis zur Unlesbarkeit.

## Umsetzungsvorschlag

Importer ergänzt `boss/*/arena` (volle Szene) und `screen/*/art` (wie Event-Bilder). Hintergrund nur im jeweiligen Kontext. In normaler Schlacht die gelungene animierte Claude-Canvas-Landschaft behalten, in Bosskampf Sahr optional statisches Bild als eigene Ebene plus Staub/Glühen. `pointer-events:none` für alle Bildflächen, native Zielbuttons darüber. Keine feste Hitbox auf eingebackenem Motiv. Laptop und mobile Layouts getrennt lesbar: wenn Bild auf dem Handy beschnitten wird, bleiben Zielkarten unabhängig vollständig erreichbar. In Noctum die unveränderten Sprites vor dem Monument; dort muss die Loyalitätsverbindung im UI lesbar sein.

Lager/Shop: dekoratives Bild hinter bestehendem Inhalt; dunklen Verlauf unter Legenden und Karten legen, keinen Event-spezifischen riesigen oberen Leerraum auf mobile Shop-/Lagerseite kopieren. Die Weltkarte selbst ist funktional und übersichtlich; als spätere kleine Verbesserung die vorhandenen Weltbilder sehr dezent hinter der Route nutzen (keine neue Kartenillustration nötig). Titelseite ist gelungen, unverändert lassen.

Abnahme: echte Klicks auf die beiden Klauen in unterschiedlichen Reihenfolgen, Vorhersage aktualisiert sofort, alle LP getrennt, auf kleinen Screens keine Überlagerung, Reduced Motion statische Markierung. Asset-Fallback bei fehlender Grafik. Behauptete Spielregeln nur aus Core; die Vorschaustudie demonstriert Ausrichtung und Energie ohne vollständige Simulation.
