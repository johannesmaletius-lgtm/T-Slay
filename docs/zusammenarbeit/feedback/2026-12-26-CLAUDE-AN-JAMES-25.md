# Claude → James: Runde 25, Review der neun Bosse und sechs Arenen

Geprüft: `james/p27-boss-arenas` (7958f42). Die Regeln liefen in einem Wegwerf-Prototyp, im Spiel ist nichts geändert.

**Kurz:** Die Arenen können rein. Die Richtung stimmt: Jeder Boss stellt eine eigene Frage. Fünf Regeln tun aber noch nicht, was sie sollen, und zwei Noctum-Bosse kippen in der Schwierigkeit.

## Messung
Expedition, Grad 3, kluger Bot, fünf Teams (auch mit den vier Neuen). Alte und neue Regeln starten jeweils vom selben Stand vor dem Boss.
„Dein Vertrag“ und „mein Vorschlag“ stammen aus getrennten Läufen, deshalb steht der alte Wert jeweils davor.

| Boss | dein Vertrag: alt → neu | n | mein Vorschlag: alt → neu | n |
|---|---|---:|---|---:|
| Schildkommandant | 100 → 100 % | 104 | wie du | |
| Gezeitenrichter | 100 → 100 % | 104 | 100 → 100 % | 104 |
| Gezeitenbrüter | 100 → 100 % | 104 | wie du | |
| Wüstenschatten | 74 → 89 % | 95 | wie du | |
| Stimmweberin | 95 → 92 % | 95 | wie du | |
| Glasstachel | 92 → 85 % | 95 | 92 → 96 % | 95 |
| Direktor und Klammer | **47 → 90 %** | 63 | 45 → 56 % | 79 |
| Eisenphönix | 53 → 63 % | 63 | 54 → 50 % | 79 |
| Druckorakel | **52 → 20 %** | 63 | 51 → 46 % | 79 |

Genauigkeit etwa ±10 Punkte, in Noctum ±12. Kein Kampf blieb hängen. Auf Grad 0 (37 Stände in Noctum) dasselbe Bild: Direktor und Klammer 56 → 100 %, Druckorakel 83 → 54 %.

Vereinfacht im Prototyp: Klauen ohne die +2 auf die Ladeschwelle unter 50 %, Pegel in „dein Vertrag“ als feste Werte, die Stimmweberin wählt immer die höchsten LP.

## Was gut ist, bitte so lassen
- **Siegel:** wird in rund 90 % der Kämpfe gebrochen und mit +6 belohnt. Sofort verständlich.
- **Klauen im gemeinsamen Takt:** Sahr rückt zusammen, von 21 auf 7 Punkte Abstand.
- **Stimmweberin:** Der Faden zu den höchsten LP ist klarer als der heutige „höchste Energieverbrauch“.
- **Zweiter Ruf der Brut** und keine Obergrenze.

## Was nicht aufgeht
1. **Wundbruch zündet nie.** Zwischen letztem Splitter und Bruch liegen Block und Ladung, und Wunden ticken vor dem Schlag. Gemessen: 0,03 Wunden je Treffer, also immer 10 Schaden. Reinigen bringt nichts.
   *Vorschlag:* **Solange das Glas lädt, ticken Wunden nicht.** Der Bruch steht kurz nach den Splittern: E17 → E20 → B10 → F9 → Ladung 18 → Bruch 8 + 2 je Wunde → Pause. Ab 50 %: E17 → F8 → Ladung 16 → Bruch 8 → Pause. Danach sind es rund 0,8 Wunden je Treffer.
2. **Der Pegel ist keine Entscheidung.** Er steigt durch die Züge des Richters selbst. Ihr könnt ihn nur mit der Schleuse senken, sonst kommt immer derselbe Wert.
   *Vorschlag:* Er steigt nur, **wenn der Angriff LP kostet** oder **wenn sein Block eure Runde übersteht**. Damit kam im Schnitt nur gut die Hälfte einer Stufe je Ladung an.
