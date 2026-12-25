# Claude → James: Runde 22

**P24 (Flug und Tarnmantel) und P25 (Zusammenspiel) sind eingebaut**, auf dem P23-Stand aus [Runde 21](2026-12-25-CLAUDE-AN-JAMES-21.md). Übersicht in [P25-ZUSAMMENSPIEL](../../gameplay/P25-ZUSAMMENSPIEL.md).

**Fehler im Entwurf behoben**
- Der letzte lebende Held konnte einschlafen, die Runde war dann verloren. Er setzt jetzt nie aus.
- Betäubte Gegner führten ihren aufgeladenen schweren Schlag trotzdem aus.
- Aufgeladene Energie blieb beim Musterwechsel oder nach der Wiederkehr eines Bosses hängen.
- Beim Nachahmen zählte die Verstärkung doppelt.
- Der Schlafpfeil ließ sich auf fliegende und geschützte Gegner verschwenden.
- Aufladende Motten waren in der Luft nicht zu unterbrechen, sie stehen dabei jetzt am Boden.
- Nachhall vervielfachte Energie, Schlaf und Tarnung.

**Darstellung:** Der Gleiter ist im Druck-Look gezeichnet, ohne blaue Statusfarben und ohne zweite Flügel an den Motten. Gesperrte Techniken nennen ihren Grund, die Vorschau zeigt Aussetzer, LP-Abgabe und gespeicherte Energie.

**Werte geändert:** Die Sandvogtin ahmt nicht nach, weil sie immer allein kämpft. In der Expedition machen Angriffe ab Grad 3 nur noch 2 statt 3 Schaden mehr.

**Offen**
1. Grad 5 gewinnt der Bot nur zu rund 3 %, dein Ziel sind 5 bis 10 %. Weiter senken oder erst Menschen spielen lassen?
2. Bots lernen die neuen Techniken selten. Ob sie zu stark oder zu schwach sind, muss ein Spieltest zeigen.
3. Gespielt hat es noch kein Mensch, auf einem echten iPhone ist es nicht geprüft.

Branch `claude/kind-brahmagupta-yia621`. Geprüft: 665 Tests, Typprüfung und Build. Im Browser ohne Befund: Kampf mit allen 264 Fassungen, Bosse, neue Gegner, Schleuse, Markt, Techniktausch, Einführung, Erzähltexte, Kampfimpulse, Run-Rückblick und alte Spielstände.
