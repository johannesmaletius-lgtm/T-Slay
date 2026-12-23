# 02 | Technische Fundstücke aus Open Source

Die zehn Repositories wurden via GitHub-Metadaten geprüft; für die wichtigsten auch Quell-Dateien, die tatsächlichen Lizenzdateien und Funktionssignaturen. Stand 23.12.2026. Verweise sind auf die damals geprüften Commits festgeschrieben. Kein Projekt wurde hier ausgeführt oder mit T-Slay verschmolzen. Keine Originalspiel-Assets übernehmen.

## Priorität 1: konkret nutzbare Baupläne

### 1. GodotGameLab / guladam: Deck Builder Tutorial (MIT)
[Quellstand](https://github.com/guladam/deck_builder_tutorial/tree/91b408bc660e9b7389892dd4242a4d76e5bc9e77) | [Lizenz](https://github.com/guladam/deck_builder_tutorial/blob/91b408bc660e9b7389892dd4242a4d76e5bc9e77/LICENSE) | [Video: Gegnerabsichten](https://www.youtube.com/watch?v=g4vcoY8X_1o) | [Video: prozedurale Karte](https://www.youtube.com/watch?v=7HYu7QXBuCY)

Sehr guter, überschaubarer Slay-inspirierter Prototyp. Wichtig gerade abseits der Karten:
- [`scenes/enemy/enemy_action_picker.gd`](https://github.com/guladam/deck_builder_tutorial/blob/91b408bc660e9b7389892dd4242a4d76e5bc9e77/scenes/enemy/enemy_action_picker.gd): bedingte Aktionen zuerst, sonst gewichtetes Auswählen mit RNG. Für T-Slay bei Rundenbeginn geplante Aktion + Ziel speichern und bis zur Ausführung anzeigen.
- [`scenes/map/map_generator.gd`](https://github.com/guladam/deck_builder_tutorial/blob/91b408bc660e9b7389892dd4242a4d76e5bc9e77/scenes/map/map_generator.gd): Raster von Ebenen, zufällige Pfade, verhindert kreuzende Verbindungen, gewichtete Raumtypen, Boss-Anbindung.
- [`scenes/battle/battle.gd`](https://github.com/guladam/deck_builder_tutorial/blob/91b408bc660e9b7389892dd4242a4d76e5bc9e77/scenes/battle/battle.gd), [`effects/status_effect.gd`](https://github.com/guladam/deck_builder_tutorial/blob/91b408bc660e9b7389892dd4242a4d76e5bc9e77/effects/status_effect.gd), [`scenes/battle_reward/battle_reward.gd`](https://github.com/guladam/deck_builder_tutorial/blob/91b408bc660e9b7389892dd4242a4d76e5bc9e77/scenes/battle_reward/battle_reward.gd), [`global/rng.gd`](https://github.com/guladam/deck_builder_tutorial/blob/91b408bc660e9b7389892dd4242a4d76e5bc9e77/global/rng.gd): Einstiege in Rundenfluss, Zustände, Beute und RNG.
- GDScript; für Webprojekt lieber Mechanik und Datenstruktur in eigener Sprache umsetzen als die gesamte Godot-Szenenstruktur zu übernehmen. MIT-Code darf mit erhaltenem Lizenz-/Copyrightvermerk übernommen werden; Fremd-Assets gesondert prüfen.

### 2. GDQuest Open RPG (MIT)
[Quellstand](https://github.com/gdquest-demos/godot-open-rpg/tree/d59f2f71bc046ac53239a4e590861269e7100a36) | [Lizenz](https://github.com/gdquest-demos/godot-open-rpg/blob/d59f2f71bc046ac53239a4e590861269e7100a36/LICENSE) | [Credits](https://github.com/gdquest-demos/godot-open-rpg/blob/d59f2f71bc046ac53239a4e590861269e7100a36/CREDITS.md)

Stärkste etablierte Referenz für echte Figuren statt Karten. Der geprüfte Combat-Controller trennt Auswahl und Ausführung der Aktionen.
- [`src/combat/combat.gd`](https://github.com/gdquest-demos/godot-open-rpg/blob/d59f2f71bc046ac53239a4e590861269e7100a36/src/combat/combat.gd): Rundenzustand, Auswahl mehrerer Battler, Ausführung, Sieg/Niederlage.
- [`src/combat/battlers/battler.gd`](https://github.com/gdquest-demos/godot-open-rpg/blob/d59f2f71bc046ac53239a4e590861269e7100a36/src/combat/battlers/battler.gd), [`src/combat/actions/battler_action.gd`](https://github.com/gdquest-demos/godot-open-rpg/blob/d59f2f71bc046ac53239a4e590861269e7100a36/src/combat/actions/battler_action.gd): Figur und generische Aktion.
- [`src/combat/ui/action_menu/ui_action_menu.gd`](https://github.com/gdquest-demos/godot-open-rpg/blob/d59f2f71bc046ac53239a4e590861269e7100a36/src/combat/ui/action_menu/ui_action_menu.gd): Fähigkeitenauswahl; Action Menu und Ziel-Cursor separat.
- [`src/combat/combat_ai_random.gd`](https://github.com/gdquest-demos/godot-open-rpg/blob/d59f2f71bc046ac53239a4e590861269e7100a36/src/combat/combat_ai_random.gd): einfache Gegner-KI als Ausgangspunkt.
- Demo keine universelle Engine, aber nützliche Architektur; Assets und Credits beachten. Für eigene Variante Runde nicht zwingend wie im Vorbild vorplanen, sondern direkt ausführen.

### 3. BennyTheHeal: Godot Turn-Based Battle Kit (MIT-Text vorhanden, im Unterordner inkonsistente Pfadangabe)
[Quellstand](https://github.com/BennyTheHeal/godot-turn-based-battle-kit/tree/d8814a0be782de48061d03d57ec3e6286f930b2d) | [Root-Lizenz](https://github.com/BennyTheHeal/godot-turn-based-battle-kit/blob/d8814a0be782de48061d03d57ec3e6286f930b2d/LICENSE) | [Addon-Lizenz](https://github.com/BennyTheHeal/godot-turn-based-battle-kit/blob/d8814a0be782de48061d03d57ec3e6286f930b2d/addons/battle_kit/LICENSE.txt)

Passend zur RAID-Seite: mehrere Kämpfer, geschwindigkeitsabhängige Initiative, Skills, Status, Gegner-KI und Vorschau.
- [`addons/battle_kit/nodes/battle.gd`](https://github.com/BennyTheHeal/godot-turn-based-battle-kit/blob/d8814a0be782de48061d03d57ec3e6286f930b2d/addons/battle_kit/nodes/battle.gd): `get_turn_order`, `get_valid_targets`, `can_perform`, `perform`, `choose_ai_action`, `preview_damage`, `_tick`. Diese reale Code-Schnittstelle ist interessant als Architekturvorlage.
- [`addons/battle_kit/core/action.gd`](https://github.com/BennyTheHeal/godot-turn-based-battle-kit/blob/d8814a0be782de48061d03d57ec3e6286f930b2d/addons/battle_kit/core/action.gd), [`core/status.gd`](https://github.com/BennyTheHeal/godot-turn-based-battle-kit/blob/d8814a0be782de48061d03d57ec3e6286f930b2d/addons/battle_kit/core/status.gd), [`tests/battle_kit/test_battle.gd`](https://github.com/BennyTheHeal/godot-turn-based-battle-kit/blob/d8814a0be782de48061d03d57ec3e6286f930b2d/tests/battle_kit/test_battle.gd).
- Neu und nur ein Commit zum Recherchezeitpunkt: nicht blind übernehmen. Der Addon-Lizenztext nennt einen anderen Kit-Pfad, daher vor tatsächlicher Kopie Umfang klären. Demo an Inventar-Addon gebunden; für T-Slay unnötig. Root enthält MIT-Text, keine Annahme über Fremdart.

### 4. Slay the Web (AGPL-3.0) – beste Web-Referenz zum Studieren
[Spiel im Browser](https://www.slaytheweb.cards/) | [Quellstand](https://github.com/oskarrough/slaytheweb/tree/9bf3e782aeb79fb34e1cb13de69d9d0b6296b94c) | [Lizenz](https://github.com/oskarrough/slaytheweb/blob/9bf3e782aeb79fb34e1cb13de69d9d0b6296b94c/LICENSE)

JS-basierte Nachbildung mit UI-unabhängiger Logik. Tatsächlich eingesehene Dateien:
- [`src/game/actions.js`](https://github.com/oskarrough/slaytheweb/blob/9bf3e782aeb79fb34e1cb13de69d9d0b6296b94c/src/game/actions.js): `playCard`, `newTurn`, `endTurn`, `takeMonsterTurn`, `applyCardPowers`; Zustandsänderungen über definierte Aktionen.
- [`src/game/action-manager.js`](https://github.com/oskarrough/slaytheweb/blob/9bf3e782aeb79fb34e1cb13de69d9d0b6296b94c/src/game/action-manager.js): Aktionen in einer Queue, Verlauf, Undo/Redo.
- [`src/game/dungeon.js`](https://github.com/oskarrough/slaytheweb/blob/9bf3e782aeb79fb34e1cb13de69d9d0b6296b94c/src/game/dungeon.js): Dungeon-Graph, Pfade, Raumtypen und Routenverlauf.
- [`src/game/powers.js`](https://github.com/oskarrough/slaytheweb/blob/9bf3e782aeb79fb34e1cb13de69d9d0b6296b94c/src/game/powers.js): gemeinsame Repräsentation unterschiedlicher Zustände.
- [`tests/dungeon-graph.js`](https://github.com/oskarrough/slaytheweb/blob/9bf3e782aeb79fb34e1cb13de69d9d0b6296b94c/tests/dungeon-graph.js), [`tests/actions.js`](https://github.com/oskarrough/slaytheweb/blob/9bf3e782aeb79fb34e1cb13de69d9d0b6296b94c/tests/actions.js): Testideen.
- **Nicht als Default übernehmen:** AGPL ist Copyleft mit besonderen Pflichten bei netzbasiertem Betrieb modifizierter Software. Solange die endgültige T-Slay-Lizenz offen ist, nur Architektur verstehen und unabhängig selbst implementieren. Keine Fremdcode-/Asset-Kopie.

### 5. stsmapgen (MIT) – Map-Generator als eigene Komponente
[Quellstand](https://github.com/yurkth/stsmapgen/tree/5cd77fac11b7a8470f37963e5bd19a146bac8abc) | [Lizenz](https://github.com/yurkth/stsmapgen/blob/5cd77fac11b7a8470f37963e5bd19a146bac8abc/LICENSE) | [`sketch.js`](https://github.com/yurkth/stsmapgen/blob/5cd77fac11b7a8470f37963e5bd19a146bac8abc/sketch.js)

Generiert unregelmäßig platzierte Punkte, trianguliert und formt daraus Wege von Start zu Ziel. Nützlich als alternative Landkarten-Optik. Für garantiert spielbare Schichten und Raumregeln muss die Lösung angepasst werden; eigene Map lieber erst aus einfachem gerichteten azyklischen Graphen. Abhängigkeiten jeweils separat lizenzieren. README enthält separaten NFT-Hinweis (hier kein NFT-Einsatz).

## Priorität 2: ergänzende Fundstücke
| Projekt | Lizenzstand | Nutzen |
|---|---|---|
| [End of Eden](https://github.com/BigJk/end_of_eden/tree/bdfd8e319f654ebda836199853fbfbb2afd6558b) | MIT-Code, siehe Original-Lizenz | Go/Lua-Konsole; moddierbare Artefakte, Status und Inhalte, gute Referenz zur Datenmodellierung. |
| [Wooftactics](https://github.com/cty41/wooftactics/tree/73d673f48fbd993b2db26bb83b0e968dedd981ce) | Apache-2.0-Code; [Asset-Lizenz](https://github.com/cty41/wooftactics/blob/73d673f48fbd993b2db26bb83b0e968dedd981ce/ASSET_LICENSE.md) separat | Drei feste Helden in einer Run-Struktur über mehrere Ebenen, Grid-Kampf, deterministische Tests, umfangreiche Spezifikationen. Mehr Framework als für den MVP nötig. |
| [Slay-the-Spire-Map](https://github.com/SunnySunMoon/Slay-the-Spire-Map/tree/517e98d9ccbac62b2eaa46e52ff5627fc7273e12) | MIT | Zweite kompakte JS-Routen-Vorlage; [main.js](https://github.com/SunnySunMoon/Slay-the-Spire-Map/blob/517e98d9ccbac62b2eaa46e52ff5627fc7273e12/main.js). |
| [Rogue Card](https://github.com/kellernz1/rogue-card/tree/4dc86216fab77d6ece60bba7ecfa320ce5a51dfd) | README behauptet MIT, kein eigenständiger Lizenzfile in geprüftem Baum | React-Webprototyp, [mapGenerator.js](https://github.com/kellernz1/rogue-card/blob/4dc86216fab77d6ece60bba7ecfa320ce5a51dfd/src/logic/mapGenerator.js), [CombatScreen.jsx](https://github.com/kellernz1/rogue-card/blob/4dc86216fab77d6ece60bba7ecfa320ce5a51dfd/src/screens/CombatScreen.jsx). Nur Referenz solange Rechte nicht eindeutig sind. |
| [Decapitate the Spire](https://github.com/jahabrewer/decapitate-the-spire/tree/7a7b7fff1b10b35aefb30035531a42ce64d77182) | GPL-3.0 | Python-Headless-Klon, Simulations-/Testansatz. Nicht direkt importieren; kopiert nah an Originalinhalten. |

## Auswahl
Für einen browserbasierten, eigenen Kampfprototyp: einfache, unabhängig geschriebene TypeScript-/JavaScript-Funktionen, mit GameLab als MIT-Referenz für Gegnerabsichten/Karte und GDQuest für Figuren/Aktionen. Slay the Web als hochrelevantes Anschauungsmaterial, nicht als Abhängigkeit. Wenn Godot gewählt wird, GodotGameLab + GDQuest modular prüfen. Keine große Engine oder Copyleft-Quelle integrieren, bevor Engine, Zielplattform und Lizenz des Projekts entschieden sind.
