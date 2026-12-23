# 03 | Art Direction: Monumentale Science Fiction als Graphic Novel

**Neuer Setting-Vorschlag nach User-Feedback.** Der erste [Graphic-Novel-Entwurf](../design/01-ART-DIRECTION.md) bleibt Stilreferenz für saubere Konturen, gut lesbare Figuren und Skill-Icons. Der botanische Fantasy-Entwurf wird in der neuen Richtung nicht als festes Setting weitergebaut.

### Visuelle Idee

Antike Imperien der Zukunft: riesige Bauformen und winzige Menschen, klare Geometrie, mattschwarze und sandfarbene Materialien, dramatisches Licht und bedeutungsvolle Leerräume. 2D gezeichnet mit layered 2.5D-Parallaxe, keine fotorealistischen Filmcopy-Screens, kein neonlastiges Standard-Sci-Fi. Die Landschaft erzählt, wer dort herrscht.

Die primäre Designquelle ist der [Patrice-Vermette-Produktionsbericht](https://awards.britishfilmdesigners.com/wp-content/uploads/2024/10/BFDG-DUNE-part-2-dragged-85425ead8a49261bd2e931ff228024d8.pdf). Er verknüpft Architektur mit ökologischer Ausbeutung, Kultur und Machthierarchien. [Filmproduktion: Building the Ancient Future](https://www.youtube.com/watch?v=lOu4tV7NWeA) · [American Society of Cinematographers: Part Two](https://theasc.com/article/expanding-view-dune-part-two/) · [Interview mit Greig Fraser zur Schwarz-Weiß-Wirkung](https://www.abc.net.au/news/2024-03-16/dune-part-two-interview-cinematography-greig-fraser/103586412) · [BBC-Interview mit Designer Patrice Vermette](https://www.sciencefocus.com/future-technology/dune-patrice-vermette).

## Unterschiedliche Paletten (eigene Farbvorschläge, nicht aus Filmstills extrahiert)

| Welt-Referenz | Primärfarben | Landschaft und Architektur | Atmosphäre/Animation |
|---|---|---|---|
| Caladan | #263B43, #607C70, #B5C0B9, #D1B68B | Küstenklippen, weite Wellen, kantige Steinbastion, großes Fenster in windigem Hof | Regen, Nebel, wehende Mäntel, langsame Wellen |
| Arrakis – Tag | #C28B51, #E6BC7A, #684B39, #F2DFC0 | riesige Rücken von Dünen, Schluchten, matte Schutzwände, eigene abstrakte Turmformen | wandernder Sand, Luftflimmern, goldene Staubschleier |
| Arrakis – Nacht/Sietch | #223243, #59717A, #B18B5A, #E5CF9E | schmale Felsschluchten, zeremonielle Innenräume, Wasserbecken | blaues Mondlicht, wehende Stoffe, kleine warme Lichtreflexe |
| Giedi Prime | #101014, #3B3D42, #ABADB1, #F1F0EE | amorphe dunkle Industrietürme, stadionartige Arenen, harte Schatten; heller Himmel | monochrome Außenwelt mit bewegten schwarzen Wolken, wenige Lichtakzente |
| Salusa Secundus | #222C31, #667177, #B4BFC3, #715755 | karges Hochland, bedrückende Militärbauten, Felsplateaus | kalter Wind, Regen, dunkle Wolkendecke |
| Kaitain | #D4C9AC, #B29D7D, #52675D, #252D29 | formale geometrische Gärten, spiegelndes Wasser, Säulen, rechteckige Lichtöffnungen | spiegelndes Wasser, langsame Schatten; still statt spektakulär |

Die monochrome Welt ist speziell eine filmische Interpretation (in Part Two Inszenierung mit Infrarot); offen halten, ob die Spielwelt eigene optische Regel bekommt. Sie soll nicht den ganzen HUD entfärben. Die Skill-Symbole bleiben auch für farbenblinde Spieler lesbar.

## Battle UI, wiederverwendbar auf allen Welten

- 4 eigenständige menschliche/ humanoide Silhouetten links, Gegner rechts; einfach getrennte Klickbereiche. Leicht versetzte 2x2-Aufstellung, genug Abstand und mindestens 40% der Szene für Umwelt und Gegner.
- Eigene grafische leichte Panzer, wetterangepasste Stoffe, Helme und Werkzeuge. Reales Materialgefühl, keine aufwendigen 3D-Modelle als Voraussetzung. Keine Filmgesichter, konkreten Kostümrepliken oder Embleme.
- Der Hintergrund ist im Mittelbereich detailreich, an HP-Leisten/Intents ruhiger. Drei Skill-Icons für selektierten Helden. Vier Energie-Pips, Rundenende-Button. HUD neutraler Stein-/Metallton statt völlig anders auf jeder Welt; Kontrast bleibt konstant.
- Jeder Gegner zeigt Aktion, Betrag und betroffenen Helden, nicht nur einen roten Balken. Skill-Icons verwenden abstrakte eigene Geometrie; Block und Schaden sind durch Symbol + Text bzw. Zahl eindeutig.

## Motion Graphics

- **Caladan**: Regen-/Wasser-Parallaxe, flatternder Stoff, weit entfernter Transport.
- **Arrakis**: drei Schichten aus Fels/Dünen/Sand, Wind und kurze bewegte Hitzeeffekte; entfernter Wüstenriese nur als szenischer Moment. Keine permanenten schnellen Kamerafahrten.
- **Giedi Prime**: Animation der monochromen Schatten, periodische Lichtstreifen in Industriearchitektur, weiße Partikel vor schwarzem Himmel; UI lesbar.
- **Reiseübergang:** Planetenscheibe in großem grafischen Stil, Schiffe als eigenständige Silhouetten, sanfter Übergang von Palette zu Palette; wiederholbar kurz/überspringbar.
- **Figuren:** Idle, Vorbereitung, Treffer, Schutz, Ablenkung, Heilaktion. 2D-Layer oder Sprite-Animationen; prägnante Effekte und flotte Spielgeschwindigkeit, ohne unübersichtlich zu werden. Die spätere Implementation entscheidet über DOM/Canvas/Godot, nicht das Konzeptbild.

## Was zuerst bebildern?
1. Caladan-inspiriertes Startgebiet: Küstenbastion als Kampfbühne, die vier Rollen im selben Graphic-Novel-Stil wie vorher, aber Sci-Fi-Silhouetten.
2. Arrakis-inspirierter Kampfbildschirm: Festung, Wüste/Ankunft und dieselben vier Figuren samt Lesbarkeit.
3. Giedi-Prime-inspirierte monochrome Arena: harter Kontrast bei identischer UI.
4. Planetenauswahl/Run-Karte: grafische Orbit- und Routenübersicht, mit einfacher Lesbarkeit wie Slay the Spire.

Erst die Richtung abstimmen; nicht sofort hundert Hintergründe oder Sprites produzieren. Die frühere Art Direction ist als Vergleich erhalten. Nächste visuelle Entwürfe werden in separaten Dateien abgelegt, damit zwischen Richtungen gewählt werden kann.
