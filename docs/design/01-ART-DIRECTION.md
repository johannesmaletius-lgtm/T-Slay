# T-Slay | Visuelle Richtung 01 – Glockenwald

**Explorationsvorschlag, noch nicht beschlossen.** Kein fertiges UI, keine Originalgrafiken aus anderen Spielen und keine Änderung an den Spielregeln im Code.

![Erster illustrierter Kampfentwurf](kampfkonzept-01.webp)

## Referenz: Slay the Spire 2
- [Offizieller Co-op-Screenshot und Release-Artikel](https://www.megacrit.com/news/2026-03-05-early-access-launch/): Vier Spielfiguren in einer gemeinsamen Szene sind eine besonders passende Referenz. T-Slay soll diese vier Figuren durch **einen** Spieler direkt steuerbar machen, ohne Kartensystem.
- [Art-Direction-Artikel von Mega Crit](https://www.megacrit.com/news/2024-10-02-neowsletter-issue-3/): Die Entwickler betonen klarere, weniger malerische Formen, mehr Farbe, Animation und bildschirmfüllende Momente. Das ist die wichtige gestalterische Richtung, nicht das Kopieren eines bestimmten Designs.
- [UI-/Kartenübersichts-Update](https://megacrit.com/news/2024-11-07-neowsletter-issue-4/): Größere und leichter unterscheidbare Bedienelemente, kompaktere obere Leiste. Wir behalten gute Lesbarkeit bei vier Figuren als Leitprinzip.
- [Presskit mit Original-Trailer](https://www.megacrit.com/press-kits/slay-the-spire-2/): Inspiration für rhythmische Bewegung und Szenenkomposition.

## Drei mögliche Art Directions

| Option | Bildwirkung | Aufwand/Risiko |
|---|---|---|
| A: Mystische Graphic Novel (Favorit, Bild oben) | Saubere handgezeichnete Figuren, leicht schräge Wesen aus Holz, Metall, Pflanzen und Magie; satte Petrol-, Bernstein- und Korallentöne; geschichtete 2D-Welten | Sehr gutes Verhältnis aus eigenständiger Optik, Lesbarkeit und umsetzbaren Sprites |
| B: Düsteres Tintenkabinett | Tiefe violette Schatten, gotische Silhouetten, Elfenbein und einzelne Neonakzente, groteske Gegner, raue Tintenlinien | Starke Atmosphäre, aber Gefahr zu ähnlicher Silhouetten und dunkler Screens |
| C: Fantasy-Miniaturen | Stilisiertes 3D bzw. gerenderte 2.5D-Figuren, Diorama mit plastischem Licht, Metall und Stoff | RAID-ähnliches Figurengefühl, deutlich mehr Pipeline für Modellierung, Rigging und konsistente Posen |

Ich würde A wählen, weil der visuelle Charakter einer Figur in ihrer Silhouette beginnt, nicht in der Zahl ihrer Details. Eine eigene, lebendige Welt ist interessanter als ein generisches Ritter-Magier-Setting. Nicht alle Biome müssen botanisch sein: Ruinen, goldene Wüste, Nebelgebirge und kristalline Tiefen können später jeweils eine eigene Palette bekommen.

## Battle UI

1. **Helden sind die Hauptsteuerung:** Vier volle Figuren links, kompakt gestaffelt mit freien Klickflächen. Gegner rechts, vorzugsweise nur 1–3 gleichzeitig. Die Figuren dürfen sich nicht gegenseitig verdecken. Auswahl am Portrait oder an der Figur; ausgewählte Figur mit dezentem goldenen Bodenring oder Rand.
2. **Skill-Leiste statt Hand:** Drei große, markante Icons der ausgewählten Figur, Kosten darunter; Cooldown als gut lesbare Zahl, gesperrte Aktion nicht nur farblich unterscheiden. Tooltip bzw. Fokus zeigt den Effekt und die Zielregel. Klick Skill, Klick Ziel, Aktion direkt ausführen. Kein Kartendragging.
3. **Kampf bleibt offen:** Gesundheitsbalken bei den Figuren, Absicht samt Zahl und Ziel oberhalb des Gegners, betroffener Held bei Hover/Fokus markiert. Gezielte Vorschau muss konkrete Werte anzeigen. Die Konzeptgrafik zeigt noch keine Zielanzeige – das ist ein wichtiger Punkt für die Umsetzung.
4. **Ressourcen:** Zentraler gemeinsamer Energiepool, rechts eindeutige Rundenende-Schaltfläche. Kleine Kopfzeile mit Gold, Karte, Etappe, Artefakten und Einstellungen. Keine langen HUD-Listen, die die Spielwelt verdecken.
5. **Konzeptwerte sind illustrativ:** Lebenspunkte im Bild sind Platzhalter, nicht die Zahlen aus dem Design der Mechanik. Die grafische Stimmung und Bedienstruktur zählen jetzt.

## Motion Graphics – späterer Assetplan

- **Hintergrund:** Ebene fern (Nebel/Bäume), Ebene mittel (Pilze, Licht, hängende Glocken), Ebene vorn (Brücke/Laub). Subtile Parallaxe; nur vereinzelte bewegte Lichter, Wasser oder Pflanzen. Keine dauernden Kamerafahrten im Kampf.
- **Helden:** Atmen/Idle als kleine Loop, Vorbereitung/Antizipation, kurzer Angriff, Trefferreaktion, Block, Schaden/Niederlage. Basisaktionen ca. 300–550 ms, stärkere Fähigkeiten etwas länger; Animationen dürfen das Spieltempo nicht künstlich bremsen.
- **Effekte:** Klar sichtbare Schutzfläche, ein auffälliger Impact-Frame, kurze Rückstoßanimation und Schadensanzeige. Effektfarbe und Form stehen für Aktionstyp; UI bleibt dabei lesbar.
- **Karte und Belohnung:** flüssiger Übergang von Kampf zur Weltkarte; bei Skill-Upgrade das Emblem kurz aufleuchten oder seine Form verändern lassen. Keine Kartenanimationen imitieren.
- **Produktion:** erst eine einzelne Arena und vier Originalhelden, dann wiederverwendbare getrennte PNG/WebP-Layer/Spritesheets oder Rigged-Sprites; VFX mittels Canvas/Godot je nach Engine. Ein statisches Mockup ist kein Sprite-Set. Für Browser und iPad-Safari später reduzierte Bewegung und Performance mitdenken; Zielplattform noch nicht festgelegt.

## Beispielpalette

Tiefes Petrol #10262D, leuchtendes Türkis #35C7B5, warmes Bernstein #E9A64A, Koralle #D36B67, dunkles Pflaume #543953, Elfenbein #EDE0BA. Nicht mechanisch überall dieselben Farben verwenden; Helden unterscheiden sich auch durch Form.

## Generierter Entwurf
`kampfkonzept-01.webp`, 1672×941. Originaler AI-generierter Designvorschlag zur Diskussion; keine Spieldatei. Ausgangsprompt liegt in [PROMPT-01.md](PROMPT-01.md).
