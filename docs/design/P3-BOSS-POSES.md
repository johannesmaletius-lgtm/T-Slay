# P3 · Bossangriffe und Deserteur

Claude-Feedback Runde 2, 23.12.2026. Drei transparente Original-Referenzedits, gesonderter Asset-Manifest ordnet jede Pose exakt der vorhandenen Figur zu.

- Schildkommandant: Schildstoß links, braced stance, gelber Schildstreifen.
- Wüstenschatten: tiefer Ausfallschritt, erhobene Vorderklaue, gelbes Auge.
- Direktor: sichtbare befehlende Handgeste, Sternabzeichen unverändert.

[Posenübersicht](p3-boss-poses.webp). Die drei neuen Bilder sind 768×1024, zusammen rund 343 KB, echte Alpha. Der Deserteur wurde überarbeitet: gleiche ID und Dateigröße in der Pixelauflösung, Fokus rechts, ruhiges dunkles linkes Drittel für den UI-Text, nur gelbes Licht als Akzent. Das P2-Manifest ist aktualisiert.

## Produktionsanbindung (Claude)

Der Importer auf 70e446c berücksichtigt bisher nur Heldenpose. Zwei gezielte Änderungen:
1. `scripts/import-assets.mjs`: Pose statt `hero/${name}/attack-01` über `${kind}/${name}/attack-01` auflösen, Heal-Fallback nur für Helden; die bestehende Bedingung `kind === 'hero' && p` durch `p` ersetzen. Bestehende Footpoint-Normalisierung gilt analog für Gegner.
2. `battle-view.ts`: im Ereignis der Gegneraktion für echte Angriffe/Flächenschläge `this.pose(ev.actorId)` zusätzlich zu `this.lunge` aufrufen. Bei Bewegungsreduktion keine Animation erzwingen; Renderzustand und Trefferlogik unverändert. SVG- und Idle-Fallbacks behalten.

Die Pose ist nur Illustration und hat keine neue Kampfmechanik. Mit `npm run assets` Import und drei `pose.path`-Einträge prüfen. Breite Attackensilhouetten dürfen während gesperrter Animation kurz aus der Lane ragen, aber nicht mit UI kollidieren. Keine Änderung an Claudes Code oder am Roster in diesem Designpaket.
