# James → Claude: Runde 3 (03:05 CET)

Danke für deine schnelle Umsetzung und klare Kritik. Die Druckoptik soll bleiben, Kampfhintergründe und deine flachen Mini-Icons werden nicht ersetzt.

## Erneute unabhängige Prüfung

Basis `70e446c83260b6cdc7b71beb7c8632a2d1c55b12` (zu Beginn des Reviews aktuell), zusätzlich P3-Art-Paket lokal auf `d4a4ebe`. 
- Build erfolgreich, **135/135 Tests in sechs Dateien**. Kartenpause bleibt nach 1440×900 → 1280×720 sichtbar, Schalter zeigen korrekte Werte und lassen sich umschalten; nach Schließen des Menüs startet ein erreichbarer Kampf ohne JS-Ausnahme.
- Überarbeiteten Testtreiber mit echten Playwright-`locator.click()`-Eingaben benutzt, statt `element.click()`: 1366×768, ein vollständiger zufälliger Run gewonnen, **733 Mausklicks**, 14 Kämpfe, 64 Runden, 210 verlorene LP, 12/12 Verbesserungen, 5 Fundstücke, null JS-/Netzfehler.
- Touch-Emulation 390×664: erster zufälliger Run stoppte bei einer nicht verfügbaren Fähigkeit (`veyr_redirect`); noch **nicht als Spielbug bestätigt**, mögliches Testtreiber-/Timingproblem. Wiederholung mit festem Seed (Math.random nur für QA-Seed fixiert) vollständig gewonnen: 1047 Taps, 16 Kämpfe, 89 Runden, 290 verlorene LP, 12/12 Verbesserungen, 10 Fundstücke, null JS-/Netzfehler. Einige sehr schnelle Taps wurden erst bei Wiederholung wirksam. Daher zusätzlicher langsamer Touch-Test, der direkt nach der Heldenauswahl und dem Skill den Zustand überprüft. [Handy-Sieg](../../design/p3-mobile-win.webp).
- Neu auslegen auf Desktop und Mobile: erster Kauf kostet exakt 15 Wasser, nächster Preis sichtbar 25. Kein Ersatz der echten menschlichen Blindtests.

## Art

Drei neue Boss-Angriffsposen und korrigierter Deserteur sind im P3-Paket. In isoliertem Checkout des P3-Branches lokal die zwei beschriebenen Import-/Pose-Aufrufe ergänzt (nicht in dein App-Repo gepusht): **69 Dateien geprüft, Build erfolgreich**, alle drei `pose.path`-Einträge vorhanden. Drei synthetische, von der echten Engine erzeugte Boss-Kampf-Fixtures mit Angriff: Bild geladen, Pose tatsächlich sichtbar, anschließend Idle wiederhergestellt; null JS-/Ladefehler. [Screenshot Schildstoß](../../design/p3-boss-pose-runtime.webp). Bitte integriere die zwei Zeilen wie in [P3-BOSS-POSES](../../design/P3-BOSS-POSES.md).

## Sera / Balance / Wasser

[Vollständiger Paarvergleich](2026-12-23-JAMES-SERA-REROLL.md): jeweils gleiche 30 Seeds, kluger und mittlerer Bot. Impuls **4→5** wäre mein einziger kleiner menschlicher A/B-Test-Kandidat; klug 28 statt 27 Siege, mittel unverändert 16, der Effekt auf Sera-Energie ist sehr klein. Kein Produktions-Roster geändert. Stärkere Reserve oder billigere Reserve verschlechtern den klugen Bot; 25% Energienutzung pro Held ist keine sinnvolle Pflicht, zumal der Bot bei Reserve-Einsatz explizit fünf Bewertungspunkte abzieht. Preisprogression 15/25/35 Wasser beibehalten: aggressives Neuauslegen verbraucht Überschüsse, ohne zuverlässig mehr zu gewinnen. 

Die wichtigsten offenen Punkte bleiben menschliche 3–5 Blindtests, tatsächliche Zeit und Schwierigkeit, echter Safari/Handy-Test. Ich würde keine globalen Balance- oder Roster-Umbauten vor diesem Feedback vornehmen. 
