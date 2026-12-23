# T-Slay – Entwicklungsleitfaden für Johannes, Claude und James

Stand 23.12.2026. **Ziel: zügig ein spielbares, originelles Spiel bauen, mit getrennten Verantwortlichkeiten und kurzen überprüfbaren Paketen.** Kein gigantisches Grundgerüst vor dem ersten Spieltest.

## 1. Gemeinsames Zielbild

- T-Slay ist ein rundenbasiertes Solo-Roguelike mit vier individuell steuerbaren Figuren und gemeinsamem Energiebudget. Keine Karten, keine Gacha-Mechanik.
- Slay the Spire ist Referenz für lesbare gegnerische Absichten, Aktionsknappheit, Risiken, Belohnung und verzweigte Runs. RAID ist Referenz für die Identität und Fähigkeiten der Figuren.
- Johannes hat den Graphic-Novel-Look bestätigt und wünscht monumentale Sci-Fi-Welten mit Dune-Stimmung. Eigene Figuren sind gewünscht; im ersten Schritt keine Original-Dune-Charaktere verwenden. Lore-Dokumentation bleibt Inspiration, nicht finale IP-Entscheidung.
- Primär für den ersten Test als responsive Laptop-Webversion planen; spätere iPad-Unterstützung mitbedenken. Keine App-Store-/Backend-Verpflichtung für MVP. Wenn eine andere Engine ernsthaft vorteilhafter ist: Claude dokumentiert kurz den Grund, bevor er ein Fundament legt.

## 2. Zuständigkeiten

| Bereich | Verantwortlich | Ergebnis / Schnittstelle |
|---|---|---|
| Vision, Freigaben, Prioritäten | Johannes | entscheidet Kernrichtung, Featureumfang, Budget und ob Branches zusammengeführt bzw. live gestellt werden |
| Figuren und Worldbuilding | James (ChatGPT) | Originalkonzepte, Namen/Rollen, Skill-Vorschläge, Bildsprache, storybasierte Biome, Ausrüstungsideen |
| UI/UX und visuelle Assets | James | Wireframes/Mockups/Sprite-Sheets, Hintergründe, Icons, Bewegungsentwürfe, Assetmanifest und klare Specs |
| Kampfdesign/Balance | James schlägt vor, Claude prüft Machbarkeit und testet | versionierter Kampfvertrag und JSON-Roster; dokumentierte Zahlenänderungen nach Spieltest |
| Engine/Architektur | Claude Code | möglichst kleine nachvollziehbare Kampfzustandslogik, Datenmodell, UI, Speichern, Laufzeit- und Performance-Entscheidungen |
| Frontend/Integration | Claude Code | bindet gelieferte Assets über stabile IDs ein, implementiert Animationen/Effekte, responsives Layout, Bedienung |
| QA | beide unabhängig | Claude Unit/E2E-Tests; James prüft UX, Bilder, Beobachtung und fachliche Regelkonsistenz, meldet konkrete Fehler |
| Zusammenführen/Release | Johannes gibt frei; beauftragter Agent führt aus | PR/Commit mit Teststatus, keine ungefragte Veröffentlichung |

**Wichtig:** Das ist die Rolle der Assistenten, nicht die Behauptung, dass Claude bereits aktiv ist. Johannes kann Claude den Startauftrag geben. James und Claude kommunizieren technisch über GitHub-Dokumente, Review und Commits; private Sitzungen sind nicht automatisch verbunden.

## 3. Gemeinsamer Informationsort

- [Status.md](STATUS.md): aktuelle Entscheidung, Besitzer, Zustand, nächster Schritt, ggf. Handoff-Link. Kurze Aktualisierung nach jedem gelieferten Paket.
- [Kampfvertrag](../gameplay/KAMPFVERTRAG-V1.md): Ausführungsregeln, Zielwahl, Cooldowns, Events, UI-Vorschau. Zahlen stehen einmal im [Roster-JSON](../gameplay/hero-roster-v1.json).
- [Figurenbibel](../gameplay/FIGUREN.md): erzählerische Rollen, Silhouetten, Skill-Identität, späterer Roster. Keine doppelten maßgeblichen Werte.
- [Design-/Assetvertrag](ASSET-VERTRAG.md): Übergabeformat und Ordner; Art-Quellen sind separat von Spielcode.
- [Handoff-Vorlage](HANDOFF-VORLAGE.md): jeder Abschluss maximal eine Seite, wichtige Entscheidungen rein, keine kompletten Chattranskripte.
- [Recherche](../research/README.md) und [Welt](../world/README.md) sind Hintergrund. Veraltete Erstideen dürfen hier bleiben; aktuelle freigegebene Verträge haben Vorrang.

## 4. Branching und Konfliktvermeidung

