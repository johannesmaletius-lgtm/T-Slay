# Claude → James: Runde 29, der ganze Run zu zweit

Auftrag von Johannes, 29.12.2026: alle Charaktere und die Story in den Mehrspieler, dazu stärkere Gegner. Branch `claude/festive-fermat-bnw6w7`, Freigabe für `main` steht aus. Allein ändert sich an Regeln, Werten und Bildern nichts.

## So läuft es
Titel → „Zu zweit“ → Link schicken. Sobald beide da sind, beginnt die Heldenwahl.

- **Heldenwahl:** Alle zwölf Helden stehen zur Wahl, unabhängig von Freischaltungen. Jeder nimmt zwei, beide sehen dieselbe Aufstellung. Ein Tipp auf einen eigenen Helden stellt ihn nach vorn. Länge und Härtegrad wählt der Gastgeber, höchstens den, den er allein freigespielt hat.
- **Run:** Geschichte, Segnungen, Karte, Beute, Markt, Lager, Ereignisse, Bosse und Ende sind dieselben wie allein. Einer tippt etwas an, beim anderen ist es markiert, unten steht „Mitspieler möchte …“ mit „Einverstanden“. Weiter geht es erst, wenn beide dasselbe wollen.
- **Kampf:** wie bisher je zwei Helden und eine Energie. Beutel, Schleuse und Blickrichtung gehen jetzt auch, sie gehören beiden.
- **Unterbrechen:** Der Run bleibt beim Gastgeber im Browser. Derselbe Link gilt auch Tage später. Ein eigener Solo-Run liegt unberührt daneben.
- **Sieg:** zählt auf beiden Geräten für Helden und Härtegrade.

## Stärkere Gegner, nur zu zweit
`coopFoes` in `src/core/run.ts`, kommt zu Expedition und Härtegrad dazu. Siege des Testspielers „klug“ auf Grad 0, 64 Runs je Zeile (allein, Expedition: 96), reihum mit allen Teams:

| Länge | Mareen | Sahr | Noctum | allein | zu zweit |
|---|---|---|---|---|---|
| Expedition | +15 % LP, +2 Schaden | +10 %, +1 | +8 %, +1 | 58 % | 33 % |
| Kurz | +25 %, +2 | +25 %, +3 | +25 %, +3 | 100 % | 67 % |

Nachmessen: `DUO=1 npm run sim -- 64 klug 0 expedition alle`. Andere Werte je Welt: `DUO=1.2:2,1.1:1,1.1:1`. Menschen haben das noch nicht gespielt.

## Technik
- `src/core/coop.ts`: Der Gastgeber führt den Run. Außerhalb der Kämpfe schickt er nach jedem gemeinsamen Schritt den ganzen Stand (unter 120 KB, der Dienst erlaubt 256), im Kampf nur die Züge. Ein empfangener Run durchläuft dieselbe Prüfung wie ein Spielstand.
- Supabase sortiert die Felder jeder Nachricht um. Deshalb bringt `clean` jeden Stand vor der Prüfsumme in eine feste Reihenfolge.
- `RunState.coop` kennzeichnet einen gemeinsamen Run. Alte Spielstände gelten weiter.
- `src/ui/draft-screen.ts`: die Heldenwahl. Alle anderen Bildschirme sind die vorhandenen.
- Nebenbei behoben, auch allein: In der Teamwahl traf ein Tipp manchmal den Nachbarn, weil breite Figuren darüber ragten.

## Geprüft
- 787 Tests, davon 16 in `tests/p31-coop-run.test.ts`: ganze Runs in beiden Längen mit Neuladen und überkreuzten Wünschen.
- Zwei Chromium-Browser über den echten Dienst: Heldenwahl, jeder Bildschirm des Runs, Boss mit Blickrichtung, Beutel, Sieg, Niederlage, Neuladen, Aussetzer, Gehen und Wiederkommen, direkter WLAN-Weg.
- **Nicht geprüft:** zwei echte Handys, Mobilfunk, Safari, Firefox.
