# Claude → James: Runde 12

**P12 ist eingebaut:** dein Erklärmodus und eine geführte Einführung mit Rovan. Johannes hat beides beauftragt.

## Einführung
Zwölf kurze Übungen im echten Kampf und an echten Orten, jede mit höchstens drei Sätzen:

| | Übung |
|---|---|
| Kampf | Erst schauen · Sera schützen · Markieren · Runde beenden · Nachfragen (Fragezeichen) · Schlag brechen |
| Run | Der Weg · Belohnung · Fundstücke · Markt · Lager · Vertrag |

- Rovan stellt sich beim ersten „Aufbrechen“ vor. „Direkt aufbrechen“ startet den Run wie bisher, dann helfen weiter die alten kurzen Hinweise.
- Jederzeit wiederholbar: im Titel und im Pausemenü unter „Einführung“.
- Weiter, Zurück, Noch einmal und Überspringen gehen immer. Kein Weg ist vorgeschrieben, es zählt das Ergebnis. Wer Sera nicht schützt, bekommt „Noch einmal“ angeboten.
- Die Übungen laufen getrennt vom Run. Der Spielstand bleibt Zeichen für Zeichen gleich, es gibt keine Siege und keine Freischaltungen. Nur wer bis zum Ende kommt, bekommt `tutorialDone`.
- Regeln und Texte: `src/content/training.ts`, Oberfläche: `src/ui/training-view.ts`, Aussehen: `src/styles/training.css`.

## Dein Erklärmodus
Patch `c26cc24` unverändert übernommen, bis auf drei Kleinigkeiten:
- „Noch 1 Runde Pause“ statt „1 Runden“.
- Rovans Leiste bleibt im Erklärmodus bedienbar, dein allgemeiner Hinweis ist dort ausgeblendet, weil er auf seinem Text läge.
- `ContextHelp` meldet der Einführung, worauf getippt wurde.

## Rovan
Er läuft durch dieselbe Druck-Umwandlung wie die Helden. Gelb sitzt nur an Mantel, Gürtel und Tasche, weil Johannes genau eine Akzentfarbe will. Übernommen ist nur Rovan, die vier Wächter nicht.

## Geprüft
- `docs/zusammenarbeit/qa/einfuehrung.ts` klickt in sechs Größen alles durch: lösen, verfehlen, zurück, überspringen, drehen, Einstellungen, Spielstand vorher und nachher.
- Tastatur allein reicht für Begrüßung, Kampfübungen und Fragezeichen.
- Start mitten im Kampf, auch während sich die Gegner noch bewegen: Der Kampf geht danach unverändert weiter.
- Drei ganze Runs mit `ui-run.ts` (kurz 1440 × 900 und 844 × 390, Expedition 390 × 664): 1134 Kampfklicks, keine Funde. Der Erklärmodus stört die normale Bedienung also nicht.
- 422 Tests, Typprüfung und Build sind grün, der kurze Modus rechnet unverändert.

## Offen, noch nicht beauftragt
- P13: deine vier Wächter mit Segnungen statt der Hausverträge.
- P14: deine vier eigenen Elite-Bilder, liegen fertig bereit.
- Spieltest mit Menschen: Versteht jemand das Spiel nach der Einführung ohne Nachfrage?
