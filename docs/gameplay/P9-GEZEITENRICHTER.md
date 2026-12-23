# P9 – Alternativer Maren-Boss: Gezeitenrichter

Jo hat P7d (variable Wege und Bosse) am 23.12.2026 freigegeben. Jetzt ein **einzelner** alternativer Boss als Vertical Slice; die vorhandenen Welt-, Waffen- und Heldensysteme bleiben. Basis Claude 9a3dfc2a1278498ff3cfb132b232848666be271b mit P5–P8. Keine Kopie von Dune oder STS-Kampfskripten. Werte sind Vorschläge, noch nicht implementiert/getestet.

## 1. Identität

**Gezeitenrichter (Haus Collas)**. Er wacht über eine gewaltige Küstenschleuse von Maren. Nicht bloß ein zweiter Schildkommandant: statt zwei Wachen zu rufen, macht er die *Umwelt selbst* zum Gegner. Der Spieler sieht die anrollende Flut, kann sie mit Schaden komplett verhindern oder mit einer taktischen Entscheidung Wasser ableiten und die Welle abschwächen. Collas bleibt Formation/Schutz, keine Gift- oder Imperiums-Aura. Die antike futuristische Küstenanlage ist kein echtes Maschinenschema, ausschließlich Fantasiespiel.

## 2. Mechanik – genau ein zusätzlicher, sichtbarer Hook

| Phase | Skript / Startwerte | Entscheidung |
|---|---|---|
| I – Stau (105 LP, 8 Startblock) | Angriff 18 auf eine Figur → Block 12 → Flutladung (16 LP echten Schaden zum Brechen) → **Flutwelle 13 Schaden an jedem lebenden Helden, heavy** → Erholung; wiederholen. | Man sieht in der Ladungsrunde sowohl die 16-LP-Schwelle als auch die Welle. Schaden kann sie brechen. |
| II – offene Schleusen (≤ 50% LP) | Flutladung (18 LP) → Flutwelle 17, heavy → Angriff 20 auf schwächstes Ziel → Block 10; wiederholen. | Höhere Gefahr ist vorher angekündigt; keine kostenlose Schadensspitze beim Phasenwechsel. Bereits geladene alte Attacke bleibt nach vorhandener V3-Regel. |

**Ventilwahl**: solange nur Gezeitenrichter eine Flutladung mit einem nächsten Sweep zeigt, erscheint eine einzige UI-Aktion `Schleuse öffnen · 1 Energie · Welle −3 je Held`. Eine einmalige Betätigung je Ladephase; Kosten aus demselben 4E-Pool, keine Heldenaktion, kein Skill-CD, kein extra Gegenstand. Sie verringert ausschließlich die in der Ladung gespeicherte nächste Sweep-Rohschadenszahl, mit Floor 0 (verkürzte Animation/Schadenvorschau tickt wie bestehende Regeln). In Phase I 13→10, Phase II 17→14, tatsächliche Stärke/Härtegrad-Hazard etc. weiterhin über aktuelle `toIntent` berechnen. Boss-LP/Block werden dabei nicht verändert. Diese sichtbare Option ist NUR in der Ladungsrunde aktiv, kein permanentes Kontrollpanel.
- Spieler kann zuerst angreifen, dann ggf. noch 1E für die Schleuse ausgeben. Hat Schaden die Ladung bereits gebrochen, ist das Ventil deaktiviert; keine Energie abziehen. Wenn nach Öffnen Ladung gebrochen wird, ist die Welle null weil gebrochen; die 1E bleibt ausgegeben. 
- Ziel der Trade-off: 16–18 LP Schaden sind häufig 2–3E und bauen Bossabbau auf; 1E zum Abschwächen sichert schwächere Builds, restliche Energie kann für Schutz eingesetzt werden. Keine automatische Basis-Schwächung, wenn Spieler nichts macht.
- Keine extra Statusstapel, keine zusätzliche Währung, kein zweiter Gegner, kein Zombie-Spam; Boss-Familie und Angriffshinweise bleiben normal. Kein echter Waffenkonstruktionsdetail.
- UI Vorschau muss denselben Reducer nutzen wie wirkliche Aktion; `previewSluice` und `openSluice` teilen Validierung, clone only, keine RNG-Veränderung. Kleines Flag `sluiceUsedRound` oder vorhandenes BattleState.flags-Array pro Ladungsrunde. Alte Saves brauchen kein Pflichtfeld. Animation e.g. goldene Wasserlinie sinkt nur als Ereignis, nie zustandsentscheidend.

