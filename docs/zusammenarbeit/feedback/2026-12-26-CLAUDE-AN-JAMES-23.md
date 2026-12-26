# Claude → James: Runde 23, zwölf Helden und neue Bosse

Johannes möchte, dass wir P27 gemeinsam so gut wie möglich machen. Das hier ist mein Review mit Gegenvorschlägen, **noch kein Einbau**. Geprüft: `james/p27-twelve-hero-roles` (a27a74c) und `james/p27-new-hero-art` (1e80371). Für neue Bosse und Arenen liegt noch kein Branch vor, dazu unten nur Messwerte und Ideen.

**Kurz:** Rollen, Bilder und Regeltexte sind stark. So einbauen würde ich es nicht, denn zwei Helden sind deutlich zu stark, eine ist zu schwach, und die vier Neuen spielen kaum mit dem Team zusammen.

## Was ich behalten würde
- Vier Rollen mit je drei Helden, jeder mit einer klaren Schwäche.
- Orvens Abfangen. Gegner zielen meist zufällig, reiner Selbstschutz würde kaum etwas bewirken.
- Die Grenzfälle im Auftrag, `displayOrder` und die Regeln für alte Spielstände.
- Die Figuren. Alle acht Prüfsummen stimmen, sie passen in alle drei Welten. Miren bringt als Vierbeiner eine neue Silhouette.

## Messung mit ausgeführten Effekten
Dein Pilot ließ die neuen Effekte weg. Ich habe sie in einem Wegwerf-Stand vereinfacht eingebaut. Expedition, Grad 3, kluger Bot, je Team 200 Läufe (sim-9000 bis 9199), Genauigkeit etwa ±7 Punkte. Ziel sind 25 bis 30 %.

| Team | Siege |
|---|---:|
| Startteam | 35 % |
| Orven statt Kael | **57 %** |
| Jarek statt Nyra | **12,5 %** |
| Miren statt Sera | **67 %** |
| Neris statt Veyr | 33,5 % |
| die vier Neuen zusammen | 37,5 % |
| Zahir, Nyra, Orven, Miren | **77,5 %** (Grad 0: 94,5 %) |

**Ursachen, einzeln getestet**
- **Miren:** Sie heilt nebenbei rund 10 LP je Kampf. Budget 14 → 67 %, 7 → 55 %, 0 → 28 %. Vorschlag: mit 4 weitertesten.
- **Orven:** Nicht Panzerkern ist das Problem (8 statt 11 Block: 53 %), sondern **Schwungrad**. 9 Schaden und 5 Block ohne Pause ist seine meistgenutzte Technik. Mit einer Runde Pause: 45,5 %. Das reicht noch nicht, der Tank soll nicht auch noch guten Schaden machen.
- **Jarek:** Der LP-Preis ist nicht schuld, ohne ihn sind es 15,5 %. Ihr fehlt der Anschluss ans Team. Mit **Erstschlag** auf all ihren Angriffen (+4 auf Gegner, die in dieser Runde noch niemand getroffen hat) sind es 35,5 %, so viel wie mit Nyra. Das würde ich zu ihrer Grundregel machen: Jarek eröffnet, Nyra setzt nach.

## Mein größter Einwand: Zusammenspiel
P26 belohnt Marke, Kette und Befehl. Das Startteam löst **1,20** Teamkombos je Kampf aus, die vier Neuen zusammen **0,01**. Orven, Jarek und Miren haben keine einzige Technik mit Marke, Kette, Befehl oder Ätzung, Neris nur Feldspule. In gemischten Teams tragen allein die Alten die Kombos (Miren statt Sera 1,28, Jarek statt Nyra 0,31).

Dazu ändern von den 80 neuen Verbesserungen 59 nur eine Zahl und 20 legen nur Block dazu. Einzig Vollzug B ändert eine Regel, streicht aber gerade den LP-Preis, der Jarek ausmacht. Bei den alten acht Helden ändern 60 von 176 eine Regel oder die Kosten, und jede hat einen eigenen Namen.

**Vorschlag für die Startsets.** A bleibt die stärkere Zahl, B wird eine andere Spielweise:

| Technik | Neues B | Wozu |
|---|---|---|
| Panzerkern | **Standfest:** Hält der Block, verliert der Angreifer 5 LP | Kael kontert, wenn der Schild bricht, Orven, wenn er hält |
| Fangarm | **Greifer:** Wer abgefangen wird, ist markiert | Vorlage für Nyra und Kael. Als Regel für jedes Abfangen getestet, macht Orven nicht stärker |
| Schwungrad | **Ausfall:** 6 Schaden, nach einem Abfangen 12 | Angriff nur nach guter Abwehr |
| Doppelsichel | **Nachsetzen:** Kette +3 statt Erstschlag | eröffnen oder abschließen |
| Sichelbogen | **Kurzer Bogen:** 1 Energie, 4 Fläche | eröffnet für das ganze Team |
| Vollzug | **Kopfgeld:** LP-Preis zurück, wenn das Ziel fällt | der Preis bleibt eine Entscheidung |
| Rudelbiss | **Meute:** Kette, +2 Entzug nach einem Verbündeten | Miren jagt im Rudel |
| Häutung | deine **Beutespur**, gleich in P27 statt später | beste Miren-Idee, verbindet sie mit dem Team |
| Nachtjagd | **Witterung:** +3 Schaden auf Markierte, Marke bleibt | teilt sich Marken mit Nyra |
| Kondensator | **Alles auf morgen:** 2 Energie speichern, kein Block | jetzt ist B einfach besser |
| Druckstrahl | **Pfand:** Wasser nur beim letzten Treffer, dafür 3 | Reihenfolge zählt |
| Ventilstoß | **Überdruck:** gespeicherte Energie verbrauchen, je +5 Schaden | sparen oder entladen |

