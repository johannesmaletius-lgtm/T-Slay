# P7 – Mechanische Tiefe und langfristige Run-Varianz

Stand 23.12.2026 03:48 CET, geprüft gegen Claude `fbf7569940e365f012c974366b175e92f0050f9d` (V3-Bosse), P6 separat im Review. Jo fragt ausdrücklich nach **reinen Spielmechaniken**, nicht Grafik. Empfehlungen sind Arbeitsentwurf, nicht implementiert/getestet. Priorität nach P5/P6 sowie menschlichem Spieltest. Keine neuen Kartenstapel, keine Zufalls-Trefferchance, weiterhin vier Helden, gemeinsamer 4-Energie-Pool und drei aktive Slots pro Held.

## Vergleich am konkreten Ist-Stand

| Slay the Spire 2 | T-Slay heute | Fehlende Entscheidungstiefe |
|---|---|---|
| Deckbau, Karten hinzufügen, entfernen, austauschen, transformieren | 12 fixe Fähigkeiten, pro Fähigkeit einmal A oder B (24 Varianten); danach +5 LP Angebote | **Auswechslungen neuer Skills**: Run definiert, welche Spielweise entsteht, nicht nur welche Zahlen besser werden. |
| Charaktereigene Ressource/Skalierung: Regent erzeugt und verbraucht Sterne, Forge verstärkt seine Klinge; Necrobinder beschwört Osty und nutzt Doom | Marke, Wunde, Gestört; Cooldowns; begrenzte Heilung; gemeinsame Energie; Markierung + Treffer ist ein vorhandener Combo | Jede Figur kann im Kampf eine eigene, kleine Aufbau-/Auszahlungsstrategie bekommen; keine zweite globale Währung. |
| Potions: Inventar mit situativen Einmalaktionen | Nur passive Fundstücke, Wasser, Shop-Heilung außerhalb des Kampfes | Zwei Verbrauchsslots; bewusst entscheiden, wann einen wertvollen Rettungseffekt einsetzen. |
| Enchantments, Afflictions, Quest-Karten; unterschiedliche Regeln auf Karten | A/B-Upgrade verändert Skillwerte, Gestört verteuert nächste Aktion | Seltene Modifikation einzelner Fähigkeiten, die Regeln statt nur Werte ändert; optionale Aufgaben mit sichtbarem Ziel. |
| Ancients verändern jeden Akt mit richtungsweisender Entscheidung, auch Karte/Deck | Drei feste Welten, automatisch 50% Max-LP Erholung beim Übergang, Reliktwahl nach Boss | Ein Vertrag pro Weltbeginn, Bonus gegen klaren Nachteil. |
| Relikte bilden Build-Synergien sowie Start-/Runden-/Aktions-Trigger | 20 Relikte, bereits u.a. Vier-Helden-Synergie, Energie auf Kill, Markenschaden, Block-Mitnahme, Abkürzungen im Lager | Mehrere gut unterscheidbare Reliktfamilien, nicht nur Boni, gleiche Trigger wiederverwenden. |
| Mehrere Aktvarianten mit eigenen Gegnern, Ereignissen, Bossen | Seed-Karten, pro Welt 12 unterschiedliche normale Gegner insgesamt, 3 Eliten, 3 Bosskämpfe; feste Bosskombination je Welt | Ein alternativer Boss/Route zuerst; neue Inhalte schrittweise. |
| Spezielle Gegnerfähigkeiten, Flanken, Phasen | V3 implementiert; P5 individuelle Signaturen dokumentiert; P6 Fraktionen im Review | P5 abstimmen, nicht parallel duplizieren. |
| Weitere Modi und Mehrspieler | Fünf freischaltbare Härtegrade, Run-Seed, Solo | Später: kürzerer Modus, täglicher Seed, alternative Teamkonstellationen; Multiplayer jetzt nicht erforderlich. |

## P7a: stärkster Hebel – erlernbare Fähigkeiten und echte Builds

Startset, Kosten und alle A/B-Upgrades bleiben erhalten. Pro Held drei sichtbare, aktive Slots. Zum ersten Test nur **eine alternative Fähigkeit je Held**, insgesamt vier neue Fähigkeiten und maximal eine Austauschwahl je Held im Run. Belohnung zeigt vorher/nachher, „ersetzen“ oder ablehnen. Kein vierter Slot, keine zusätzlichen Aktionen, kein Reshuffle. Ersetzte Fähigkeit verliert ihr eigenes A/B-Upgrade; vorhandenes Upgrade nicht still entfernen: explizite Vorschau, später optional Rücktausch im Lager. Alte Saves ohne Loadout-Feld = unveränderte Standard-Slots. Keine Änderung der Start-Aufstellung. Mögliche Arbeitswerte, nicht final:

