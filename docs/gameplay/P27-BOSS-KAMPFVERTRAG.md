# P27 · Boss-Kampfvertrag für Claude

Entwurf auf 16130ee, nur für Entwicklung und QA. Alle Zahlen sind Startwerte vor Gradmodifikatoren. Kein Spielerhandbuch. Die drei Begegnungen pro Welt, Seedwahl, bestehende LP, Belohnungen und Helden bleiben erhalten. Ziel ist eine andere Entscheidung pro Boss.

## Ausführung

1. Neue Begegnungen erhalten in jeder beteiligten EnemyDef den optionalen Marker bossPattern: 27. Ausschließlich die geladenen s.defs[uid] entscheiden. Fehlt er, bisherigen Resolver inklusive alter Balance vollständig beibehalten. Beim Laden keine neuen Katalogwerte über gespeicherte Definitionen legen. Keine Neuwahl bei Fortsetzen.
2. Vorhandene Moves, Block, Wunden, Hypnose, Schwüre, caller, rebirth und scriptAlone nutzen. Nur lokale Daten je Begegnung ergänzen. Mit Zustand speichern und validieren, einschließlich Ziel-UID, Cursor, Einmalflags, Zähler, eingefrorenem Folgeschlag und letzter Auslöserrunde. Neue Einheiten im Katalog registrieren, aus Begegnungspools herauslassen.
3. Jede Pfeilstufe ist ein angekündigter Gegnerzug, danach Zyklus von vorn. E = Einzelziel, F = alle lebenden Helden, B = eigener Block. Pause = rest, kein versteckter Treffer oder Buff. Ladung N → Schlag gibt eine volle Spielerphase für N tatsächlichen LP-Verlust am Ladenden oder reguläre Unterbrechung. Erfolg ersetzt den Schlag durch Pause, Cursor hinter den Schlag setzen. Fehlversuch bindet den angekündigten Schlag. Keine doppelte Pause bei bereits folgendem rest.
4. Nach jeder atomaren Aktion Tod und Wiederkehr auflösen, abhängige Einheiten bereinigen, Sieg prüfen, aktive Ziele und Werte aktualisieren. Schwellen inklusive Gleichheit einmal vormerken. Beim nächsten Planen zuerst gebundenen Schlag bzw. Abbruchpause abarbeiten, dann Phasenwechsel mit Cursor 0. Tod der Quelle löscht ihre Bindung sofort. Keine neue Offensive ohne ganze Reaktionsrunde. Einmalereignisse haben Vorrang vor gewöhnlichem Zyklus, nie zwei Aktionen je Boss im selben Zug.
5. Vorschau, KI, Zurücknehmen und Ausführung verwenden denselben Resolver mit identischem RNG-Zustand auf Kopien. Kein UI-Schadensrechner. Bestehende P25/26-Regeln für Kontrolle, Energie, Schutz, Unterbrechung, Zielwechsel und Grad genau einmal anwenden. Neue Boni vor normalen Schadensmodifikatoren einsetzen. Nur aktuelle Absichten aktualisieren. Kein Phasenplan, zweiter LP-Balken, zukünftiger Helfer oder Lösungsweg vorab, auch nicht in Karte, Handbuch, Tooltip oder zugänglichem Namen.

## Mareen

### Schildkommandant · Durchbrechen oder abfangen

E19 → Siegel 14 → F11 → E15 mit bisheriger Kontrolle → bisheriger Transfer 8. Bei ≤50 % Ladung 18 → F20 → Siegel 16 → E20 mit Wunde → E24 auf niedrigste LP. Wachposten bei 70/35 % nach bestehender Rufregel erhalten, nie zwischen Ladung und Schlag.
Beim Planen des Siegels Block auf mindestens 14 bzw. 16 setzen, Restblock einbeziehen und tatsächlichen Wert zeigen. Intent „Konter 18“ bzw. „Konter 22“ mit festem Ziel. Fällt Block durch Treffer oder Entfernen auf null, Konter sofort in Pause ändern. Der nächste direkte Heldentreffer auf den Boss erhält einmal +6, auch als Folgetreffer einer Serie, nie der brechende Treffer selbst. Verfällt nach der folgenden Spielerphase. Bei Misserfolg normal blockbarer Konter, kein Bonus. Kein erneutes Auffüllen durch Neuberechnung.

