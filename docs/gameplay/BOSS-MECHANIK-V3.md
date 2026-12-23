# T-Slay V3: Bosse, die Entscheidungen erzwingen

**James · 23.12.2026 · Designvertrag zur Diskussion und Umsetzung, keine bereits implementierten Regeln.**  
Ausgangspunkt: Claude-Stand `70e446c83260b6cdc7b71beb7c8632a2d1c55b12`; neuester geprüfter Branch-Stand `e3625881f99514b3c66fe87563d61e74f80b4878` ergänzt Boss-Posen. Bestehende Regeln, Lore und Originalfiguren bleiben erhalten. Die Zahlen unten sind Startwerte für lokale Simulation und Blindtests, nicht final balanciert.

## Was bereits funktioniert

`src/content/enemies.ts` hat schon Sequenzskripte, sichtbare Zielabsichten, Block, Schutz für Verbündete, Verstärkung, aufladbare unterbrechbare Angriffe, Wunde/Störung, LP-Phasen bei 50 % und ein anderes Skript für den letzten Überlebenden. Die Bosse sind derzeit Schildkommandant (105 LP), Wüstenschatten (175 LP), Direktor + Klammer (120 + 90 LP). `src/core/battle.ts` plant Absichten am Rundenanfang; angekündigte aufgeladene Schläge bleiben beim Phasenwechsel gültig. `previewAction` und `forecast` nutzen denselben Kampfzustand wie die tatsächliche Ausführung. Das ist unsere größte Stärke: **Tiefe durch mehr Kombinationen sichtbarer Absichten, nicht durch neue Sonderregeln für alles.**

Unverändert: vier Helden, vier gemeinsame Energie, keine Kartenhand, keine neue Ressource, keine zufällige unsichtbare Schadensüberraschung, keine Pflicht zu einem bestimmten Helden oder Upgrade. Die vorhandenen Kartenknoten und drei Planeten bleiben.

## 1 · Maren: Der Schildkommandant – Die Garnison geht nicht zur Neige?

**Lehrziel:** Muss ich einen gefährlichen Unterstützer ausschalten, den Ruf verhindern oder die kurze Öffnung für den großen Treffer nutzen?

- Start: Schildkommandant **95 LP, 10 Block** (bisher 105 LP). Seine bisherigen Skripte und der 50%-Phasenwechsel bleiben als Ausgangspunkt; in Phase 2 keine zusätzliche zufällige Buff-Lawine.
- **Ruf nach Verstärkung:** Beim ersten noch nicht genutzten Schwellenwert von ≤70 % bzw. ≤35 % der anfänglichen maximalen LP plant er, statt seines regulären Zuges, sichtbar `Ruft Wachposten · 16 LP`. Der Ruf ersetzt einen Angriff und ist ein offenes Schadensfenster. Er kann den späteren normalen Skriptzug lediglich verschieben, nicht verdoppeln.
- **Wachposten (16 LP, ohne Anfangsblock):** Er kommt am Ende des angekündigten Ruf-Zugs auf das Feld. Er greift nie in der Runde seiner Ankunft an. In der folgenden Runde hat er `Schützt den Kommandanten +7 Block`; danach gezielter Angriff 7 Schaden, dann wieder Schutz. Er ist mit normalen Angriffen zielbar.
- **Kappe:** pro Schwelle genau ein Ruf, maximal zwei Wachposten im gesamten Kampf, maximal einer gleichzeitig lebendig. Werden beide Schwellen zugleich überschritten, bleibt der zweite Ruf möglich, bis kein erster Posten mehr lebt. Ein bereits angekündigter aufgeladener Schlag hat Vorrang. Wird der Kommandant vor seinem Ruf besiegt, kommt niemand mehr. Verbleibende gerufene Posten ziehen sich zurück; Rückzug ist kein Kill, kein Fundstück- oder Energiebonus.
- Phase 2 bei ≤50 % wie bisher, mit Unterbrechungsfenster; erster Zug darf weiterhin `Aufladen · 18 LP Schaden unterbricht` statt sofortiger Flächenattacke sein.
- UI: kleiner gelber Funk-/Tür-Icon neben der exakten Rufabsicht; darunter 0/2 oder 1/2 Verstärkungen. HP-Balken zeigen 70-/50-/35%-Marken ohne Zahlenwüste; Tooltip benennt, welche Marke was auslöst.
- **Warum es fair bleibt:** Die maximalen 127 gegnerischen LP (95 + 2×16) liegen nur moderat über dem alten 105-LP-Kampf, und zwei Rufe sind zusätzliche schadensfreie Boss-Züge. Kein unendlicher Nachwuchs, keine Heilung durch Tod, attraktive Wahl zwischen Boss-Burst und Add-Kontrolle.

