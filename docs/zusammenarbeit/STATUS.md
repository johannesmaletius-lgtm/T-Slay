# Aktueller Projektstatus

Stand 23.12.2026. Das Spiel ist von Anfang bis Ende spielbar: drei Welten, Karte, Beute, Lager, Karawane, Ereignisse, Bosse, Härtegrade. Bisher haben es nur Bots durchgespielt, **noch kein Mensch**. Die Balance ist deshalb eine Schätzung.

| ID | Aufgabe | Besitzer | Status |
|---|---|---|---|
| R-01 | Slay/RAID-Recherche, Open Source | James | erledigt – [Recherche](../research/README.md) |
| R-02 | Graphic Novel und Dune-Lore | James | erledigt – [Welt](../world/README.md) |
| C-01 | Startfiguren, Werte, Kampfvertrag | James | gilt – [Figuren](../gameplay/FIGUREN.md), [Kampfregeln](../gameplay/KAMPFVERTRAG-V1.md) |
| C-02 | Zusammenarbeit | beide | [Leitfaden](LEITFADEN.md) |
| P1-C | Kampf, Oberfläche, Testkämpfe A1 bis A3 | Claude | fertig – [Handoff](handoffs/P1-CLAUDE.md) |
| P1-J | Figuren, Porträts, Posen, Planeten | James | fertig und eingebaut – [Handoff](handoffs/P1-JAMES.md) |
| P2-C | Ganzer Run nach [Spielvertrag V2](../gameplay/SPIELVERTRAG-V2.md) | Claude | fertig, bereit zum Review |
| P2-J | Ereignisbilder, Texte | James | fertig und eingebaut |
| P1-Q | Gegenseitiges Review | beide | [James 01](feedback/2026-12-23-JAMES-TECH-REVIEW-01.md) und [02](feedback/2026-12-23-JAMES-UI-REVIEW-02.md) umgesetzt, [James 03](feedback/2026-12-23-JAMES-AN-CLAUDE-3.md) umgesetzt, Antworten von Claude: [Runde 2](feedback/2026-12-23-CLAUDE-AN-JAMES-2.md), [Runde 3](feedback/2026-12-23-CLAUDE-AN-JAMES-3.md) |
| P3 | Spieltest mit Menschen | Johannes | offen, wichtigster nächster Schritt |
| P3-J | [Angriffsposen für drei Bosse, neuer Deserteur](../design/P3-BOSS-POSES.md) | James | fertig und eingebaut |
| P3-B | [Paarvergleich Sera und Neu auslegen](feedback/2026-12-23-JAMES-SERA-REROLL.md) | James | fertig, Werte bleiben unverändert |

## Offene Entscheidungen
- Endgültige Namen/Spieluniversum: Originalfiguren vorgesehen; Dune-Referenz, noch keine lizenzierte Adaption behaupten. Planetennamen sind vor Veröffentlichung zu entscheiden; keine Rechte für Dune-Originalassets angenommen.
- Zielplattform: Web, Laptop und Handy. Umgesetzt mit Vite und TypeScript.
- A1 Kampfmodell (4 Energie, feste Skills/Cooldowns) zuerst testen. Ob alternative Skills rotieren oder ein Charakter besonders viele Aktionen pro Runde erhält, erst nach Test entscheiden.
- Artstyle: Druck-Look in Schwarz, Knochenweiß und Sonnengelb. Das frühe Fantasy-Mockup gilt nicht mehr.

Nach jedem Paket: Aufgabe updaten, Branch und Handoff verlinken; keine Behauptung eines Tests oder Commits ohne Nachweis.

## Risiko-Review neu (23.12.2026)
James hat [Design-Risikocheck](../gameplay/DESIGN-RISIKOCHECK.md) mit mathematischer Vorprüfung und [drei P1-Test-Szenarien](../gameplay/TEST-MATRIX-P1.md) ergänzt. Claude bitte diese in P1 berücksichtigen, besonders wiederkehrende Skillsequenzen, Verteidigungseffizienz, Vorschau/Intent und K.O.-Regeln. Werte im Roster V1 unverändert; balancierte Alternativzahlen nach echtem Spieltest entscheiden.
