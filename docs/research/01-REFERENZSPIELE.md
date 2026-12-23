# 01 | Was genau an den beiden Spielen funktioniert

## Slay the Spire (Original, Mega Crit)

Offizielle Ausgangspunkte: [Mega Crit Press Kit](https://www.megacrit.com/press-kits/slay-the-spire/), [Steam-Spielseite mit Trailer/Screenshots](https://store.steampowered.com/app/646570/Slay_the_Spire/), [Entwicklerinterview zum Intent-System](https://arstechnica.com/video/watch/war-stories-slay-the-spire-war-stories/), [GDC: Metrics Driven Design and Balance](https://www.gdcvault.com/play/1025731). Das sind die Quellen für die Designabsichten, nicht der Original-Quellcode. Die [Forschungsarbeit mit expliziter Spielregelbeschreibung](https://wordplay-workshop.github.io/pdfs/9.pdf#page=17) bestätigt als Standard fünf Karten und drei Energie.

### Die kleine Entscheidungsmaschine

- Der Spieler kontrolliert im ersten Spiel normalerweise eine der vier verfügbaren Klassen, nicht alle vier gleichzeitig. Startdeck und mögliche Belohnungen unterscheiden sich.
- Jede Runde zieht man typischerweise fünf Karten und erhält drei Energie. Man darf beliebige bezahlbare Aktionen in eigener Reihenfolge spielen. Nicht alle Optionen sind gleichzeitig finanzierbar.
- Angriff, Block, Zustände, gezielte Aktionen, dauerhafte Effekte. Schaden und Block sind direkt lesbar; Block verfällt normalerweise vor der nächsten eigenen Runde.
- Gegnerabsicht ist **vor** den Entscheidungen sichtbar (Angriff mit Schadenszahl, Mehrfachtreffer, Verteidigung, Verstärkung etc.). Der Spieler kann eine Bedrohung durch Schadensvermeidung, Ausschalten oder Schwächung lösen.
- Nach dem eigenen Zug folgt die Gegnerphase. Überlebende Gegner führen die vorbereiteten Aktionen aus; neue Absichten werden angezeigt.
- Zieh- und Ablagestapel sowie neue/entfernte/verbesserte Karten sorgen dafür, dass sich verfügbare Optionen während eines Runs ändern. Nicht die Kartenoptik, sondern Knappheit, wechselnde Aktionen und Synergien erzeugen die Tiefe.

### Der Run

Verzweigte generierte Karte, gewöhnliche Kämpfe, riskante Elitekämpfe, Ereignisse, Rast/Verbesserung, Händler, Schatz und Boss. Lebenspunkte werden als Langzeitressource über mehrere Kämpfe verwaltet. Beuteoptionen erhöhen nicht nur Werte, sondern verändern, welche Strategie möglich ist. Relikte verändern Regeln und schaffen Synergien. Bei einer Niederlage endet der Versuch; der nächste Run bietet neue Entscheidungen.

**Warum attraktiv:** Einsteiger verstehen Schaden/Block/Energie schnell, Experten optimieren über den ganzen Run. Aus Sicht der Entwickler war die Offenlegung von Gegnerabsichten ein entscheidender Schritt zur verständlichen Spieltiefe. Datenbasierte Balance entstand durch wiederholte Tests und Feedback, nicht durch einmalige perfekte Zahlen.

## RAID: Shadow Legends (Plarium)

Offizielle Quellen: [Battle Basics und Turn Meter](https://raidshadowlegends.com/game-overview/), [Anfänger-Guide](https://raidshadowlegends.com/beginners-tips/), [Championrollen](https://raidshadowlegends.com/champions/), [Kael als Skillset-Beispiel](https://raidshadowlegends.com/champions/kael/), [deutsche Liste von Buffs/Debuffs](https://raid-support.plarium.com/hc/de/articles/360017680240-Liste-der-Buffs-und-Debuffs), [Skillverbesserungen](https://raid-support.plarium.com/hc/de/articles/360014648380-Grundlagen-Die-Taverne).

- Die Stärke ist die sichtbare Gruppe aus individuell gestalteten, animierten Champions. Die Arena nutzt beispielsweise vier gegen vier; andere PvE-Modi haben andere Gruppengrößen und Wellen.
- Jeder Champion hat mehrere eigene Aktionen, meist einen jederzeit verfügbaren Standardangriff und stärkere Aktionen mit Abklingzeit; teilweise passive Effekte und Auren. Die Skills haben unterschiedliche Zielregeln, darunter Einzelgegner, Gruppen und Verbündete.
- Die individuelle Geschwindigkeit füllt einen Zugbalken. Sobald er voll ist, kann der Champion handeln; bei mehreren vollen Balken zählt laut offizieller Beschreibung der größte Überlauf. Effekte ändern Geschwindigkeit, Zugbalken oder gewähren Extrazüge.
- Angriffs-, Schutz-, Support- und HP-orientierte Rollen lassen sich über die individuellen Skills kombinieren. Status kann Schaden, Verteidigung, Zugreihenfolge und Heilung verändern. Manche Debuffs können anhand von Präzision/Widerstand scheitern.
- Affinität, Ausrüstung, Skilllevel, Ränge, Talentboni und langfristig gebaute Teams ergänzen die Taktik; das Spiel unterstützt manuelle Kämpfe und Auto-Kampf.

**Warum attraktiv:** Figuren haben Identität, Bewegungen und klar erkennbare Rollen. Es macht einen Unterschied, wer wen vorbereitet und wann ein starker Skill bereit ist. RAID hat allerdings viel zusätzliche Progressions- und Wahrscheinlichkeitskomplexität, die für ein schlankes Roguelike nicht nötig ist. Die monetarisierte Sammelstruktur ist ausdrücklich kein Bestandteil unseres Vorschlags.

## Abgleich für T-Slay

| Prinzip | Slay | RAID | T-Slay-Hypothese |
|---|---|---|---|
| Wer handelt? | eine Figur, mehrere Karten | einzelne Champions nach Turn Meter | vier Helden, frei auswählbare Reihenfolge pro Teamrunde |
| Limit | gemeinsame Energie + Hand | individuelle Zugbereitschaft + Cooldowns | gemeinsamer Energiepool + kurze Skill-Cooldowns |
| Ungewissheit | wechselnde Hand, zufällige Run-Belohnungen | Treffer/Widerstand, Ausrüstung, Gegner | wechselnde Builds, Gegnerabfolgen, situativ verfügbare Skills; keine versteckte Trefferlotterie im ersten Test |
| Angriffsvorschau | Intent-Symbole mit Betrag | sichtbarer Turn Meter, normalerweise keine universelle genaue Vorschau aller Angriffe | genaue Aktionen plus Zielmarkierung bei gegnerischen Intents |
| Fortschritt | Deck, Relikte, Route | Champions, Gear, Skills | Skill-Slots und Varianten, wenige Artefakte pro Run |
| Niederlage | Run endet | Modi unterscheiden sich | verlorener Run, freigeschaltete Möglichkeiten statt zwingendem Grind |

## Weitere Referenzen (besonders nahe)

1. [Across the Obelisk](https://store.steampowered.com/app/1385380/Across_the_Obelisk/): **vier Helden plus Roguelike-Routen und Skill-Synergien**; bleibt allerdings ein Spiel mit vier Decks. Sehr wichtig für Teamaufbau und Zielwahl – kein Vorbild für die Karten UI.
2. [Star Renegades, Entwickler-Devlog](https://store.steampowered.com/news/posts/?appgroupname=Star+Renegades&appids=651670&enddate=1557064827) und [Spielseite](https://store.steampowered.com/app/651670/Star_Renegades/): Gruppe mit Fähigkeiten, sichtbare Gegneraktionen auf einer Zeitleiste, Unterbrechungen. Stärkeres Vorbild für **kartengegenstandsfreie**, planbare Teamkämpfe. Zeitachsen-Mechanik optional als späterer Modelltest.
3. [Shogun Showdown](https://store.steampowered.com/app/2084000/): Aufwertbare Aktionsplättchen, Timing und Kombos; veranschaulicht, dass Deckbuilding-ähnliches Wachstum ohne klassische Kartenästhetik funktionieren kann.
4. [Slay the Spire Board Game, offizielles Regelbuch](https://contentiongames.com/_images/STS_KS_Rulebook.pdf): separate Adaption, nicht identische Regeln des Computerspiels. Wertvoll speziell für freie Reihenfolge gemeinsam planender Helden und Zielzuordnung.

Für die spätere Designphase: Bildschirmaufteilung und Interaktion der Trailer/Screenshots studieren, aber eigene visuelle Sprache, Figuren, Skill-Icons, Namen und Animationen entwickeln.
