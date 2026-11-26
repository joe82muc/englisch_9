"use strict";
// Probe Nervensystem – Wunsch der Lehrkraft (25.11.2026): je eine Probe zu den neuen Modulen N1 bis N6 (Nervensystem) und
// T1 bis T4 (Kommunikationstechnik), Animationen aus den Modulen, offene Fragen, M- und R-Schlüssel.
//
// Eine Aufgabenliste, zwei Kennungen (wie Probe 2 Kunststoffe): nt9m-nervensystem für 9M mit M-Schlüssel (50 % = Note 4),
// nt9r-nervensystem für 9R mit R-Schlüssel (50 % = Note 3) – so schaltet die Lehrkraft jede Klasse getrennt frei.
// Inhalt: Regelhefteinträge und Übungen der Module N1 bis N6 (9M/NT_9/App14_Materie/ns-1 … ns-6, in 9M und 9R gleich),
// je Modul 7 bis 8 Punkte und genau eine offene Frage, dazu 5 Punkte Transfer: 27 Aufgaben, 50 Punkte, 7 offene Fragen,
// 45 Minuten, übliche Testregeln (Note 6 bei Verlassen über 1 Minute bzw. 2. Kopierversuch, Note erst nach der Rückgabe).
// 12 animierte Bilder nach den Animationen der Module: assets/probe/ns-*.svg in 9M und 9R (App12_Organische_Rohstoffe),
// gebaut mit .codex-build/nt9-werkzeug/bau-ns-bilder.js – ohne Kommentare und ohne Lösungswörter in der Datei.
// Bei Ankreuzaufgaben steht die richtige Antwort zuerst (answer: 0), gemischt wird beim Laden (proben-mischen.js).
// Rechtschreibung zählt nie. Fachlich wie in den Modulen: Rückenmarksreflex nur am Kniesehnenreflex und an der heißen
// Herdplatte, Augenreflexe nur „läuft automatisch ab“; keine Zahlen der Lernkanal-Faustregel und der Vergessenskurve.

const T1 = "Vom Reiz zur Reaktion";
const T2 = "Der Aufbau des Nervensystems";
const T3 = "Gedächtnis und Lernen";
const T4 = "Reflexe schützen";
const T5 = "Das vegetative Nervensystem";
const T6 = "Das Nervensystem braucht Schutz";
const TR = "Transfer";
const TITEL = { "ns-reiz": T1, "ns-aufbau": T2, "ns-gedaechtnis": T3, "ns-reflexe": T4, "ns-vegetativ": T5, "ns-schutz": T6 };

