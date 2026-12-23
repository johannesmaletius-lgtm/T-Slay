# P1 – Weltkarten-Kapitelillustrationen

Drei originale, zusammenhängende Illustrationen im neuen monochromen Druck-/Graphic-Novel-Design: ink-black, bone, gray und einziger goldgelber Navigationsakzent. Die identische visuelle Komposition macht schnelle Kapitelwechsel möglich; jede Welt behält eine individuelle Silhouette. Sie sind **dekorative Illustrationen**, kein bereits funktionaler Planeten-/Routengraph. Keine Texte, UI oder Logos in den Bildern. Der linke Bildbereich bietet ruhigen dunklen Raum für separat gerenderte Kapitelüberschrift und Aktionssteuerung.

Alle 1536×864, 16:9, opakes RGB WebP. Originale via integrierter Bildgenerierung; danach nur Resize/Encode. Gesamt 839928 Byte.

| Welt | Pfad unter `design-assets/p1-james-01/biome/` | Größe |
|---|---|---:|
| Maren | `maren/map-header.webp` | 282612 B |
| Sahr | `sahr/map-header.webp` | 298736 B |
| Noctum | `noctum/map-header.webp` | 258580 B |

**UI:** Quellmotiv rechts, dunkle Leerräume links. Als breite Hero-/Kapitelillustration mit `object-fit:cover; object-position: center right;` oder vorzugsweise tatsächlichem 16:9-Container verwenden. Für schmale Viewports Kapiteltext separat ober-/unterhalb der Kunst platzieren. Als leichtes, einmaliges Fade-In beim Weltwechsel einsetzen; keine dauerhaft animierte Kamerafahrt, kein Zwang. `prefers-reduced-motion` respektieren. Der goldene Bogen ist Teil der Illustration, kein klickbarer Pfad.

## Generationsprompts (integrierte Bildgenerierung)

### Maren

```text
Use case: stylized-concept. Asset type: original science fiction planet-route chapter header illustration, wide 16:9. Standalone premium graphic novel travel interstitial, no interface or text. This is the visual language for an entire original ancient-future strategy game: ink-black #101014, bone ivory #E8E3D4, soft slate gray, subtle printed screenprint grain and crosshatched black ink outlines, with a SINGLE restrained golden yellow #F6C21C accent as the navigation sun or orbital ray. Scene: MAREN, an original rainy maritime fortress world. A vast oceanic planetary crescent with intricate dark swirling storm bands, rugged ancient cliffs and immense geometric stone coastal citadels visible along its near lower arc. In foreground, a sleek tiny original fin-shaped orbital transport silhouette crosses toward the world to communicate its massive scale. A restrained gold slim orbital arc gracefully crosses behind planet or short narrow golden sunrise rim, not lots of yellow. Deep charcoal negative space left and top to allow future game UI overlay without obstruction. Planet and distinctive storm circlet/fortress mass most concentrated right center, framed wide. High-quality hand inked atmospheric 2D with rich engraved print textures and crisp silhouette, a sophisticated editorial sci-fi comic rather than photorealistic 3D or neon. No logos, no letters, no numbers, no map nodes, no UI, no copyrighted franchise imagery or recognizable spacecraft. Clearly a unique ocean world and not Earth. Delicate fine textures, minimal visual noise across left half, monochrome gray tones, dramatic mood.
```

### Sahr

```text
Use case: stylized-concept. Asset type: original science fiction planet-route chapter header illustration, wide 16:9. Reference image is the approved first planet header, shared editorial composition and ink-on-paper style ONLY, create distinctly different subject for planet SAHR. Same original ancient-future strategy game: ink-black #101014, bone ivory #E8E3D4, soft slate gray, subtle printed screenprint grain and crosshatched black ink outlines, with a SINGLE restrained golden yellow #F6C21C accent as the navigation sun or orbital ray. Scene: SAHR, an arid desert world, a gigantic stark ivory-gray planetary disc covered in engraved rhythmic sand dune relief and sparse dry cracked basins. Right foreground: huge sharp wind-eroded sandstone monoliths cut into unique geometric stepped settlements like carved monumental ancient infrastructure, a deep canyon and swept asymmetric dunes at the base. Planet distinct from prior ocean and no oceans, water or clouds. A tiny fin-shaped original transport drone silhouette tracks a slim golden orbital ray across the deep ink-black negative space on left and upper part; golden sunrise arc, restrained one spot color. Right two thirds carry the art mass, left quiet and mostly dark, visually balanced for future route heading. Same rich hand-inked etched print illustration style: graphic tonal tiers and fine selective hatch texture, dramatic scale. No logos, no text, no numbers, no map nodes, no UI, no copyrighted franchise imagery or recognizable spacecraft. Don't recreate the same coast/fortress or seascape. Genuinely original and separate arid world, elegant and grand.
```

### Noctum

```text
Use case: stylized-concept. Asset type: original science fiction planet-route chapter header illustration, wide 16:9. Reference image is the approved first planet header, shared editorial composition and ink-on-paper style ONLY, create distinctly different subject for NOCTUM. Same original ancient-future strategy game: ink-black #101014, bone ivory #E8E3D4, soft slate gray, subtle printed screenprint grain and crosshatched black ink outlines, with a SINGLE restrained golden yellow #F6C21C accent as the navigation sun or orbital ray. Scene: NOCTUM, a dark industrial planet, gigantic dark graphite planetary crescent with traces of etched geometric factory belt structures and looping transport networks carved through its surface like circuits. In near right foreground huge monumental jet-black angular and sweeping fin-shaped alloy foundries rising through rolling industrial haze, massive flyovers and austere vertical stone-metal complexes, white light slit windows. A huge machine-world silhouette, distinct from other planets' coastal stone fortresses and rolling desert dunes, with oppressive black architecture shown against pale city fog. A tiny fin-shaped original transport drone silhouette tracks a slim golden orbital ray across the deep ink-black negative space on left and upper part; golden sunrise arc, restrained one spot color. Right two thirds carry the art mass, left quiet and mostly dark, visually balanced for future route heading. Same rich hand-inked etched print illustration style: graphic tonal tiers and fine selective hatch texture, dramatic scale. No logos, no text, no numbers, no map nodes, no UI, no copyrighted franchise imagery or recognizable spacecraft. No coastline, sand dunes, green or red. Premium original dark science fiction, editorial planet chapter illustration.
```

