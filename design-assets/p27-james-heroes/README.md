# P27 – Vier neue Originalhelden
Dies ist ein reines Grafikpaket, keine Änderung der Kampflogik. Jeder Held besitzt einen transparenten, farbigen Idle-Sprite (768 × 1024) und ein aus derselben Originalillustration beschnittenes Porträt (384 × 384). Keine Schrift, Logos oder eingebrannten Hintergründe.

| ID | Visuelle Identität | Empfohlene Kampfhöhe |
|---|---|---:|
| orven | Massiger bronzefarbener Schutzroboter mit Schild | 440 |
| miren | Vierbeiniges, fuchsartiges Wesen mit türkisen Energiemarkierungen | 280 |
| jarek | Söldnerin mit gebogener Stangenwaffe | 410 |
| neris | Wasserhändlerin mit Behältern, Schläuchen und Waage | 395 |

Die Dateien folgen dem P15-Assetformat. Import über die vorhandene Assetpipeline, IDs und genaue Pivotwerte in manifest.json. Planetvarianten mit dem bestehenden Farbworkflow erzeugen: Mareen in Originalfarben, Sahr warmgelb, Noctum schwarz/silber. Die Portraits bleiben als erkennbare UI-Identität verfügbar. Die neuen Figuren sind eigenständige generierte Originalmotive; keine kopierten Figuren oder Grafiken.

Heldenrollen, Fähigkeiten, Freischaltung, Tests und Balancing sind im separaten Helden-Branch vorgesehen. Root/live bleiben unverändert.