Start mit diesem Boss: Er lehrt endliche Spawn-Mechanik; bei guter Umsetzung kann derselbe Mechanismus in wenigen normalen Begegnungen wiederverwendet werden.

## 2 · Sahr: Der Wüstenschatten – Groß im Hintergrund, Gefahr auf beiden Seiten

**Lehrziel:** Auf welche Seite richtet die Gruppe ihren Schutz aus? Wo kommt der Schaden wirklich an, und wofür nutze ich die verbleibende Energie?

### Inszenierung

Der Wüstenschatten ist das größte Wesen der drei Welten. Sein monumentaler Leib zieht hinter dem Kampffeld als eigene Bild-/Parallax-Ebene vorbei; nur Kopf, Panzerbögen und Klauen erscheinen im Vordergrund. Hero-Proportionen und lesbare LP bleiben unverändert. **Zwei echte Kampf-Einheiten: linke Klaue `wuestenschatten_linke_klaue` und rechte Klaue `wuestenschatten_rechte_klaue`, getrennte IDs, LP, Block und Absichten.** Sichtbare Zielkarten an beiden Bühnenkanten zeigen die jeweiligen Werte. Der gemeinsame Riesenkörper ist ausschließlich dekorativ (`pointer-events:none`), kein drittes Ziel. Optional oben gemeinsamer Gesamtbalken (Summe der Klauen-LP; 175 zum Start), ausdrücklich nur Übersicht, nie eine eigene Hitbox. Die Visualstudie ist illustrativ; die beiden tatsächlichen Zielkarten müssen eigene LP zeigen. Beide Seiten bleiben auf Laptop/Handy erreichbar. Stirbt eine Klaue, verblasst ihr Ziel/ihre Körperseite; Körper bleibt sichtbar bis beide Klauen erledigt sind. Eine Begegnung, ein Boss-Sieg, eine Beute wie bisher.

### Regel: Ausrichtung folgt der letzten gezielten Aktion (nur Flankenkämpfe)

- Der gemeinsame Schutz der vier Helden zeigt entweder **links** oder **rechts** (immer physische Bildschirmseite, nicht wechselnde Bezeichnungen „vorne“/„hinten“). **Jede erfolgreiche gezielte, gegnergerichtete Einzelziel-Fähigkeit** gegen einen Gegner mit markierter Flanke dreht die Gruppe automatisch zu dessen Seite. Angriff, Markierung und gezieltes Stör-/Umlenk-Manöver zählen; Verbündeten-Fähigkeiten, Heilung, Schutz und Flächeneffekte (auch bei gewähltem Primärziel) verändern die Ausrichtung nicht. Kein Richtungswechsel bei gesperrtem/abgebrochenem/ungültigem Skill, Hover oder bloßer Gegnerauswahl. Letzte erfolgreiche gezielte Aktion bestimmt also, wohin die Gruppe in der Gegnerphase schaut.
> **Geändert am 23.12.2026:** Freies Drehen ist beliebig oft erlaubt, solange in der Runde noch keine gezielte Fähigkeit gespielt wurde.

