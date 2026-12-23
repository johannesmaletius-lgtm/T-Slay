# James · Sera und Neu auslegen — unabhängige Simulation

Basis: Claude `70e446c83260b6cdc7b71beb7c8632a2d1c55b12`. Je Bedingung 30 identische Seeds (`sim-0…sim-29`), Härtegrad 0, vorhandener mittel-/klug-Bot. Nur eine Zahl pro Sera-Variante im unabhängigen Skript geändert; produktiver Roster und Code unverändert. Energieanteil über alle gespielten Züge, LP-Verlust als Bruttoschaden pro Kampf, keine Human-Spieltests.

| Variante | Klug Siege / Energie Sera | Mittel Siege / Energie Sera |
|---|---:|---:|
| Unverändert | 27/30 · 12.46 % | 16/30 · 13.85 % |
| Impuls 4→5 Schaden | 28/30 · 12.60 % | 16/30 · 13.95 % |
| Letzte Reserve 7→9 LP | 24/30 · 12.91 % | 16/30 · 13.92 % |
| Klarwasser 6→7 Block | 28/30 · 12.61 % | 15/30 · 13.67 % |
| Letzte Reserve 2→1 Energie | 25/30 · 11.43 % | 17/30 · 11.59 % |
| Klarwasser 6→8 Block | nicht geprüft | 14/30 · 14.05 % |
| Klarwasser CD1→0 | nicht geprüft | 16/30 · 13.07 % |
| Kreislauf 4→6 Block | nicht geprüft | 15/30 · 14.21 % |

**Vorschlag für den nächsten menschlichen A/B-Test:** Impuls von vier auf fünf Schaden (nur diese Zahl als Variante testen). Keine Vorabänderung am veröffentlichten Roster. Beide Botstufen bleiben mindestens gleich gut; lediglich ein kluger Seed (28 statt 27 Siege) bessert sich und kein mittlerer verändert sich. Das ist kein großer Effekt auf Energieanteile und kein Beweis für bessere Spielbarkeit. Die Alternative ist ein risikoarmer Kandidat, falls Sera bei Menschen tatsächlich zu passiv ist. Nyra bleibt stärker im direkten Angriff; Sera behält ihren Heilungs-/Schutzcharakter. Bei Umsetzung Druckwelle-Text „7 statt 5“, Kreislauf bewusst 4 Schaden + 4 Block als Trade-off (eine Schadenseinheit gegen Schutz), und abhängige Regressionstests anpassen (Markierter Block 22→21, Korallfaden 25→24, Bruchstein 29→28).

Warum nicht einfach 25 % Energieanteil als Ziel? Die Bot-Bewertung zieht ausdrücklich fünf Punkte pro Einsatz der Letzten Reserve ab. Ohne **nur diesen Bewertungsabzug** steigt Sera im Mittel von 13,85 % auf 17,52 % Energie und 0,45 auf 0,99 Reserve-Einsätze/Kampf; Siege fallen sogar 16→14. Der Anteil ist somit stark vom Botziel und von der Rollenökonomie abhängig. Sera hat vom Design her eine begrenzte Notfallheilung; gleichmäßige Energieanteile sind kein Selbstzweck. Reserve7→9 erhöhte die Nutzungsrate im mittleren Bot (0,45→0,55), verlor aber drei kluge Basissiege (27→24); Reserve2→1 Energie war ebenfalls nicht robust (27→25 klug, 16→17 mittel), trotz 0,42→0,59 Reserve-Einsätzen/Kampf klug. Nicht einsetzen. Klarwasser6→7 ist rollenrein, aber gemischte Resultate (28 klug, 15 mittel). Alle Zahlen deskriptiv, keine statistische Signifikanz oder menschliches Spielgefühl behauptet.

## Neu auslegen (15/25/35 Wasser)

Explizite kleine Heuristik für Upgradepräferenzen (vor allem Schadens-/Markenoptionen), identische Routen-, Kauf- und Upgrade-Auswahlregeln, 30 gleiche mittel-Seeds; nur Redraw-Politik verändert. Bereits die Kontrollgruppe hier hat wegen gezielter statt zufälliger Upgrade-Auswahl 22 Siege, nicht 16.

| Redraw-Politik | Siege | Redraws gesamt | Wasser verbraucht | Restwasser der Sieger Ø | max. Restwasser |
|---|---:|---:|---:|---:|---:|
| Keine | 22/30 | 0 | 0 | 188 | 440 |
| Konservativ: bis 2 bei niedrig bewerteter Beute, Reserve ≥50 | 23/30 | 39 | 755 | 188 | 497 |
| Aggressiv: bis 3 bei mittel bewerteter Beute, Reserve ≥30 | 21/30 | 227 | 4845 | 82 | 187 |

**Bewertung:** Preisprogression beibehalten, kein pauschaler Wasser-Buff/Nerf. Ein aggressiver Käufer kann die Überschüsse stark reduzieren, bezahlt aber mit knapperem Ladenbudget und nicht mehr Siegen. Konservative Nutzung ist eine Option, verhindert nicht alle Wasserüberschüsse. Das ist ein sinnvoller Trade-off, kein Zwang. Weiter beobachten, ob Menschen vor der letzten Welt ausreichend gern Wasser ausgeben. Optional sicherstellen, dass nach 12 Zufallsversuchen bei identischer Kartenmenge kein Wasser verloren geht (aktueller Code zieht Kosten in jedem Fall ab; kein beobachteter Fehler in der Simulation).

## Reproduzieren

Die Skripte liegen unter `docs/design/qa/balance/`, keine produktive Änderung. Aus dem Checkout (Node-Abhängigkeiten installiert): 

```sh
./node_modules/.bin/vite-node docs/design/qa/balance/sera-paired.ts klug 30 0
./node_modules/.bin/vite-node docs/design/qa/balance/sera-paired.ts mittel 30 0
./node_modules/.bin/vite-node docs/design/qa/balance/sera-extra.ts mittel 30 0
./node_modules/.bin/vite-node docs/design/qa/balance/sera-penalty.ts mittel 30 0
./node_modules/.bin/vite-node docs/design/qa/balance/reroll-paired.ts mittel 30
./node_modules/.bin/vite-node docs/design/qa/balance/reroll-aggressive.ts mittel 30
```
