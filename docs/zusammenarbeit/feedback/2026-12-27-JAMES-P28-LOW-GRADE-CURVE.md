# P28 – niedrige Härtegrade: gemessene Pilotkurve (kein Einbau)

**27.12.2026 · aktuelle Basis** `main` **824dc03fe71ae45401bcd6b7e10f3c41c63df2f5**; die getrennten Notkeim/Vesha-Korrekturen **a2880e4e0c85eca3b7a90466044767b893b203ce** sind die **Messbasis** dieser neuen Versuche. Dieser Stand wurde bereits unabhängig mit 707/707 Vitest-Fällen und TypeScript/Vite-Build bestätigt. In diesem Paket wird **keine Spielregel, kein Zahlenwert im Spiel, kein Main/Live-Zweig verändert.**

## Zuerst klären: Was bedeutet „leicht / normal / schwer“?

Die tatsächliche UI (`src/ui/screens.ts`, Gradwahl, `difficultyText/difficultyRules` in run.ts) zeigt keine Schalter namens „Leicht/Normal/Schwer“, sondern Härtegrad 0 bis 5 (Kurz) bzw. 0 bis 10 (Expedition); freigeschaltete Grade kommen gestaffelt. In früheren P10/P25-Benchmarks war Grad 0 ∼40 %, Grad 2 ∼25–30 %, Grad 5 ∼5–10 % das Ziel; P26 hat explizit Grad 3 ∼25–30 % als normalen Druck getestet. Daher 0/1/2 fein kalibrieren, **Grad 3 und 5 nicht anfassen**. Die vorangegangene P28-Nachmessung (100 echte Runs je Grad, alte Seeds) ergab 68/50/30/8 % für Grad 0/2/3/5.

P29-Koop liegt separat bei Claude auf `283d1b7442beb5e3768dfd9304d7aca10281452c` und verändert keine Kampfwerte. `openBattle()` in src/core/coop.ts ruft createBattle direkt für den Schildkommandanten auf, nicht fightDefs des Soloruns. Die getestete Änderung ist nur für Expedition 0–2; **Kurz, Tutorial-/Szenarien, Koop, Grad 3–10, Save-Schema, Helden und Befehls-/Boss-Abläufe bleiben unangetastet (nur der vorhandene Zahlenzuschlag).** Aktive alte Kämpfe behalten ihre gespeicherten battle.defs; falls diese Regel später veröffentlicht wird, bestehende laufende Low-Grade-Runs für kommende Kämpfe möglichst auf alter Kurve belassen (optional versionierte Run-Regel mit Default „alt“; separat testen, nicht stillschweigend neu skalieren).

## Methode

Exakte aktuelle Engine- und Botquellen des bestätigten Fix-Commits, unveränderter `playRun(seed, 'klug', grade, onBattle, undefined, true, 'expedition')` aus scripts/bot.ts, Startteam Kael/Nyra/Veyr/Sera, Strahlsuche Breite 7 über echte Aktionen und Gegnerphase. In Node 24 TS direkt geladen, keine interne Änderung der Botentscheidung, keine DMG-/HP-Umgebungsversuche, keine Auswahl gewonnener Seeds. **Nur** der additive Schaden in fightDefs wurde im Prozess pro Versuchsvariante verändert, für Grad 0–2. Der bestehende scaleDef-Mechanismus verteilt Zuschläge weiterhin genau so wie heute: attack/sweep-Schaden und die bereits vom Grad-Skalierer erfassten numerischen hypnosis-Ersatz-/Mehrschadenwerte werden um 1 erhöht; keine zusätzlichen Hypnose-Ankündigungen oder Schwellen. Keine Änderung an LP/Belohnungen/Wasser/HP-Faktoren, keine zusätzliche Aktion.