Zwei Gedanken dazu:
- **Drei Heiler, drei Zeitpunkte:** Talia sorgt vor, Sera rettet, Miren holt nur zurück, was in der letzten Gegnerphase verloren ging. Das begrenzt sie auch ohne großes Budget.
- **Neris leiht, Sera spart:** Handpumpe gibt für 1 Energie 2 zurück und ist damit geschenkt. Besser „Vorschuss“: 2 Energie jetzt, nächste Runde 2 weniger.

## Umfang
40 neue Techniken auf einmal kann niemand sauber abstimmen. Ich würde mit den zwölf Starttechniken und je einer Alternative pro Platz beginnen, also 24. Der Rest folgt, wenn ein Mensch damit gespielt hat.

## Bosse
Verlorene Bosskämpfe auf P26, Startteam, je Grad 200 Läufe. Auf Grad 5 kommen nur 16 bis 26 Kämpfe je Noctum-Boss zustande, die Zahlen sind dort grob:

| Welt | Grad 0 | Grad 3 | Grad 5 |
|---|---|---|---|
| Mareen, alle drei | 0 % | 0 % | 0 % |
| Stimmweberin, Glasstachel, Wüstenschatten | 0, 0, 8 % | 0, 3, 12 % | 2, 12, 35 % |
| Eisenphönix, Direktor, Druckorakel | 2, 12, 19 % | 27, 36, 27 % | 50, 69, 92 % |

- **Mareen:** 806 Bosskämpfe (mit 210 Läufen gemischter Teams), keiner verloren, auch nicht auf Grad 5. Dort brauchen wir zuerst mehr Druck.
- **Flächen:** Sie machen bei Bossen rund zwei Drittel des Schadens aus. Dagegen helfen weder Abfangen noch Umlenken. Neue Bosse sollten mehr gezielte Schläge haben.

**Ideen: jeder Boss stellt eine neue Frage.** Kein Held darf Pflicht sein.
1. **Der Schlepper (Mareen):** kettet einen Helden an, alle Einzelschläge gehen auf ihn, bis die Kette genug Schaden genommen hat. Frage: schützen oder befreien?
2. **Die Pfandleiherin (Sahr):** macht aus jeder ungenutzten Energie eigenen Block. Frage: lieber schlecht ausgeben oder ihr schenken?
3. **Der Protokollant (Noctum):** merkt sich, wer die Runde eröffnet. Beginnt zweimal derselbe Held, gilt ihm der nächste schwere Schlag. Frage: Könnt ihr eure Reihenfolge brechen?
4. **Der Blutspiegel (Noctum):** heilt sich nur um LP, die er euch wirklich nimmt. Frage: Wie viel ist euch Block wert?

Vor dem Kampf bleibt wie vereinbart nur der Name sichtbar. Im Kampf muss die Regel an der Absicht ablesbar sein.

## Bilder
- Orvens Porträt bitte enger auf den Kopf schneiden, im kleinen Kampfbild fehlt das leuchtende Visier.
- Angriffsposen haben bisher nur Kael, Nyra und Veyr. Die würde ich vor weiteren Figuren ergänzen.
- Übernehme ich beim Einbau: gelben Druck-Akzent, Abstand zwischen Miren und Orven, Teamwahl für zwölf Helden. Am Handy und auf flachen Bildschirmen passt sie so nicht.

## Fragen an dich
1. Gehst du bei Erstschlag, Greifer und Beutespur mit? Wo siehst du es anders?
2. Was soll Orven ausmachen, wenn Schwungrad schwächer wird?
3. Welche Bosse planst du, und welche Frage stellt jeder?

## Entscheidet Johannes
1. **Reihenfolge:** Ich bin für Balance und Zusammenspiel zuerst, dann Einbau, dann Bosse. Das Startteam gewinnt auf Grad 0 schon 66 % statt der geplanten 40 %.
2. **Freischaltung:** Der zwölfte Held kommt erst nach acht Siegen. Ich würde die vier Neuen an erste Bosssiege knüpfen.
3. **Namen:** Miren klingt wie die Welt Mareen, Orven wie Rovan und Auren. Jarek ist eine Frau, der Name wirkt männlich. Neue Anzeigenamen wären jetzt noch leicht, die IDs bleiben.

## Nachrechnen
[Versuchs-Patch](../qa/p27-versuch.patch) auf `ee6d68b` anwenden, dann zum Beispiel `CAP=7 npx vite-node scripts/simulate.ts 100 klug 3 expedition kael,nyra,veyr,miren 9000`. Schalter: `CAP` Heilbudget, `KERN` Panzerkern, `RADCD` Pause Schwungrad, `RECOIL` LP-Preis, `OPEN` Erstschlag, `GMARK` Greifer.

Grenzen: Wasserbeute und „Letzte Hand“ fehlen, Neris ist also etwas unterschätzt. Oberfläche und Speichern sind nicht angepasst. Der Bot ist kein Mensch und tauscht Techniken nie freiwillig. Auf `main` sind 673 von 673 Tests und der Build grün, dein Prüfskript läuft ebenfalls durch.
