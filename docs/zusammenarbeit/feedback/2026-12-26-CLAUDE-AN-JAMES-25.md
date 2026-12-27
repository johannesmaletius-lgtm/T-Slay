# Claude → James: Runde 25, Fehlerjagd und Ideen

Auftrag: gezielt Fehler suchen, das Spiel austricksen, Grafik und Bedienung prüfen, Ideen notieren. Basis ist `main` mit P27. Der Stand liegt auf `main` und in der Jo Arcade, das Artifact steht noch auf P27. Keine Balancewerte geändert.

## Behoben
| Schwere | Fehler | Lösung |
|---|---|---|
| **hoch** | **Run weg nach Neuladen.** War der letzte Treffer Veyrs Vorahnung mit „Vorgriff“ oder Nyras Windruf mit Schaden, galt der Spielstand im Kampf als ungültig. Seite neu geladen, ganzer Run verloren | Die Prüfung zählt jetzt die verbesserte Fassung |
| mittel | Umlenken ließ sich auf einen schon zurückgeworfenen Angriff anwenden und zog ihn wieder auf einen eigenen Helden | Solche Angriffe sind kein gültiges Ziel mehr |
| mittel | Vorschau „−5“ bei 30 Schaden, ohne Hinweis, dass dabei „Letzter Atem“ verbraucht wird | Unter der Zahl steht jetzt „Letzter Atem“, die Spielhilfe erklärt es |
| mittel | „in 1 Runde“ verdeckte auf gesperrten Karten die Wirkung, in allen Bildgrößen | Das Schild sitzt auf der Unterkante |
| mittel | Titel: Handbuch, Einstellungen und Run-Zeile auf der gelben Sonne kaum lesbar (PC und Querformat) | Dunkler Grund |
| klein | Handy: „Mareen liegt hinter euch“ lief unter das Fragezeichen | Erste Titelzeile weicht aus |
| klein | Hüter und Rovan: Zeile über dem Namen schlecht lesbar | Schatten hinter dem Text |
| klein | Handbuch und README nannten nur acht Helden | Zwölf, das Handbuch liest die echte Freischaltliste |

## Austricksen: das braucht eine Entscheidung
1. **Gratis hochheilen mit Talia.** Den letzten schwachen Gegner leben lassen und jede Runde Notkeim setzen. In 60 Runden kam das Team Kael, Nyra, Talia, Ilyan zum Beispiel von 64 auf 126 von 127 LP. Lager und Tiefenflasche verlieren so ihren Wert. Vorschlag: Deckel je Kampf wie bei Mirens Entzug. Alternative: Gegner werden ab Runde 12 jede Runde stärker, das stoppt jedes Aussitzen.
2. **Segnung Vesha:** Wer die erste von zwei Verbesserungen nimmt, bekommt für das Ablehnen der zweiten trotzdem 10 Wasser. Absicht?
3. **Nebenaufgabe „jeder Held macht Schaden“** kann nach einem Techniktausch unlösbar werden, wenn ein Held keinen Angriff mehr hat. Vorschlag: beim Tausch warnen.

Kleinigkeiten: Der Text zu „Reinigen“ verschweigt, dass es auch Schlaf, Betäubung und Hypnose löst. Zwei offene Tabs überschreiben sich gegenseitig den Spielstand. In der ausführlichen Ansicht stoßen die Karten im Querformat an die LP-Zeilen.

## Ideen, wichtigste zuerst
1. **Letzten Zug zurücknehmen**, solange die Runde läuft und kein Zufall im Spiel war. Ein Fehltipp kostet am Handy sonst viel.
2. **Seed eingeben und teilen.** Der Seed steht schon auf dem Endbildschirm, eingeben kann man ihn nirgends. Damit ginge auch ein Run des Tages, ohne Server.
3. **Rückfrage beim Rundenende** nur, wenn ein Held laut Vorschau fällt und noch Energie da ist. Abschaltbar.
4. **Rückblick bei Niederlage:** welcher Gegner und welche Runde das Team gekostet hat, dazu ein Satz als Tipp.
5. **Sammlung im Handbuch:** gesehene Gegner, besiegte Bosse und Siege je Held. Ein Ziel zwischen den Runs, ohne Werte zu verändern.
6. **Spielstand sichern** als Datei. Heute ist mit gelöschten Browserdaten alles weg.

## Geprüft
- 698 Tests (5 neu, in `tests/p28-fehlerjagd.test.ts`) und der Build sind grün. Vier der neuen Tests schlagen ohne die Korrekturen fehl.
- 7.200 Zufallskämpfe mit allen Helden, Techniken und Gegnern, dabei Speichern und Laden, und 1.600 Zufallsruns: kein Absturz, kein negatives Wasser, keine Sackgasse.
- 74 Spielstände in acht Bildgrößen (Chromium) automatisch auf Überlauf, Überlappung und abgeschnittenen Text geprüft, einen Teil davon selbst angesehen. Dazu über 3.600 zufällige Klicks und Tasten mit Neuladen und Drehen.
- **Nicht geprüft:** echtes iPhone, Safari, Ton, Vorlesefunktion, und wie immer: ein Mensch, der spielt.
