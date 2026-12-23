# T-Slay – Design-Risikocheck vor P1

Stand 23.12.2026. **Kritischer Pre-Mortem**: Warum könnte das Spiel trotz schöner Grafiken scheitern? Grundlage sind der [Kampfvertrag V1](KAMPFVERTRAG-V1.md), die [12 geplanten Skills](hero-roster-v1.json), die [Figurenbibel](FIGUREN.md) und die [Weltplanung](../world/README.md). Es gibt noch keinen veröffentlichten Kampfprototyp. Die folgenden Analysen und Zahlen sind Hypothesen/kleine Regelrechnungen, keine Playtest-Ergebnisse. Claude kann diesen Entwurf übernehmen oder konkret kontern; er wurde nicht in einer privaten Claude-Sitzung abgestimmt.

## 1. Was uns besonders machen kann – daran festhalten

| Stärke | So wird sie tatsächlich im Spiel spürbar | Was wir ausdrücklich nicht verwässern |
|---|---|---|
| **Vier echte Charaktere, kein Kartendeck** | Man sieht Kael einen Verbündeten schützen, Nyra vorbereiten, Veyr die gegnerische Absicht verändern und Sera das Team retten. Figuren können aufeinander reagieren. | Keine versteckten Kartenstapel oder ellenlange Aktionslisten, keine reine 4× RPG-Standardklasse |
| **Klare, aber tiefe Entscheidungen** | 4 gemeinsame Energie und sichtbare Gegnerabsichten erzeugen eine echte Wahl. Angreifen, schützen oder die Absicht umlenken? Die Aktion, die man nicht ausführt, gehört zur Entscheidung. | Kein undurchsichtiger Treffer-/Krit-/Widerstands-Würfelwurf neben allen anderen Regeln |
| **Figurensynergien** | Marke → Finisher; Schutz → Umlenkung; Angriff verhindern oder Wunde reinigen. Die Reihenfolge beeinflusst das konkrete Ergebnis. | Keine passiven +5%-Synergien, die nur in Tabellen interessant sind |
| **Wiederholbarkeit eines Runs** | Belohnungen verändern Fähigkeiten oder ihren Einsatzzweck; ein Boss fordert einen anderen Aufbau. Routen bieten Trade-offs. | Nicht bloß größere Zahlen und Grind; ein neues Run-Build ist wichtiger als endlose Skilllevel |
| **Eine eigenständige Sci-Fi-Graphic-Novel** | Der Start im regenreichen Küstengebiet unterscheidet sich sichtbar von der Wüste und der monochromen Industriewelt. Kurze starke Animationen geben jedem Helden Gewicht. | Keine generischen Fantasy-Sprites, keine fotorealistische Kopie eines Films, keine generischen Menüs über vollflächigem Artwork |
| **Planeten als Regeln statt Tapeten** | Gegnerfamilien ändern die zu lösende Aufgabe. Später z.B. Umweltgefahr auf offenem Sand, Schutzformationen und harte Gegentöne in der Industriewelt. | Nicht pro Gebiet fünf neue Ressourcen einführen |

## 2. Die wesentlichen Schwächen und was wir **jetzt** dagegen tun

### P0 – bevor wir viel Content bauen

**A. Routineproblem: feste Skills statt wechselnder Kartenhand.**
- Gefahr: Slay erzeugt fast jede Runde eine neue Hand; unser Spiel kann zur immer gleichen Sequenz werden. Volle Energie und 12 feste Skills lösen das allein nicht.
- Sofort: P1 braucht **mehrere relevante Situationen**, nicht einfach Gegner mit höheren HP. Ein Angriff, ein geschützter Gegner, ein Support-Intent, gezielte Wunde, eine sich ändernde Bedrohung. Starke Skills haben kurze Cooldowns. Ziele und INTENT unterscheiden sich; eine dominante Sequenz sollte nicht jede Situation gewinnen.
- Test: gleicher Heldenstart gegen drei Muster (siehe [TEST-MATRIX-P1.md](TEST-MATRIX-P1.md)), notieren welche Aktionen gewählt werden. Nicht künstlich einzelne Helden zum Zug zwingen.
- Erst wenn nötig: A2/A3 aus der älteren [Ideensammlung](../research/03-IDEENSAMMLUNG.md) als kleine A/B-Variante prüfen – z.B. ein taktischer Slot mit zwei wechselnden Modi oder situationsabhängig verfügbare Aktion. Kein Rückbau zu Kartenhand.