const bild = (name, alt) => ({ image: "assets/probe/ns-" + name + ".svg", imageAlt: alt });
const BILD = {
  weg: bild("weg", "Animation: Ein Ball fliegt auf einen Torwart zu. Im Kopf des Torwarts sieht man das Gehirn, am Rücken einen gelben Strang bis in die Beine. Vier Stellen sind markiert: A am Auge, B auf dem Weg vom Auge ins Gehirn, C im Gehirn, D auf dem Weg vom Gehirn den Rücken hinunter in die Beine. Leuchtpunkte laufen von A über B nach C und dann über D in die Beine. Am Ende springt der Torwart und fängt den Ball."),
  lineal: bild("lineal", "Animation mit zwei Bildern: Dieselbe Person fängt zweimal ein fallendes Lineal mit Daumen und Zeigefinger. Versuch 1: Sie schaut nur auf das Lineal und fängt es nach 12 cm. Versuch 2: Neben ihr leuchtet ein Handy mit einer neuen Nachricht auf, sie schaut hin und fängt das Lineal erst nach 26 cm."),
  gehirn: bild("gehirn", "Längsschnitt durch das Gehirn, die Stirn ist links, der Hinterkopf rechts. Fünf Teile sind mit Buchstaben markiert und leuchten nacheinander auf: B ist der große Teil oben mit dem Bogen in der Mitte, D liegt mittig unter dem Bogen, E ist klein und liegt darunter, C ist der Stiel, der unten in das Rückenmark übergeht, A liegt hinten unten und ist quer gestreift."),
  synapse: bild("synapse", "Animation, stark vergrößert: Links endet eine Nervenfaser in einer runden Verdickung mit kleinen Bläschen voller Punkte. Rechts beginnt die nächste Nervenzelle. Dazwischen ist ein schmaler Abstand. Ein gelber Leuchtpunkt läuft links bis zur Verdickung, Punkte wandern über den Abstand nach rechts, dann läuft rechts ein neuer Leuchtpunkt weiter."),
  modell: bild("modell", "Animation: Links kommen sechs Eindrücke an: Vokabel, Vogel, Handy, Witz, Brummen und Schritte. Brummen und Schritte bleiben an einem Gitter hängen. Die anderen kommen in Speicher A, dort verschwindet der Vogel nach kurzer Zeit. Vokabel, Handy und Witz kommen in Speicher B; eine neue Hausaufgabe kommt dazu und schiebt das Handy hinaus. Die Vokabel wird dreimal wiederholt und kommt in Speicher C, wo schon Radfahren und Geburtstag liegen."),
  kurve: bild("kurve", "Diagramm, das sich langsam aufbaut: Waagrecht die Tage 0 bis 10 nach dem ersten Lernen, senkrecht, wie viel man noch weiß, von wenig bis viel. Die graue Kurve von Lisa fällt nach dem Lernen steil ab und bleibt unten. Die grüne Kurve von Tom springt an Tag 1, 3 und 7 wieder nach oben, weil er den Stoff dort noch einmal lernt, und fällt danach jedes Mal flacher ab. An Tag 10 ist die Probe."),
  knie: bild("knie", "Animation: Ein Jugendlicher sitzt auf einer Liege, der Unterschenkel hängt locker. Ein Hammer klopft knapp unter die Kniescheibe. Im Oberschenkel leuchten gelbe Punkte. Ein blauer Strang führt vom Oberschenkel zu Stelle A und weiter zu einem vergrößerten Kreis mit einer grauen Schmetterlingsform (Stelle B). Ein roter Strang führt von dort über Stelle C zurück zum Oberschenkel. Ein Leuchtpunkt läuft diesen Weg, dann schnellt der Unterschenkel nach vorn."),
  herd: bild("herd", "Animation mit zwei Bildern nebeneinander, links mit Reflex, rechts ohne Reflex (nur gedacht). In beiden berührt eine Hand eine heiße Herdplatte. Links läuft ein Leuchtpunkt von der Hand nur bis zum gelben Strang im Rücken und gleich zurück zum Arm, die Hand zuckt nach 0,1 Sekunden zurück; erst danach erscheint am Kopf eine Sprechblase „Au!“. Rechts läuft der Leuchtpunkt bis hinauf ins Gehirn und wieder zurück, die Hand bleibt 0,4 Sekunden auf der Platte."),
  schreck: bild("schreck", "Animation: Ein Radfahrer fährt an parkenden Autos vorbei. Plötzlich geht direkt vor ihm eine Autotür auf, er erschrickt und bremst gerade noch rechtzeitig. Ein Kasten zeigt sein Herz und sein Auge: Beim Schreck schlägt das Herz sehr schnell und die Pupille wird groß. Als die Tür wieder zu ist, schlägt das Herz langsamer und die Pupille wird kleiner."),
  wippe: bild("wippe", "Animation mit zwei Wippen. Auf jeder Wippe gibt es eine Seite X und eine Seite Y mit je einem Block. Links beim Sprint: Ein Läufer rennt, der Block auf Seite X wird groß und schwer, die Wippe neigt sich zu X. Rechts im Schlaf: Eine Person schläft im Bett, der Block auf Seite Y wird groß und schwer, die Wippe neigt sich zu Y."),
  schaedel: bild("schaedel", "Animation: Links ein Kopf im Schnitt mit einer Lupe an der Schädeldecke. Rechts der stark vergrößerte Ausschnitt mit sechs Schichten von außen nach innen: A mit Haaren, B hell und hart mit Poren, C dünn und fest, D hellblau mit feinen Fäden, roten Punkten und Flüssigkeit, E ganz dünn und rosa, F rosa mit Windungen. Ein Stoß trifft von oben, Schicht D federt ihn ab."),
  helm: bild("helm", "Animation mit zwei Stürzen nebeneinander: Ein Kopf fällt auf die Straße, links ohne Helm, rechts mit richtig sitzendem Helm. Links stoppt der Kopf schlagartig, das Gehirn wackelt stark, der Bremsweg ist etwa 1 cm und der Balken für die Kraft auf den Kopf füllt sich ganz. Rechts wird die weiche innere Schicht des Helms beim Aufprall flacher, der Bremsweg ist etwa 3 cm und der Kraftbalken füllt sich nur zu etwa einem Drittel.")
};