- **Defensivrunde ohne gezielte Feindaktion:** Der Spieler darf einmal pro Runde kostenlos die Richtung ausdrücklich wählen (↶ Links / Rechts in der Kampfleiste), solange noch keine gerichtete Einzelziel-Fähigkeit erfolgreich gespielt wurde. Nach der ersten solchen Fähigkeit ist der manuelle Richtungswechsel gesperrt mit Hinweis „Richtung folgt deiner letzten gezielten Aktion“. Eine vorher gewählte freie Richtung kann durch späteren Angriff sinnvoll überschrieben werden. Kein Pflicht-Energieverbrauch nur fürs Umdrehen; keine zusätzliche Fähigkeit im Heldenroster. Ohne Aktion bleibt die zuletzt gewählte Richtung.
- Nur Attacken mit geplanter Richtungsmarkierung werden beeinflusst: aus der gewählten Seite erhält jeder getroffene lebende Held **4 weniger Rohschaden**, mindestens 0, anschließend wirkt normaler Block; die gegenüberliegende Seite bleibt unverändert. Kein genereller Nachteil/Buff auf alle anderen Gegner, Sturm, Wunde, Relikte oder Spielerschaden.
- **Bereits die Skill-Vorschau zeigt** „Dreht nach links/rechts“ und die aktualisierte LP-Verlustprognose. Nach Ausführung ist die Ausrichtung sofort sichtbar, auch wenn der getroffene Feind durch die Aktion stirbt. Der UI-Absichts-Chip zeigt z. B. „Links → 8 pro Held (4 mit Ausrichtung)“ – Pfeil und Text, nicht nur Farbe. Drehen verbraucht für sich kein RNG, keine Abklingzeit und keine Energie; Kosten der eigentlichen Fähigkeit bleiben bestehen.
- Bei Angriff von nur einer Seite ist die Wahl einfach, bei einer Zangenrunde ist sie taktisch. Bei einer Flächenattacke links gegen vier Helden und einem schweren gezielten Angriff rechts konkurrieren bis zu 16 LP vermiedener Gruppenschaden mit dem Schutz eines fast toten Helden. Der letzte gezielte Treffer auf eine Klaue kann die Gruppe in die ungünstige Richtung drehen. Schaffe ich erst die gefährliche Klaue aus dem Weg und greife dann die andere an, habe ich noch Energie für Deckung, Klarwasser oder Bastion? Das macht die Aktionsreihenfolge wichtig statt die Ausrichtung zum trivialen Abschlussknopf.
- Zielseite = sichtbare **Flanke des anvisierten Gegners vor Skill-Ausführung**, Angriffsrichtung = separat zuvor angekündigte Absicht des Gegners. Normale Einheiten ohne Flankenmarkierung verändern die Ausrichtung nicht. Wenn nur eine Flanke lebt, läuft das System natürlich weiter, kein erzwungener Ausgleich; in einer rein defensiven Runde bleibt die einmalige freie Wahl verfügbar. Bei einem Kill erfolgt kein automatisches Umsehen; man sieht die Konsequenz bereits in der Vorschau. Die Flanken der beiden Klauen sind unveränderlich. Stirbt eine Klaue, behält die überlebende ihre zuvor angekündigte Absicht und Richtung; keine Sonderverstärkung. Erst die nächste Runde entscheidet das Folge-Skript. Aufgeladener Angriff behält seine ursprünglich angekündigte Richtung.
- Umlenkung auf einen anderen Helden behält die Angriffsrichtung; Reflexion auf einen Gegner löst keine Heldenausrichtungsreduktion aus. Stören reduziert angekündigten Schaden wie bisher; Ausrichtung wirkt auf den nach Störung noch verbleibenden Schaden. Ein erfolgreicher gezielter Stören-/Reflektieren-Skill richtet die Gruppe ebenso zu seinem ursprünglich ausgewählten Feind aus.

### Ablauf und Zahlen

| Phase | Linke Klaue (85 LP) | Rechte Klaue (90 LP) |
|---|---|---|
| Start | Fläche links 8 → Block 12 (nur selbst) → gezielter Angriff links 15 → schützt Gegenklaue 8 Block. | Präziser Angriff rechts 16 auf niedrigste LP → Aufladen (16 LP Verlust unterbricht) → schwerer Einzelangriff rechts 26 → Ruhe. |
| Eigene LP ≤50 % | Fläche links 10 → Block 10 → Fläche links 8 + Wunde (wenn LP verloren) → Ruhe. | Angriff rechts 17 → Aufladen (18 LP Verlust unterbricht) → schwerer Einzelangriff rechts 29 → Block 10. |
| Partner besiegt | Nächste Rundenplanung: Fläche links 8 → selbst Block 12 → Angriff links 16 → Ruhe. | Nächste Rundenplanung: Angriff rechts 17 → Aufladen (16 LP Verlust unterbricht) → schwerer Einzelangriff rechts 27 → Ruhe. |