**B. Überforderung: vier Figuren und bis zu 12 Skills.**
- Gefahr: bereits der erste Bildschirm verlangt, vier Gesundheitsbalken, zwölf Knöpfe, zwei Gegner und Ressourcen zu verstehen. Zu viele Klicks.
- Sofort: ausgewählte Figur zeigt **genau ihre drei Fähigkeiten**. Passive Vorschau: Kosten und konkreter Effekt vor Auswahl, Zielmarkierung und aktueller tatsächlicher Schaden/Block. Die Ansicht bleibt dieselbe, wenn zwischen Helden gewechselt wird. Intro: erste Aktion, dann Schutz, dann Synergie; nicht alle Statusregeln erklären, bevor sie auftreten. Tutorial kann nach einem Neustart übersprungen werden.
- Ein klares Rundenende; Warnung bei ungenutzter Energie höchstens dezent/optional, kein nerviges Pflichtfenster. Shortcuts später optional, keine Maus-/Tastaturpflicht für den Browser.
- Test: Erstspieler in unter ca. 30 Sekunden zur ersten korrekten Aktion (Ziel, kein beobachteter Wert). Danach 2–4 bewusste Spieleraktionen in einer verständlichen Runde. Beobachte Verständnis statt Tutorials auswendig lernen.

**C. Lieblingsheld monopolisiert die Energie / andere fühlen sich nutzlos.**
- Gefahr: Startfigur Nyra kann aktuell ohne Block 23 HP Schaden mit drei eigenen Skills machen, für alle vier Energie. Dagegen machen die vier Basisangriffe zusammen 20. Das ist kein automatischer Balancefehler; es kann aber die halbe Gruppenidee ungenutzt lassen.
- Sofort: Gegnerintents, die Teamantworten belohnen; die Kombination eines starken Spezialisten mit einer Vorbereitung durch andere Figuren muss zählen. Jeder Held bleibt in jeder Runde zumindest über seinen Grundskill relevant. Keine harte 1-Aktion-pro-Held-Quote, die die freie Wahl trivialisiert. Starke eigene Burst-Runde ist okay, wenn sie in der nächsten Situation nicht gleichermaßen sinnvoll ist.
- Test: Energieanteile und Fähigkeiten über mehrere Gegnerarten, nicht nur Highscore. Wenn eine Figur dauernd >60% der Energie benötigt oder ein anderer Held mehrfach nie ausgewählt wird, Rollen und Kosten prüfen. Schwellen sind heuristische Warnungen, keine Pflichtverteilung.
- Option: falls Nyra fast allein gewinnt, lieber Gegnerdruck/Abklingzeit oder zusätzliche Cross-Hero-Synergien ändern statt stumpf ihren Schaden herunterzusetzen.

**D. Verteidigung statt Entscheidungen / mathematisch schwache Spezialskills.**
- Gefahr: Kael 8 Block für 1 Energie vs. Veyr -5 Angriffsschaden für 1 Energie. Bei einem normalen Einzelangriff mit festem Ziel und freier Deckung ist Kael häufiger effizienter. Bastion gibt 4 Block an vier Figuren für 2 Energie; bei nur zwei Einzelzielgegnern werden davon höchstens 8 Block sinnvoll benutzt. Deckung + Klarwasser können 14 Block auf die zwei bedrohten Ziele geben. Das macht Bastion in P1 oft unattraktiv bzw. von anderen Skills überholt.
- Sofort: **bewusst** diese Fälle vergleichen. Störsignal kann sich durch anderen Effekt bzw. Nutzung bei Kael-Cooldown oder Störsignal + Umlenkung unterscheiden. Gezielt ein Szenario ohne ausreichende Deckung oder mit mehreren bedrohten Zielen einbauen.
- Vorschläge zur späteren Korrektur (noch nicht in V1 ändern):
  1. Bastion als **1E / 3 Block pro lebenden Verbündeten / CD2** ausprobieren; bei zwei bedrohten Helden gibt es 6 Schutz für 1E, bei einem noch bewusst weniger als Deckung. Stärker bei Flächendruck später, aber kein Pflicht-AoE im P1.
  2. Veyrs Störsignal optional mit einem kleinen eigenen Vorteil: den angekündigten Angriff um 5 und **seinen explizit angekündigten Wund-Effekt** neutralisieren können. Dann ist es nicht nur die schwächere Deckung, kann aber weiterhin keine allgemeinen Gegneraktionen einfrieren. Erst testen; Sera bleibt diejenige, die bereits bestehende Wunden entfernt.
  3. Kurswechsel (2E) hervorheben, wenn viel Block auf Kael und ein anderer Held bedroht ist. Wenn das neue Ziel gleich dem alten ist, zeigt das UI klar, dass nur +4 Block entsteht; optional billigere 1E-Variante als A/B-Test, sofern 2E nie gewählt wird.