const ITEMS = [
  /* --- N1 Vom Reiz zur Reaktion (8 Punkte) --- */
  { teil: T1, modul: "ns-reiz", ...BILD.weg, type: "match",
    prompt: "Die Animation zeigt, was im Körper eines Torwarts passiert, bis er den Ball fängt. Was geschieht an den Stellen A bis D? Ordne zu.",
    options: ["Reizaufnahme: Sinneszellen wandeln den Reiz in elektrische Signale um.", "Erregungsleitung: Sensorische Nerven leiten die Signale zum Gehirn.", "Verarbeitung: Das Gehirn vergleicht, bewertet und entscheidet.", "Erregungsleitung: Motorische Nerven leiten die Befehle zu den Muskeln.", "Reaktion: Die Muskeln ziehen sich zusammen, er springt."],
    rows: [{ text: "Stelle A", answer: 0 }, { text: "Stelle B", answer: 1 }, { text: "Stelle C", answer: 2 }, { text: "Stelle D", answer: 3 }] },
  { teil: T1, modul: "ns-reiz", type: "choice",
    prompt: "Licht fällt auf deine Haut, in deine Ohren und in deine Augen. Wahrnehmen kannst du es aber nur mit den Augen. Warum?",
    options: ["Nur die Lichtsinneszellen im Auge sind auf den Reiz Licht spezialisiert.", "Haut und Ohren werden vom Licht nicht getroffen, es fällt nur in die Augen.", "Die Augen leiten das Licht durch die Nerven direkt bis ins Gehirn hinein.", "Haut und Ohr melden Licht nur, wenn es sehr hell ist, etwa in der Sonne."], answer: 0, points: 1 },
  { teil: T1, modul: "ns-reiz", ...BILD.lineal, type: "choice",
    prompt: "Dieselbe Person macht den Lineal-Versuch zweimal. Beim zweiten Mal leuchtet nebenbei ihr Handy auf. Was zeigt die Animation?",
    options: ["Mit Handy ist die Fangstrecke länger – Ablenkung verlängert die Reaktionszeit.", "Mit Handy ist die Fangstrecke länger – die Reaktionszeit ist also kürzer.", "Mit Handy ist die Fangstrecke kürzer – Ablenkung verkürzt die Reaktionszeit.", "Die Fangstrecke sagt nichts über die Reaktionszeit, nur etwas über das Lineal."], answer: 0, points: 1 },
  { teil: T1, modul: "ns-reiz", type: "text",
    prompt: "Leni sagt: „Ich sehe mit meinen Augen.“ Ihr Bruder meint: „Eigentlich siehst du mit dem Gehirn.“ Erkläre, wer recht hat. Beschreibe dabei, was die Sinneszellen, die Nerven und das Gehirn machen.",
    expected: "Der Bruder hat recht. Die Lichtsinneszellen im Auge nehmen das Licht auf und wandeln es in elektrische Signale um. Nerven (der Sehnerv) leiten die Signale zum Gehirn. Erst im Gehirn entsteht die Wahrnehmung: Dort wird das Bild „gesehen“, mit Erinnerungen verglichen und bewertet. Das Auge liefert nur die Signale.",
    kriterien: "1 Punkt: Die Sinneszellen im Auge wandeln das Licht (den Reiz) in elektrische Signale um, und Nerven leiten die Signale zum Gehirn. 1 Punkt: Erst im Gehirn entsteht die Wahrnehmung (das Sehen, das Bild) – das Auge liefert nur die Signale, also hat der Bruder recht. Auch richtig: Man braucht Auge und Gehirn, gesehen wird aber im Gehirn. Nur „der Bruder hat recht“ ohne Begründung: 0 Punkte.",
    keywords: ["sinneszell", "licht", "elektrisch", "signal", "nerv", "gehirn", "wahrnehm", "erst", "bild", "wandel"], points: 2, lines: 5 },

  /* --- N2 Der Aufbau des Nervensystems (8 Punkte) --- */
  { teil: T2, modul: "ns-aufbau", ...BILD.gehirn, type: "match",
    prompt: "Die Animation zeigt das Gehirn im Längsschnitt mit den Teilen A bis E. Welcher Teil ist in der Situation zuständig? Ordne jeder Situation den richtigen Teil zu.",
    options: ["Teil A", "Teil B", "Teil C", "Teil D", "Teil E"],
    rows: [{ text: "Du überlegst dir eine Antwort und schreibst sie auf.", answer: 1 }, { text: "Nach dem Fußballtraining hast du großen Durst.", answer: 3 },
      { text: "Beim Inlineskaten fährst du sicher durch die Kurve, ohne über jede Bewegung nachzudenken.", answer: 0 }, { text: "Auch im Schlaf atmest du, und dein Herz schlägt.", answer: 2 }] },
  { teil: T2, modul: "ns-aufbau", type: "choice",
    prompt: "Beim Schneeballwerfen meldet ein Nerv in deiner Fingerspitze: kalt! Welche Aussage über diesen Nerv stimmt?",
    options: ["Er gehört zum peripheren Nervensystem und ist ein Empfindungsnerv (sensorisch).", "Er gehört zum zentralen Nervensystem und ist ein Empfindungsnerv (sensorisch).", "Er gehört zum peripheren Nervensystem und ist ein Bewegungsnerv (motorisch).", "Er gehört zum zentralen Nervensystem und ist ein Bewegungsnerv (motorisch)."], answer: 0, points: 1 },
  { teil: T2, modul: "ns-aufbau", type: "choice",
    prompt: "Das Rückenmark ist weich und empfindlich. Wie ist es im Körper geschützt?",
    options: ["Es liegt im Wirbelkanal: Die Löcher der Wirbel bilden zusammen ein Rohr.", "Es liegt frei zwischen den Rückenmuskeln, die es wie ein Polster schützen.", "Es liegt im Brustkorb hinter den Rippen, gleich neben dem Herzen.", "Es liegt im Schädel unter dem Großhirn, umgeben von Gehirnflüssigkeit."], answer: 0, points: 1 },
  { teil: T2, modul: "ns-aufbau", ...BILD.synapse, type: "text",
    prompt: "Die Animation zeigt die Kontaktstelle zwischen zwei Nervenzellen, stark vergrößert. Erkläre, wie die Information von der einen Nervenzelle zur nächsten kommt – und warum sie dort nur in eine Richtung laufen kann.",
    expected: "Ein elektrischer Impuls läuft die Nervenfaser entlang bis zum Endknöpfchen. Den Spalt kann er nicht überspringen: Das Endknöpfchen gibt chemische Überträgerstoffe in den Spalt ab. Die nächste Nervenzelle nimmt sie auf, und in ihr entsteht ein neuer elektrischer Impuls. Nur das Endknöpfchen gibt Überträgerstoffe ab – deshalb läuft die Information nur in eine Richtung (Einbahnstraße).",
    kriterien: "1 Punkt: Am Ende der Nervenfaser (Endknöpfchen) werden Überträgerstoffe (Botenstoffe, chemische Stoffe) in den Spalt abgegeben; die nächste Nervenzelle nimmt sie auf, und in ihr entsteht ein neuer Impuls. Nur „der Impuls springt über den Spalt“: 0 Punkte. 1 Punkt: Nur das Endknöpfchen gibt Überträgerstoffe ab (die nächste Zelle nimmt sie nur auf) – deshalb läuft die Information nur in eine Richtung (Einbahnstraße). Nur das Wort „Einbahnstraße“ ohne Grund: 0 Punkte.",
    keywords: ["impuls", "endknöpfchen", "überträger", "botenstoff", "chemisch", "spalt", "nimmt", "neuer", "richtung", "einbahn"], points: 2, lines: 5 },

  /* --- N3 Gedächtnis und Lernen (8 Punkte) --- */
  { teil: T3, modul: "ns-gedaechtnis", ...BILD.modell, type: "match",
    prompt: "Die Animation zeigt das Gedächtnismodell: Viele Eindrücke kommen an und wandern durch die Speicher A, B und C. Wie heißen die drei Speicher? Ordne zu.",
    options: ["Ultrakurzzeit-Gedächtnis", "Kurzzeit-Gedächtnis", "Langzeit-Gedächtnis", "Filter"],
    rows: [{ text: "Speicher A", answer: 0 }, { text: "Speicher B", answer: 1 }, { text: "Speicher C", answer: 2 }] },
  { teil: T3, modul: "ns-gedaechtnis", ...BILD.kurve, type: "choice",
    prompt: "Lisa und Tom lernen am selben Tag denselben Stoff für eine Probe. Das Diagramm zeigt, wie viel beide in den Tagen danach noch wissen. Was zeigt es?",
    options: ["Tom lernt den Stoff mehrmals neu: Er vergisst danach langsamer und weiß am Probentag mehr.", "Lisa lernt den Stoff nur einmal: Sie vergisst langsamer und weiß am Probentag deshalb mehr.", "Beide vergessen gleich schnell – ob man den Stoff noch einmal lernt, ist für die Probe egal.", "Tom vergisst nach jedem neuen Lernen schneller als vorher und weiß am Probentag weniger."], answer: 0, points: 1 },
  { teil: T3, modul: "ns-gedaechtnis", type: "choice",
    prompt: "Elias will sich die neuen Fachbegriffe gut merken. Was rät ihm die Faustregel zu den Lernkanälen?",
    options: ["die Begriffe lesen, laut sagen, aufschreiben und jemandem erklären", "die Liste mit den Begriffen mehrmals still für sich durchlesen", "sich die Begriffe einmal als Sprachnachricht vorlesen lassen", "sich nur die Bilder zu den Begriffen im Heft genau ansehen"], answer: 0, points: 1 },
  { teil: T3, modul: "ns-gedaechtnis", type: "text",
    prompt: "Mia liest den Hefteintrag zum Nervensystem nur am Abend vor der Probe einmal durch, nebenbei läuft der Fernseher. In der Probe weiß sie vieles nicht mehr. Erkläre mit dem Gedächtnismodell zwei Gründe dafür. Gib Mia einen Tipp für die nächste Probe.",
    expected: "Grund 1: Der Fernseher lenkt ab. Ohne Aufmerksamkeit lässt der Filter wenig durch – der Stoff kommt kaum ins Kurzzeit-Gedächtnis. Grund 2: Einmal lesen reicht nicht. Im Kurzzeit-Gedächtnis bleibt der Stoff nur etwa 20 Minuten; ins Langzeit-Gedächtnis kommt er erst durch Wiederholung und Übung. Ohne Wiederholung vergisst man schnell (Vergessenskurve). Tipp: früher anfangen, den Stoff mit einem Lernplan auf mehrere Tage verteilen und regelmäßig wiederholen – an einem ruhigen Platz ohne Fernseher und Handy.",
    kriterien: "1 Punkt: Ablenkung durch den Fernseher – ohne Aufmerksamkeit (Konzentration) gelangt wenig ins Gedächtnis (bleibt im Filter hängen, kommt nicht ins Kurzzeit-Gedächtnis). 1 Punkt: Sie hat nur einmal gelesen und nicht wiederholt – der Stoff bleibt nur kurz im Kurzzeit-Gedächtnis (etwa 20 Minuten) und kommt nicht ins Langzeit-Gedächtnis, ohne Wiederholung vergisst man schnell (Vergessenskurve). 1 Punkt: ein passender Tipp, z. B. den Stoff auf mehrere Tage verteilen (Lernplan), regelmäßig wiederholen, an einem ruhigen Platz ohne Fernseher und Handy lernen, mehrere Lernkanäle nutzen (laut sagen, aufschreiben).",
    keywords: ["ablenk", "fernseh", "aufmerksam", "konzentr", "kurzzeit", "langzeit", "wiederhol", "einmal", "vergess", "lernplan", "verteil", "ruhig"], points: 3, lines: 6 },

  /* --- N4 Reflexe schützen (7 Punkte) --- */
  { teil: T4, modul: "ns-reflexe", ...BILD.knie, type: "match",
    prompt: "Die Animation zeigt den Kniesehnenreflex. Was ist an den Stellen A, B und C? Ordne zu.",
    options: ["sensorischer Nerv", "Rückenmark", "motorischer Nerv", "Gehirn", "Kniesehne"],
    rows: [{ text: "Stelle A", answer: 0 }, { text: "Stelle B", answer: 1 }, { text: "Stelle C", answer: 2 }] },
  { teil: T4, modul: "ns-reflexe", ...BILD.herd, type: "text",
    prompt: "Die Animation zeigt zweimal dieselbe Situation: Eine Hand berührt eine heiße Herdplatte. Links läuft ein Reflex ab, rechts stellen wir uns vor, es gäbe keinen Reflex. Erkläre, welchen Weg das Signal beim Reflex nimmt und warum die Hand dabei viel schneller weg ist. Erkläre auch, warum man erst „Au!“ ruft, wenn die Hand schon weg ist.",
    expected: "Sinneszellen in der Haut nehmen die Hitze auf. Ein sensorischer Nerv leitet das Signal zum Rückenmark. Dort wird es direkt auf einen motorischen Nerv umgeschaltet, der den Befehl zum Armmuskel leitet – die Hand zuckt zurück. Das Gehirn muss nicht erst nachdenken und entscheiden, der Weg ist viel kürzer. Deshalb ist der Reflex schneller. Die Meldung erreicht das Gehirn erst danach – erst dann spürt man den Schmerz.",
    kriterien: "1 Punkt: Weg des Signals: Sinneszellen in der Haut → sensorischer Nerv → Rückenmark (dort umgeschaltet) → motorischer Nerv → Armmuskel. Es genügt: über einen Nerv ins Rückenmark und von dort direkt zurück zum Muskel. 1 Punkt: Der Reflex ist schneller, weil das Gehirn nicht nachdenken und entscheiden muss – der Weg ist kürzer. 1 Punkt: Den Schmerz spürt man erst im Gehirn; die Meldung kommt dort erst an, wenn die Bewegung schon passiert ist.",
    keywords: ["sinneszell", "sensorisch", "rückenmark", "umgeschaltet", "motorisch", "muskel", "kürzer", "gehirn", "entscheid", "nachdenk", "schmerz", "danach"], points: 3, lines: 6 },
  { teil: T4, modul: "ns-reflexe", type: "choice",
    prompt: "Beim Radfahren fliegt eine Mücke auf Pauls Auge zu. Seine Augenlider schließen sich blitzschnell, ohne dass er es will. Was stimmt?",
    options: ["Das ist der Lidschlussreflex: Er läuft automatisch ab und schützt den Augapfel.", "Das ist eine bewusste Handlung: Paul entscheidet blitzschnell, die Augen zu schließen.", "Das ist der Pupillenreflex: Er schützt die Netzhaut vor zu viel hellem Licht.", "Das ist der Greifreflex: Er ist angeboren und schützt den Körper vor Stürzen."], answer: 0, points: 1 },

  /* --- N5 Das vegetative Nervensystem (7 Punkte) --- */
  { teil: T5, modul: "ns-vegetativ", ...BILD.schreck, type: "match",
    prompt: "In der Animation erschrickt ein Radfahrer, weil vor ihm eine Autotür aufgeht. Kurz danach beruhigt er sich wieder. Welcher Teil des vegetativen Nervensystems bewirkt das? Ordne zu.",
    options: ["Sympathikus", "Parasympathikus"],
    rows: [{ text: "Das Herz rast, die Pupillen werden weit.", answer: 0 }, { text: "Die Nebennieren geben Adrenalin ab.", answer: 0 }, { text: "Später schlägt das Herz wieder langsamer, die Atmung wird ruhiger.", answer: 1 }] },
  { teil: T5, modul: "ns-vegetativ", ...BILD.wippe, type: "choice",
    prompt: "Die Animation zeigt die beiden Teile des vegetativen Nervensystems als Wippe – einmal beim Sprint und einmal im Schlaf. Ein großer Block bedeutet: Dieser Teil ist stark. Welche Aussage passt?",
    options: ["Seite X ist der Sympathikus. Die beiden sind Gegenspieler: Ist der eine stark, ist der andere schwach.", "Seite X ist der Parasympathikus. Die beiden sind Gegenspieler: Ist der eine stark, ist der andere schwach.", "Seite X ist der Sympathikus. Die beiden arbeiten immer gleich stark und bewirken dasselbe.", "Seite X ist der Parasympathikus. Die beiden arbeiten immer gleich stark und bewirken dasselbe."], answer: 0, points: 1 },
  { teil: T5, modul: "ns-vegetativ", type: "choice",
    prompt: "Lisa hat seit Wochen jeden Tag Termine, lernt bis spät in die Nacht und schläft wenig. Warum kann das auf Dauer krank machen?",
    options: ["Der Sympathikus bleibt dauernd aktiv, die Erholung durch den Parasympathikus fehlt.", "Der Parasympathikus bleibt dauernd aktiv, deshalb fehlt dem Körper die Leistung.", "Das Herz hört bei so viel Stress immer wieder für kurze Zeit ganz auf zu schlagen.", "Bei Dauerstress wird die Verdauung viel zu stark gefördert, der Magen wird krank."], answer: 0, points: 1 },
  { teil: T5, modul: "ns-vegetativ", type: "text",
    prompt: "Nach einem großen Mittagessen hat Emre gleich Sportunterricht. Beim Laufen liegt ihm das Essen schwer im Magen. Erkläre das mit Sympathikus und Parasympathikus.",
    expected: "Zum Verdauen braucht der Körper den Parasympathikus: Er fördert die Bildung von Magensaft und die Bewegung des Darms. Beim Laufen ist aber der Sympathikus aktiv. Er stellt den Körper auf Leistung ein und hemmt die Verdauung – es gibt weniger Magensaft, der Darm arbeitet langsamer. Deshalb bleibt das Essen lange im Magen liegen.",
    kriterien: "1 Punkt: Die Verdauung wird vom Parasympathikus gefördert (mehr Magensaft, die Darmbewegung wird gefördert; er ist der „Ruhenerv“). 1 Punkt: Beim Sport ist der Sympathikus aktiv und hemmt die Verdauung (weniger Magensaft, der Darm wird gehemmt) – deshalb liegt das Essen schwer im Magen.",
    keywords: ["parasympath", "sympath", "verdau", "magensaft", "darm", "hemm", "förder", "leistung", "ruhe", "gebremst"], points: 2, lines: 5 },

  /* --- N6 Das Nervensystem braucht Schutz (7 Punkte) --- */
  { teil: T6, modul: "ns-schutz", ...BILD.schaedel, type: "match",
    prompt: "Die Animation zeigt einen stark vergrößerten Schnitt durch die Schädeldecke mit den Schichten A bis F von außen nach innen. Wie heißen die Schichten C, D und E? Ordne zu.",
    options: ["Schädelknochen", "harte Hirnhaut", "Spinngewebshaut mit Gehirnflüssigkeit", "weiche Hirnhaut"],
    rows: [{ text: "Schicht C", answer: 1 }, { text: "Schicht D", answer: 2 }, { text: "Schicht E", answer: 3 }] },
  { teil: T6, modul: "ns-schutz", ...BILD.helm, type: "choice",
    prompt: "Die Animation zeigt zwei Stürze auf den Kopf: einmal ohne Helm, einmal mit richtig sitzendem Helm. Warum schützt der Helm?",
    options: ["Seine innere Schicht wird zusammengedrückt: Der Kopf bremst auf einem längeren Weg ab, die Kraft wird kleiner.", "Seine harte Schale lässt den Kopf wie einen Ball von der Straße abprallen, so trifft er nur ganz kurz auf.", "Er macht den Kopf schwerer: Dadurch fällt der Kopf langsamer, und die Kraft auf den Kopf wird kleiner.", "Er hält das Gehirn beim Sturz warm, und ein warmes Gehirn wird bei einem Stoß nicht so leicht verletzt."], answer: 0, points: 1 },
  { teil: T6, modul: "ns-schutz", type: "choice",
    prompt: "Nach einem Sturz beim Skaten hat Paul starke Kopfschmerzen, ihm ist übel und er muss sich übergeben. Was hat er wahrscheinlich – und was braucht er?",
    options: ["eine Gehirnerschütterung – er braucht strikte Ruhe und gehört zum Arzt", "einen Schlaganfall – er sollte sich jetzt möglichst viel bewegen", "eine Querschnittslähmung – sie heilt nach ein paar Tagen Ruhe", "einen Schädelbruch – der ist harmloser als eine Gehirnerschütterung"], answer: 0, points: 1 },
  { teil: T6, modul: "ns-schutz", type: "text",
    prompt: "Beim Einkaufen spricht deine Nachbarin plötzlich ganz verwaschen, und ein Mundwinkel hängt herab. Du hast den Verdacht auf einen Schlaganfall. Erkläre, was dabei im Gehirn passiert, und beschreibe, was du jetzt tust.",
    expected: "Bei einem Schlaganfall wird ein Teil des Gehirns plötzlich nicht mehr ausreichend mit Blut und damit nicht mit Sauerstoff versorgt – meist ist ein Blutgefäß verstopft (Blutgerinnsel), manchmal blutet es im Gehirn. Ohne Sauerstoff sterben Nervenzellen ab. Ich rufe sofort den Notruf 112 an, denn jede Minute zählt. (Mit dem FAST-Test kann ich noch die Arme prüfen; ich merke mir die Uhrzeit und bleibe bei ihr.)",
    kriterien: "1 Punkt: Ein Teil des Gehirns bekommt nicht genug Blut bzw. Sauerstoff (verstopftes Blutgefäß, Blutgerinnsel oder Blutung im Gehirn). 1 Punkt: sofort den Notruf 112 rufen (jede Minute zählt) – nicht abwarten. Nur „zum Arzt bringen“ oder „morgen zum Hausarzt“: 0 Punkte für diesen Teil.",
    keywords: ["blut", "sauerstoff", "gefäß", "verstopft", "gerinnsel", "blutung", "112", "notruf", "sofort", "minute"], points: 2, lines: 5 },

  /* --- Transfer (5 Punkte) --- */
  { teil: TR, modul: "ns-schutz", transfer: true, type: "text",
    prompt: "Lukas will beim Rockkonzert die ganze Zeit ganz vorn direkt an den Lautsprechern stehen. Erkläre, warum das für sein Gehör gefährlich ist, und gib ihm einen Rat.",
    expected: "Vorn an den Lautsprechern ist es sehr laut, etwa 110 dB – weit über 85 dB. Ab etwa 85 dB kann Lärm die feinen Sinneszellen im Innenohr zerstören. Sie wachsen nicht nach: Lukas kann schwerhörig werden oder ein Pfeifen im Ohr behalten. Rat: Abstand zu den Lautsprechern halten und Ohrstöpsel (Gehörschutz) tragen, zwischendurch Pausen in ruhiger Umgebung machen.",
    kriterien: "1 Punkt: Es ist sehr laut (über etwa 85 dB) – die Sinneszellen im Innenohr können kaputtgehen bzw. das Gehör wird dauerhaft geschädigt (Schwerhörigkeit, Pfeifen im Ohr). 1 Punkt: ein passender Rat: Abstand zu den Lautsprechern halten, Ohrstöpsel oder Gehörschutz tragen, Pausen machen.",
    keywords: ["laut", "85", "dezibel", "sinneszell", "innenohr", "schwerhörig", "pfeif", "abstand", "ohrstöpsel", "gehörschutz", "pause"], points: 2, lines: 4 },
  { teil: TR, modul: "ns-gedaechtnis", transfer: true, type: "choice",
    prompt: "Oma Rosi ist 70 Jahre alt und lernt Gitarre spielen. Ihr Enkel meint: „In deinem Alter lernt das Gehirn nichts mehr.“ Was stimmt?",
    options: ["Oma lernt: Beim Üben bilden ihre Nervenzellen neue oder kräftigere Verknüpfungen.", "Der Enkel hat recht: Ab etwa 15 Jahren bilden Nervenzellen keine Verknüpfungen mehr.", "Oma lernt nur, weil beim Üben in ihrem Kopf ganz neue Gehirnteile nachwachsen.", "Oma merkt sich die Griffe nur im Ultrakurzzeit-Gedächtnis, mehr geht im Alter nicht."], answer: 0, points: 1 },
  { teil: TR, modul: "ns-schutz", transfer: true, type: "choice",
    prompt: "Bei einem Motorradunfall wird das Rückenmark eines Mannes im Lendenbereich durchtrennt. Was ist die Folge?",
    options: ["Die Beine sind gelähmt: Unterhalb der Verletzung kommen keine Befehle mehr an.", "Die Arme sind gelähmt: Ihre Befehle laufen durch den Lendenbereich.", "Er kann nicht mehr sprechen: Das Rückenmark im Rücken steuert die Sprache.", "Die Lähmung verschwindet nach einigen Wochen Ruhe wieder vollständig."], answer: 0, points: 1 },
  { teil: TR, modul: "ns-vegetativ", transfer: true, type: "choice",
    prompt: "Kurz vor ihrem Referat hat Sara Herzklopfen und ist sehr aufgeregt. Was hilft ihr am ehesten, ruhiger zu werden?",
    options: ["ruhig atmen und dabei lange ausatmen – das hilft dem Parasympathikus", "schnell hintereinander tief einatmen – das bremst den Sympathikus", "eine Dose Energydrink trinken – das macht das Herz wieder ruhiger", "noch schnell alles auswendig lernen – das senkt den Blutdruck"], answer: 0, points: 1 }
];

// Probe für einen Zug: gleiche Aufgaben, fester Notenschlüssel des Zugs (notenzug), übliche Testregeln
function nervensystemProbe(zug) {
  return {
    id: "nt9" + zug.toLowerCase() + "-nervensystem",
    title: `Probe Nervensystem (9${zug})`,
    unit: `NT 9${zug} · Nervensystem: Reiz und Reaktion, Aufbau, Gedächtnis und Lernen, Reflexe, vegetatives Nervensystem, Schutz`,
    classLevel: "9" + zug, thema: "nervensystem", minutes: 45, notenzug: zug,
    items: ITEMS.map((it) => ({
      ...JSON.parse(JSON.stringify(it)),
      ...(it.type === "match" ? { points: it.rows.length } : {}),
      // Notfall ohne KI: zwei passende Stichwörter reichen für volle Punkte (die Abgabe wird zur Prüfung markiert)
      ...(it.type === "text" ? { keywordsVoll: 2 } : {}),
      modulTitel: TITEL[it.modul]
    }))
  };
}

module.exports = { ITEMS, nervensystemProbe };
