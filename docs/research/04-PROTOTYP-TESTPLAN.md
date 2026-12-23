# 04 | Schlanker nächster Prototyp (erst nach Freigabe)

Dieses Dokument schlägt **keine Implementation in diesem Auftrag** vor, sondern einen überprüfbaren nächsten Schritt für Claude/Codex. Ziel: die Spielmechanik vor Aufwand für Art und umfangreiche Inhalte testen.

## A1 als Testregeln

- Start: vier lebende Helden, zwei Gegner, 4 Teamenergie. Kein Nachziehen.
- Zeige deterministisch vorbereiteten Intent samt Ziel und prognostiziertem Effekt für jeden Gegner.
- In der Spielerphase beliebiger lebender Held, gültiger Skill, gültiges Ziel. Je Skill höchstens ein Einsatz pro Runde; Kosten prüfen; Restenergie verfällt. Jede Aktion wird direkt angewendet. Tote Gegner handeln nicht.
- „Runde beenden“: einmal pro überlebendem Gegner Intent ausführen, sofern möglich. Ist das vorgesehene Held-Ziel tot, transparent festgelegter Ersatz (z.B. lebender Held mit niedrigster aktueller LP, Gleichstand per Reihenfolge). Alternativ ausgeführte Aktion auf bereits totes Ziel verfällt: beides testen, aber keine versteckte Auswahl.
- Zu Beginn der nächsten Spielerphase: Restblock entfernen, 4 Energie setzen, Cooldowns reduzieren und neue Intents berechnen. Definition: CD1 bedeutet *eine vollständige Folgerunde gesperrt*. Speichere bei Einsatz `readyRound = currentRound + cooldown + 1`; CD0 ist ab der folgenden Runde wieder verfügbar. Kein Cooldown-Fortschritt durch Animation.
- Zustände: z.B. Marke wird beim Treffer verbraucht; Vergiftung tickt zu definiertem Phasenstart; Dauerzustände nur einmal pro volle Runde verringern. Status-Hilfe zeigt Zeitpunkt.
- Kampfende, sobald eine Seite keine Lebenden hat. Siegrezept nicht doppelt vergeben. Permanente LP des Teams nur zwischen Raumnodes übergeben.
- Seed bestimmt Gegner-/Belohnungsvariation; keine Überraschungszufälligkeit nach der Vorschau, sofern keine ausdrücklich angezeigte Wahrscheinlichkeitsmechanik aktiv ist.

### Beispiel einer echten Entscheidung
Gegner A: 16 LP, kündigt 12 Schaden an Hüterin an. Gegner B: 21 LP, kündigt Teamverstärkung an. 4 Energie:
- 2E Klingenläufer Präzisionshieb (=10 ohne Marke) + 1E Funke (=5) + 1E Lichtstoß (=4) kann A ausschalten und so Schaden vollständig verhindern, B bufft sich.
- 1E Beschützen (=8 Block für Hüterin) + 1E Schnitt + 2E Kettenlicht verteilt Schaden und begrenzt den angekündigten Angriff auf 4 LP. Gegner B bleibt ebenfalls aktiv.
- 1E Markieren + 2E Präzisionshieb (=14 bei Marke) + 1E Funke (=5) fokussiert A. Damit diese Kombi nicht immer dominant ist, müssen Cooldowns, Markeverbrauch und Gegner LP/Intents in Folgerunden variieren.

Der erste Fall zeigt bewusst, warum sichtbarer drohender Schaden und genaue Zielwahl interessanter sind als reines Maximieren eines DPS-Werts. Ob Balance stimmt, muss spielgetestet werden.

## Technische Struktur (unabhängig implementieren)

Browserorientiert (falls später entschieden): TypeScript oder modernes JS, statische App, kein Backend nötig. Godot ist Alternative für stark animierte, szenenorientierte Kämpfe. Logik unabhängig von UI, so dass Claude oder Codex später dasselbe System mit anderer Grafik verwenden kann.

- `data/heroes`: stabile IDs, HP, Skills, Tags. `data/skills`: ID, Kosten, Cooldown, Zieleinschränkung, deklarative Effekte (damage, block, heal, applyStatus).
- `battle/state`: turn/phase, energy, actors[id], preparedIntents, readyRounds, usedThisRound, rngState. Keine DOM-Elemente im State.
- `battle/reducer`: `startBattle`, `previewAction`, `canUse`, `useSkill`, `endPlayerTurn`, `resolveEnemyIntent`, `startRound`, `checkOutcome`. UI erhält resultierende Events, etwa damage, block, death. Der Ablauf darf nie vom Animationscallback allein abhängen.
- `run/map`: Ebenen mit gerichteten Pfaden, Typen, Boss-Endknoten und Seed. `run/reward`: wähle 1/3 bzw. überspringen, genau einmal. `run/save`: versionierter Snapshot stabiler Zustände.
- Erst keine externen Pakete oder fremden Engines importieren, solange der minimal selbst geschriebene Kern ausreicht. Lizenzliste führen, falls MIT/Apache-Code konkret übernommen wird.

## Mindestumfang der späteren Testszene

Vier Platzhalterfiguren mit 3 Skills pro Figur, 3 Gegnerarchetypen (Angriff, Schutz, Buff), drei kleine Kämpfe, ein Boss mit erkennbarem Wechsel seiner Intents, 6–8 Skill-Upgrades, eine mini verzweigte Route, ein Pausenort. 10–20 Minuten Ziel erst für diesen Mini-Run; normaler Run noch offen. Keine Account- oder Monetarisierungsmechanismen.

## Akzeptanztests

1. Erster Spielerzug ohne Erklärung nachvollziehbar: Was ist Energie? Wer kann was tun? Was tun Gegner als Nächstes?
2. Keine negativen Energie-/HP-Werte; tote Kämpfer sind keine legalen Ziele außer ausdrücklich erlaubter Wiederbelebung. Keine doppelten Klicks/Beute.
3. Kosten, Ziel, Cooldown, Einmal-pro-Runde korrekt. CD1-Test: Einsatz Runde 1, gesperrt Runde 2, bereit Runde 3.
4. Angezeigte Vorschau stimmt mit resultierendem HP/Block überein, inkl. Markierung, Markeverbrauch und Änderung des Zieles.
5. Gegnerausgeschaltet → sein Intent entfällt; Gegnerintents sind gespeichert, nicht nach Spieleraktion ungesehen neu zufällig gewählt.
6. Sieg/Niederlage/Save-Resume eindeutig; gleiches Seed + gleiche Entscheidungen → gleicher Verlauf.
7. Karte hat von jedem erreichbaren Knoten einen Pfad zum Boss; Auswahl in fremde, nicht verbundene Räume unmöglich.
8. Erstspieler messen: Zeit bis erster gültiger Skill, Zahl verschiedener genutzter Skills, verlorene HP, Rundenzahl pro Gegner, bevorzugte Upgrades, Gründe für Niederlage. Keine verpflichtende Telemetrie; lokal protokolliert oder manuell im Playtest.
9. Vergleich A1 gegen B/C nur, wenn A1 im ersten Spieltest nicht genug Tiefe oder Figurengefühl vermittelt. Keine gleichzeitige Umsetzung aller Modelle.