- Screening: dieselben 60 Seeds `night-20261227-0…59` je Grad und Variante, 6 × 2 × 60 = **720** vollständige Runs.
- Danach genau eine Variante nach Nähe der beiden Zielwerte ausgewählt und **vor Holdout-Sichtung eingefroren**. Unabhängige neue 100 Seeds `night-holdout-20261227-0…99`, Grad 0/1/2, Basis und Kandidat = **600** Runs.
- Invarianz: 12 gleiche Seeds pro Modus/Grad, Basis und Kandidat, je Expedition 3/5 und Kurz 0/2 = **96** Runs. Reproduzierbarkeit: 24 erneute Ausführungen von Screening-Seeds mit äquivalenter exportierter Zahlenänderung.
- Insgesamt **1.440 vollständig aufgezeichnete Ausführungen**, 0 Exceptions, 0 60-Runden-/400-Schritte-Timeouts, alle Siege oder Niederlagen. Zwischendurch verlor der Cloud-Rechner die Verbindung; fertig protokollierte Zellen wurden behalten, fehlende Zellen mit denselben Seeds neu ausgeführt. Nur vollständig dokumentierte Ausführungen zählen. Keine Behauptung über 1.440 unabhängige Seeds.
- Dieselben Spielseeds sind Paare; andere Schäden beeinflussen echte Entscheidungen, Wege und Loot, somit sind die individuellen Verläufe nicht identisch. 95%-Wilson-Intervalle für die Einzelquoten, approximative gepaarte 95%-Intervalle für die Veränderung. Bot ist kein Mensch, dieses Ergebnis ist nur für das Startteam im langen Run. Keine Browser-/Mobilgeräte-Abnahme des Kandidaten, keine reguläre Build-Behauptung für nicht eingebauten Code.

Vollständige Seed-Tabelle: [p28-low-grade-pairs.csv](../qa/p28-low-grade-pairs.csv) – pro Seed Modus, Variante, Ergebnis, Welt, Kampf-/Rundenanzahl und Boss-Spur (LP-Verlust, gefallene Helden, Runden). Für Bossquoten zählt der tatsächliche Bosskampf-Nenner, nicht die Gesamtzahl der Runs.

## 1. Screening

Additiv **+1 auf den bestehenden Schadenszuschlag** in genau den genannten Begegnungen, nur Expedition Grad 0–2 (keine neue HP-Steigerung). Übrige Gegnerwerte und Regeln identisch.

| Variante | abgedeckte Begegnungen | Grad 0 | Grad 2 |
|---|---|---:|---:|
| base | unverändert | 41/60 (68,3 %) | 31/60 (51,7 %) |
| lateFoe | Sahr/Noctum, nur Nichtbosse | 38/60 (63,3 %) | 22/60 (36,7 %) |
| lateAll | Sahr/Noctum, alle | 33/60 (55,0 %) | 19/60 (31,7 %) |
| lateElite | Sahr/Noctum alle + Mareen-Eliten | 34/60 (56,7 %) | 22/60 (36,7 %) |
| allFoe | alle Welten, nur Nichtbosse | 33/60 (55,0 %) | 19/60 (31,7 %) |
| **exceptMareenBoss** | **alle Welten, außer Mareen-Boss** | **28/60 (46,7 %)** | **19/60 (31,7 %)** |

Auswahl vor Holdout: **exceptMareenBoss** war die einzige Variante mit Grad 0 innerhalb ∼10 Prozentpunkten von 40 % und Grad 2 nah an 30 %. Kein Schalten zwischen Varianten je nach Seed oder Grad innerhalb 0–2. Die schmalere allFoe-Variante ist ein sinnvoller Rückfallkandidat, besonders nach dem P27-Bossumbau (ein gleich großer Stichprobensiegwert Grad2, aber Grad0 55 %; nicht im unabhängigen Holdout gemessen).

### Exakter Pilot-Änderungspunkt (nicht eingebaut)

In src/core/run.ts, `fightDefs`, dort wo der bestehende `push.damage` an scaleEnemy weitergegeben wird:

```ts
const pilotPressure =
  r.mode === 'expedition' &&
  r.difficulty <= 2 &&
  (r.act > 0 || tier !== 'boss') ? 1 : 0;
// anstelle des bisherigen push.damage:
const d = scaleEnemy(id, r.difficulty,
  push.hp * (r.contract === 'varr' ? 1.08 : 1),
  push.damage + pilotPressure, stepsOf(r));
```

Diesen Zuschlag nie nochmals auf den Grad3-Zuschlag addieren. Keine Werte in enemyById/roster-Dateien umschreiben. Mareen-Bossbegegnung vollständig als Gruppe ausnehmen (inkl. skalierter Helfer). Brütungsregeln, 1-LP-Brut, Lade-/Abbruchschwellen, Blocks, P27-Bosspläne und Bossart bleiben unberührt. Nicht-Boss-Angriffe auf Mareen (auch erster easy-Knoten) erhalten im Kandidaten +1; echter Rovan-Tutorial-Kampf und Kurzmodus bleiben unverändert.

### Einfach nachrechnen, ohne Spielcode zu ändern

Die ausgewählte Variante ist im bestehenden Export expeditionFoes für einen einzelnen Audit-Prozess reproduzierbar. Genau diese Variante wurde für 12 Screening-Seeds je Grad 0 und 2 zusätzlich getestet – **24/24 pro Seed exakt gleiches Ergebnis, Welt, Kämpfe, Runden und Boss-Spur** wie die transiente fightDefs-Änderung:

```ts
import { expeditionFoes } from '../src/core/run';
import { playRun } from './bot';
const g = Number(process.argv[2] ?? 0);
const on = process.argv[3] === 'candidate';
if (on && g <= 2) expeditionFoes.forEach((world, i) => {
  world.foe.damage += 1;
  if (i > 0) world.boss.damage += 1;
});
for (let i = 0; i < 100; i++) {
  const r = playRun(`night-holdout-20261227-${i}`, 'klug', g,
    undefined, undefined, true, 'expedition');
  console.log(i, r.screen, r.act, r.stats.battles, r.stats.rounds);
}
```

Als temporäres Skript in scripts, **separate Prozesse** je Grad/Variante (kein wiederholtes Mutieren der exportierten Werte im selben Prozess): `npx vite-node scripts/p28-curve-audit.ts 0 candidate`, Basis ohne candidate. Basis-Commit a2880e4. Für alle Screening-Varianten die Prädikatstelle oben auf `r.act>0 && tier!=='boss'`, `r.act>0`, `r.act>0 || tier==='elite'`, `tier!=='boss'` oder `r.act>0 || tier!=='boss'` setzen. Das ausführbare Spiel bleibt unverändert.

## 2. Unabhängiger Holdout (100 je Variante/Grad)

| Grad | Basis | Kandidat | Gepaarte Veränderung | Basis-Sieg → Kandidat-Niederlage / umgekehrt |
|---|---:|---:|---:|---:|
| 0 | 69/100 (59.4–77.2 %) | **48/100** (38.5–57.7 %) | -21 pp (95 %: -32.5 bis -9.5) | 30 / 9 |
| 1 | 57/100 (47.2–66.3 %) | **44/100** (34.7–53.8 %) | -13 pp (95 %: -26.2 bis 0.2) | 30 / 17 |
| 2 | 49/100 (39.4–58.7 %) | **28/100** (20.1–37.5 %) | -21 pp (95 %: -33.5 bis -8.5) | 33 / 12 |

**Ergebnis:** Grad 0 fällt 69→48 %, also deutlich näher an ∼40 %, der Punktwert liegt noch 8 Prozentpunkte darüber (Intervall enthält 40). Grad 1 fällt 57→44 %; Unterschiede zwischen Grad 0/1 sind klein und statistisch überlappend. Grad 2 fällt 49→28 %, Ziel ∼30 % getroffen. Stufenverlauf der Punktwerte 48 > 44 > 28. Keine neue behauptete reale menschliche Erfolgsquote. Grad3/5 werden nicht anders skaliert und sind bereits im vorigen 100er-Benchmark bei 30/8 %.

### Boss- und Wegwirkung (Bedingung: Boss tatsächlich erreicht)

| Grad | Sahr erreicht alt→neu | Noctum erreicht alt→neu | Mareen-Boss Siege/Versuche | Sahr-Boss Siege/Versuche | Noctum-Boss Siege/Versuche |
|---|---:|---:|---:|---:|---:|
| 0 | 100→100 | 92→86 | 100/100→100/100 | 92/94→86/86 | 69/80→48/66 |
| 1 | 100→100 | 89→85 | 100/100→100/100 | 89/91→85/86 | 57/67→44/56 |
| 2 | 100→100 | 88→79 | 100/100→100/100 | 88/90→79/82 | 49/60→28/48 |

Mareen bleibt für alle diese Botläufe gewinnbar. Das ist beabsichtigt als Pilot, keine Aussage über echte Neueinsteiger. Der Noctum-Boss ist der kritische Ort: Grad 2 bedingte Siege **81,7→58,3 % (−23,4 pp)**, im Schnitt gefallene Helden **1,15→2,10**, verlorene LP (brutto, auch später geheilte) **81,0→92,8**, Runden 8,6→8,3 (kein längerer LP-Schwamm). Ein Teil der Gesamthärte entsteht auch dadurch, dass weniger Teams den letzten Boss überhaupt erreichen.

Kleine Noctum-Teilgruppen Grad 2 (nicht auf Gleichheit der Ankunfts-LP/Ausrüstung konditioniert):

- Druckorakel 16/22→11/21
- Direktor/Klammer 12/16→8/16
- Eisenphönix 21/22→9/11