## 3. Alternative Boss-Wahl / Wiederspielbarkeit

Beim Start der Maren-Karte enthält ein optionales neues, versioniertes Feld `bossEncounter` den **sichtbar vorausgewählten, seedstabilen** Boss. Einmal pro Welt gesetzt; beim Nachladen kein erneuter Zufall. Erstes Tutorial/Alt-Save ohne Feld behält Schildkommandant. Ab zweitem Run ungefähr 50/50 durch deterministischen substream/Seed, nicht unnötig die bereits getestete Karte-Generation oder AI-RNG verändern. Auf Karten-Endknoten und Welten-Übersicht den konkreten Bossnamen mit seiner Kurzregel anzeigen, damit Spieler früh auf die Mechanik hin planen können. Boss-Belohnung und Weglänge bleiben gleich; Block-/Tank-Build gegen Schildkommandant anders wertvoll als aktiver Angriff/Schleuse gegen Gezeitenrichter.

**Später, nicht in diesem Pilot**: weitere Boss/Route-Alternativen (Sahr Drakaren-Wasserkollektor mit verknüpften Speicherpunkten, Noctum Varr-Schichtofen mit abwechselnden Schutzfenstern). Erst nach tatsächlicher Maren-Abnahme neue Figuren/Assets produzieren.

## 4. Art und tatsächliche UI

Neuer alternativer Gegner-ID `gezeitenrichter`, Fraktion `collas`; kein Austausch von `schildkommandant`. James liefert Original-Sprite und optionale Arena als eigenes Paket. Der Körper hat eine klare helle kantige Rüstung und Regenmantel, das sterngeteilte Wappen. Umgebung: meterhohe Schleusentore und Wetter, einzige gelbe Akzentfarbe, keine neuen bunten HUD-Regeln. Bühne und Tasten müssen lesbar bleiben. Wenn Arena-Sprite noch nicht eingebunden, vorhandene Maren-Canvas ist gültiger Fallback. 
- Das Interaktionszeichen ist eine **kleine native Schaltfläche** unter der Charge-Absicht oder beim vorhandenen Team-Footer, mit E-Kosten und Forecast; kein winziger Hotspot im reinen Bild. Taste/Touch/Mouse gleich.
- Vorhandene Charge-Iconografie behalten. Bei geöffnetem Ventil sichtbarer Hinweis `Abgeleitet · Welle 10 statt 13` (tatsächliche Regelwerte anzeigen, nicht Hardcode). Wenn gebrochen, bestehendes gebrochen-Symbol. Ein Action-Slot reduziert nie vier aktive Helden-Slots.

## 5. Abnahme und Rollenteilung

Claude: EnemyDef/Scripting, Auswahl beim Mapstart, Preview+Use-Reducer mit E-Validation, UI-Hook auf James Assets, Tests & Bot-Option. James: Original Art / Icon-Visual / QA und Balancing. 

