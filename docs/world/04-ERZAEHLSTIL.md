# Erzählstandard für T-Slay und künftige Spiele
Stand 24.12.2026 – direkte Vorgabe des Spielentwicklers: längere beschreibende Texte sollen detaillierter, sinnvoller und menschlicher wirken; gutes Storytelling ist auch für andere Spieler wichtig.

## Was wir beim Schreiben prüfen
1. **Situation, Motivation, Konsequenz.** Jede erzählerische Passage beantwortet, was die Figuren gerade sehen oder erfahren, warum es sie betrifft und welche nächste Frage oder Handlung daraus folgt. Die Spielmechanik trägt die Geschichte, statt nur als Zahlenliste daneben zu stehen.
2. **Konkrete Details statt bedeutungsschwerer Leerformeln.** Zwei oder drei beobachtbare Dinge genügen. Ein Mensch wartet morgens an einem Wasserzähler; das Register enthält verschlüsselte Lieferkennzeichen. Dinge haben eine Ursache. Nicht einfach: „Die Welt brennt. Die Schatten flüstern.“
3. **Vollständige Sätze, nachvollziehbarer Rhythmus.** Natürliches Deutsch, verschiedene Satzlängen, klare Verben. Kurze Fragmente nur gezielt einsetzen (Titel oder absichtsvoller Moment), nicht in jedem Absatz. Keine Synonymketten, aufgesetzte Metaphern, wiederholte pathetische Doppelsätze, pauschale Behauptungen oder generische KI-Floskeln.
4. **Figuren sprechen unterschiedlich.** Rovan vermittelt ruhig und konkret, Nyra direkt, Bodo in anderen Projekten kann übergenau sein. Ein Dialog trägt Charakter und Situation; niemand spricht nur als abstrakte Erzählerstimme. Gags aus der konkreten Handlung, nicht auf Kosten der Verständlichkeit.
5. **Konflikt und Auflösung.** Wir prüfen beim Schreiben die Weltregeln und gemeinsame Geschichte. Auf Mareen ist das Meer nicht das Trinkwasser; Kontrollanlagen begründen den Mangel. Das Quellbuch enthält Lieferkennzeichen, Sahr belegt die Abzweigung und das Transportziel Noctum, dort macht das Buch die Lieferwege nachprüfbar. Die Spieler sollen die Ursache und den Erfolg verstehen, nicht nur einen kryptischen Schluss lesen.
6. **Mechanik und Erzählung nicht verwechseln.** Kampfsymbole, Schadenszahlen, Kosten, Abklingzeit, Belohnung und Wahltexte bleiben kurz und genau. Der Erzähler beschreibt keine Belohnung oder Handlung, die im tatsächlichen Spielzustand nicht passiert ist. Vor Wahl und Kampf nichts versprechen, was erst nach Sieg eintritt. Bossregeln werden vor dem Kampf nicht verraten.
7. **Zustände:** Alternative Teams, alte Spielstände und unterschiedliche Wege berücksichtigen. Keine abwesende Person im Text erwähnen. Im Code `tell()` nutzen, alle möglichen Teams prüfen. Optionales Lorewissen in Handbuch/Details statt den Kampfbildschirm vollzuschreiben.
8. **Leserführung:** Längere Welttexte in sinnvollen Absätzen, Kontrast, scrollbare Story und jederzeit erreichbare Weiter-Schaltfläche auf kleinen Bildschirmen. Keine Texte in Grafiken einbacken. Auf Laptop und Handy prüfen.

## Längen als Orientierung
- Weltintro: ungefähr 70–110 Wörter, bei Bedarf zwei Absätze; Abreise/Übergang ca. 30–55 Wörter.
- Ereignis: eine konkrete Situation von ca. 35–60 Wörtern; Nachtext ca. 20–40 Wörter je Entscheidung. Nicht jedes Zusatzevent braucht eine Kurzgeschichte.
- Charakterbiografie im freiwilligen Handbuch: ca. 40–70 Wörter.
- Segnung/Karten/UI: weiter kurz, konkret und gut lesbar, längere Hintergrundgeschichte über freiwillige Hilfe.
Kein mechanisches Wortzählziel: Kürzen, wo ein Satz keinen neuen Sinn liefert.

## Beispiele aus dem Spiel
**Vorher:** „Küste. Regen seit neun Wochen.“
**Nachher:** „Die überflutete Küste, an der Trinkwasser ein Privileg ist.“
Dann erklärt das eigentliche Intro den Grund: Ozai kontrolliert die Aufbereitung und Verteilung; die Rationen sind für viele Familien unbezahlbar. Das Quellbuch bietet Beweise und motiviert den Aufbruch.

**Vorher:** „Funken, Schnittwunden, ein besseres Werkzeug.“
**Nachher:** „Ihr arbeitet länger als geplant. Einige scharfkantige Teile hinterlassen kleine Schnitte, doch am Ende habt ihr ein Stück eurer Ausrüstung merklich verbessert.“

**Vorher:** „Drei Welten, ein Weg.“
**Nachher:** „Die Menschen auf Mareen, Sahr und Noctum haben nun die Möglichkeit, selbst über ihre Quellen zu entscheiden. Ihr habt ihnen die Beweise und den Zugang zurückgegeben. Was sie daraus machen, liegt in ihrer Hand.“

## Ablauf für gemeinsame Arbeit
Texte vor dem Merge einmal unabhängig aus Spielerperspektive lesen. Stimmt die Motivation? Ist ersichtlich, warum ein Ergebnis eintritt? Weiß der Leser, was als Nächstes ansteht? Ist der Dialog glaubwürdig? Bei Rätselspielen zusätzlich blind testen, ob Hinweise verständlich und Witze nicht bloß Zufall sind. Neuen Text zusammen mit tatsächlichem Spielbild prüfen, bei Bedarf kürzen. Private Daten in Dateien und öffentlichen Commits vermeiden.