- Diese Kandidaten sind **nicht** auf einmal zu übernehmen. Erst V1 in einem kleinen Kampf testen, dann genau eine Änderung vornehmen, Zahlenversion erhöhen und neu spielen. Der gemeinsame Regelvertrag bleibt bis zur Entscheidung stabil.

**E. Heilung, K.O. und Snowball.**
- Gefahr: Wenn ein Held in einer langen Kampagne fällt, fehlen ganze Skills, wodurch der Run ohne reale Chance weitergeht. Umgekehrt macht freies unbegrenztes Heilen Kämpfe zum Warten und Farmen.
- Sofort: P1 behält einmal je Kampf verfügbare Heilung und kein Wiederbeleben im Kampf. UI zeigt, warum Heilung gesperrt ist. Keine falschen Plus-HP bei toten Zielen.
- Für P2 vorher entscheiden: mein Favorit ist ein am Ende des gewonnenen Gefechts mit **1 LP** zurückkehrender ausgefallener Held. Das hält alle vier Charaktere spielbar, bestraft Fehler deutlich, ohne den Run automatisch zu ruinieren. Keine Heilung über maxHP, kein künstliches Farmen: begrenzte Heilskills, Belohnung/Heiloption nur einmal.
- Wenn man danach durch einen Minion wieder 1 LP retten kann, ist das keine Gratis-Ressource; man hat während des gesamten Kampfes auf Skills verzichtet. Merkt euch trotzdem: KO-Rückkehr ist P2-Entscheidung, nicht bereits implementierte Regel.
- Test: langer Gegnerkampf mit verwundetem Helden, Sieg mit einem Ausfall, keine doppelten Sieg-/Heil-Ereignisse. Falls Spieler immer bis zur Heilung stallen, nach Test Boss-/Gegner-Eskalation oder Belohnungskosten erwägen; keine zusätzliche Hungerleiste im ersten Kampf.

**F. Verständlichkeit: Vorschau und Spielzustand müssen exakt übereinstimmen.**
- Gefahr: eine falsche Zahl bei Intent, Block, Markierung oder Zielwechsel zerstört Vertrauen in eine taktische Spielidee. Determinismus ist nur dann ein Vorteil, wenn er verlässlich ist.
- Sofort: eine gemeinsame Regelroutine für Vorschau und `useSkill`, deklarative Effekte und stabile IDs; Intent einmal am Rundenanfang speichern. Jede Änderung sichtbar neu darstellen. Animationen sind Darstellung, nicht Auslöser von Spielzustandsänderungen. Bei UI-Fehlern kein Energieverlust, bei Doppelklick keine Doppelausführung.
- Test legal/illegal, gleicher Seed und Befehle, keine versteckten Zielwechsel, CD1 und fehlender Block, mehrfacher Klick, Tabwechsel/wiederöffnen, Kampfende. Keine verpflichtenden langen Sequenzen, Feedback für sichere Aktionen schnell halten.

### P1 – bevor wir neue Helden oder Planeten verdoppeln

**G. Jeder Charakter braucht eine eigene Geschichte UND einen erkennbaren mechanischen Hook.** Vier ähnliche Angriffe mit verschiedenen Farben wären langweilig. Keine neue Figur ohne einen Satz "Warum spielt man sie anders?" Neue Helden verändern Entscheidungen, nicht einfach höhere Werte. 4 Starthelden reichen, 8 spätere erst nach Abnahme.

**H. Rogue-Progression ohne echte Wahl wird Grind.** Belohnungen als 1-aus-3 (oder ablehnen), zwei bis drei Upgradearten: Zahlen, Modifikation des Skills, neue alternative Variante. Kein Stapeln unendlicher Prozentboni. Kleiner Weg mit riskantem Elite- und sicherem Rastknoten. Erst messen, ob man einen zweiten Run mit anderer Strategie starten will.

**I. Kämpfe könnten zu lang oder zu kurz sein.** Der reine Burst in V1 beträgt ohne gegnerischen Block höchstens 23 Schaden in einer ersten Spielerphase (unten). Folgephasen wegen Cooldowns und erforderlicher Verteidigung oft niedriger. Riesige Boss-HP sind darum nicht automatisch Tiefe. Ziel für frühe normale Kämpfe zunächst ungefähr 2–5 Runden, Boss 4–7 mit Phasenwechsel, keine harte Vorgabe. Bei leerem Rundenfüller HP senken / Muster verändern; nicht Animation oder zusätzliche Klicks verlängern.