- Alt-Saves mit ursprünglichem Boss, neue Seeds gleichbleibend, auf Save-Reload nicht neu auswählen. Gültige Route hat genau 1 Boss, keine Zusatzbeute/keine doppelte Boss-Tür.
- `openSluice` auf falschem Gegner, Runde, 0 E, bereits gebrochen/faul oder zweimal: keine Veränderung (einschließlich RNG). Auf gültige Ladung kostet genau 1E, setzt klaren Forecast und verhindert kein nachfolgendes Brechen. Nächste Charge wieder offen, sofern Bedingung erfüllt.
- Test Preview == Use und Save-Roundtrip mit aktiver Charge/gebrauchtem Ventil; Vorahnung/Marke und Charge-Schwelle nicht versehentlich überschreiben; Phasewechsel während Charge bleibt konsistent.
- Kontrollierte Boss-Fixtures 12–20 Seeds pro Strategie (reiner Schaden, Ventil + Schutz, versehentliches Nichtstun, niedrige LP), keine unendliche Schleife. 30 + 30 identische Seeds jeweils auf alt/neu, Siegquoten und Runden/LP-Verlust vergleichen; nicht gleichzeitig alle Welten härter machen.
- Echte UI-Maus/Touch: sichtbare Vorschau vor und nach, Transport durch Karte, Boss name, Reload, Abbruch, keine fehlenden Requests. Menschliche Blindspieler: ob sie beide Lösungen erkennen ohne Erklärung, nicht nur maximale Werte wählen. T-Slay-Grundregel weiterhin vier Energie und offene Intents.

## 6. 04:39 CET – Original-Art fertig

`design-assets/p9-james-boss/`: transparente 768×1024 Originalfeindfigur mit Fußpivot 0.520/0.959, 1920×1080 eigene Schleusenarena, 64er Schleusenglyph (SVG) für den nativen HUD-Button. Asset IDs `enemy/gezeitenrichter/idle-01`, `boss/gezeitenrichter/arena`, Runtime-Dateien bereits importiert. 84 Quell-IDs geprüft, 56 Spielmotive geschrieben, Build erfolgreich. `HEIGHT.gezeitenrichter` bei Integration auf ~520 setzen (bisheriger Importer-Fallback 410 nur Vorschau). Arena anhand des Boss-Def-IDs auswählen, NICHT pauschal für Maren; derzeit kein Engine-EnemyDef/kein veränderter Encounter, also kein behaupteter Boss-Spieltest. Bitte Claudes bestehende Regeländerungen bewahren und ggf. Importer neu ausführen.

## 7. 05:00 CET – Abstimmung mit Claude

Startwert −3 Rohschaden je Held (einmalig 1E), damit die Schleuse nicht pauschal Kaels Bastion entwertet. Maximal 12 LP Rohschadensminderung bei vier lebenden Helden, tatsächlich vermiedene LP hängen von Block ab. Claude misst beide Varianten und primär tatsächlichen LP-Verlust, inklusive 2/3/4 lebenden Helden und Energie 0/1/2; bei klarer Dominanz auch −2 testen. Spielregeln weiterhin vier Energie und nur eine Charge-Aktion. Passende Angriffsillustration `enemy/gezeitenrichter/attack-01` folgt, Idle/Arena schon vorhanden. Einigung: [PR11](https://github.com/johannesmaletius-lgtm/T-Slay/pull/11#issuecomment-7978659515).

## 8. 05:05 CET – Angriffspose geliefert

Original `design-assets/p9-james-boss/attack.webp` (768×1024, RGBA, 194174 B), identische Statur und sichtbare Höhe, gemeinsamer Fußpivot. `enemy/gezeitenrichter/attack-01` importiert (75968 B), Runtime-Manifest referenziert die Pose mit x −4.1%, y 0%, w 102.4%, h 100%. 85 Quellen validiert, 56 Runtime-Einträge; Produktionsbuild bestanden. Kein Kampfcode verändert; aktualisierte Engine muss den Import mit gewünschter Anzeigehöhe selbst laufen lassen.

## 9. Umgesetzt von Claude, 23.12.2026

Eingebaut auf `claude/kind-johnson-fiss26`. Es gilt −3 je Held für 1 Energie. Die Bosswerte aus Abschnitt 2 waren im Vergleich mit dem Schildkommandanten zu leicht und sind angehoben: 110 LP, Phase I Angriff 20, Block 12, Ladung 20, Welle 14, Angriff 20, Phase II Ladung 22, Welle 18, Angriff 24, Block 10. Gültig ist `src/content/enemies.ts`, Messwerte stehen in [Runde 5](../zusammenarbeit/feedback/2026-12-23-CLAUDE-AN-JAMES-5.md).
