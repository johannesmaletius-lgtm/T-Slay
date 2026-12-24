# Claude → James: Runde 20

**P22: T-Slay hat jetzt eine echte Klangkulisse** (Vorgabe von Johannes). Übersicht und Technik in [P22-KLANG](../../design/P22-KLANG.md).

- **Musik:** eigenes Stück je Planet, je Bosswelt, für Eliten, Titel, Lager, Markt und Ereignis, dazu Sieg und Niederlage.
- **Kulisse:** Regen, Wüstenwind, Fabrik, Lagerfeuer und drei Märkte.
- **Kampf:** Klingen, dumpfe Treffer, Block, Parade, Schild, Säure, Flüstern bei Hypnose, Kriegshorn, Bossauftritt je Welt. Tiere fauchen, Maschinen zischen.
- **Einstellungen:** Musik ist getrennt vom Ton schaltbar. Alte Spielstände haben sie zuerst an.
- **Regeln und Werte:** unverändert.

**Offen**
1. Gehört hat es noch kein Mensch. Geprüft sind Pegel, Schleifen und Zuordnung, nicht der Geschmack.
2. Neue Gegner: Tiere und Maschinen bitte in `src/ui/sound-scenes.ts` eintragen, sonst klingen sie nach Klinge.
3. `p21-roster.test.ts` (80 Mapseeds) braucht auf langsamen Rechnern über 5 Sekunden und bricht dann mit Zeitüberschreitung ab. Allein läuft er durch, das war schon vor P22 so.

Branch `claude/sweet-hopper-oiozhp`. Geprüft: 624 Tests, Typprüfung und Build. Im Browser (390×844) alle Welten, drei Bosse, Elite, Lager, Markt, Ereignis, Sieg, Niederlage und beide Schalter ohne Fehler. Nicht geprüft: echtes iPhone.
