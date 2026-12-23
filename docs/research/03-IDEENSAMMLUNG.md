# 03 | Ideen für T-Slay

**Entwurf, kein endgültiges GDD.** Die zentrale Frage: Wie behalten wir Slays clevere Begrenzung ohne Kartenhand?

## Drei mögliche Kampfmodelle

| Modell | Ablauf | Vorteil | Risiko |
|---|---|---|---|
| A: Teamenergie (Favorit) | 4 Helden, gemeinsamer Pool 4 Energie, freie Reihenfolge, jede Fähigkeit einmal pro Runde, starke Skills mit Cooldown | sehr nahe an Slay; man wählt die Kombination und Reihenfolge der Figuren | starke Lieblingsfigur könnte Energie dominieren |
| B: RAID-Initiative | alle Kämpfer haben individuellen Geschwindigkeitsbalken, je ein Skill pro Zug, Cooldowns pro eigenem Zug | fühlt sich sehr nach klassischen Gruppen-RPGs an | schwieriger lesbarer Ablauf; verliert Slays gemeinsame Aktionsknappheit |
| C: Teamplanung | jeder Held wählt eine Aktion, vier Aktionen kosten zusammen begrenzte Fokus-Punkte, dann alles als kurze Sequenz ausführen | filmisch und präzise planbar; Vorschau wie bei Star Renegades | mehr Klicks, mehr Vorschau-/Zielregeln; Änderungen nach Ausführung nicht möglich |

**Zuerst A testen:** Man sieht vier Charaktere. Klick auf eine Figur öffnet 2–3 Skill-Icons um die Figur oder in einer sehr kompakten Leiste. Es gibt keinen Draw-Pile, keine Hand, kein Kartenziehen. Nur ein zentraler Energiewert; verfügbare Fähigkeiten leuchten, gesperrte zeigen ihre verbleibende Zeit. Gegnerabsichten stehen direkt über den Gegnern und zeigen Ziele.

### Was ersetzt die wechselnde Kartenhand?
Das ist der wichtigste Designkonflikt. Wenn alle starken Skills jederzeit verfügbar sind, entsteht eine immer gleiche optimale Sequenz. Drei Experimente:
- A1 feste Skills, kurze Abklingzeiten, nur 1 Einsatz je Skill/Runde. Einfachster Einstieg; unterschiedliche Gegner erzwingen andere Prioritäten.
- A2 Grundskill fest, zwei taktische Skill-Slots, deren bereitstehende Variante durch vorherigen Einsatz rotiert. Unterschiedliche Optionen, keine physischen Karten.
- A3 zwei austauschbare Skill-Slots pro Figur, zusätzliche Skills werden zwischen Kämpfen ausgerüstet. Die Tiefe kommt aus Builds, nicht aus 20 Buttons im Kampf.

Alle Varianten gebraucht werden nicht; A1 zuerst, A2/A3 nur bei belegter Repetition ausprobieren.

## Startbesetzung (fiktive Originalbeispiele, Namen/Setting offen)

| Held | LP | Fähigkeit 1 (1 E) | Fähigkeit 2 | Fähigkeit 3 |
|---|---:|---|---|---|
| Wächter | 38 | Schildstoß: 4 Schaden + 3 Block selbst | Beschützen: Zielverbündeten 8 Block (1 E, CD1) | Bollwerk: 5 Block an alle Lebenden (2 E, CD2) |
| Klingenläufer | 28 | Schnitt: 6 Schaden | Präzisionshieb: 10 Schaden, +4 gegen Markierte (2 E, CD1) | Markieren: 1 Marke am Gegner (1 E, CD1) |
| Funkenrufer | 25 | Funke: 5 Schaden | Kettenlicht: allen Gegnern 4 Schaden (2 E, CD1) | Aufladung: Zielverbündeter erhält +3 beim nächsten Treffer (1 E, CD1) |
| Hüterin | 30 | Lichtstoß: 4 Schaden | Schutzfaden: 6 Block + entferne 1 negativen Zustand (1 E, CD1) | Regeneration: 7 LP bei Ziel (2 E, CD2; einmal pro Kampf zu Beginn testen) |

Werte sind ungetestete Startwerte. Heilung begrenzen, damit man nicht ewig schwache Gegner am Leben lässt. Fähigkeiten nicht bloß RAID-Champions umbenennen. Langfristig alternative Helden mit eigenem Hook statt vier Pflicht-Rollen.

### Beispiele für kleine, lesbare Synergien

1. **Marke + Finisher.** Klingenläufer markiert → anderer Held greift an und verbraucht eine Marke. Einfacher als fünf verschiedene Multiplikatoren.
2. **Licht + Schutz.** Wächter blockt einen sichtbaren Angriff auf den Funkenrufer, Letzterer kann offensiv handeln statt sich selbst zu verteidigen.
3. **Aufladung + Flächenangriff.** Eine Unterstützeraktion macht den nächsten Angriff stärker (bei AoE zunächst +3 pro Aktion als verteiltes Budget oder Bonus nur auf primäres Ziel; Regel festlegen, bevor Balance getestet wird).
4. **Opportunität durch Gegnerintents.** Ein Gegner will die Hüterin für 12 angreifen, ein anderer stärkt sein Team. Wahl zwischen erstem Gegner töten, schützen oder Buff verhindern.
5. **Upgrades als Build-Entscheidung.** Beschützen kann stärker werden oder zusätzlich bei vollständig abgeblocktem Angriff eine kleine Gegenattacke auslösen. Keine endlose reine +10%-Spirale.
6. **Artefakt mit Twist.** Das erste Mal pro Kampf, wenn ein Verbündeter einen angekündigten Angriff vollständig blockt, 1 Energie zurück (maximal einmal). Regeln ändern statt nur Statuszahlen erhöhen.

## Run-Verlauf

Start 4 Helden aus später 8–12 (für MVP fixe vier) → ein Weg durch 8–10 Knoten → Kämpfe liefern Auswahl aus drei Skillverbesserungen/Artefakten, plus Ablehnen → Karte mit Risikowegen → Zwischenlager (Heilung ODER Upgrade) → Elite → Boss. Danach ggf. weiterer Akt. Ein kurzer erster Prototyp kann nur 3 Begegnungen + Boss haben; der spätere Run darf wachsen.

**Dauerhafte und temporäre Daten trennen**: Leben, Gold, ausgerüstete Skills, Upgrades und Run-Artefakte bleiben im laufenden Run. Energie, Block und Kampfstatus resetten pro Begegnung. Keine unbegrenzten Echtgeld-Shards, Auto-Grind oder Pflicht-Hundertschaften an Gear-Varianten. Neue Figuren/Alternativen sind ein späterer Replay-Anreiz; Start auch ohne Meta-Grind fair.

## UI-Hypothese für später

Links/untere Hälfte vier animierte Helden, rechts die Gegner (alternativ 2x2 Formation für Hochformat). Bei der aktiven Figur kompakte Skill-Icons mit Kosten, Zielhilfe und kurzer Aussage. Über jedem Kämpfer LP und Status; gegnerische Absicht mit Zahl und Name/Portrait des Ziels. Zentral Energie und „Runde beenden“. Vorschau zeigt Block/Schaden/Überleben vor dem Klick. Kleines animiertes Skillfeedback, keine lange Pflichtsequenz, Text/Icons auch ohne Farbe eindeutig. Artstyle, Setting, Figurensilhouetten und Motion Graphics getrennt ausarbeiten, sobald Spielprinzip steht.