- Kael / Standhalten: Alternative zu Deckung. 1E, CD1. Schützt Ziel mit 6 Block; wird dieser Block durch einen gegnerischen Angriff vollständig aufgebraucht, erhält Kael eine sichtbare Gegenhalt-Ladung (maximal eine, bis nächste Spielerphase). Seine nächste direkte Schadensfähigkeit verbraucht sie für +4 Rohschaden.
- Nyra / Sandläuferin: Alternative zum Basisangriff, 1E CD0, 5 Schaden. Trifft sie ein bereits durch einen anderen Helden in dieser Spielerphase beschädigtes Ziel, 3 Zusatzschaden. Kein zusätzliches Tracking aller Abschüsse; einmal pro Runde. Macht Reihenfolge relevant.
- Veyr / Vorahnung: Alternative zum Splitterfragment, 1E CD1. Markiert einen Gegner, ohne Schaden. Wird eine bereits angezeigte schwere Angriffsabsicht dieses Gegners in dieser Runde gebrochen, +1 Energie in der nächsten Runde (maximal einmal). Nicht stapeln mit weiteren Auszahlungen derselben Fähigkeit.
- Sera / Kondensat: Alternative zur Reserve. 2E CD2, max. 2 Einsätze pro Kampf. Heilt 3 LP; falls Ziel aktuell negativ beeinflusst ist, heilt zusätzlich 3 LP und entfernt genau einen negativen Zustand nach bestehender Reihenfolge. Anderer Ansatz als verlässliche 7-LP-Reserve.

Ein Schritt nach dem anderen: zuerst alternative Skills mit bereits vorhandenen Effekt-Typen und Loadouts, dann maximal einen neuen Hook (z.B. Nyra-Präzision). Bot muss dieselben legalen Aktionen aus aktivem Loadout ableiten wie UI. Akzeptanz: 3 aktive Skill-IDs je Held, A/B-Angebote nur für ausgerüstete Skills, kein verlorener Save, Vorschau/Engine-Gleichheit, A/B alter Stand vs neue Angebote über feste Seeds; menschliche Spieler wählen unterschiedliche Builds. Nach Balancing auf sechs–acht Skills je Held ausbauen, nicht sofort 32.

## P7b: Verbrauchsmaterial & Relikte

Zwei gemeinsame Verbrauchsslots (nicht vier Inventare). **Maximal ein Gegenstand pro Runde**, kostet keine Energie, wird nur bei erfolgreicher gültiger Nutzung entfernt; immer in der gleichen Vorschau-Routine auflösen. Drei einfache Grundtypen, zunächst nur Händler/Elitebeute: Kondensat 6 LP an einen lebenden Helden, Energiespeicher +1 Energie bis Rundenende, Schildkapsel 5 Block an alle Lebenden. Preise/Dropchance Arbeitswerte 25–40 Wasser / begrenzte Auswahl nach Elite; niemals Zwang, keine Energie- oder Heilfarmen, kein Nachfüllen mitten im Kampf. Voller Beutel: sichtbares Ersetzen oder ablehnen, kein stilles Überschreiben.

Orientierung für spätere Relikte: **Formation** (Collas) belohnt wechselnde Verteidiger, **Dürre** (Drakaren) belohnt sparsames Ausgeben, **Ätzspur** (Varr) belohnt gezielte Zustandskombination, **Eid** (Ozai) belohnt Zusammenarbeit. Vier Beispielideen, vorerst nur 1–2 neue implementieren:
- Schutzfuge: einmal je Runde, wenn ein anderer Held gezielt von Kael geschützt wird und Block danach vollständig verbraucht wird, +2 Block an Kael zu Beginn der nächsten Runde.
- Tropfenfänger: nach Sieg mit mindestens 1 LP bei jedem Helden +5 Wasser, statt mehr Kampfschaden. Kein Wiederbeleben während Kampf.
- Ätzschlüssel: erster Bruch eines markierten Blocks pro Kampf verursacht +3 LP-Schaden; nicht mit Bruchstein künstlich multiplizieren.
- Eidring: wenn drei verschiedene Helden in einer Runde handeln, erhalten diese drei am nächsten Rundenstart 2 Block; keine Energie-Rekursion, keine Doppelschlüssel-Kopie.

Usability: bereits existierende Relikt-Trigger wiederverwenden, sichtbare Einmal-Aktivierung, keine aus Versehen permanenten Boni. Spielstände mit alten Relikten bleiben gültig.

## P7c: Verträge – einmal vor jeder Welt

