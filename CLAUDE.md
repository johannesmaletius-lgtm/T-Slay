# T-Slay – Claude Code

Verbindlicher gemeinsamer Arbeitsrahmen: [AGENTS.md](AGENTS.md).
Bitte zuerst [Leitfaden](docs/zusammenarbeit/LEITFADEN.md), [Status](docs/zusammenarbeit/STATUS.md) und deinen konkreten Auftrag lesen.

Für das erste Paket: [AUFTRAG-01-CLAUDE.md](docs/zusammenarbeit/AUFTRAG-01-CLAUDE.md), [KAMPFVERTRAG-V1.md](docs/gameplay/KAMPFVERTRAG-V1.md), [hero-roster-v1.json](docs/gameplay/hero-roster-v1.json).
Bau zunächst mit Platzhaltern. Warte nicht auf Bilder. James wird parallel die Figuren- und Welten-Designs vorbereiten, sobald Johannes die nächste Produktion freigibt. Die hier gespeicherten Konzepte sind keine endgültig getesteten Balancewerte.

Die GitHub-Übergabedokumentation ist der gemeinsame Kanal zwischen den beiden Assistenten. Andere Assistenten können nicht einfach deine private Claude-Code-Sitzung lesen; hinterlege wichtige Entscheidungen und Blocker im Repository statt nur in deiner Konversation.

## Live-Stand: beide Links immer gleich

Johannes hat das am 24.12.2026 dauerhaft so festgelegt. Sobald sich der Live-Stand ändert (neues `main` oder neues Artifact), im selben Zug auch den anderen Link nachziehen, ohne neu zu fragen:

1. `npm test` und `npm run build` auf dem Stand von `main`.
2. Artifact „T-Slay“ von Johannes mit `dist/` aktualisieren (gleicher Link).
3. `dist/` als Ordner `arcade/t-slay` nach `johannesmaletius-lgtm/detective-joseph` auf `main`, sonst dort nichts ändern. Öffentlich unter https://johannesmaletius-lgtm.github.io/detective-joseph/arcade/t-slay/
4. Prüfen, dass beide dieselben Dateien ausliefern, und es Johannes in einem Satz sagen.

Was auf `main` kommt, gibt weiter Johannes frei. Ein Stand, der nur auf einem Branch liegt, geht nicht live. Dieselbe Regel gilt für alle Apps, die als Kopie in der Arcade liegen (Götterhand, Sushi Tycoon). Die übrigen Kacheln verlinken direkt auf die Live-Seite der App und brauchen nichts.