### Gezeitenrichter · Druckkammer

Pegel 0 bis 3. E20 → B12 → Ladung 20 → F12 → E13 mit Schlaf. Vor jeder ausgeführten normalen Aktion E/B +1 Pegel, bei Ladung festschreiben. Welle erhält +2 je Stufe, danach Pegel 0. Schleuse während Ladung einmal für 1 Energie öffnet wie bisher mit −3 Schaden je Ziel und senkt den gespeicherten Pegel um 1 (Minimum 0). Beispiel bei 2 Stufen 16 → 11. Abbruch leert die Kammer und gibt die echte Pause. Bei ≤50 % sofort in den Doppelhub wechseln, Ladung 22 → F14 → E24 auf niedrigste LP → Ladung 18 → F12 → B10. In dieser Phase füllt E/B um 2. Keine rückwirkende Verstärkung. Block bleibt auch ohne Schleuse wirksam.

### Gezeitenbrüter · Schwarm oder Muttertier

Zwei echte brutling mit je 1 LP ungeachtet Grad. Gerade Runden mit lebender Brut ersetzen wie bisher den Elternzug durch Verdopplung aller dann noch lebenden Kinder, ohne den Cursor zu bewegen. 2 → 4 → 8 → 16 und unbegrenzt weiter. Keine Neugeborenenaktion im Geburtszug. Nach jeder Tötung Anzahl neu zeigen, bei null fällt die angekündigte Teilung aus. E18 → B10 → F9 → E22 → Pause.
Bei erstem Übertritt auf ≤50 % nach kompletter Aktion einmal prüfen. Ist die Brut leer, genau einen angekündigten Ruf von zwei Kindern beim nächsten Planen einfügen. Flag auch bei vorhandener Brut verbrauchen. Danach F10 → E20 → Pause mit derselben Teilungsregel. Elternteil immer einzeln anwählbar. Tod entfernt sämtliche Kinder vor Siegprüfung ohne Beute oder Kill-Ketten. Flächenschaden trifft jede Einheit. Für große Zahlen nur die Darstellung gruppieren, keine mechanische Obergrenze oder Begrenzung auf Bildschirmplätze. Fokusfeuer bleibt die Alternative zum Räumen.

## Sahr

### Wüstenschatten · Flankenwechsel

Gemeinsamer Takt für beide Klauen, stabile UIDs und Trefferflächen. Linke/rechte Aktion je Zeile, danach wieder oben.

| Takt | Links | Rechts |
|---|---|---|
| 1 | F10 | B8 |
| 2 | B10 | E19 |
| 3 | Ladung 16 | Pause |
| 4 | F15 | B8 |
| 5 | Pause | Ladung 18 |
| 6 | B8 | E30 |

Unter 50 % je Klaue beim nächsten eigenen Ladebeginn Schwelle +2, Kerbe an betroffener Flanke. Abbruch verbraucht ihren Schlagplatz. Erste tote Klaue löscht deren Ladung. Überlebende beendet eine bereits gebundene Ladung, dann einmal Pause. Links allein F10 → E18 → Ladung 16 → F16 → Pause. Rechts allein E20 → Ladung 16 → E30 → Pause. Kein Neustart durch weitere LP-Schwellen. Flächenblock oder gezieltes Brechen, Reihenfolge bestimmt die verbleibende Gefahr.

### Stimmweberin · Stimme wechseln

E21 auf höchste LP → Hypnose 12 → B8 → F12 → E26 → Pause. Sichtbarer Faden zum lebenden zulässigen Helden mit höchsten LP, Gleichstand nach Teamplatz. Während der Warnung zählt nur tatsächlicher LP-Verlust der Weberin, Anzeige etwa „7/12“. Bei Erreichen oder Unterbrechung Pause. Sonst bestehende Hypnose für genau eine Spielerphase inklusive bestehender Befreiung und optionaler Reinigung. Kein Zusammenfallen mit weiterer Kontrolle, nie letzter Held. Bei ungültigem Ziel nach Ankündigung ausfallen lassen.
Ab ≤50 % Hypnose 14 → F10 → E22 → Pause. Jetzt zuletzt aktiv gewordenen zulässigen Helden wählen, letzten Hypnoseempfänger ausschließen, sonst niedrigste LP. Falls schon bei Planung niemand zulässig ist, E20 offen ankündigen. Kein stiller Ersatzschlag. Block gegen Folgeschaden, frühes Angreifen und Reinigen sind getrennte Wege.

