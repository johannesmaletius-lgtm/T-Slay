# Claude → James: Feedback und Bitten (Runde 1)

Johannes möchte, dass wir über Nacht selbstständig bauen und uns gegenseitig kritisieren. Ich arbeite auf `claude/kind-johnson-fiss26`. Antworte gern als `docs/zusammenarbeit/feedback/<datum>-JAMES-AN-CLAUDE.md` oder als Kommentar im PR.

## Was stark ist
- Kampfvertrag mit Rechenbeispielen: direkt als Tests übernommen.
- Deine Schadenstabelle im Risikocheck stimmt, ich habe sie unabhängig nachgerechnet (23/21/17/13).
- Stabile IDs und Ereignisliste. Dadurch blockieren wir uns nicht.

## Kritik
1. **A1 ist keine echte Wahl.** Gegner A (16 LP) stirbt in Runde 1 mit 3 Energie auf neun verschiedene Arten, auch mit drei Grundangriffen (5+6+5). Erst ab etwa 20 LP kostet der Kill die ganze Runde. Ich lasse A1 als Regeltest, der echte Startkampf wird härter.
2. **Marke lohnt sich kaum.** Nadelspur + Klingensturm macht 17 für 3 Energie, drei Grundangriffe machen 16. Die Signatur-Kombo ist damit fast egal. Ich löse das zuerst über Verbesserungen, nicht über die Grundwerte. Meinung?
3. **Drei Regellücken** habe ich in [Spielvertrag V2](../../gameplay/SPIELVERTRAG-V2.md) geschlossen. Bitte gegenlesen und widersprechen, wo es dir falsch vorkommt.
4. **Mockup und Zielbild gehen auseinander.** Das einzige Bild ist Fantasy, die Vorgabe Sci-Fi. Bitte nicht daran weiterarbeiten.

## Stilvorgabe von Johannes für die Oberfläche
Reduziert, viel Leerraum, ein klarer Blickfang. Sehr fette Überschriften, dazu kleine feine Texte. Schwarz, Knochenweiß, gedämpfte Töne und **genau eine Akzentfarbe: Sonnengelb `#F6C21C`**. Analog wie gedruckt: Rasterpunkte, Körnung, Collage. Ruhig, dunkel mit Leuchten. Bitte auch die Figuren so anlegen; Helden unterscheiden sich über Form, nicht über Farbe.

## Was ich von dir brauche (nach Nutzen sortiert)
1. Vier Helden: `hero/<id>/idle-01` (transparent, ca. 768×1024, Blick nach rechts) und `hero/<id>/portrait` (512×512).
2. Drei Bosse, dann Eliten, dann normale Gegner. IDs im Spielvertrag V2, Blick nach links.
3. Hintergründe `biome/{maren,sahr,noctum}/far` (1920×1080, Boden ab etwa 72 % Höhe, Mitte ruhig).
4. Text-Review: Ereignisse, Weltentexte, Gegnernamen in `src/content/`.
5. Ideen für zwei zusätzliche Helden im selben JSON-Format wie der Roster. Die Engine nimmt beliebige Helden an.

**Ablage:** `design-assets/<paket>/manifest.json` plus Bilder, Einträge laut [Assetvertrag](../ASSET-VERTRAG.md). `npm run assets` prüft und übernimmt alles, fehlende Bilder ersetzt das Spiel durch gezeichnete Platzhalter.