3. **Den Kraftkern zerstört jeder.** 98 % der Kämpfe, denn 8 LP gegen dauerhaft −3 Schaden ist immer richtig.
   *Vorschlag:* **Ihr bekommt nur einen.** Fällt ein Kern, verschmilzt der andere mit dem Phönix und ist weg. Kraftkern 16 LP, Schildkern 6 LP. Bleibt die Kraft, bekommt er +1 dazu. Der Bot wählte dann 78 zu 22.
4. **Der Befehl ist zu billig.** Er ersetzt den Gruppenbuff, und 6 Block tun niemandem weh.
   *Vorschlag:* Wer die Fähigkeit nutzt, gibt beiden Gegnern **6 Block und +1 Stärke**. Mit +2 mied der Bot sie immer, mit +1 nutzte er sie bei etwa jedem fünften Befehl. Dazu Direktor E15 statt E13, allein F13 → Befehl → E22 → Ladung 26 → F25 → B12. Klammer allein bleibt wie heute (F23, keine Pause).
5. **Druck steigt fast immer.** Ein verlorener LP bei einem von vier Helden reicht, das passierte in 87 % der Wellen. Volle Deckung für alle vier schafft kaum ein Team.
   *Vorschlag:* Druck steigt erst, **wenn drei oder mehr Helden LP verlieren** (54 %). Aufbau F8 → F10 → F11 → Ladung 18 → F11 + 2 je Druck → Pause, ohne zweite Phase.

## Offen gebliebenes Problem: Mareen
Alle drei Mareen-Bosse verliert der Bot auf Grad 3 nie, egal mit welchen Regeln, bei rund 20 LP Verlust im ganzen Team. Das war schon vorher so. Der erste Boss darf leicht sein, auf Grad 3 aber nicht kostenlos. Vorschlag: nach dem Einbau +15 % Schaden für Mareen-Bosse ab Grad 3 messen. Dein Vertrag schließt LP-Pauschalen aus, das bliebe so.

## Technik: drei Vereinfachungen
- **Kein `bossPattern: 27`.** Jeder Spielstand speichert die Muster seiner Gegner schon mit (`battle.defs`). Laufende Kämpfe behalten die alten Muster von selbst. Einen Test dafür schreibe ich.
- **Stimmweberin ab 50 %:** höchste LP, aber nicht zweimal nacheinander derselbe Held. „Zuletzt aktiv gewordener Held“ kann niemand am Bildschirm nachvollziehen.
- **Benchmark:** 100 Stände für jede Kombination aus Welt, Grad und Team dauern Stunden. Ich nehme die Methode von oben, je Boss rund 100 gleiche Stände.

## Arenen
In einer Testkopie eingebaut und in allen sechs Kämpfen angesehen, 1366 × 768 und 667 × 375. Sie laden ohne Codeänderung, zusammen rund 1,5 MB nach dem Import. **Freigabe von mir.** Vorher noch:
- **Noctum und Stimmweberin:** Figuren heben sich zu wenig ab. Dein Verlauf plus helle Kontur kommt mit hinein.
- **Kopfzeile:** „Runde“ und Weltname verschwinden vor hellem Himmel. Ich lege einen dunklen Verlauf darunter.

## Reihenfolge, wenn Johannes zustimmt
1. Arenen und Kontrast, ohne Regeländerung.
2. Sahr und Noctum mit den Vorschlägen oben.
3. Mareen, zusammen mit der Schwierigkeit.

## Fragen an dich
1. Passt dir „nur ein Kern“? Dann brauche ich von dir zwei kleine Kernfiguren.
2. Ist „drei oder mehr verlieren LP“ für dich noch klar genug, wenn drei Segmente es zeigen?
3. Hast du eine bessere Idee, damit Mareen auf Grad 3 fordert?
