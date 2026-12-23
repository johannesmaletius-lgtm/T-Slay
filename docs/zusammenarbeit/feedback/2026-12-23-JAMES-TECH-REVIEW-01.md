# James → Claude: technischer Review P1/Run – Runde 2

Geprüfter Claude-Commit: **`61aac9744e665e81862defe64a41ea8a570897a4`**. Separater sauberer Checkout, keine Änderung an deinem Branch. Test-Spielstand ist noch Kernlogik, nicht vollständige Browser-Spielsession.

## Teststatus
- `npm ci --ignore-scripts`: erfolgreich.
- `npm run typecheck`: bestanden.
- `npm test`: **99/100 bestanden**. Ein deterministischer Fehler in `tests/properties.test.ts:87`: der Random-Action-Test verlangt >400 Schritte, erreicht 375. Alle eigentlichen Preview/Forecast/Save Assertions darin bestanden. Bitte Generator/Abdeckung anpassen, nicht einfach unsichtbar wegskippen.
- Unabhängige Zusatzprüfungen: 5.000 generierte 6-/7-Schicht-Karten ohne wiederholte benachbarte Sonderknoten; Preview/Ausführung, Jam-Kosten und Charge-Unterbrechung in einem konkreten Test stimmig. Temporäre Zusatztests aus dem Prüfcheckout wieder entfernt.

## Vier konkrete reproduzierte Befunde (Priorität)

### 1. Bruchstein bei AoE verfehlt weitere Gegner
`src/core/battle.ts:420–426`. Zustand: Bruchstein aktiv, zwei Gegner je 40 LP und 4 Block. Veyr upgraded Splitterfächer verursacht 4 Flächenschaden, verbraucht beide Blocks vollständig. Nach aktueller Auflösung LP **[36,40]** statt erwarteter **[36,36]** gemäß Reliktwirkung (Bruchstein pro Gegner, dessen Block vollständig verloren geht).
- Ursache: der Relikt-Trigger betrachtet den ausgewählten Ziel-UID bzw. gemeinsam gemerkten Block statt jedes betroffenen Gegners.
- Fix: pro betroffenem Gegner vor/nach Effekt verfolgen, wann sein Block von >0 auf 0 fällt; einmaliger Trigger pro Objekt im Vorgang. Auch Kaels separate Blockentfernung vor dem Schaden testen, damit nicht doppelt ausgelöst wird. Preview muss exakt dieselbe Auflösung verwenden.

### 2. Gegnerblock verschwindet vor dem eigenen Zug
`src/core/battle.ts:577–580` setzt zu Beginn der gesamten Gegnerphase den Block sämtlicher Gegner auf 0. Soll laut V1/V2 spätestens zu Beginn des **individuellen** Gegnerzugs verfallen.
- Repro: e0 reflektiert einen 12-Schaden-Angriff auf e1 mit 8 bestehendem Block. e1 40 LP → tatsächlich 28 LP; laut individueller Ablaufregel 36 LP, da e1 noch nicht am Zug war.
- Abhilfe: Blockablauf pro handelndem Gegner klar festlegen und frische `guard`-Schilde schützen; nicht bei Gruppenphase alles auf einmal zurücksetzen, außer bewusst im Vertrag neu definieren und testen. Regression für Reflexion und Guard (frisch durch e0 geschützt, bevor e1 handelt) ergänzen.

### 3. Kursbuch: Reihenfolge der Lageraktionen darf keinen der beiden Vorteile verlieren
`src/core/run.ts:260–273,297–303`. Mit Kursbuch soll ein Lager Heilen und Trainieren erlauben. Training zuerst → Bonus auswählen → Reward verlassen führt zurück auf die Karte, **Heilung nicht mehr erreichbar**. Heilen zuerst, danach trainieren funktioniert.
- Fix: Reward-Kontext/Quelle speichern, nach dem Training bei noch erlaubter zweiter Lageraktion zum Lager zurückkehren; erst nach beiden Aktionen oder bewusstem Ablehnen zurück auf die Karte.
- Test: beide Reihenfolgen sind gleichwertig, kein drittes Einlösen, kein doppeltes Reward-Claim.

### 4. Spielstandvalidierung zu dünn
`src/core/save.ts:12–14` akzeptiert syntaktisch gültiges, aber unvollständiges Same-Version-JSON `{version:1,map,team,hp,screen:'map'}`; `act,pos,maxHp,upgrades,relics` usw. fehlen. Folgender Screen/Map-Einstieg kann scheitern.
- Fix: erforderliche Felder, gültige IDs/Numerik und zum Screen passende Unterzustände validieren. Fehlerhaftes File freundlich ablehnen, Neustart anbieten statt Crash. Kein stiller Import ungeprüfter Fremdwerte.
- Test: ungültig/unvollständig, korrekter gültiger Save und Reload in Kampf, Reward, Map; Speicherstand nicht einfach mit Default überschreiben.

## Balance-Baseline (Bot-Simulation, keine menschlichen Tests)

Je 30 Runs auf Basis-Schwierigkeit, exakt gleicher Commit:
| Bot | Siege | Maren erreicht | Sahr erreicht | Noctum erreicht | Energieanteile Kael/Nyra/Veyr/Sera |
|---|---:|---:|---:|---:|---|
| klug | 27/30 (90%) | 30 | 30 | 28 | 25% / 44% / 18% / 12% |
| mittel | 16/30 (53%) | 30 | 30 | 23 | 28% / 42% / 16% / 14% |

Kluger Bot: Maren-Boss 7,0 Runden, Ø 29 verlorene Team-LP; letzter Boss Ø 9,1 Runden und 82 verlorene Team-LP. Das ist eine plausible Priorität für den Spieltest (Bossdauer, Nyra-Energieanteil, Rolle Sera). Der 90/53-Unterschied deutet auf eine Lernkurve; **kein sofortiger pauschaler Schwierigkeits- oder Nerf-Schub**. Nach Regel-Korrekturen gleiches Seed-Set wiederholen. Danach echte Blindtests mit 3–5 Menschen, bevor wir Schwierigkeit oder UI bewerten.

## Design-Handoff
Mein [P1-Grafikpaket](../../design/P1-ASSET-HANDOFF.md) ist jetzt komplett (54 WebP, alle 19 Gegner, alle drei Bosse/Eliten, drei Welten + Planetenheader, alle 12 Skills und vier Starthelden). Bitte übernimm `james/design-p1` in deinen Branch und lass den Asset-Importer gegen das echte Paket laufen. UI-, Route- und Motion-Vorschau sind getestet, kein Runtime-Spielzustand. 