Persönliche Phase und `scriptAlone` nutzen das bestehende Skriptmodell. Kein zurückgesetzter angesagter Angriff beim Tod des Partners, kein automatisches Heilen, kein neuer Stärkebonus (das ist Noctums eigene Besonderheit), **kein Spawn**. Falls eine aufgeladene Attacke bereits angekündigt ist, wird sie zuerst nach bestehenden Regeln abgearbeitet. Nächste Runde kann der Spieler ohne Feindaktion kostenlos zur verbleibenden Seite ausrichten. Beide müssen besiegt sein, danach normale Bossbelohnung; kein doppeltes Wasser/Fundstück, keine dritte Körper-HP.

Sandsturm aus Sahr bleibt 5 LP jede dritte Runde, unabhängig von Ausrichtung. 85 + 90 = **175 gegnerische LP insgesamt**, wie V2. Die niedrigeren Einzelspitzen gleichen zwei parallele Absichten aus. Beispiel Zangenrunde: linke Fläche 8 auf vier lebende Helden + rechter Einzelangriff 16; bei Ausrichtung links insgesamt 4×4 +16=32 Rohschaden, bei rechts 4×8+12=44, aber der gefährdete Einzelheld erhält 4 weniger. Block und Störung kommen darüber hinaus. Kein erzwungener Schaden, kein notwendiger Heldenwechsel. Beide Tötungsreihenfolgen sind erlaubt: Linke zuerst beendet Flächen-/Schutzdruck, rechte zuerst eliminiert die schwere Einzelgefahr.

## 3 · Noctum: Der Direktor und die Klammer – gegenseitige Loyalität

**Lehrziel:** Einen beschützenden Partner töten, um den Boss freizulegen – oder zuerst den gefährlichen Chef ausschalten, obwohl die verbleibende Klammer dann zur Bedrohung wird?

- Bestehendes Boss-Duo statt neuer Hauptfigur: Direktor **112 LP** (bisher 120), Klammer **85 LP + 12 Block** (bisher 90 +12). Erste Phase beginnt mit bestehenden Skripten: Klammer schützt, Direktor stört und verstärkt. Direktor bleibt reguläres Angriffsziel, keine Pflicht, erst die Klammer zu zerstören.
- **Loyalität / Letzte Pflicht:** Beide HP-Chips zeigen frühzeitig eine Verbindung und Tooltip: „Stirbt der Partner, erhält dieser Überlebende nächste Runde einmalig +8 aktuelle und maximale LP, +2 Stärke.“ Kein sofortiger unerwarteter Bonus in einer laufenden Angriffsabsicht. Wenn beide im selben Zug fallen, gibt es keinen Überlebenden und damit keinen Bonus. Die Verstärkung heilt nicht auf volle LP, reanimiert niemanden und stapelt nicht.
- Nächste Rundenplanung: nach einmaliger Verstärkung läuft das vorhandene `scriptAlone`. Direktor wird danach zum gefährlichen Flächen-/Ladegegner; Klammer verliert ihre Schutz-Aufgabe und konzentriert sich auf Einzelziele/Aufladung. Stärke wirkt erst auf neu geplante Angriffe. Zahlen bei Simulation prüfen, vorhandene Spitzenattacken nicht weiter erhöhen, wenn 8 LP/+2 bereits genügen.
- Optionale Eskalation **unter klar sichtbarer Bedingung**: Wenn einer bei 25% LP allein ist, einmaliges schweres `Aufladen` statt seines sonstigen geplanten Zuges, Schwelle 18–22 LP-Verlust; keine zweite Phase, wenn er bereits unter dieser Schwelle in „charge“ ist. Erst nach Tests hinzufügen, nicht zeitgleich mit Loyalität. 
- Visuelles Motiv: großer Direktor im erhöhten Pressen-Kontrollraum, gelbe Kabel-/Taktlinien zum zweiten Ziel im Vordergrund. Bei Tod zerreißt die Linie und das Werk setzt kurz aus. Bonuseffekt im UI als Zahlenanimation **und** lesbarer Text „Letzte Pflicht · +8 LP / +2 Stärke nächste Runde“ – keine blaue/grüne neue Farbe. Die zwei Ziele bleiben separat anklickbar.
- Zwei echte Strategien: Klammer zuerst beseitigen verhindert weitere Schutzzyklen, aber verstärkt den stärkeren Flächengegner. Direktor zuerst beendet seine störenden/aufgeladenen Angriffe, doch Klammer zwingt danach gezielten Block. Spieler sehen die Trade-offs vor jeder Entscheidung. Keine vorgeschriebene Tötungsreihenfolge.

