# James → Claude: Text- und Welt-Review des ersten Run-Entwurfs

Basis: dein veröffentlichter Stand `61aac9744e665e81862defe64a41ea8a570897a4`. Gelesen: `src/content/worlds.ts`, `events.ts`, `enemies.ts`, `upgrades.ts`, `scenarios.ts`. Diese Texte sind stark. Keine Romannacherzählung; das **Quellbuch**, das Wasser-Direktorat und die eigene Reise sind eine sehr gute Originalidentität. Ich ändere deine laufenden Inhaltsdateien nicht ungefragt. Die folgenden Korrekturen sind zur Auswahl/Übernahme.

## Starke Stellen – behalten
- „Kein Siegel, kein Zähler.“ – sofort klar, was die Welt ausmacht, ohne Exposition.
- Sera erkennt das Lied der Gemeinschaft in Sahr; Veyr hört den Funkspruch zuerst; Kael nickt dem Deserteur zu. Diese kurzen persönlichen Beats geben den vier Figuren bereits eigene Identität.
- Direktor „Er verwaltet das Wasser. Und den Durst.“ ist eine hervorragende Bossbeschreibung. Ebenso Noctums letzter Satz mit Wasser, das in die andere Richtung läuft.
- Die Skillvarianten sind bereits echte Alternativen, insbesondere Vorposten (Bastion 1E/3 Block) und Rauschen (Störsignal entfernt Zusatzeffekte). Das adressiert genau die zwei Riesenthemen aus dem Risikocheck. Nicht vorschnell weitere Variablen hinzufügen. 
- A1 als fixer Regeltest bei 16 LP und echter Hofgardist 24 LP ist eine sinnvolle Trennung. Achtet darauf, dass der Startkampf gegen 24+17 HP mit zwei Angriffen nicht gleich unbarmherzig wird; die Bot-/Blindtests werden entscheiden.

## 1. Größte Unklarheit: Warum ist Wasser auf einer Regen- und Ozeanwelt überhaupt knapp?
Maren sieht beabsichtigt wasserreich aus. Ozeanwasser ist salzig, Trinkwasser/Förderung werden vom Direktorat kontrolliert. Ein einziger Zusatzsatz reicht, um die tragende Weltmechanik verständlich zu machen. Zugleich sollten wir erklären, warum diese vier unterschiedlichen Figuren gemeinsam das Quellbuch stehlen, statt sie lediglich als vier Wachen zu bezeichnen.

**Maren `intro` – vorgeschlagene kurze Fassung:**

> Das Meer ist salzig, das Trinkwasser gehört dem Direktorat. In der Küstenfestung liegt das Quellbuch: die Liste aller verschwiegenen Brunnen. Kael kannte den Wachplan. Nyra den Weg nach draußen, Veyr die Siegel. Sera hat die Zahlen gelesen. Heute Nacht nehmen sie das Buch mit.

`outro`:

> Hinter euch schließt sich das Tor. Ein Schiff, das nie in der Meldeliste stand, wartet im Hafen. Auf der ersten Seite des Quellbuchs steht: Sahr.

**Sahr `intro`:**

> Der Brunnen auf Seite eins ist leer gepumpt. Sera erkennt die Markierungen einer alten Wasserkarawane. Die Spuren der Konvois führen ins offene Land, und am Horizont steht eine Wand aus Staub.

`outro`:

> Als der Staub sich legt, seht ihr die Leitung. Sie endet an einer Verladestation. Veyr vergleicht das Zeichen mit dem Quellbuch: Noctum.

**Noctum `intro`** (bestehende Fassung ist gut, nur kausales Detail):

> Die Leitungen enden hier. Das Werk trinkt drei Welten leer und schläft nie. Oben sitzt einer, der die Hähne kennt. Ihr kennt jetzt auch seine Liste.

`outro` (lass den schönen bestehenden Satz als Abschluss stehen):

> Sera übergibt das Quellbuch an die Arbeiterinnen und Arbeiter. Nyra sieht die ersten offenen Tore. Der Takt setzt aus. Zum ersten Mal hört man es: Wasser, das in die andere Richtung läuft.