Wahl zwischen drei offenen Optionen, darunter **immer neutral** (kein Nachteil). Ein Vertrag pro Welt, ersetzt vorherigen, kein Vertrag stapelt mit sich selbst. Beispiele als Arbeitswerte:
- Ozai: +1 Startenergie in **der ersten Runde jedes Kampfes** in dieser Welt; Lager-Heilung fünf Prozentpunkte geringer. (Nicht sofort jede Runde +1: dauerhaft 25% mehr Aktionen wäre viel zu stark.)
- Drakaren: jeder Elite-Sieg +15 Wasser; bei normalen Kämpfen 5 Wasser weniger. Kein negativer Kontostand.
- Collas: 4 Block für alle in erster Runde, nächster Händler +10% Preis. Bereits vorhandene Schulterplatte und Windkompass in Tests bewusst berücksichtigen.
- Varr: 8% mehr Max-LP für Gegner, +1 zusätzliche alternative Skill-Auswahl nach Elite. Max-LP wird nur einmal skaliert.
Erst 2 Verträge + Neutral implementieren. Laufzeit/Regel/Trade-off klar, Contract-Feld optional in Altsaves. Keine neuen Welten nötig. Tests: mit Schwierigkeit, Shop, Lager, Bossübergang, Save, Bots (keine doppelte Skalierung), Angebote bleiben nach Neuladen gleich.

## P7d: zusätzliche Tiefe – erst wenn P7a–c stabil

1. **Modifikator**: eine seltene, optionale pro Skill, z.B. einmal je Kampf freie Abklingzeit nach einer erfolgreichen Markierung; kein unendlicher Replay/Freikosten-Loop. **Affliction**: konkret angekündigte vorübergehende Fähigkeitssperre (P5 Aufseher), nicht beliebige unerwartete Handlungsverbote. Nicht gleichzeitig mit P5-Taktbefehl doppelt bestrafen.
2. **Offene Nebenaufgaben**: z.B. „Besiege die nächste Elite, ohne dass ein Held K.O. geht; dann erhältst du ein Fundstück“. Alternativziel freiwillig, persistenter sichtbarer Fortschritt, kein Zwang.
3. **Alternative Aktkombinationen**: zunächst alternative Elite-/Bosskombination auf bestehender Karte; später zwei verschiedene Pfadtypen derselben Welt. Kampfmechanik/Beute ändern sich, nicht nur Kulisse. Nicht sofort doppelt so viele Assets.
4. **Metaprogression**: schaltet Optionen und neue Regeln frei, keine Pflichtgrind-Startwerte. Schwierigkeitserhöhung über Gegnerverhalten und Ressourcenentscheidungen statt reine HP-Erhöhung. Beta von STS2 hat bereits Blitz und Dread; diese sind kein P7-MVP-Ziel.

## Reihenfolge und Abnahme

P5/P6 abschließen und P3 menschliches Blindtesting nicht überspringen. P7a Loadout + vier Varianten ist die wertvollste nächste Iteration; danach zwei Verbrauchsslots, dann Welt-Verträge. Bestehende 4E/Intents/CD und vier Helden sind die Kernidentität. Jedes Paket unabhängig testen, fixe Seeds (mindestens 30 kluge/30 mittlere Bot Runs, tatsächliche UI-Interaktion und 2 menschliche Runs falls verfügbar), Statistik für neue Skills/Vertrag/Itemnutzung. Kein „mehr Mechaniken“ als Selbstzweck; eine neue Regel muss mindestens zwei echte Strategien zulassen. 

## Quellen (offizielle Entwicklerdokumentation)

- [Mega Crit FAQ – neue Inhalte und Systeme](https://www.megacrit.com/faq/)
- [Regent: Stars und Forge](https://www.megacrit.com/news/2025-12-11-neowsletter-issue-17/)
- [Necrobinder: Osty, Doom und Transformation](https://www.megacrit.com/news/2025-10-16-neowsletter-issue-15/)
- [Enchantments](https://www.megacrit.com/news/2025-2-12-neowsletter-issue-7/)
- [Afflictions](https://www.megacrit.com/news/2025-4-15-neowsletter-issue-9/)
- [Ancients](https://www.megacrit.com/news/2025-11-13-neowsletter-issue-16/)
- [Alternate Acts](https://www.megacrit.com/news/2025-9-11-neowsletter-issue-14/)
- [Early Access Überblick](https://megacrit.com/news/2026-03-05-early-access-launch/)
- [Major update 3 – Quest-Karten und Relikte](https://store.steampowered.com/news/app/2868840/view/708914425087656392)
- [Beta-Patch – neue experimentelle Inhalte und Modi](https://store.steampowered.com/news/app/2868840/view/680768104678031363)

Alle neuen T-Slay-Namen, Arbeitswerte und Mechanikverträge sind eigene Vorschläge; keine Übernahme fremder Karten, Assets oder Daten.
