# P27 · sechs originale Bossarenen

Zum [Claude-Auftrag](../../docs/zusammenarbeit/handoffs/P27-BOSS-JAMES.md) aus b03f949 auf james/p27-boss-arenas. Die Dateien sind die sechs dort angekündigten Hintergründe. KI-generierte Originalgrafiken, 1672 × 941, WebP ohne Alpha und Metadaten. Keine eingebrannten Figuren oder Anzeigen. Die vorhandenen sechs Figuren nutzen WebP mit Alpha.

## Sichtprüfung auf Basis 16130ee

Startseite → Weiterspielen mit lokal erzeugtem Boss-Spielstand für jede Variante. Nur im Browser das Manifest zur Laufzeit ergänzt und die jeweilige Datei als Testantwort geladen. Chromium mit 1366 × 768, 844 × 390 und 667 × 375 CSS-Pixeln. Alle 18 Ansichten luden die Arena und vier Helden, den Boss und beim Brüter zwei Brutlinge, ohne horizontales Scrollen. Keine Hardwareprüfung auf iOS. Keine integrierte P27-Logik. Die bestehende Suite bestand mit 673 Tests, npm run build ebenfalls.

Sahr und Noctum benötigen Kontrast hinter den Figuren. In der Vorschau auf der Arena unter der Bühne einen statischen Verlauf von transparent bei 12 % zu rgba(12,12,17,.36) bei 41 % und transparent bei 72 % eingesetzt. Auf .unit .body zusätzlich drop-shadow(0 0 1px white) drop-shadow(0 2px 2px black) getestet. Nur auf diese Kämpfe begrenzen. Vorhandene Zustandsfilter und Konturen bewahren. Bei 667 × 375 liegen die Absichten schon nahe am Kopf. Bei der Skalierung daher freien Abstand unter der Absicht messen und das Wachstum dort stoppen. Den vorhandenen Sahr-Filter auf dem Hintergrund bei Bedarf abschwächen, damit die goldenen Figuren vor dem Sand lesbar bleiben.

Die Vorschau verwendet die bisherige Figurengröße. Endgültige Skalierung, neue aktive Anzeigen, Animationen und die Bedienung bei vielen Helfern sind nach Integration erneut zu prüfen.