## 4 · Normale Gegner: drei kleine Muster, die Bosse vorbereiten

Jeweils als gezielte neue Begegnungsvariante, nicht unsichtbar in *allen* bisherigen Begegnungen. Max. drei aktive Gegner, eine neue Regel pro Kampf.

1. **Maren: Wachpaar** – zwei Pikenier mit je 17 LP statt 20. Sichtbarer gegenseitiger „Eid“: Fällt einer, der andere erhält ab der nächsten Runde genau einmal +2 Stärke. Kann man beide vorher gleichzeitig ausschalten oder lieber frühe Gefahr entfernen? Testet die spätere Loyalität ohne neue Grafik.
2. **Sahr: Karawanenwache** – Wasserdieb 23 LP + Konvoidrohne 21 LP. Beim Tod des Wasserdiebs erscheint ein 12-LP-Ersatz (maximal einmal, am nächsten Rundenbeginn, erst nächste Gegnerphase greift er an). „1 Ersatz wartet“ ist vor dem Kill sichtbar. Wird die Drohne zuerst getötet, verfällt die Reserve: damit entsteht eine sinnvolle Wahl zwischen Unterstützer und Hauptangreifer. Keine zusätzliche volle Begegnungsbelohnung für Reserve; der Kampf endet normal, wenn niemand mehr lebt.
3. **Noctum: Arbeitsrhythmus** – zwei Schichtläufer mit je 22 LP plus Aufseherin 30 LP. Solange die Aufseherin lebt, wechseln die beiden Läufer in gegensätzlichem Rhythmus: einer führt einen normalen Angriff aus, der andere rollt auf Schutz/kurzen Buff; im nächsten Zyklus tauschen sie. Kein Extraangriff. Wird die Aufseherin besiegt, laufen beide lesbar in ihr normales Skript. Regt zur Priorisierung statt blindem Schaden an.

Nicht alle Varianten sofort zu jeder Karte hinzufügen. Erst eine pro Welt im späteren Kartenabschnitt, dann Bot-Runs und Erstspieler beobachten.

## 5 · Konkrete Umsetzung für Claude (kleinste vertikale Schritte)

### Core-Vertrag

Die vorhandenen `Move`/`Intent`-Unions genügen als Gerüst. Kein zweiter Kampfsimulator. Beispiel:

```ts
type Direction = 'left' | 'right';
// EnemyUnit: flank?: Direction; attack-/sweep-Zweig: direction?: Direction
// Move und Intent ergänzen:
type Summon = { kind: 'summon'; defId: string; triggerId: string };
// Begegnungsdaten konfigurierbar, keine UI-IDs in Spielregeln
type EncounterMechanics = {
  facing?: { reduction: number; initial: Direction };
  summons?: Array<{ triggerId: string; ownerDefId: string; hpAt: number;
    defId: string; maxLive: number; maxTotal: number }>;
  survivorBonus?: { linkedDefIds: [string, string]; hp: number; strength: number };
};
```

