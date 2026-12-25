# P23 – Acht eigene Spielweisen, keine Spiegelgegner

Regeln und Bilder von James, Einbau, Prüfung und Werte von Claude. Stand 25.12.2026. Die Werte stehen in [hero-roster-v1.json](hero-roster-v1.json), [p15-additions.json](p15-additions.json) und `src/content/upgrades.ts`.

| Held | Aufgabe | Neu |
|---|---|---|
| Kael | Schilde aufbrechen | Schildbrecher (bis 2) und Schildramme (bis 4) machen aus eigenem Block Schaden |
| Nyra | Geschwächte erledigen | Klingensturm +3, Hetzschnitt +4, beides bei höchstens einem Drittel LP |
| Veyr | Vorhersehen | Störsignal bringt nächste Runde 1 Energie, wenn das Ziel fällt. Zeitfenster schwächt um 18 und markiert, lenkt aber nicht mehr auf Gegner um |
| Sera | Sofort helfen | Impuls gibt dem schwächsten Helden 3 Block. Druckreserve heißt neu, wirkt wie zuvor Quellspiegel |
| Ilyan | Schilde verteilen | Schutzgewebe verschiebt bis 4 Block und legt 5 dazu, Schichtgewebe gibt allen jetzt und nächste Runde Block |
| Rask | Ätzen | **Ätzung**, siehe unten |
| Talia | Vorsorgen | **Keimung**, siehe unten |
| Zahir | Andere antreiben | **Befehl**, siehe unten |

## Neue Zustände
- **Ätzung** (Gegner, höchstens 5): Am Ende der Spielerphase so viel LP-Verlust durch den Block hindurch, danach eine Stufe weniger. Verbraucht keine Marke. Zählt für Aufladungen und Hypnose, die durch Schaden abbrechen. Die erste Form des Eisenphönix nimmt sie mit ins Grab.
- **Keimung** (Held): Heilt zu Beginn der nächsten Runde. Nur der höchste Wert zählt. Gefallene stehen nicht auf.
- **Befehl** (Held): Der nächste direkte Treffer macht so viel mehr Schaden. Nur der höchste Wert zählt, verfällt am Rundenende.

Umlenken auf Gegner gibt es nicht mehr. Alte Spielstände zeigen solche Angriffe wieder auf den Helden.

## Zwei Gegner in Sahr heißen und sehen anders aus
Fährtensucher statt Spiegelspäher, Sandvogtin statt Spiegelrichterin. Werte, Regeln und interne IDs sind gleich, alte Spielstände laufen weiter.

## Werte: James' Entwurf und jetzt
Mit den Entwurfswerten fiel der kluge Bot auf Grad 0 von 40 auf 29 % (alle 70 Teams, je 140 Läufe). Veyr, Zahir, Talia und Ilyan verloren am meisten, beim Startteam lag es vor allem am weggefallenen Umlenken auf Gegner. Angehoben sind nur Zahlen, keine Regeln.

| Technik | Entwurf | jetzt | Meisterschaft | Verfeinerung |
|---|---|---|---|---|
| Zeitfenster (Verbesserung von Kurswechsel) | −7 und Marke | −18 und Marke | | |
| Impuls | 2 Block | 3 Block | 2 → 3 Block | 4 → 5 Block |
| Hetzschnitt | 4 Schaden, +4 | 5 Schaden, +4 | 6 → 7 Schaden | 4 → 5 Schaden, +7 |
| Schutzgewebe | 4 verschieben, 4 dazu | 4 und 5 | 6 und 4 → 6 und 6 | 4 und 6 → 4 und 8 |
| Heilkranz | 4 sofort, 4 danach | 5 und 5 | 5 und 4 → 8 und 5 | 4 und 6 → 5 und 8 |
| Keimbalsam | 2 sofort, 2 danach | 3 und 3 | 3 und 2 → 5 und 3 | 2 und 4 → 3 und 5 |
| Wurzeltrank | 3 Block, 7 danach | 4 und 8 | 5 und 7 → 7 und 8 | 3 und 9 → 4 und 11 |
| Kampfbefehl | Treffer +5, 2 Block | +6 und 3 | +7 und 2 → +9 und 3 | +5 und 5 → +6 und 6 |

## Siegquoten
Kluger Bot, Expedition, je 150 Läufe pro Stand (alle Teams: 140) mit denselben frischen Startwerten, die beim Einstellen nicht benutzt wurden.

| Team | Grad | vor P23 | jetzt | Ziel |
|---|---|---|---|---|
| Startteam | 0 | 45 % | 41 % | rund 40 % |
| Startteam | 2 | 32 % | 23 % | 25 bis 30 % |
| Startteam | 5 | 6 % | 1 % | 5 bis 10 % |
| alle 70 Teams | 0 | 26 % | 28 % | |

Die Zahl gewonnener Kämpfe pro Lauf ist beim Startteam auf allen drei Graden praktisch gleich wie vorher. Auf Grad 5 erreichen 15 statt 19 % der Läufe Welt 3, von dort kommt aber fast keiner mehr durch. Das ist offen. Grad 6 bis 10 sind nicht gemessen, und es sind Bot-Werte, noch keine Menschen.