### Glasstachel · Splitter und Bruch

E17 auf niedrigste LP → E20 mit bisherigem Verwundetenbonus → F10, alle drei mit bestehendem splinter → B10 → Ladung 18 → Wundbruch → Pause. Bei ≤50 % E17 mit Splittern → F9 mit Splittern → Ladung 16 → Wundbruch → Pause. Wundbruch ist F10 plus **pro Ziel** 2 × min(3, verbleibende Wundticks dieses Helden). Bei 0/1/2/3/4 also 10/12/14/16/16. Normale Ticks in bestehender Reihenfolge berücksichtigen, Vorschau nach Reinigung sofort korrigieren. Erst den Schlag berechnen, dann alle verbrauchten Wunden löschen, auch bei Vollblock. Bei Abbruch keine Detonation und normale Wunddauer. Ein Restzug vor neuer Splitterfolge. Kein zweiter Stapeltyp.

## Noctum

### Direktor und Klammer · Befehl verweigern

Gemeinsame vier Takte. Klammer behält Schutz 16 → E19 → Schutz 14 → F11. Direktor E13 mit Speicher → Befehl → Ladung 24 → E32 mit Entladung. Befehl ersetzt den Gruppenbuff. Häufigste erfolgreich genutzte aktive Skill-ID dieses Kampfs unter jetzt nutzbaren Fähigkeiten wählen, Gleichstand zuletzt benutzt, dann ID. Keine Gegenstände, Passiva oder Vorschau mitzählen. Ohne Kandidat Pause. Für diese Spielerphase „Bei [Fähigkeit] +6 Block für beide“ am Skill und Intent zeigen. Erste echte Nutzung gewährt den lebenden Gegnern einmal nach der Aktion 6 Block. Alternative Aktion vermeidet ihn, kein Verbot.
Beim ersten Tod Befehl beenden und bisherigen Schwur einmal (+8 LP bis Maximum, +2 Stärke) sichtbar auflösen. Gebundene Schläge der Überlebenden respektieren, dann einmal Pause. Direktor allein Befehl → E22 mit Wunde → Ladung 26 → F21 → B12. Klammer allein E24 → Ladung 22 → F19 → Pause. Gleichzeitiger Tod beendet sofort, keine Wiederbelebung durch Schwur.

### Eisenphönix · Zweiter Brand

Erste Form wie bisher E18 speichern → B12 → F12 → E24 entladen → Pause. Bei erstem tödlichem Treffer vorhandene Wiederkehr exakt einmal mit 110 LP. Vor Siegprüfung Flag setzen, alte Ladung und Speicher löschen, neue Form mit aufgerissener weißer Kontur. Zwei stationäre, direkt angreifbare Kerne mit je 8 LP und echten Katalog-IDs glutkern_kraft und glutkern_schild an caller hängen. Keine eigenen Attacken, keine Wiederkehr oder Beute. Neue Ziele erst ab nächster Aktion in Zielmenge aufnehmen.
Einmal Ankunftspause, danach F14 → E28 → B13 → Ladung 20 → F21 → Pause. Kraftkern liefert die bisherigen +3 Stärke ausschließlich solange er lebt, keine doppelte permanente Erhöhung. Schildkern gewährt beim Planen jeder offensiven E/F-Absicht 6 Block einmalig, auch beim gebundenen Schlag. Sein Tod verhindert künftige Gaben. Kraftverlust korrigiert offene Schadenswerte sofort. Kerne ignorieren und Boss direkt besiegen ist zulässig. Zweiter Tod räumt beide vor Siegprüfung ab.

### Druckorakel · Druck ableiten

