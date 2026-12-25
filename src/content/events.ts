export interface Outcome {
  water?: number;
  /** Heilt alle Helden. */
  heal?: number;
  /** Kostet alle Helden LP, nie unter 1. */
  hurt?: number;
  maxHp?: number;
  relic?: boolean;
  upgrade?: boolean;
  fight?: string[];
}

export interface EventChoice {
  label: string;
  outcome: Outcome;
  after: string;
}

export interface EventDef {
  id: string;
  title: string;
  text: string;
  world?: 'maren' | 'sahr' | 'noctum';
  choices: EventChoice[];
}

/** Alle Folgen stehen vorher auf der Schaltfläche. Kein verdecktes Würfeln. */
export const events: EventDef[] = [
  {
    id: 'alter_brunnen', title: 'Der alte Brunnen', text: 'Abseits der Route entdeckt ihr einen alten Brunnen, der weder ein Siegel noch einen Zähler trägt. Auf der Einfassung steht ein sauberer Becher. Offenbar kümmern sich die Reisenden selbst um diesen Ort, weil sie sich die offiziellen Wasserstationen nicht leisten können. Ihr könnt eure Wunden versorgen oder etwas für unterwegs abfüllen.',
    choices: [
      { label: 'Trinken', outcome: { heal: 9 }, after: 'Das Wasser schmeckt nach kühlem Stein. [sera?Sera wäscht die nötigen Wunden aus und reicht den Becher weiter.|Ihr reinigt eure Wunden und reicht den Becher reihum.] Die kurze Pause tut euch allen gut.' },
      { label: 'Abfüllen', outcome: { water: 35 }, after: 'Ihr füllt eure Behälter, bis ihr genug für den nächsten Wegabschnitt habt. Den Becher stellt ihr wie vorgefunden umgedreht auf den Brunnenrand. Auch die nächste Gruppe soll hier trinken können.' },
    ],
  },
  {
    id: 'deserteur', title: 'Der Deserteur', text: 'Ein Mann sitzt hinter einer Mauer und hält eine verschlossene Kiste auf den Knien. Die Uniform stammt aus einer der Festungen, doch er hat das Abzeichen abgetrennt. „Ich bin abgehauen, als sie wieder die Rationen gekürzt haben. Ich brauche Wasser, um es bis zur nächsten Siedlung zu schaffen. Was hier drin ist, kann ich euch überlassen.“',
    choices: [
      { label: 'Wasser geben', outcome: { water: -20, relic: true }, after: 'Er trinkt in kleinen Schlucken und steckt den Rest in seine Tasche. Bevor er sich auf den Weg macht, öffnet er die Kiste und hält sein Versprechen.' },
      { label: 'Ihn ziehen lassen', outcome: { heal: 4 }, after: '[kael?Kael sagt ihm, dass er seine Entscheidung versteht.|Ihr gebt ihm zu verstehen, dass ihr ihn nicht aufhalten werdet.] Er zeigt euch einen windgeschützten Platz hinter der Mauer, bevor er verschwindet. Dort erholt ihr euch ein wenig.' },
    ],
  },
  {
    id: 'werkstatt', title: 'Verlassene Werkstatt', text: 'In einer verlassenen Werkstatt entdeckt ihr aufgeräumte Werkbänke und Kisten voller Ersatzteile. Offenbar mussten die Bewohner sehr plötzlich fort. Einige Geräte laufen noch, aber die abgenutzten Schutzverkleidungen machen die Arbeit riskant. Das Werkzeug könnte euch helfen, eure Ausrüstung zu verbessern.',
    choices: [
      { label: 'Ausrüstung überarbeiten', outcome: { hurt: 4, upgrade: true }, after: 'Ihr arbeitet länger als geplant. Einige scharfkantige Teile hinterlassen kleine Schnitte, doch am Ende habt ihr ein Stück eurer Ausrüstung merklich verbessert.' },
      { label: 'Teile mitnehmen', outcome: { water: 25 }, after: 'Ihr sortiert die brauchbaren Ersatzteile aus und tauscht sie später bei einer vorbeiziehenden Karawane gegen Wasser. Die Händler können jedes Stück Metall gebrauchen.' },
    ],
  },
  {
    id: 'hinterhalt', title: 'Fußspuren', text: 'Die Fußspuren am Weg wirken zuerst wie die eines einzelnen Reisenden. Bei genauerem Hinsehen erkennt ihr jedoch, dass mehrere Personen immer wieder dieselbe Strecke gelaufen sind. Hinter einer Felswand bewegt sich etwas. Jemand wollte euch von der Route abbringen. Ihr könnt den Hinterhalt überraschen oder den langen Weg um die Felsen nehmen.',
    choices: [
      { label: 'Angreifen', outcome: { fight: ['@normal'], relic: true }, after: 'Ihr verständigt euch mit einem Blick und nähert euch der Felswand, bevor die Wartenden reagieren können. Wenn ein Kampf unvermeidlich ist, wollt ihr ihn nicht ihnen überlassen.' },
      { label: 'Umweg nehmen', outcome: { water: -10 }, after: 'Der Umweg kostet euch mehrere Stunden und einen Teil der Wasservorräte. Als ihr die ursprüngliche Route wieder erreicht, könnt ihr sicher sein, dass niemand hinterherkommt.' },
    ],
  },
  {
    id: 'wandbild', title: 'Das Wandbild', text: 'In einer geschützten Felswand entdeckt ihr ein altes Relief. Vier Reisende sind darauf zu sehen: Einer schirmt die anderen ab, eine trägt einen Wasserkrug, und die beiden übrigen ziehen gemeinsam weiter. Die Namen darunter sind längst verwittert. Es erinnert euch daran, dass schon vor den großen Häusern Menschen aufeinander angewiesen waren.',
    choices: [
      { label: 'Verweilen', outcome: { maxHp: 2 }, after: '[nyra?Nyra fährt mit den Fingern über die eingekerbten Linien.|Ihr betrachtet die eingekerbten Linien eine Weile.] Ihr macht Rast, richtet die Ausrüstung und nehmt euch vor, eure Kräfte besser einzuteilen. Gestärkt brecht ihr wieder auf.' },
      { label: 'Weiterziehen', outcome: { water: 15 }, after: 'Während ihr weiterzieht, bemerkt ihr zwischen zwei Steinen eine unbeschädigte Reserveflasche. Sie enthält genug Wasser, um eure Vorräte aufzufüllen.' },
    ],
  },
  {
    id: 'funkspruch', title: 'Ein Funkspruch', text: '[veyr?Veyr bemerkt ein schwaches Signal und hält den Empfänger an.|Euer Empfänger nimmt ein schwaches, regelmäßig wiederkehrendes Signal auf.] Eine verschlüsselte Nachricht wird im Abstand von einigen Sekunden gesendet. Das alte Zeitsiegel zeigt, dass sie aus der Zeit vor den heutigen Kontrollstationen stammt. Ein Spezialist in der Nähe könnte sie gegen Wasser entschlüsseln; für die Frequenz selbst würde eine Karawane zahlen.',
    choices: [
      { label: 'Entschlüsseln', outcome: { water: -20, upgrade: true }, after: 'Der Spezialist entschlüsselt das Signal. Es enthält Ausbildungsaufzeichnungen einer alten Reisegarde, mit denen ihr eine eurer Techniken verbessern könnt. Die Ausgabe hat sich gelohnt.' },
      { label: 'Frequenz verkaufen', outcome: { water: 30 }, after: 'Ihr verkauft die Frequenz an eine Karawane und erhaltet Wasser dafür. Die Händler wollen selbst herausfinden, was sich hinter der alten Nachricht verbirgt.' },
    ],
  },
  {
    id: 'verschuettete', title: 'Klopfzeichen', text: 'Ein dumpfes Klopfen wiederholt sich unter einem Geröllfeld. Durch einen schmalen Spalt antwortet eine Stimme: Mehrere Menschen sind nach einem Einsturz in einem Versorgungstunnel eingeschlossen. Die nächste Siedlung ist nicht weit; ihr könnt aber auch sofort selbst mit der Rettung beginnen.',
    choices: [
      { label: 'Graben', outcome: { hurt: 5, water: 55 }, after: 'Ihr schiebt die losen Steine beiseite, bis fünf Menschen aus dem Tunnel klettern können. Dabei zieht ihr euch Schürfwunden zu. Die Geretteten bieten euch einen Teil ihrer versiegelten Wasserreserve an. [sera?Sera sorgt dafür|Ihr achtet darauf], dass ihnen selbst genug für den Heimweg bleibt.' },
      { label: 'Hilfe holen', outcome: { heal: 5 }, after: 'Ihr findet in der Siedlung Hilfe und führt die Leute zum Tunnel zurück. Wenig später haben sie die Verschütteten befreit. Die Bewohner laden euch zum Essen ein und versorgen eure Wunden, bevor ihr weiterzieht.' },
    ],
  },
  {
    id: 'hafenmeisterin', world: 'maren', title: 'Die Hafenmeisterin', text: 'Die Hafenmeisterin kennt die Schiffe besser als die Leute, die über ihre Papiere entscheiden. Zwischen zwei ankommenden Frachtern winkt sie euch zu sich. „Ich hab noch etwas aus dem letzten Transport übrig. Für ein bisschen Wasser könnt ihr es haben. Oder ihr bleibt bis zum Morgen im Lager, wenn ihr euch ausruhen wollt.“',
    choices: [
      { label: 'Bezahlen', outcome: { water: -30, relic: true }, after: 'Die Hafenmeisterin wartet, bis die Wachen vorbeigegangen sind. Dann zieht sie die Ware unter dem Tresen hervor und überreicht sie euch diskret.' },
      { label: 'Im Lager schlafen', outcome: { heal: 10 }, after: 'Zwischen Tauwerk und alten Netzen liegt eine trockene Ecke, in der ihr eure Decken ausbreitet. Der gleichmäßige Regen auf dem Dach lässt euch bald einschlafen.' },
    ],
  },
  {
    id: 'glasfeld', world: 'sahr', title: 'Das Glasfeld', text: 'Der Sand vor euch ist zu einer scharfkantigen Glasfläche verschmolzen. Aus der Mitte ragt ein Stück alter Ausrüstung, das trotz der Hitze intakt geblieben ist. Der direkte Weg ist riskant, doch am Rand sammelt sich in geschützten Senken Feuchtigkeit. Ihr müsst entscheiden, was euch wichtiger ist.',
    choices: [
      { label: 'Hinübergehen', outcome: { hurt: 6, relic: true }, after: 'Bei jedem Schritt bricht Glas unter euren Stiefeln. Ihr erreicht die Stelle und löst den Fund aus dem Sand. Der Rückweg kostet euch einige Schnitte, aber ihr könnt das Stück mitnehmen.' },
      { label: 'Den Rand absuchen', outcome: { water: 25 }, after: 'Im Schatten der Glasränder entdeckt ihr Mulden, in denen sich über Nacht Feuchtigkeit gesammelt hat. Ihr nutzt eure Sammelbehälter und füllt die Wasserreserven auf, ohne das Feld zu betreten.' },
    ],
  },
  {
    id: 'nachtmarsch', world: 'sahr', title: 'Zelte ohne Licht', text: 'Hinter einer Düne hat eine kleine Reisegemeinschaft ihre Zelte aufgeschlagen. Die Leute der Drakaren lassen euch am windgeschützten Feuer Platz nehmen. [sera?Sera erkennt das Lied, das sie beim Verteilen der Wasserrationen singen.|Beim Verteilen der Wasserrationen singen sie ein leises Lied.] Ihr könnt einen Beitrag zu ihren Vorräten leisten oder am nächtlichen Training teilnehmen, bei dem sie den Umgang mit dem Sand üben.',
    choices: [
      { label: 'Wasser teilen', outcome: { water: -15, heal: 14 }, after: 'Ihr stellt euren Wasserbehälter zu den übrigen Vorräten. Die Gemeinschaft revanchiert sich mit warmem Essen, Verbänden und den windgeschützten Schlafplätzen. Ihr seid ausgeruht, als ihr am Morgen aufbrecht.' },
      { label: 'Mit ihnen üben', outcome: { hurt: 3, upgrade: true }, after: 'Das Training ist anstrengend, und ihr kommt nicht ohne ein paar Blessuren aus den Dünen zurück. [nyra?Nyra erkennt schnell, welche Bewegungen auf losem Sand funktionieren.|Ihr lernt, welche Bewegungen auf losem Sand funktionieren.] Am Ende könnt ihr eine Technik dauerhaft verbessern.' },
    ],
  },
  {
    id: 'schichtende', world: 'noctum', title: 'Schichtende', text: 'Die Schicht ist zu Ende, doch vor dem Werkstor warten noch immer zahlreiche Arbeiter. Die Kontrolleure haben den Durchgang gesperrt, bis alle Rationen überprüft sind. Einige Leute sind seit Stunden auf den Beinen. Als ihr euch nähert, stellen sich drei Wachen euch in den Weg.',
    choices: [
      { label: 'Das Tor öffnen', outcome: { fight: ['schichtlaeufer', 'schichtlaeufer', 'aufseher'], relic: true }, after: 'Ihr verlangt, dass die Arbeiter endlich hinausgelassen werden. Die Aufseherin gibt ihren Leuten ein Zeichen, euch zurückzudrängen. Sie scheint nicht bereit, über die Sperre zu verhandeln.' },
      { label: 'In der Menge verschwinden', outcome: { heal: 8 }, after: 'Ihr mischt euch unauffällig unter die wartenden Arbeiter. Ein Mann führt euch in einen kleinen Pausenraum, wo ihr etwas zu essen bekommt und euch versorgen könnt. Die Wachen bemerken euren Abstecher nicht.' },
    ],
  },
  {
    id: 'pruefstand', world: 'noctum', title: 'Der Prüfstand', text: 'Hinter einer stillgelegten Werkhalle entdeckt ihr einen Prüfstand, auf dem die Schutzkleidung der Arbeiter früher unter extremen Bedingungen getestet wurde. Die Anzeige steht auf der höchsten Belastungsstufe. Daneben liegt eine ungenutzte Wasserreserve. Ihr könnt die Simulation als anspruchsvolle Übung nutzen oder die Vorräte mitnehmen.',
    choices: [
      { label: 'Auf Stufe neun', outcome: { hurt: 7, maxHp: 4 }, after: 'Die Übung bringt euch an eure Grenzen und ihr müsst einige Wunden versorgen. Dafür wisst ihr jetzt besser, wie ihr die Belastung abfangt, ohne eure ganze Kraft auf einmal zu verbrauchen.' },
      { label: 'Reserve umleiten', outcome: { water: 40 }, after: 'Ihr beendet den laufenden Prüfzyklus und nehmt die dafür bereitgestellte Wasserreserve mit. Als die Maschine verstummt, hört ihr wieder das Stimmengewirr aus den benachbarten Werkhallen.' },
    ],
  },
];
export const eventById: Record<string, EventDef> = Object.fromEntries(events.map((e) => [e.id, e]));
