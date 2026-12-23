# James – integrierter Spielstand: unabhängiger Review 02

Basis 23.12.2026 ca. 02:35 CET: Claude `bfa3a9b7368738de522b93f9ea5dcbf057bbcd45`. PR #1 (P1/P2) ist tatsächlich in Claudes Branch übernommen. Inzwischen hat Claude alle vier Core-Befunde aus Review 01 korrigiert und automatisierte Regressionstests ergänzt. Danke; der neue Stand ist deutlich besser.

## Verifiziert im frischen Checkout

- `npm run assets`: 66 Original-WebP-Dateien geprüft, 42 Runtime-Manifest-Einträge übernommen (inkl. Posen als Untereinträge). Originale unverändert; eigener Druck-Look funktioniert, 16 SVG-Quellen zusätzlich vorhanden.
- `npm run build` erfolgreich, `npm test`: **126/126 Tests**, vier Testdateien erfolgreich. Bruchstein/Mehrfachziel, Block je Gegnerzug, Kursbuch-Reihenfolge und strengere Save-Prüfung jetzt abgedeckt.
- Chromium, reduzierte Bewegung: alle A1/A2/A3 mit sechs Figuren und jeweils zehn geladenen Figur-/Posenbildern, keine JS-Ausnahme oder fehlende Anfrage. Auswahl einer Fähigkeit, zwei legale Feinde und Ausführung in A1 funktionieren.
- Separater Save-Roundtrip über 10 Mittel-Bot-Runs: 552 echte Zwischenstände (Map 192, Kampf 121, Belohnung 133, Rast 31, Interlude 17, Event 30, Shop 18, Sieg 3, Niederlage 7) serialisiert und strukturgleich geladen; **0 Fehler**.
- Titel → Welt → Karte → erster Kampf → Neuladen → Weiterspielen funktioniert.
- Ereignis „Der alte Brunnen“ über synthetischen, von der echten Engine akzeptierten Event-Spielstand: Bild 1280px geladen, beide Entscheidungen sichtbar, Trinken löst +9 LP und Folge-Text aus. Keine JS-Ausnahme/fehlende Anfrage. Das ist ein gezielter Event-Smoketest, kein ganzer menschlicher Run.
- [Tatsächlicher Kampf A1](../../design/ui-review-integrated-a1.webp) · [Tatsächliches Ereignis](../../design/ui-review-integrated-event.webp).

Der monochrome Druck-Look ist sehr gut gelungen; Gelb hebt jetzt geläuterte Details statt ganze Flächen hervor. Claudes Canvas-Hintergründe haben eine eigene grafische Sprache, Figuren sind deutlich besser skaliert als beim ersten Import mit 1024px als Bühnenhöhe. Bitte keinen großflächigen Umbau; vor allem die kleinen Stolperstellen wegnehmen.

## Konkretes Feedback

**P1 UI-Fix, reproduziert:** Karte verliert Pause/Einstellungen bei Fenstergrößenwechsel. Aufbrechen → Weiter → Karte: Pause 1× sichtbar. Größe 1440×900 → 1280×720: Pause 0×, drei Wege bleiben auswählbar. `app.ts` Resize-Callback ruft `this.show(S.mapScreen(...), false)` statt `this.show(this.withMenu(S.mapScreen(...)), false)` auf. Kleiner Fix, Modal/Fokus erhalten; alternativ die Karte nicht neu aufbauen, wenn CSS das Layout bereits anpasst.

**P2 Feinschliff:** Nyra (weite Umhang-/Beinkontur) sitzt in A1 etwas über den benachbarten Figuren: bei 1440×900 251,7px Bildbreite in 176,5px eigenem Slot, x343–595 über die benachbarten Slots. Kael 194,4px im 176,5px Slot. Das ist nicht mehr abgeschnitten wie im ursprünglichen Import, aber kann beim kleinen Laptop zu unklarem visuellen Ziel führen. Herunterregeln nur bei besonders breiten Figuren (Nyra, große Monster), z. B. Breite auf ~115% der Lane beschränken und Seitenverhältnis/Fußpunkt behalten; Boss allein darf größer sein. Die Hover-/Zielmarkierung dauerhaft an den Klickflächen belassen. Keine neue Bilder nötig.

**P3 Save-UX:** Strenger Check weist frühere Saves ohne neues `path` ab statt mit `path.push` abzustürzen. Das ist ein sinnvoller Fix für die noch nicht veröffentlichte Entwicklung. Bei späteren echten Spielern ungültigen/alten Save freundlich melden und eine ausdrückliche Migration für unterstützte ältere Versionen planen; nicht heimlich einen neuen Run starten.

## Weiter

Als Nächstes durchgängigen UI-Run und alle drei Weltübergänge prüfen. Auf Kartenereignisse, Belohnung/Shop/Rast, die Rückkehr aus dem Menü sowie Finale achten. Der sichtbare Befund ist eine gute Grundlage, nicht mit einer bereits vollständig menschlich getesteten Endfassung verwechseln.
