# P1 – Encounter- und Playtest-Matrix

Ergänzung zum [Kampfvertrag V1](KAMPFVERTRAG-V1.md) und [Design-Risikocheck](DESIGN-RISIKOCHECK.md). Keine Behauptung, dass bereits ein Spieltest durchgeführt wurde. Claude darf dieselbe Battle-Engine mit kleinen Datenfixtures nutzen; wir wollen drei Situationen mit identischen Grundregeln, **keine drei getrennten Spiele**.

## A. Startkonfiguration, drei Szenarien

### A1 – Angriff oder Schutz
- Vier Starthelden, volle LP, 4 Energie, alle Skills bereit.
- Gegner A: 16 LP, kein Block, Intent 12 Schaden an Sera. Gegner B: 21 LP, kündigt 8 Block selbst an.
- Erwartung: Spieler versteht sofort die zwei unterschiedlichen Absichten. Er kann A mit Kombination töten, dadurch den Angriff komplett verhindern, oder in Verteidigung/Schaden investieren. Nicht jeder Zug muss alle vier Helden benutzen.
- Check: Wird A vor Gegnerphase ausgeschaltet, passiert sein Angriff genau nullmal. B erhält seinen Block nach Regel-Auflösung.

### A2 – Panzer und geteilter Druck
- Gleicher Start, Gegner A: 24 LP und 8 Startblock, kündigt 10 Angriff auf Kael an; Gegner B: 18 LP, 9 Angriff auf Sera.
- Erwartung: Kaels Blockentfernung ausnutzen, Nyra-Markierung/Angriffe, geteilter Schutz, Veyr-Umlenkung. Beispiel: Kael Deckung auf Sera (8), Veyr Kurswechsel auf A oder B ⇒ ermittelt höchsten Block vor Bonus; Ziel und Block im Preview stimmen. Ziele werden nicht heimlich geändert.
- Check: Ist Bastion eine echte Alternative zu Deckung + Klarwasser? Sera darf auf mehrere Bedrohungen unterschiedlich reagieren. Wenn Bastion meistens schwach ist, dokumentieren (nicht spontan im Review alle Regeln ändern).

### A3 – Verletzung und Cooldown
- Verwundete Sera startet 18/30 LP mit Wunde (noch 2 Ticks), Veyr 25/25, Kael 38/38, Nyra 28/28. Nyra Nadelspur und Kael Deckung sind genau für diese Runde im CD1; andere nach Fixture verfügbar.
- Gegner A: 26 LP, 14 Angriff auf Sera, klar angekündigter möglicher zweiter Wund-Effekt. Gegner B: 14 LP, schützt sich oder verstärkt sich nach festem Skript. Wenn Verstärkung im P1-Kern noch nicht implementiert, verwende Block-Intent.
- Erwartung: Klarwasser kann bestehende Wunde aufheben, Störsignal den Angriff reduzieren, begrenzte Heilung ist verlockend, aber kostet 2 Energie. Die Auswahl unterscheidet sich von A1. Keine Änderung des Spielstands durch Vorschau.
- Check: Reinigung vor Wundtick; Cooldown in der folgenden Runde korrekt wieder verfügbar; einmalige Heilung danach gesperrt; Tod mit Zielwechsel sichtbar; keine Wiederbelebung im Kampf.

Alle Intents, LP und Status mit festen Fixtures; Spiele-UI muss nicht unbedingt drei neue Menüpunkte bekommen. Ein Debug/Test-Startparameter oder automatisierter Test kann Szenarien laden, und Claude liefert einen leicht zugänglichen Spielstart für Blindtests. Keine Debug-Cheats im normalen öffentlich bereitgestellten Ablauf.

## B. Technische Abnahmetests (Priorität)

- Rundenstart/Ende, 4 Energie, Skill nicht zweimal pro Runde, CD0/1/2, maxUsesPerBattle.
- Kosten werden nur bei gültiger Aktion bezahlt. Ungültiges Ziel, zu wenig Energie oder K.O. blockieren; ein Doppelklick bzw. schnelle Eingaben können nicht zwei identische Aktionen auslösen.
- Vorschau und reale HP, Block, Marke und geänderte Absicht identisch, ohne Vorschau-RNG zu verbrauchen. Test explizit Skillreihenfolge und vorherigen Ziel-K.O.
- Blockentfernung unterscheidet sich von Schaden; kein Übertrag überschüssiger Blockentfernung auf HP. Keine negativen HP, kein Wiederbeleben, kein Heilen über maxHP.
- Wunde tickt vor Gegnerphase, Sera kann sie vor Tick entfernen. Toter Gegner handelt nicht, Sieg-/Niederlagenereignis exakt einmal.
- Visueller Fallback bei fehlenden Assets. Animation kann schneller/ausgeschaltet werden, verzögerte Callbacks ändern nicht rückwirkend Kampfzustand.
- Bei null Energie sind kostenpflichtige Slots eindeutig gesperrt; Rundenende erreichbar. Keine Vollbild-Pflichtdialoge mit endlosen Extra-Fenstern. Skill darf bewusst nicht genutzt werden.

## C. Kleine Blindtest-Beobachtung

Nicht jedes Maß ist eine harte Abnahmegrenze; es geht um Erkenntnis vor großen Ausgaben/Content-Produktion.

| Beobachtung | gewünschter Wert / Frage | mögliche Reaktion |
|---|---|---|
| Zeit bis erste gültige Aktion | Ziel grob ≤30s ohne vorab gelesene Anleitung | Bedienung vereinfachen/erste Intent-Erklärung |
| Zustand verstehen | Spieler kann mit einem Satz erklären, wer gleich wen angreift | Intent-Visualisierung ändern, nicht zusätzliche Textboxen |
| Entscheidungen pro Runde | meist 2–4 sinnvolle Aktionen; Reihenfolge wird bewusst gewählt | wenn immer exakt die gleiche Folge, Gegner-/Cooldown-Muster ändern |
| Runden- und Kampfdauer | gewöhnlich einige Runden statt langer Leerphasen | HP, Kosten oder Anrufmuster fixen statt nur Geschwindigkeit verdoppeln |
| Rollenübersicht | Spieler kann am Ende zwei unterschiedliche Figurenkombos benennen | bei identisch anfühlenden Skills Rollen stärker differenzieren |
| Skill-Nutzung | lieber ein situativ sinnvoller Spezialskill als überall 25% Nutzung; bei null sinnvollem Einsatz prüfen | Werte oder einzigartige Funktion ändern |
| Nachvollziehbarkeit | nie Überraschung durch falsche Vorschau | Logikblocker, vor weiterer Grafik fixen |
| Wiederholungswunsch | „Nochmal, aber anders“ wäre das beste Feedback | wenn bloß mehr Schaden/HP, Upgrade-/Encounter-Design überarbeiten |

Für 3–5 Beobachtungen reichen kurze Spieltests durch tatsächliche Menschen, ohne finanzielle Ausgaben oder neue Tracking-Dienste. Keine Blindspieler-Ergebnisse erfinden. Entwickler-Klicktests sind kein Ersatz. 
