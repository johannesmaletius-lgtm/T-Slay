# Startauftrag für Claude Code: P1 – Kampfprototyp

Dies ist ein **vorbereiteter Auftrag**. Ausführen, wenn Johannes dich in Claude Code damit beauftragt. Basis: aktuelles main mit der Dokumentation. Arbeite auf einem separaten Branch, z.B. `claude/p1-kampfprototyp`.

## Ziel

Ein **wirklich spielbarer**, klar strukturierter Kampf mit vier direkt steuerbaren eigenen Figuren, ohne Karte/Deck/Random-Draw. Die Gegnerabsichten und Energiekosten müssen sofort verständlich sein. Wir testen erst das Kampfgefühl, nicht den Umfang eines ganzen Spiels. Kein Wachstum in ein riesiges Framework; HTML/CSS + TypeScript/JavaScript als günstige und schnell testbare Browserlösung prüfen. Wenn eine andere Technik nötig ist, klar kurz begründen.

## Pflichtquellen (nur drei Kerntexte)
- [Leitfaden](LEITFADEN.md).
- [Kampfvertrag V1](../gameplay/KAMPFVERTRAG-V1.md).
- [Roster-Daten V1](../gameplay/hero-roster-v1.json).

Optionale visuelle Kontextdatei: [Sci-Fi-Art-Direction](../world/03-ART-DIRECTION-SCI-FI.md). Die Bilder kommen separat von James. Benutze bis dahin gut lesbare neutrale Platzhalter und die vereinbarten Hero- und Skill-IDs; keine fehlenden Bilder als Blocker.

## Umsetzung

1. Ein statebasierter Kern, testbar ohne Rendering; reine Funktionen für gültige Aktionen, Kosten, Vorschau, Auflösung und Runden. Seeds/Zustand für reproduzierbare Entscheidungen, kein Backend.
2. Vier Figuren (Kael, Nyra, Veyr, Sera; Arbeitstitel) und zwei unterschiedliche Gegner. Alle 12 vorgeschlagenen Skills im Roster, zwei einfache Statusarten und eindeutige Regeln für Block, LP, Cooldowns, Energie und Intent-Änderung.
3. UI: Klick Figur oder Portrait, drei Skill-Icons, Kosten/CD/Wirkung, Klick Ziel, Vorschau, Energie, Rundenende. Gegner zeigen geplante Aktion, Zahl und konkretes Ziel. Knappheit ist sichtbar. Keine nervigen Animationen oder Pflicht-Quicktime-Events.
4. Anfang, Rundenablauf, Gegnerhandeln, Sieg/Niederlage, Neustart. Einen Zielwechsel durch K.O. im Intent sichtbar aktualisieren.
5. Tests: Kosten/fehlende Energie, Zielvalidierung, CD1-Beispiel, block/markiert, Intent-Reduktion/Umlenkung, Knockout vor Gegnerzug, Wunde und Reinigung, begrenzte Heilung, keine doppelte Aktion, Vorschau entspricht Auswirkung, Sieg/Niederlage. Baseline ohne Art-Abhängigkeit.
6. Spiele den fertigen Kampf tatsächlich über seinen Einstieg mindestens einmal bis Sieg/Niederlage. Erzeuge optional zwei neutrale Screenshots für James' UI-Review, ohne private Daten.

**Keine** zwölf Helden, Kampagnenkarte, Shop, 3D-Modelle, Accounts, Echtgeld, KI-API, automatische Veröffentlichungen oder zusätzlichen Frameworks ohne Bedarf in diesem Paket.

## Abgabe
- Branch + Commit, Startbefehl (möglichst `npm run dev` und Testbefehl, oder statischer Server falls keine Dependencies), 2–3 Sätze zum Zustand.
- Liste nachweislich ausgeführter Tests und Ergebnis; was du nicht prüfen konntest, ehrlich markieren.
- [Handoff-Vorlage](HANDOFF-VORLAGE.md) als `docs/zusammenarbeit/handoffs/P1-CLAUDE.md` ablegen.
- Keine ungefragte Zusammenführung oder Live-Veröffentlichung. Johannes kann James danach direkt das Designpaket/Review freigeben. Falls nötig, poste konkrete Rückfragen als `docs/zusammenarbeit/vorschlaege/P1-CLAUDE-FRAGEN.md`.

## Zusätzliche P1-Qualitätsleitplanken (Risiko-Review)
Vor Implementierung auch [Design-Risikocheck](../gameplay/DESIGN-RISIKOCHECK.md) und [Test-Matrix P1](../gameplay/TEST-MATRIX-P1.md) lesen. Dieselbe Engine soll die drei kleinen Encounter-Fixtures prüfen können, damit wir feste Skillsets nicht nur gegen einen HP-Schwamm testen. Das ist eine Erweiterung des Testauftrags, kein neuer Spielfeature-Umfang. Die genannten Zahlenvarianten sind Vorschläge; den JSON-Roster V1 zunächst nicht stillschweigend ändern. Im Handoff bitte kurz die drei stärksten Risiken und tatsächliche Testresultate kommentieren, gern mit einer konkreten Alternativlösung.