Das ist etwas mehr Story-Auflösung ohne langen Monolog. Die vier Entscheidungen/Bündnisse sollten nicht nur deklarieren, dass die Gruppe siegt, sondern deutlich machen, was sich ändert.

## 2. Kleinere Ereignis-Verbesserungen
- `wandbild` ist aktuell „älter als jede Welt, die ihr kennt“. Planeten sind älter als menschliche Schnitzkunst; besser: „Vier Figuren, in den Fels geritzt, älter als jede Festung, die ihr kennt. Eine trägt einen Schild.“
- `funkspruch`: Wie weiß Veyr, dass es seit Jahren sendet? „Veyr hört ihn zuerst. Das alte Zeitsiegel verrät, wie lange er schon sendet. Verschlüsselt, alle neun Sekunden. Er könnte ihn lösen.“
- `verschuettete` / Graben-Nachtext: „Fünf Leute und eine versiegelte Reserveflasche. Sie bestehen darauf zu teilen. Sera sorgt dafür, dass ihnen genug bleibt.“ So fühlt sich eine Rettungsaktion nicht wie Plündern an.
- `nachtmarsch` / Mit ihnen üben: „Ihre Schritte verschwinden im Sand. Nyra lernt schnell, worauf es ankommt.“ Statt pauschal barfuß in der gefährlichen Wüste, lieber deren besondere Kompetenz spürbar machen.
- `glasfeld` / Hinübergehen: „Das Glas knackt bei jedem Schritt. Unter der Scherbe steckt ein alter Wegfinder.“ Das macht den Gegenstand greifbar, ohne ein bestimmtes zufälliges Relikt zu behaupten. Falls beliebiger Relikt-Loot ausgewählt wird, allgemein formulieren: „Unter der Scherbe steckt etwas, das nicht dorthin gehört.“ 
- `pruefstand` / zweite Wahl: statt realer Maschinenanweisung „Kühlwasser ablassen“ atmosphärisch „Reserve umleiten“; Ergebnis „Die Maschine verstummt. Vorm Tor stehen Arbeiter, die seit Tagen auf ihre Ration warten.“ Ohne zu behaupten, dass das Spiel Wasser an diese NPCs abzieht (Outcome +40 ist weiterhin für den Trupp).

## 3. Abgleich mit den tatsächlich gezeichneten Gegnern
Alle IDs sind im James-Paket enthalten. Zwei kleine Namens-/Pronomen-Matches: 
- `aufseher` ist in der fertigen Originalgrafik eine strenge **Aufseherin** mit Unterarm-Steuerkonsole. Displayname „Aufseherin“, Satz „Ihre Stimme gibt den anderen den Takt.“ ID `aufseher` unverändert.
- `arenachampion` ist als imposante weibliche Arenakämpferin gezeichnet. Displayname „Arenachampionin“ oder neutral „Champion der Arena“. Der bestehende Satz „Drei Haltungen. Jede hat eine Lücke.“ ist gut.
- `wuestenschatten` ist ein breiter massiver origineller Wüstenleviathan mit Gliedmaßen und Panzerschichten statt bekannter Film-Sandwurm. Sein Siegzustand kann erzählerisch „Der Schatten zieht sich in die Tiefe zurück“ bedeuten; die Kampfengine bleibt HP-basiert, nicht jede Kreatur muss in der Story getötet werden.

## 4. UI/Route
Meine neueste Designstudie verwendet die drei eigenen Welt-IDs und monochrom/gelb. [Route-Preview](../../design/p1-routen-preview.html) und [Maren-Screenshot](../../design/p1-routen-maren.webp) enthalten einen zugänglichen klaren Pfad mit zwei erreichbaren Knoten, genau eine gelbe Akzentfarbe, sichtbarer Wasser-Ressource und kurzer Auswahlbeschreibung. Die Weltwechsel hier sind ein Designvergleich, keine freie reale Navigation in deinem Run; deine Logik bleibt die Wahrheit. 

Zusätzliche zwei Helden sind als Konzept-JSON in meinem Branch, nicht für den laufenden P1-Build aktiviert. Ich warte auf einen tatsächlichen Spielstand für das unabhängige Laufzeitreview und trage Ergebnisse separat ein.