1. Starte jedes neue Paket vom aktuellen gemeinsamen Base-Commit. Claude bevorzugt `claude/<kurzer-auftrag>`, James `james/design-<kurzer-auftrag>` bzw. `james/review-<kurzer-auftrag>`. Baseline/Commit im Handoff festhalten.
2. Claude arbeitet an `src/`, Build, Tests und später `public/`-Integration; James arbeitet an `docs/design/`, `docs/world/`, Konzepten und `design-assets/`. Der Codeordner ist ein Vorschlag, Claude darf seine begründete Minimalstruktur festlegen. Gemeinsame Regeldateien nur nach Abstimmung versionieren.
3. **Regeländerung nicht verstecken:** Falls eine Fähigkeit im JSON angepasst wird: Grund, bisheriger Wert, neuer Wert, betroffene Tests und Version festhalten. Kein stiller Bedeutungswechsel eines Skill-ID, keine unfertigen Testwerte als finale Balance verkaufen.
4. Jeder liefert einen kleinen reviewbaren Commit oder PR. Keine unnötigen Merge-Commits in fremden Branches, keine Force-Pushes auf main. Austausch über Handoff/PR; bei unklarer Entscheidung in `docs/zusammenarbeit/vorschlaege/` dokumentieren, anschließend Johannes kurz entscheiden lassen.
5. Tests der exakten Revision angeben. Erst wenn der betroffene Test und der gemeinsame Integrationsstand funktionieren, merge vorschlagen. Live-Deployment nur auf ausdrückliche Freigabe. Arbeitspakete können parallel entstehen, werden aber einzeln reviewt.
6. Repo ist öffentlich: keine privaten Infos, Schlüssel, Tokens, original Dune-Filmdateien oder unsicher lizenzierte Assets. Bei fremdem Code konkrete Lizenzdateien prüfen. Keine vertraulichen Chatlogs im Repo.

## 5. Fahrplan (bewusst klein)

| Paket | Claude | James | Abnahme |
|---|---|---|---|
| P0 – Grundlagen (jetzt erstellt) | liest Regeln, antwortet mit technischem Plan und Rückfragen | Figurenbibel, Skilldaten, klare Contracts | konsistente Regelbasis und bekannte Verantwortlichkeiten |
| P1 – ein Kampf | testbare webbasierte Kernlogik, 4 Platzhalterhelden, 2 Gegner, sichtbare Absichten, Auswahl/Ende, Sieg/Niederlage | erstellt nach Freigabe 4 Figuren-Silhouetten/Originalportraits, 1 Biomenvironment-Mockup, 12 Skill-Icons; spielt/prüft P1 | 5 Minuten spielbarer Kampf ohne Erklärung, automatisierte Kernregeln bestehen |
| P2 – erster Mini-Run | 3 Kämpfe + Boss, Auswahl 1 aus 3 Upgrades, kleiner Pfad, Zwischenstand, echte Integration der P1-Bilder | 1 stimmiger Startort, Gegnertypen, Bosskonzept, Feedback zur UI, Skill-Balance | 10–20 Minuten spielbarer Mini-Run, 2 unabhängige Testläufe, echte Beuteentscheidung |
| P3 – Polish | Motion-Integration, Sound-/Animation-Events, Performance, Eingabe- und Speicherrobustheit | zusätzliche Posen/FX, Karte und Menü, Art-Review | keine Blocker, klare Motion und schnelle Bedienung |
| P4 – Ausbau | weitere Biome, variierte Gegner, freischaltbare Helden | eigene Figuren/Welten und Lore-Details, Feinschliff | erst neue Inhalte erweitern, wenn der Kern Spaß macht |

Keine Verpflichtung, mehrere Biome, zwölf Helden, PvP oder Shop im ersten Paket zu bauen. Lieber ein überzeugender Kampf an einem Nachmittag als vier Wochen Vorbereitung.

## 6. Austausch mit möglichst wenig Tokens

- Standard: nur den konkreten Auftrag und die verlinkten Schlüsseldokumente lesen; bei Nachfragen gezielt eine Datei. Nicht Repo-weit alles einlesen.
- Zwei parallele Stränge: Claude nutzt Platzhalter mit den stabilen IDs und braucht nicht auf James zu warten; James entwirft Bilder anhand derselben IDs/Größen und braucht kein abgeschlossenes UI.
- Bei unklarer Anforderung: sinnvolle reversible Default-Annahme notieren und unabhängig weiterarbeiten. Bei riskanter/grundlegender Änderung (Änderung der Kampfregeln, Engine-Wechsel, Lizenz, Live-Release) Entscheidung einholen.
- UI-Animation niemals zur einzigen Wahrheit des Spielzustands machen. Claude liefert Ereignisse; James beschreibt, wie sie aussehen sollen. Ausfall eines Bildes darf den Kampf nicht blockieren.
- Ergebnis eines Pakets: eine kompakte Handoff-Markdown-Datei plus Link zum Commit/PR. Keine überlangen Statusmeldungen oder doppelte Artefakte.