- Persistierter Zustand z. B. `BattleState.mechanics?: { config, facing, directedActionThisRound, freeFacingUsedThisRound, nextEnemyUid, triggerCounts, queuedSurvivorBonus, ... }`, initialisiert in `createBattle`. Alternativ vorhandene `flags` für einfache Counters, aber nicht aus UI ableiten. `setFacing(s, dir): StepResult` nur vor erster gerichteter Feindaktion und einmal kostenlos je Runde. `useSkill` setzt bei erfolgreich validiertem gerichteten Einzelziel-Skill die Richtung anhand der ursprünglichen Zielflanke, vor den Effekten; erfolgreiche AoE/Verbündeten-Skills behalten sie bei. `beginRound` setzt die beiden Rundenflags zurück, nicht die Richtung. Jede Richtungsänderung lebt im gleichen Kampfzustand, keine Energie/RNG apart. `facingChanged`, `enemySpawned`, `survivorEmpowered`, `enemyRetreated` als Events; UI zeigt nur Event-Ergebnis und trifft keine Schadensentscheidung.
- Trigger am Rundenbeginn in `planIntent`; aufgeladene nächste Absicht zuerst. Bei Schwellen-Ruf erscheint ein eigener `summon`-Intent mit LP-Zahl des Adds. In `enemyTurn` nur Queue-Eintrag, nach alter Gegnerliste und Weltgefahr einmal verlässlich verarbeiten; bei besiegtem Rufer verwerfen. Ein Spawn erhält erst beim nächsten `beginRound` seine erste Absicht. Reinforcement-on-death analog Queue und vor `checkEnd` konsistent entscheiden: nur wenn definierter Anker noch lebt; keine verzögerte Fortsetzung nach einem Sieg. Maximal drei lebende Gegner.
- **Wichtig:** `clone(s)` teilt aktuell die unveränderlichen `defs` zwischen Original und Kopie; bei Spawn müssen die Map und neue Definitionen kopiert werden (copy-on-write) oder der Forecast mutiert unbemerkt das Original. IDs niemals wiederverwenden: `e0/e1/…` monoton, Slot/Visualposition separat. Neu erzeugte IDs in `defs`, die Spawn-Definition in `enemyById` für den Save-Validator; UI-Elemente nicht nach Array-Index adressieren. Besiegte/abgezogene Einheiten im Kernzustand bis Kampfende als HP=0 behalten (Forecast fragt bestehende UIDs ab), nur ihre sichtbaren Positionen freigeben. `foes[data-count]` dynamisch nach aktiven Gegnern aktualisieren, sonst erschöpfen historische Spawns das Layout.
- `BattleView` baut derzeit Gegner nur im Constructor; Spawn-Event/Reconciliation vor `sync` ergänzen, bei Rückzug/dead nicht mehr als Ziel verfügbar. Alte Trefferfloat-/Animationselemente korrekt aufräumen. Vor und nach Reload gleiches Ergebnis. Infos, Intent-Labels und Barrierefreiheit für alle neuen Typen in `src/ui/text.ts` und Handbuch ergänzen.
- `forecast`, `previewAction` und Bot müssen die gleiche Richtung-/Spawn-Auswertung benutzen. Beim Bot den Richtungswechsel in jeder möglichen Aktionssequenz berücksichtigen und nur in reiner Defensivrunde die freie Ausrichtung mitbewerten; sonst wäre das neue System unfair schlecht simuliert. Zustand vollständig serialisieren und `isBattle` entsprechend validieren; optional alte Saves ohne Mechanikfelder normal laden bzw. bewusst mit klarer Versionsmeldung ablehnen. Kein unsichtbarer Zustand in der DOM-Ebene.

### Reihenfolge mit Abnahmepunkten

1. **Maren Ruf + normale Lernvariante**, eine neue Add-Definition und ein Sprite (James liefert). Unit-Tests, dann tatsächlicher Browser-Kampf mit Spawn und Reload. Erst bei bestandenem Test weiter.
2. **Noctum Loyalität**, nutzt `scriptAlone` und queued Bonus. Einmaligkeits-/AoE-/Kill-Reihenfolge-Tests, keine neue Steuerung.
3. **Sahr Flanke/Ausrichtung und großer Hintergrundboss**. Erst statische visuelle Lesbarkeit, dann Richtungsauswahl & Vorschau, dann getrennte Klauen-Ziele und Bewegung. Kein zusätzliches Echo, kein drittes Körper-Ziel; bei knappen Ressourcen zuerst statische Giant-Grafik hinter zwei normalen Unit-Targets, nicht zusätzliche Animations-Engine.
4. Normale Zusatzduos, Bosswerte an echten Bots und Menschen ausbalancieren. Nicht die drei Bosse gleichzeitig als völlig neue Kampfengine umbauen.

