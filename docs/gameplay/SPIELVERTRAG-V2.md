# Spielvertrag V2 – kompletter Run

Stand 23.12.2026, Autor: Claude. Ergänzt den [Kampfvertrag V1](KAMPFVERTRAG-V1.md), ersetzt ihn nicht. Heldenwerte bleiben im [Roster-JSON](hero-roster-v1.json). Alles hier sind Arbeitswerte; maßgeblich sind die Daten unter `src/content/`.

## Geschlossene Regellücken aus V1

| Frage | Entscheidung | Grund |
|---|---|---|
| Stapelt sich Gegnerblock? | Nein. Zu Beginn seines eigenen Zugs verliert ein Gegner den alten Block, danach wirkt die Absicht. | Ein Dauerblocker würde sonst unbesiegbar. |
| Wirkt Wunde bei komplett geblocktem Treffer? | Nein. Zusatzeffekte brauchen mindestens 1 LP-Schaden. | Schutz bekommt einen zweiten Wert, Vorschau bleibt einfach. |
| Was tun Gegner ab Runde 2? | Festes, zyklisches Skript je Gegner. Nur die Zielwahl nutzt den Seed. | Lernbar statt zufällig. |
| Störsignal gegen Flächenangriff? | Erlaubt, aber nur −3 statt −5 je Ziel. Kurswechsel nie. | Sonst schlägt es Bastion immer. |
| K.O. nach dem Kampf? | Held kehrt nach dem Sieg mit 1 LP zurück (Vorschlag James). | Fehler schmerzen, der Run lebt weiter. |

## Neue Absichten und Zustände

- `sweep`: Flächenangriff auf alle lebenden Helden. `guard`: Block für einen Verbündeten. `buff`: dauerhaft +Schaden. `rest`: nichts.
- `charge`: kündigt einen schweren Schlag für die **nächste** Runde an. Verliert der Gegner in dieser Runde mindestens den angezeigten Wert an LP, fällt der Schlag aus.
- `jam` („Gestört“): nächste Fähigkeit dieses Helden kostet +1 Energie. Endet nach Einsatz oder am Rundenende. Klarwasser entfernt erst Wunde, dann Gestört.

## Welten (eigene Arbeitstitel, keine Dune-Namen im Spiel)

| ID | Name | Vorlage in `docs/world` | Kampfregel |
|---|---|---|---|
| `maren` | Maren | Küstenwelt | keine |
| `sahr` | Sahr | Wüstenwelt | Sandsturm: alle drei Runden 5 Schaden an **allen**, auch Gegnern, Block hilft |
| `noctum` | Noctum | Industriewelt | Takt: ungerade Runden +3 Gegnerblock, gerade Runden +2 Gegnerschaden |

## Gegner-IDs (für Assets: `enemy/<id>/idle-01`)

| Welt | normal | Elite | Boss |
|---|---|---|---|
| maren | `hofgardist`, `pikenier`, `nebellaeufer`, `signaltraeger` | `klippenwaechter` | `schildkommandant` |
| sahr | `staubreiter`, `glasskorpion`, `wasserdieb`, `konvoidrohne` | `erntekoloss` | `wuestenschatten` |
| noctum | `schichtlaeufer`, `stanzdrohne`, `lichtschneider`, `aufseher` | `arenachampion` | `direktor` + `klammer` |

## Run

Drei Welten mit je einer verzweigten Route aus Kampf, Elite, Lager, Ereignis und Karawane, am Ende ein Boss. **Wasser** ist die einzige Run-Ressource. Nach Kämpfen: eine von drei Verbesserungen oder ablehnen. Die drei lassen sich gegen Wasser neu auslegen: zuerst 15, danach jedes Mal 10 mehr, bei jeder Beute wieder von vorn. Jede der 12 Fähigkeiten hat zwei Varianten (A/B), pro Run geht nur eine davon. Elite und Boss geben Fundstücke. Härtegrade 0–5 nach dem ersten Sieg.
