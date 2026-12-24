# P21: 18 neue Gegner

Regeln, Werte und Bilder von James, eingebaut von Claude. In der Expedition hat jede Welt jetzt **12 normale Gegnertypen, 5 benannte Eliten und 3 mögliche Bosse**. Die Zahl der Orte bleibt gleich, Eliten bleiben freiwillig. Gerufene Helfer zählen nicht mit.

Die Daten stehen in `src/content/roster-mareen.ts`, `roster-sahr.ts` und `roster-noctum.ts`.

## Neue Regeln
- **Verbund:** Ein Gegner schlägt härter, solange ein bestimmter Partner lebt. Fällt der Partner, fällt der Zuschlag sofort weg. Mehrere gleiche Partner stapeln nicht. Die Absicht zeigt immer die echte Zahl.
- **Selbstheilung:** Einmal je Kampf, eine Runde vorher angekündigt. Genug LP-Verlust in dieser Runde bricht sie ab.

| Welt | Verbund | Zuschlag |
|---|---|---|
| Mareen | Hafensender mit Kettenwart | +4 |
| Sahr | Spiegelspäher mit Schleierwacht | +3 |
| Noctum | Nahtknacker mit Leitungsdrohne | +4 |

## Neue normale Gegner
| Welt | Gegner | Rolle |
|---|---|---|
| Mareen | Kettenwart | schützt den Schwächsten |
| Mareen | Ebbejäger | jagt Verwundete, stört |
| Mareen | Hafensender | Verbund, verstärkt alle |
| Sahr | Wundschakal | jagt Verwundete, verwundet selbst |
| Sahr | Schleierwacht | schützt, stört |
| Sahr | Spiegelspäher | Verbund, folgt der Energie |
| Noctum | Ätzwerfer | verwundet, folgt der Energie |
| Noctum | Leitungsdrohne | schützt, folgt der Energie |
| Noctum | Nahtknacker | Verbund, jagt Verwundete |

## Alle 15 Eliten
Neu sind die fett gesetzten.

| Welt | Elite | Besonderheit |
|---|---|---|
| Mareen | Klippenwächter | schwere Ladung, zweite Haltung |
| Mareen | Flutlotsin | jeder Angriff macht sie stärker |
| Mareen | **Schanzmeister** | viel Block, kontert wiederholte Angreifer, wird unter 45 % LP offensiver |
| Mareen | **Kaimarschall** | ruft bei 65 % LP einmal einen Kettenwart |
| Mareen | **Tangsalberin** | Selbstheilung, Wunden, Fläche |
| Sahr | Erntekoloss | Fläche und große Ladungen |
| Sahr | Vordenker | folgt der Energie |
| Sahr | **Sandkamm** | ruft bei 60 % LP einmal einen Wundschakal, jagt Verwundete |
| Sahr | **Durstvogt** | stört, bestraft teure Fähigkeiten, wird stärker |
| Sahr | **Spiegelrichterin** | pariert wiederholte Angreifer, ein Taktbefehl |
| Noctum | Arenachampion | Parade, einzelne harte Schläge |
| Noctum | Wurzelmutter | ruft heilende Motten |
| Noctum | **Pressenpanzer** | dämpft den ersten großen Treffer jeder Runde, wechselt bei 50 % LP |
| Noctum | **Taktkommissar** | folgt der Energie, ein Taktbefehl, wird stärker |
| Noctum | **Kernmechanikerin** | Selbstheilung, Wunden |

Die drei alten Elitegruppen aus normalen Gegnern gibt es nicht mehr, auch nicht im kurzen Run.

## Härte der Expedition
Von James angehoben: normale Gegner und Eliten in Sahr ×1,13 LP und +3 Schaden (vorher ×1,10 und +2), in Noctum ×1,24 und +5 (vorher ×1,20 und +4). Ab Härtegrad 3 machen alle Angriffe 3 statt 2 Schaden mehr.

## Siegquoten
Kluger Bot, Startteam, je 300 Expeditionen:

| Grad | vor P21 | mit P21 | Ziel |
|---|---|---|---|
| 0 | 44 % | **41 %** | 40 % |
| 2 | 31 % | **33 %** | 25 bis 30 % |
| 5 | 10 % | **10 %** | 5 bis 10 % |

Im kurzen Run, je 200 Läufe: Grad 0 von 89 auf 95 %, Grad 5 von 53 auf 56 %.

Keine der neun neuen Eliten hat einen Lauf beendet. Am teuersten sind Spiegelrichterin (35 LP) und Schanzmeister (30 LP), am billigsten ist der Durstvogt (9 LP).

Nachrechnen: `npm run sim -- 300 klug 0 expedition`.
