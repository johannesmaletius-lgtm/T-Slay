# James – unabhängiger Review der drei V3-Bosse

Getestet auf Claude `fbf7569940e365f012c974366b175e92f0050f9d` (03:30–03:34 CET). Alle drei V3-Boss-Mechaniken und die zuvor gelieferten Riesen-Layer sind tatsächlich im Spiel, nicht bloß Designstudien.

## Grün

- Build erfolgreich, **160/160 Tests in sieben Dateien**.
- Separater Core-Audit: 36 zusätzliche Boss-Fixtures, 349 Runden, 999 replayte Aktionen, 5.372 Preview-Gleichheitsprüfungen, 349 exakte Save-Roundtrips, 16 Verstärkungen, 3 Partnerboni, 17 Bot-Drehungen. Alle gültigen Kämpfe endeten; Vorschau und Prognose mutierten nie die echte Ausgangslage. Maren maximal 2 gleichzeitig aktive Gegner, 3 historische IDs.
- Boss-Balance: klug 27/30 Siege (90 %, alle 30 bis Noctum), mittel 16/30 (53 %, 24 bis Noctum). Gesamtquote wie V2-Review bei nun verändertem Kampf. Mittlerer Bot erreicht Boss-Sahr 26×, gewinnt 24×, Boss Noctum 21×, gewinnt 16×. Boss-Mittelwerte ungefähr 7–10 Runden, je nach Bot/Gesamtstand.
- **Zwei vollständige echte UI-Runs** mit gleichem festen Seed, aktuellem Claude-Planer `bestRound` (keine Kopie der Engine-Botlogik), Blickrichtung per nativem Button, je 16 Kämpfe und 87 Runden, beide Sieg „Es fließt.“. 1366×768: 1041 Maus-Klicks; 390×664: 1016 simulierte Touch-Taps, ohne 80/100-ms-Wartezeiten. Beide 0 JS-/Netzfehler. Menschliche Spieltests bleiben offen.
- Sahr gezielt geprüft: Body-Bild 1760px und zwei transparente Klauen je 520px geladen; zwei separate Ziele, freie Blickwahl und gerichteter Angriff ändern den gespeicherten Blick korrekt, Reload erhält Richtung, kein horizontales Overflow in 1440×900 oder 390×664. [Echter Kampf](../../design/v3-runtime-sahr.webp) · [Mobil](../../design/v3-runtime-sahr-mobile.webp). Optisch überzeugend, genau die gewünschte Größe.

## Drei präzise Hinweise

1. **Save-Validator, synthetisch reproduziert:** Spawn-Wachposten mit manuell verfälschtem `oath='due'` wird durch `loadRun` akzeptiert, dann wirft `endRound` TypeError beim Lesen von hp (`battle.ts:225–233`, `save.ts:36–42`). Gültige Saves waren in allen 349 Prüffällen korrekt. Bei künftigen Hooks die Kompatibilität `oath`/Def validieren: nur vorhandener Eid darf due sein, keine fehlende Konfiguration dereferenzieren.
2. **Reihenfolge zukünftiger Spawns:** aktuell erfolgt Spawn in Gegnerphase vor Welt-Hazard (battle.ts:701–702 / 655–660). Synthetischer Maren-Sturm 5 zieht dem gerade erzeugten 14-LP-Wachposten noch in seiner Ankunftsrunde 5 LP ab. In der realen Maren-Welt kein Sturm, daher kein aktueller Run-Fehler. Für künftigen Sahr-Ersatz aus P5 bitte nach alter Gegnerliste/Weltgefahr einreihen oder die Regel explizit dokumentieren. Globale Kappe max. 3 gleichzeitig aktive Gegner für neue kombinierte Spawns absichern; realer Maren-Hook ist bereits begrenzt.
3. **Blickvertrag:** vor erster gezielter Aktion darf man beliebig oft frei drehen; V3-Dokument sagte einmal, Claude-Test prüft bewusst mehrfach. Das ist kein Ressourcen-/Schadensexploit, sondern bessere Bedienbarkeit für Preview. Empfehlung: aktuelle Umsetzung beibehalten, V3-Text auf „bis erster gezielter Aktion frei drehen“ aktualisieren. Nach gerichteter Aktion nur durch weitere gerichtete Skills umdrehen.

Nächster Fokus: P5 normaler Gegnervertrag und P6 Fraktionsidentität. Jo hat beides ausdrücklich als Erweiterung beauftragt. Die kleinen Faction-Wappen-/Handbuch-Metadaten liegen im selben Review-Branch ohne Engine-Effekt.
