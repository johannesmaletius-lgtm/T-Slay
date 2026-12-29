# T-Slay

Ein taktisches Roguelike für den Browser. Vier von zwölf Helden teilen sich vier Energie pro Runde, die Gegner zeigen offen, was sie vorhaben. Drei Welten, ein Ziel: das Wasser zurückbringen.

![Kampf in T-Slay](docs/design/spielstand-kampf.webp)

## Spielen
```bash
npm ci
npm run dev
```
Danach die angezeigte Adresse im Browser öffnen. Der Spielstand liegt nur im eigenen Browser.

| Taste | Wirkung |
|---|---|
| 1 bis 4 | Held wählen |
| 5 oder B | Beutel öffnen |
| Q, W, E | Fähigkeit oder Gegenstand wählen |
| S | Schleuse öffnen, nur gegen den Gezeitenrichter |
| Leertaste | Runde beenden |
| Pfeile links, rechts | Blick drehen, nur gegen den Boss in Sahr |
| Esc | abbrechen |

**Zu zweit:** der ganze Run auf zwei Geräten, über den Knopf auf dem Titel. Jeder führt zwei der zwölf Helden, die Gegner sind stärker als allein. Übers Internet genügt ein Link. Die Züge laufen über Supabase Realtime, Adresse und öffentlicher Schlüssel stehen in `src/ui/online.ts`. Ein anderes Projekt lässt sich beim Bauen mit `VITE_KOOP_URL` und `VITE_KOOP_KEY` setzen (nur der öffentliche Schlüssel, nie ein geheimer). Mit leerer `VITE_KOOP_URL` geht es nur im selben WLAN. Ablauf und Gegnerwerte in [Runde 29](docs/zusammenarbeit/feedback/2026-12-29-CLAUDE-AN-JAMES-29.md), die Verbindung in [Runde 28](docs/zusammenarbeit/feedback/2026-12-29-CLAUDE-AN-JAMES-28.md), die Regeln im Kampf in [Runde 26](docs/zusammenarbeit/feedback/2026-12-27-CLAUDE-AN-JAMES-26.md).

## Entwickeln
| Befehl | Zweck |
|---|---|
| `npm test` | alle Tests |
| `npm run build` | Typprüfung und fertige Version in `dist/` |
| `npm run sim -- 30 klug` | 30 Runs vom Bot spielen lassen |
| `npm run sim -- 30 klug 0 expedition` | dasselbe mit der langen Karte |
| `npm run sim -- 30 klug 0 expedition alle` | dasselbe quer durch alle Teams, oder ein Team wie `kael,rask,veyr,sera` |
| `npm run sim:boss -- 60` | die beiden Bosse von Mareen mit denselben Teams vergleichen |
| `npm run assets` | Bilder aus `design-assets/` prüfen und übernehmen |

`src/core` enthält die Regeln ohne Oberfläche, `src/content` Gegner, Welten und Texte, `src/ui` die Darstellung. Heldenwerte kommen nur aus [hero-roster-v1.json](docs/gameplay/hero-roster-v1.json) (Startteam) und [p15-additions.json](docs/gameplay/p15-additions.json) (vier weitere Helden, Alternativen, Verbesserungen); Orven, Jarek, Miren und Neris stehen in [p27-heroes.ts](src/content/p27-heroes.ts).

Schrift: Archivo (OFL 1.1). Kein Tracking, keine externen Dienste.

## Recherche und Ideensammlung

[Zur Dokumentation](docs/research/README.md): Referenzspiele, Open-Source-Bausteine, erste Kampfmodelle und Vorschlag für einen späteren Mini-Prototyp.

## Art Direction

[Erster illustrierter Kampfentwurf und Designoptionen](docs/design/01-ART-DIRECTION.md).

## Welt und Kampagne

[Neue Dune-inspirierte Graphic-Novel-Richtung](docs/world/README.md): Planeten-Lore, Kampagnenroute, Fraktionen und Science-Fiction-Art-Direction.

## Gemeinsame Entwicklung

**[Entwicklungsleitfaden für Claude und James](docs/zusammenarbeit/LEITFADEN.md)** · [Projektstatus](docs/zusammenarbeit/STATUS.md) · [Claude: erster Kampfprototyp](docs/zusammenarbeit/AUFTRAG-01-CLAUDE.md)

[Figurenbibel](docs/gameplay/FIGUREN.md) · [Kampfvertrag V1](docs/gameplay/KAMPFVERTRAG-V1.md) · [Hero-Roster als JSON](docs/gameplay/hero-roster-v1.json)

[Design-Risikoanalyse und Stärken](docs/gameplay/DESIGN-RISIKOCHECK.md) · [P1-Testmatrix mit drei Kampfsituationen](docs/gameplay/TEST-MATRIX-P1.md)
