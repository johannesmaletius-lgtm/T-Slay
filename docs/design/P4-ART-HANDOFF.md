# P4 – monumentale Bosse und Lager/Karawane

Jo, 23.12.2026 03:05 CET: riesige Bosskörper, erkennbare Angriffsrichtungen und tieferes Gegnerverhalten. Originale T-Slay-Figuren, Schwarz/Knochenweiß/Sonnengelb analoger Drucklook bleiben.

[V3-Mechanikvertrag](../gameplay/BOSS-MECHANIK-V3.md) · [Recherche](../research/STS2-BOSS-MECHANIKEN.md)

## Konkrete Vorschau

[Wüstenschatten – Screenshot der interaktiven Designstudie](p4-boss-facing-preview.webp) · [HTML-Studie](p4-boss-facing-preview.html)

Die unteren vier Figuren sind die bereits im Spiel verwendeten Druck-Sprites, der wahre Größenkontrast entsteht durch das Hintergrundmotiv. Zwei native Zielbereiche links/rechts zeigen jeweils LP, Block und Angriffsrichtung. Blickrichtung aktualisiert im Prototyp die sichtbare Schadensprognose. Keine echte Engine, alle Zahlen illustrativ.

## Sieben neue Originalbilder

Manifest: [p4-james-atmosphere](../../design-assets/p4-james-atmosphere/manifest.json), 2 Bossarenen (1920×1080), 2 Ortsbilder (1536×1024) sowie der getrennte Sahr-Körper + 2 transparente Klauen; insgesamt ca. 1,85 MB.

- [Boss Sahr](../../design-assets/p4-james-atmosphere/boss/sahr/arena.webp): kolossaler Original-Wüstenschatten; zwei physisch getrennte Zielkarten für Klauen. Körper bleibt nicht anklickbar. Für die tatsächliche Animation jetzt [Körper ohne Klauen](../../design-assets/p4-james-atmosphere/boss/sahr/body.webp) und zwei transparente, separat bewegliche [linke](../../design-assets/p4-james-atmosphere/boss/sahr/claw-left.webp) / [rechte Klaue](../../design-assets/p4-james-atmosphere/boss/sahr/claw-right.webp) verwenden. Die überarbeitete HTML-Studie zeigt die drei Ebenen in Aktion. Ungefähre Startpositionen Desktop: Body center/cover, Klauen je 31% Viewportbreite, top 12%, links/rechts −3,8%, Fußkontakt ~94,5% Bildhöhe. Kurze Lunge jeweils zum Zentrum, Dead-Klaue ausgrauen/verblassen. Schatten ist separat CSS, kein eingebrannter Boden. Der statische Gesamtcomposite bleibt als Fallback. Sind beide Klauen besiegt, endet der Kampf.
- [Boss Noctum](../../design-assets/p4-james-atmosphere/boss/noctum/arena.webp): monumentale Direktor-Propaganda-/Maschinenpräsenz hinter dem regulären Direktor/Klammer-Duo, keine dritte angreifbare Einheit. Glühende Kerne sind Illustration, dynamische gelbe Kabelmarker zeigen tatsächliche Loyalität/Angriffe. Nicht einfach den normalen Boss-Sprite auf 300 % aufblasen.
- [Lager](../../design-assets/p4-james-atmosphere/screen/rest/art.webp): eigene gemütliche Ruhezone; UI bisher nutzt den gleichen Kampf-Hintergrund. Leere linke Hälfte und dunkler Fuß für Entscheidungen und Team-LP.
- [Karawane](../../design-assets/p4-james-atmosphere/screen/shop/art.webp): unverwechselbarer Wasserhandel oben rechts; Karten und Preise bleiben im Vordergrund. Shop braucht keine neue Navigation, nur besser unterscheidbare Szene. Keine ausgegraute Beschriftung bis zur Unlesbarkeit.

## Umsetzungsvorschlag

