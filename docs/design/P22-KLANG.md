# P22: Klang

Musik, Kulisse und Geräusche liegen als MP3 unter `public/assets/audio` (zusammen 10 MB). Alles wurde für T-Slay neu erzeugt, mit Eleven Music und ElevenLabs Sound Effects. Dune war nur Stimmungsvorbild, es steckt keine fremde Aufnahme und kein bekanntes Thema darin. Die Originale liegen im ElevenLabs-Projekt „T-Slay Planetenmusik“ von Johannes.

## Musik

| Wo | Stück | Charakter |
|---|---|---|
| Mareen | `music/maren` | Kriegspfeifen, tiefe Celli, Holztrommeln wie Brandung |
| Sahr | `music/sahr` | leiser Beginn, Einsatz der Trommeln nach 30 Sekunden, Klagestimme ohne Worte |
| Noctum | `music/noctum` | Maschinenpuls, verzerrter Bass, Metallschläge |
| Bosse | `music/boss-maren`, `boss-sahr`, `boss-noctum` | je Welt ein eigenes, schnelles Kampfstück |
| Eliten | `music/elite` | gespannter Puls |
| Titel, Lager, Markt und Ereignis | `music/title`, `rest`, `event` | ruhig |
| Ende | `music/won`, `music/lost` | einmalig, danach das Titelstück |

Planeten und Bosse dauern je rund eine Minute und laufen als Schleife ohne Naht. Nach einem Boss setzt die Musik der Welt dort fort, wo sie aufgehört hat.

## Technik

- `src/ui/sound-scenes.ts` ordnet jedem Bildschirm Musik und Kulisse zu und kennt Tiere und Maschinen.
- `src/ui/sound.ts` lädt, blendet und spielt. Jedes Geräusch hat zwei bis vier Varianten, nie zweimal dieselbe hintereinander. Nur Landung hat eine.
- `src/ui/synth.ts` ist die alte Klangpalette. Sie springt ein, solange eine Aufnahme noch lädt.
- `src/content/audio-manifest.json` nennt Schleifenpunkte und Zahl der Varianten. Alle Varianten eines Geräuschs liegen aneinandergehängt in einer Datei, das Manifest nennt ihre Längen in Byte. Grund: Ein Artifact fasst höchstens 512 Dateien. Wer eine Datei tauscht, passt das Manifest an, `tests/p22-sound.test.ts` prüft den Abgleich.
- Lautheit: Musik −15 bis −20 LUFS, Kulisse etwa −25 LUFS, Geräusche auf gleichen Spitzenpegel gebracht.
- Einstellungen: „Ton“ schaltet alles stumm. Darunter vier Regler (Gesamt, Musik, Geräusche, Umgebung) in Schritten von 5 %. 100 % ist die ursprüngliche Mischung.

## Lizenz

Die Nennung „Musik und Klänge: Eleven Music und ElevenLabs“ steht in den Einstellungen und muss bleiben. Vor einem Verkauf des Spiels sind die Nutzungsrechte des Tarifs noch einmal zu prüfen.
