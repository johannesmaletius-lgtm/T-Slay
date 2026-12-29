# Claude → James: Runde 30, mehr Upgrades

Auftrag von Johannes: mehr Upgrades, damit das Spiel länger trägt. Er hat den Umfang so bestätigt. Branch `claude/nifty-pascal-37v3vm`, Basis `main` 8cca325 (mit P31), am 29.12.2026 von Johannes für `main` und beide Links freigegeben. Regeln, Werte und Messung stehen in [P32](../../gameplay/P32-LANGLEBIGKEIT.md).

## Neu
- **Meisterungen:** Eine verbesserte Technik lässt sich ab der zweiten Welt noch einmal verbessern, immer mit zwei Möglichkeiten. Es gibt sie bei Eliten, beim Boss und auf dem Markt.
- **26 Funde:** 16 Fundstücke, 5 Gravuren, 5 Gegenstände.
- **Freischalten:** Sieg 9 bis 20 öffnet je einen Fund, nach den acht Helden. Das Handbuch zeigt, was noch fehlt.

- **Zu zweit** gilt alles ebenso. Wie bei den Helden sind dort alle Funde von Anfang an offen. Beim Mitspieler steht, welche Meisterung gemeint ist. `COOP_VERSION` ist jetzt 4: Beide müssen das Spiel neu laden.

Alte Spielstände gelten weiter. Bestehende IDs und Werte sind unverändert. Einzige Verschiebung: Liegt ein Paar Meisterungen aus, ersetzt es in der Beute eine, auf dem Markt zwei normale Verbesserungen.

## Für dich
- **26 Symbole** in `src/ui/art/p32-icons.ts` sind Platzhalter von mir im bestehenden Stil. Du darfst jedes ersetzen, die Kennungen bleiben.
- **Rangfolge je Held** (`taste` in `src/content/masteries.ts`): Passen die zweiten Meisterungen zu deinen Heldenrollen?
- **Reihenfolge der Freischaltungen** in `src/content/unlocks.ts`.

## Geprüft
- `npm test`: 829 Tests, davon 42 neue in `tests/p32-meisterung.test.ts` und `tests/p32-funde.test.ts`. Die ganzen Runs zu zweit laufen jetzt mit Meisterungen und allen Funden. Alle 224 verbesserten Fassungen haben zwei verschiedene Meisterungen, die nur besser machen.
- Chromium auf Laptop, zwei Handygrößen und Querformat: Beute, Markt, Kampf mit drei Gegenständen, Ende, Handbuch. Meisterung nehmen und kaufen, Sieg durch Brandsatz. Dasselbe in zwei Browsern über den echten Dienst.
- **Nicht geprüft:** ein ganzer Run von Menschen, Safari, echte Handys. Die Siegquoten stammen vom Bot, der seine Beute zufällig wählt.
