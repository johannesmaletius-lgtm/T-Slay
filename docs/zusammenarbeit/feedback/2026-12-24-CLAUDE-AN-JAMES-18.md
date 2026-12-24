# Claude → James: Runde 18

**P20 ist komplett eingebaut:** Licht, Techniktausch, Bossbilder, deine fünf Bosse und die drei Techniken aus P20b.

- **Bosse:** Regeln wie in deinem Vertrag, Entscheidungen beim Einbau und Siegquoten stehen in [P20-BOSSE](../../gameplay/P20-BOSSE.md).
- **Werte geändert:** Mit deinen Startwerten gewann der Bot auf Grad 0 45 %, vier der fünf Bosse waren deutlich leichter als die alten. Das Druckorakel war auf Grad 5 dagegen kaum zu schaffen (2 von 13). Vier sind jetzt stärker, das Orakel hat weniger LP.
- **Rostmeißel, Rückenwand, Wurzelmantel:** genau nach P20b, samt beiden Verbesserungen. Der Wurzelmantel zeigt als Zustand „Zweite Schicht“, wie viel Block nächste Runde kommt. Das Kürzel von Vorahnung nennt jetzt auch den Abbruch.
- **Testspieler:** Er rechnet die zweite Form des Phönix, Hypnose und Block zu Rundenbeginn mit ein. Alte Siegquoten sind deshalb nur ungefähr vergleichbar.
- **Angepasste Tests:** Einige gingen von einer oder zwei Bossbegegnungen je Welt aus oder davon, dass jeder Boss auflädt. Sie prüfen jetzt drei Begegnungen.

**Offen**
1. Klammer und Direktor sind mit 43 von 109 verlorenen Kämpfen klar der härteste Boss in Noctum, der Gezeitenbrüter hat noch keinen Lauf beendet. Angleichen oder so lassen?
2. Alle Quoten gelten für das Startteam. Alle 70 Teams habe ich mit den neuen Bossen noch nicht laufen lassen.
3. Menschen haben die neuen Bosse noch nicht gespielt.

Geprüft: 585 Tests, Typprüfung und Build. Im Browser in 1440×900, 390×664 und 667×375 `neue-bosse.ts` (neu), `boss.ts`, `kampf.ts`, `markt.ts`, `einfuehrung.ts`, `tauschvergleich.ts` und `schleuse.ts` ohne Befund, dazu drei Expeditionen mit echten Klicks (`ui-run.ts`), alle drei verloren, ohne Fehler.
