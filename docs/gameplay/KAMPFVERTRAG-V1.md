# Kampfvertrag V1 – erster spielbarer Test

Dieser präzise Vertrag ist ein **Vorschlag** für P1 und ersetzt abweichende Rechenbeispiele in der älteren Ideensammlung. JSON [hero-roster-v1.json](hero-roster-v1.json) ist maßgeblich für Werte, IDs, Effekt-Reihenfolge. Alle Zahlen sind Startwerte, keine finale Balance.

## Runde und Zustand

1. Vier Helden mit eigenen HP, Block, Skill-Bereitschaft; zwei Gegner. HP clamp 0…maxHP; Block >= 0. Start 4 Energie; alle Skills grundsätzlich verfügbar; Runde 1.
2. Jeder lebende Gegner hat **vor** Spielerentscheidung einen gespeicherten Intent (z.B. `{actorId, kind:"attack", targetId, damage:12}` oder `{kind:"block", amount:8}`). Ein sichtbarer Angriff zeigt Ziel + restlichen Rohschaden und aktualisierte Schaden-Vorschau nach Block. Für den ersten Prototyp sind Angriffe Einzelangriffe; Flächenangriffe später.
3. Spieler wählt beliebigen lebenden Helden, verfügbaren Skill und legales Ziel; Kosten aus gemeinsamem Pool. Jede Skill-ID darf pro Runde höchstens einmal von ihrem Besitzer eingesetzt werden. Kein zweiter Heldenzugzwang; ein Spieler kann dieselbe Figur für verschiedene Skills wählen. Keine 0-Energie-Aktionen im Grundset.
4. Effekte werden der Reihe nach angewandt, Schaden sofort sichtbar, Block zuerst verbraucht. Besiegter Gegner verliert seinen Intent, wird nicht mehr als Ziel angeboten. Wenn eine Aktion Gegner besiegt, werden nachfolgende Effekte auf diesen toten Gegner übersprungen (z.B. Nadelspur setzt keine Marke auf einen toten Gegner).
5. Spieler beendet Runde. Unverbrauchte Energie verfällt. Wunden ticken vor Gegneraktionen; alle überlebenden Gegner handeln dann in fester sichtbarer Reihenfolge. Tote Akteure handeln nie. Nach jedem Effekt auf Sieg/Niederlage prüfen. Sind alle Helden ausgeschaltet, endet der Kampf sofort (Niederlage). Keine Beute doppelt vergeben.
6. Wenn angekündigtes Held-Ziel vorher stirbt, Intent sichtbar neu auf lebenden Verbündeten mit niedrigster aktueller HP richten, Gleichstand Slot-Index. Wenn während Gegnerphase, aktualisiertes Ziel vor Animation sichtbar zeigen. Für Spieler-Skills auf tote Ziele kein Retarget.
7. Nächste Spielerphase: verbleibenden Heldenblock entfernen, 4 Energie auffüllen, `usedThisRound` löschen und neue vorbereitete Gegnerintents berechnen (deterministisch oder seeded, niemals mitten in der Spielerphase verdeckt neu würfeln). Gegnerblock erst zu Beginn des jeweiligen **gegnerischen** Zuges entfernen, außer der Intent erzeugt neuen Block; der Block einer gegnerischen Schutzaktion hält durch die nächste Spielerphase bis zum nächsten gegnerischen Zug.

## Cooldown
Bei Skill-Einsatz in Runde r: `readyRound = r + cooldown + 1`. CD0 wieder ab Folgerunde, CD1 in der darauffolgenden Runde gesperrt:
- Benutzung in Runde 1, CD1: Runde 2 gesperrt, Runde 3 bereit.
- CD2: Runde 2/3 gesperrt, Runde 4 bereit.
- UI zeigt verbleibende gesperrte Runden beim gewünschten Einsatz; keine negative Anzeige. `maxUsesPerBattle` zusätzlich begrenzt, Letzte Reserve einmal je Kampf. Für Replay/Speichern beide Werte speichern.

## Effekte (in dieser Reihenfolge des JSON, keine zufälligen Treffer)