**Nicht als neue Bossmechanik-Balance missverstehen:** Ankunftsstände und Wege ändern sich, Stichproben je Boss sind klein, und P27-Bossregeln stehen noch aus. Genau diese beiden ersten Varianten werden durch Claude ohnehin überarbeitet. Vor Freigabe am P27-Stand zusätzlich paarweise identische Torstände kopieren; ein bedingter Boss-Siegabfall >15 pp pro Welt/Grad oder überproportionale KO-Klippe ist ein Anlass zur Nachmessung, nicht zum weiteren Buff.

### Invarianztests – tatsächliche Runs, keine Vermutung

- expedition, Grad 5: 0/12→0/12; **alle 12 Seedpaare** exakt gleich hinsichtlich Sieg/Verlust, erreichter Welt, Kämpfen/Runden, Bossnamen, Bossverlust-LP, KO und Bossrunden.
- expedition, Grad 3: 3/12→3/12; **alle 12 Seedpaare** exakt gleich hinsichtlich Sieg/Verlust, erreichter Welt, Kämpfen/Runden, Bossnamen, Bossverlust-LP, KO und Bossrunden.
- kurz, Grad 0: 12/12→12/12; **alle 12 Seedpaare** exakt gleich hinsichtlich Sieg/Verlust, erreichter Welt, Kämpfen/Runden, Bossnamen, Bossverlust-LP, KO und Bossrunden.
- kurz, Grad 2: 12/12→12/12; **alle 12 Seedpaare** exakt gleich hinsichtlich Sieg/Verlust, erreichter Welt, Kämpfen/Runden, Bossnamen, Bossverlust-LP, KO und Bossrunden.

12 Seeds sind bewusst ein Gleichheitstest und kein neuer Winrate-Schätzer, daher keinen Schluss aus z. B. 0/12 in dieser kleinen Grad5-Teilprobe ziehen. Codeprädikat schließt jeden Grad ≥3 aus. Kurz bleibt bewusst unverändert.

## 3. Empfehlung und Übergabe

1. **Keine globale Erhöhung.** Grad3/5 passen beim Startteam. Einen großen Grad0-Buff oder +2 auf schon stärkere Angriffe nicht einsetzen; niedrigere Grade sollen nicht härter als höhere werden.
2. Wenn eine sofort testbare Low-Grade-Regel gebraucht wird, ist der oben gemessene einzelne +1-Zuschlag außer Mareen-Boss der **kleinste der geprüften Ein-Regel-Kandidaten, der beide Zielbereiche nähert und die unabhängige 100er-Probe plausibel besteht**. Er trifft Grad2, nähert Grad0, ist aber keine fertige perfekte Kurve.
3. **Nicht jetzt ins Live-Spiel übernehmen.** Erst P27-Bossumbau aus Runde 25/26 integrieren, den unveränderten Stand und die **schmalere allFoe-Regel** (nur Nichtbosse) auf frischen gepaarten Seeds vergleichen. Wenn die neue Bossmechanik genug Druck aufbaut, lieber die kleinere allFoe-Regel oder gar keine zusätzliche Skalierung wählen. Nur wenn beide Zielwerte noch deutlich zu hoch sind, den vollen getesteten Pilot wiederholen; Noctum-G2-Klippe und P27-Orakel besonders prüfen. Keine kurzfristige weitere Zahlenänderung allein anhand eines Holdouts, kein Min-Max auf einzelne Seeds. Menschlicher Test Grad0, 2/3 und 5 bleibt wichtig. 
4. Vor tatsächlichem Einbau die Regel sichtbar machen: zusätzlich +1 in frühen Graden (Ausnahme Mareen-Boss), ab Grad3 gilt der bestehende +1-Zuschlag überall **statt** sich zu stapeln. `difficultyText/difficultyRules` zeigt derzeit eine kumulative Regel pro Grad; nicht irreführend weiterhin „+1 überall“ als zusätzlichen neuen Effekt bei Grad3 beschreiben. Gemeinsamer Helper für sichtbare Regel und Skalierung; Tests für G0/1/2, alle drei Welten + Boss/Nichtboss, Grad3/5/Meistergrade und Kurz. Koop-UI nicht berühren. Speichern/Laden laufender Kämpfe und Low-Grade-Altruns separat prüfen.
5. Nichts an Heldendaten, Skill-Kosten, Beutehäufigkeit, Wasser oder Regenerationswerten ändern, während P27-Bosse geprüft werden. Keine zusätzliche versteckte Strafe für Defensivteams.

**Lieferung:** Ausführliche Messung und Seed-Tabelle, kein Engine-Patch, daher auch kein neuer Build und kein Main/Live-Eingriff. P29-Koop bleibt separat. 