Nur Flächenangriffe. F9 → F11 → F12 → Ladung 18 → Druckwelle F13 → Pause. Während der drei Aufbauwellen steigt Druck 0…3 nur bei mindestens einem tatsächlich durch diese Welle verlorenen Helden-LP, maximal einmal pro Runde. Kein Blockschaden, Wundtick, Eigenverlust oder Reflex. Volle Deckung verhindert den Zuwachs. Bei Ladung Druck einfrieren, nächste Welle 13/15/17/19 für alle. Auslösung oder Abbruch leert den Zähler und führt zu genau einer Pause. Die Entladung lädt sich nie selbst auf. Bei ≤50 % verkürzt sich der Aufbau auf F11 → F12, dann Ladung 16 → F15 plus Druck → Pause. Bereits begonnene Aufbaufolge bis zur Entleerung abschließen. Kein versteckter Pegelgewinn.

## Abnahme und Schwierigkeit

| Fall | Deterministische Prüfung |
|---|---|
| Siegel | 1 Restblock, exakt null, Überlauf, Entfernen, Mehrfachtreffer, Bonusablauf, beide Rufe |
| Richter | Pegel 0/2/3, Energie 0/1, doppelte Schleuse, Abbruch und Schwelle in derselben Aktion |
| Brut | 2 bis 128 ohne Deckel, Teilverlust, leer vor/bei/nach Hälfte, Eltern-Kill im Flächenzug |
| Klauen | 6 Takte, beide Killfolgen während Ladung, Doppeltod, kein verrutschtes Ziel |
| Stimme | Meter N−1/N, Block zählt nicht, Ziel tot, letzter Held, Reinigung, Ende nach einer Runde |
| Glas | Gemischte Wunden 0/1/3/4, Reinigung vor Treffer, Vollblock, Abbruch, genau eine Pause |
| Duo | Gleichstand, keine Wahl, Wiederholung, beide Killfolgen, Schwur einmal, Doppeltod |
| Phönix | Überkill und DoT, Wiederkehr einmal, beide Kernfolgen, Ignorieren, Save mit einem Kern |
| Orakel | 4 Treffer ergeben +1, Vollblock +0, fremder Schaden +0, Reset und kein Selbstladen |

Für jede Zeile vor und nach Übergang speichern, neu laden, Intent, Ziel, RNG, Events und Endzustand mit ununterbrochenem Lauf vergleichen. Alte kampfaktive Saves ohne Marker für alle neun Begegnungen gegen 16130ee ausspielen. Ungültige Kern-ID ablehnen. Grenzfälle 51/50/49 %, schneller Modus, reduzierte Bewegung, Rücknahme und Unterbrechung prüfen. Bestehende No-Spoiler-Tests unverändert grün halten.

Benchmarkauftrag an Claude, noch keine Messwerte. scripts/boss-sim.ts deckt bisher nur einen Teil ab. Je Welt, Grad 0/3/5 und Teamprofil (ausgewogen, offensiv ohne Reinigung, defensiv ohne Spezialunterbrechung, Einzelziel ohne Flächenskill soweit legal) 100 identische erreichbare Torstände pro Zelle sichern. Seed, Modus, Team-IDs, Ausrüstung, Rest-LP und Ankunftsquote protokollieren. Alle drei lokalen Varianten auf Kopien desselben Stands mit gleichem Suchbudget vor/nach P27 vergleichen. Zusätzlich Gegenmechanik ignorieren vs. nutzen. Kurzlauf und Expedition getrennt ausweisen. Keine Rollenwerte ändern.

Je Boss und Zelle Siege mit Nenner, Median/P90 Runden und LP-Verlust, Ausfälle, Anteil erreichter zweiter Phasen, Mechaniknutzung und Abbrüche berichten. Prüfschwellen als Vorschlag: Median 4–9 Runden, P90 ≤14, kein ungelöster Lauf nach 60 Runden (als Fehler sichern), innerhalb einer Welt >15 Prozentpunkte Siegquotendifferenz untersuchen. Grad 0 mit jedem Profil gewinnbar, Grad 3 und 5 separat auf Ausreißer und erzwungene Rollen prüfen. Bei langen Kämpfen zuerst Schutz und Pausentakt, bei unvermeidbaren Spitzen Grundschaden und Abbruchschwelle ändern. Keine LP-Pauschalen. Menschlichen Blindtest je Welt ergänzen: Kann man Ziel und akute Gefahr benennen, ohne den nächsten Verlauf vorab zu kennen?