**J. Unleserliche Grafik, insbesondere Giedi-Prime-Monochrom.** Die eigene dunkel-monumentale Stilwelt kann Absichten, Portraits und Status verschlucken. HUD bleibt in konstanten kontrastreichen Formen und neutralem Metall-/Steinton. Farbunterscheidung mit Symbol + Zahl + Text. Beleuchtete Figurensilhouetten, klarer Zielring, reduzierte Bewegung, Animationen beschleunigen/pausieren. Erst mit wenigen echten Assets testen; keine vorgerenderten HUD-Elemente im Hintergrund, kein überladener Filmlook.

**K. Zeit-/Scope-Risiko.** Vier Planeten, 12 Figuren, viele Sounds und vollständiges Roguelike sind ein großes Projekt. Der MVP ist ein guter Kampf. Danach ein kurzer Run (3 Kämpfe + Boss + 1 Karte mit Abzweig). Danach eine einzige fertig illustrierte Welt. Neue Welten/Sprites nur, wenn der Kern in Blindtests Spaß macht. Claude braucht keine finalen Bilder, James keine ganze Engine. Getrennte Branches und stabile IDs schützen die Zusammenarbeit.
 
**L. Eigenständigkeit statt Franchise-Abklatsch.** Eigene Figuren sind ein großer Vorteil. Dune-Art-Direction als Ausgangspunkt für Monumentalität, interessante Kulturen, Raumreise und Ressourcenfrage. Vor öffentlicher Veröffentlichung eigene Planetennamen, eigene Fraktionszeichen und nicht verwechselbare Hero-Namen klären. Keine Originalmusik, Logos oder Filmassets. Keine Lizenz als gegeben behandeln.

## 3. Kleine rechnerische Vorprüfung (V1, noch nicht spielgetestet)

Ich habe die direkten Angriffsfolgen mit den aktuellen JSON-Kosten und Effektregeln für **eine einzige Runde**, einen lebenden Gegner (100 LP), 4 Energie, alle Skills bereit, keine laufende Marke und unterschiedliche Anfangs-Blockwerte erschöpfend aufgezählt. Es sind lediglich lokale mathematische Sequenzen – kein echter Kampf, keine Gegnerphase, keine Cooldown- oder Rundensimulation, keine Aussage über Sieg oder finale Balance.

| Anfangsblock auf Ziel | Maximale LP-Schäden in einer Spielerphase | Eine optimale Folge (alle 4 Energie) |
|---:|---:|---|
| 0 | 23 | Dünenschnitt + Nadelspur + Klingensturm |
| 4 | 21 | Schildbrecher + Dünenschnitt + Nadelspur + Fragmentstoß |
| 8 | 17 | Schildbrecher + Dünenschnitt + Nadelspur + Fragmentstoß |
| 12 | 13 | Schildbrecher + Dünenschnitt + Nadelspur + Fragmentstoß |

Vergleich: Schildbrecher, Dünenschnitt, Fragmentstoß, Impuls = 5+6+5+4 = 20 ohne Block. Nyras drei eigene Aktionen = 6+2+11+4 Marke = 23. Bei stärkerem Schutz wird Kaels Blockentfernung relevant. Genau diesen Trade-off sollten wir stärken. Keine Schlussfolgerung, dass 23 automatisch zu hoch ist; es zeigt, warum reine HP-Gegner und ein einziges Muster schlecht wären.

## 4. Was wir jetzt nicht tun

Kein Frameworkwechsel, keine zweite Energieart, Zufallskarten, tägliche Belohnungen, PvP, 3D-Massensysteme oder Metaprogression, um Schwächen vor einem Spieltest theoretisch wegzudesignen. Erst den Kern selbst spielen. Wenn etwas nicht funktioniert, eine Ursache gezielt beheben – nicht jede Idee gleichzeitig einbauen.

## 5. Entscheidung nach P1

1. Ist die erste Aktion ohne lange Erklärung klar?
2. Gibt es in den drei unterschiedlichen Situationen mehrere sinnvolle Alternativen? Nutzt der Spieler mehr als eine Figurenrolle? 
3. Stimmen Vorschau, Regelzustand und Ergebnis bei jedem Zug überein?
4. Ist das visuportable, taktische Teamgefühl auch **mit Platzhaltern** erkennbar?
5. Würde der Spieler freiwillig nochmal spielen, um eine andere Strategie zu testen?

Wenn ja: weiter mit P2. Wenn nicht: genau die schwächste Antwort gezielt verbessern. James sammelt Spielfeedback und Vorschläge; Claude überprüft technische Folgen und schreibt Regressionstests. Johannes entscheidet über eine größere Regeländerung.