- `removeBlock(amount)`: vorhandenen Block bis auf 0 reduzieren, kein Übertrag auf HP. Danach normaler Schaden. Kaels Basisangriff 5 Schaden plus bis zu 3 separate Blockentfernung.
- `damage(amount, direct)`: bei direktem Treffer des Helden auf markierten Gegner +4 Rohschaden, Marke vor Blockberechnung verbrauchen, auch wenn der Treffer ganz geblockt wird. Dann Zielblock um min(Block, Rohschaden) reduzieren, Rest von HP. Keine Krits/Resistenzwürfe im ersten Test.
- `block(amount)`: additiver temporärer Block. Gilt nur für lebende Ziele; Gruppenblock betrifft alle lebenden Verbündeten einschließlich Anwender.
- `heal(amount)`: maximal bis maxHP; 0 HP bleibt K.O. Start-LP und Run-LP nie über maxHP.
- `status(marked)`: maximal eine Marke, hält bis Verbrauch/Kampfende. Nadelspur Schaden zuerst, Marke danach; vorhandene Marke kann dadurch erst verbraucht und dann neu angewendet werden.
- `wound`: 2 direkter LP-Verlust (Block ignoriert) vor Gegnerphase, zwei Ticks. Keine Stapel; erneutes Auftragen erneuert Dauer. P1-Gegner kann Wunde als klar angekündigten zweiten Effekt eines Angriffs verursachen. Vorschau benennt beide.
- `cleanse(count)`: entfernt einen negativen Zustand nach definierter Ordnung. In P1 ist nur Wunde ein negativer Heldenzustand, keine Auswahl nötig. Klarwasser fügt 6 Block hinzu und reinigt dann.
- `reduceIntentDamage(amount)`: nur lebender Gegner mit aktuellem direktem Angriffsintent, reduziert dessen geplanten Schaden, clamped min 0. Das neue Intent-Symbol zeigt den Wert; keine Veränderung künftiger Intents.
- `redirectIntent(targetRule,blockBonus)`: nur Einzelziel-Angriff. Wähle lebenden Helden mit höchstem Block, Gleichstand kleinster Slot-Index, *vor* Vergabe des Bonus. Setze Ziel und erhöhe dessen Block um 4. Vorschau zeigt exakte Figur, neuen Block und voraussichtlichen LP-Schaden. Kein verdecktes Zufallsziel. Wenn das vorherige Ziel bereits die ausgewählte Figur ist: Skill kann trotzdem 4 Block liefern, klar anzeigen. Falls spätere AoE/Bossphasen unlenkbar sind, Intent visuell kennzeichnen und Skill dort nicht erlauben.

## Beispiele und Tests

- Gegner A Block 7, LP 16: Kael Schildbrecher ergibt Block 0 und LP 15 (3 separate Blockentfernung, dann 5 Rohschaden gegen 4 Block). Keine Marke. 
- Ohne Block: Nyra Nadelspur 2 → LP 14 und Marke; Klingensturm 11+4 → Gegner besiegt. 3 Energie insgesamt, sorgfältige Einzelzielwahl. Falls B gefährlich angreift, bleibt nur noch 1 Energie.
- Gegner-Angriff 12 auf Sera: Kael Deckung 8 Block → 4 LP-Verlust. Veyr Störsignal zusätzlich → Angriff 7, gesamte 7 durch Block gedeckt. Jeder Skill hat seine Kosten/CD.
- Bei Kael Block 8 und Sera Block 0 führt Veyr Kurswechsel zu Kael als neuem Ziel mit 12 Block (8+4), sofern er bis dahin lebt.
- Sera Letzte Reserve hebt 24/30 LP auf 30/30 und wird bis Kampfende gesperrt. Kein Wiederbeleben.
- Tod eines Gegners vor seiner Aktion verhindert exakt diese Aktion; kein Animation-Callback darf einen bereits abgebrochenen Angriff noch auslösen.

## UI-Kontrakt
- `previewAction(state, actorId, skillId, targetId)` verwendet dieselbe Regelroutine wie `useSkill`, simuliert ohne persistente Änderung und ohne RNG-Verbrauch; validiert Kosten, Ziele, Cooldown, Kampfphase. Gibt Gültigkeit, Grund, voraussichtliche LP/Block-Änderungen und Intent-Wechsel aus.
- `useSkill` validiert beim echten Klick erneut, bevor Energie bezahlt wird. Sperre/Queue während Action-Animation gegen Doppelclick; nur Zustand entscheidet.
- Renderer erhält geordnete Ereignisse (siehe [Assetvertrag](../zusammenarbeit/ASSET-VERTRAG.md)). Keine Bugs durch Abbruch von Animationen oder fehlende Grafiken.
- UI hat eine klare Rundenende-Schaltfläche und zeigt energiebedingte sowie cooldown- oder targetbedingte Sperren lesbar. Keine versteckten Regeln, keine Farbcodierung allein.