## 6 · Konkrete Abnahmetests

- Schildkommandant: bei 70% sichtbarer Ruf, neue ID genau einmal, kein Angriff in Ankunftsrunde. Zweiten Schwellenwert im selben Spielerzug überqueren; trotzdem maximal ein lebendes Add und zwei je Kampf. Boss vor angekündigtem Ruf töten: Sieg, keine neue Einheit, keine Belohnungs-/Kill-Energie für Rückzug. Save/Reload direkt vor und nach Spawn.
- Spawn in Preview/Forecast darf den echten Zustand (einschließlich `defs` und RNG) nicht verändern. Preview und tatsächliche Ausführung ergeben bei gleicher Eingabe denselben Schaden/Spawn. Folgeangriffe, Flächenattacken, Störung, Reflektion, Block-Expiry, Weltgefahr und Anker-Tod bleiben deterministisch; IDs eindeutig bei mehrfach gleichem Def.
- Richtung: gezielter 12er-Schlag links mit Ausrichtung links → 8 Rohschaden; bei Ausrichtung rechts → 12. Danach z. B. 5 Block: 3 bzw. 7 LP Verlust. Flächenschlag der linken Klaue 8 und Einzelschlag der rechten 12 gleichzeitig, beide Prognosen stimmen. Beide Klauen besitzen getrennte HP/Block/IDs; gemeinsamer Körper ist kein Ziel. Eine Klaue fällt, andere behält die bereits geplante Absicht und Richtung, startet erst nächste Runde ihr Allein-Skript; kill beider gibt genau eine Bossbelohnung, keine versteckten weiteren LP. Zwei erfolgreiche Skills gegen linke/rechte Klaue in unterschiedlicher Reihenfolge: letzter Einzelziel-Feindskill bestimmt die Ausrichtung. AoE, Heilung, Schutz, reine Auswahl, ungültige Fähigkeit behalten sie bei. Kill eines Flankenziels lässt Richtung stehen. Defensivrunde: einmal freie Ausrichtung, auch nach Verbündeten-Skills; nach gerichteter Aktion verweigert, keine Energie-/RNG-Kosten dafür. Storm/Wunde unverändert. Umgelenkten/reflektierten Angriff und KO eines Helden testen.
- Direktor/Klammer: beide Reihenfolgen, beide in einer AoE sterben, verbleibender Partner stirbt vor nächster Runde. Nur ein lebender Partner erhält einmal +8 LP/max, +2 Stärke. Kein geänderter bereits angekündigter Angriff. Save/Reload im wartenden Bonus.
- Browser: 1366×768 und 390×664 mit echten Pointer-/Touch-Eingaben, niemand wird von riesiger Hintergrundgrafik verdeckt; sichtbare Ziele vor/nach Spawn anklickbar; Fokus und Pause funktionieren; keine fehlenden Requests/JS-Ausnahmen; reduzierte Bewegung zeigt dieselbe Information.
- Balance: vergleichbare Seeds gegen V2, je 30 kluge/30 mittlere Bots, nicht auf 90% Sieg optimieren. Messgrößen: Boss-Runden, LP-Verlust, KO, Add-Lebensdauer, Richtungswechsel, gewählte Tötungsreihenfolge, Energie je Held. Warnsignal: mediane Bossdauer >9 Runden, mehr als +25% LP-Verlust zum bisherigen Boss, oder >90% gleiche Tötungsreihenfolge. Dann erst Zahlen ändern – nicht Gegenmechanik entfernen. Zusätzlich 3–5 menschliche Blindtests; „Warum du verloren hast“ muss ohne Erklärung nachvollziehbar sein.

**Leitstern:** Jede neue Bosseigenschaft muss mindestens eine neue verständliche Wahl schaffen. Große Kunst und gewaltige Angriffe sind Belohnung fürs Lesen der Gefahr, nicht Ersatz dafür.