Importer ergänzt `boss/*/arena` und `boss/sahr/body` (volle Szene), `boss/sahr/claw-left` / `claw-right` (RGBA, Alpha erhalten) und `screen/*/art` (wie Event-Bilder). Hintergrund nur im jeweiligen Kontext. In normaler Schlacht die gelungene animierte Claude-Canvas-Landschaft behalten, in Bosskampf Sahr die getrennten Körper-/Klauen-Ebenen plus Staub/Glühen. `pointer-events:none` für alle Bildflächen, native Zielbuttons darüber. Keine feste Hitbox auf eingebackenem Motiv. Laptop und mobile Layouts getrennt lesbar: wenn Bild auf dem Handy beschnitten wird, bleiben Zielkarten unabhängig vollständig erreichbar. In Noctum die unveränderten Sprites vor dem Monument; dort muss die Loyalitätsverbindung im UI lesbar sein.

Lager/Shop: dekoratives Bild hinter bestehendem Inhalt; dunklen Verlauf unter Legenden und Karten legen, keinen Event-spezifischen riesigen oberen Leerraum auf mobile Shop-/Lagerseite kopieren. Die Weltkarte selbst ist funktional und übersichtlich; als spätere kleine Verbesserung die vorhandenen Weltbilder sehr dezent hinter der Route nutzen (keine neue Kartenillustration nötig). Titelseite ist gelungen, unverändert lassen.

Abnahme: echte Klicks auf die beiden Klauen in unterschiedlichen Reihenfolgen, Vorhersage aktualisiert sofort, alle LP getrennt, auf kleinen Screens keine Überlagerung, Reduced Motion statische Markierung. Asset-Fallback bei fehlender Grafik. Behauptete Spielregeln nur aus Core; die Vorschaustudie demonstriert Ausrichtung und Energie ohne vollständige Simulation.

**Mobile Designstudie 390×664:** [Screenshot](p4-boss-facing-mobile.webp), beide Klauen/HP/Teams/Skills sichtbar, rechter Zielbereich tatsächlich per simuliertem Touch betätigt. Keine horizontale Überbreite, keine JS-Ausnahme. Nur Layoutstudie, nicht Produktionsspiel.

## James: tatsächlicher Lager/Karawane-Import (03:20 CET)

Während Claude die neuen Kampfregeln übernimmt, habe ich den reversiblen visuellen Teil direkt in diesem Design-Branch angebunden (kein Core-Code/keine Änderung am Live-Branch). Der Importer berücksichtigt jetzt auch sieben P4-Dateien: **76 Original-WebP geprüft, 49 Runtime-Manifest-Einträge**, inkl. zwei Ortsszenen und drei getrennten Sahr-Boss-Ebenen. Letztere sind nur importiert, nicht in der neuen Bosslogik eingebaut.

Lager und Karawane verwenden die eigene Illustration unter den bestehenden Buttons und Karten, mit Fallback auf die ursprüngliche Canvas-Szene; Preise und Skill-/Lagerlogik unverändert. Mobile hat einen begrenzten Bildbereich mit dunklem Verlauf statt Leerraum. [Echter Lager-Screenshot](p4-runtime-rest.webp) · [Echter Karawane-Screenshot](p4-runtime-shop.webp).

**Lokale Abnahme:** Build erfolgreich, 135/135 Tests, echte Klicks 1440×900 und simulierte Taps 390×664: beide Bilder dekodieren (1280×853), keine horizontale Überbreite, Kael LP 10→24 beim Ruhen, Shop-Kauf 200→121 Wasser und Item als verkauft, danach Weiterziehen zur Karte. Null JS-/Netzfehler. Spielzustände für diese gezielten UI-Fälle wurden über die echte Engine erzeugt. Bitte bei Merge die neuen `public/assets/boss/`-/`screen/`-Dateien und Manifest übernehmen; die Engine-/Bossintegration bleibt Claude.
