"use strict";

/**
 * Deutsch 7 · Probe 10 (R7 und M7): Einen informierenden Text schreiben – „Fledermäuse“
 * Wunsch der Lehrkraft (17.12.2026): „informierenden text für 5.klässler, passende überschrift finden, informationen aus
 * dem text entnehmen, mindmap erstellen, eigene meinung zum schluss … interessanter text mit informationen und grafik mit
 * informationen … umfang 3/4 seite handschriftlich“ – mit KI-Vorkorrektur, M- und R-Schlüssel, ohne Note 6 beim Verlassen,
 * Kopierversuche werden mit Text vermerkt (gilt für alle Deutsch-Proben: REGEL_VERMERK in ../d7-proben.js).
 *
 * Ablauf wie in den Probentrainings S7 bis S10 (Mindmap · Überschrift und Einleitung · einfach schreiben · Meinung im Schluss),
 * aber mit neuem Material und für Leser der 5. Klasse:
 *   Teil A  Informationen aus Sachtext und Grafik entnehmen (Ankreuzen, Zuordnen, Ablesen, eine kurze Erklärung)
 *   Teil B  Mindmap: Thema in der Mitte, vier Äste mit Oberbegriff und Stichworten (ein fünfter freiwillig)
 *   Teil C  der informierende Text Schritt für Schritt: Überschrift · Einleitung · Hauptteil in Absätzen · Schluss mit
 *           Zusammenfassung, eigener Meinung, Begründung und Tipp – jeder Teil in eigenen Feldern (teile), damit KI und
 *           Lehrkraft den Aufbau sehen. Einleitung, Hauptteil und Schluss zusammen etwa 150 bis 200 Wörter (¾ Seite von Hand).
 * 40 Punkte (Rechtschreibung 2 Punkte – mit Notenschutz 38). R7 und M7 schreiben dieselben Aufgaben; die Note richtet sich
 * nach dem Zug des Kindes (M: 50 % = Note 4, R: 50 % = Note 3). Keine Nachschreiber-Variante B.
 * Seit 17.12.2026 zusätzlich Fassung C für M7 (Wunsch der Lehrkraft: „kannst du noch r version erstellen … alles gleich nun
 * r-schlüssel“): dieselben Aufgaben, Note nach dem R-Schlüssel (notenzug "R"). Sie zählt als dieselbe Probe wie A (nicht
 * eigen): Wer A abgegeben hat, kann C nicht beginnen, und umgekehrt. Die Lehrkraft schaltet für die M-Klasse A oder C frei.
 * LehrplanPLUS D7 2.1 und 2.3 (Informationen aus kontinuierlichen und nichtlinearen Texten entnehmen), 3.1 (Schreibprozess
 * planen, adressatengerecht schreiben), 3.2 (informierende Texte verfassen), 1.2 (eigene Meinung begründen).
 * Sachtext und Grafik eigenständig für GRUMI erstellt; die Sachinformationen über Fledermäuse stimmen, der Stollen am
 * Buchenhang, der Verein und die Zahlen der Zählung sind erfunden. Kein Text, Name oder Beispielsatz steht in einem Lernmodul.
 * Bleibt auf dem Server (Lösungen). Bausteine: bau.js.
 */
const { c, m, f, feld, a, kr, s, text, diagramm, probe } = require("./bau");

/* ------------------------------ Material ------------------------------ */
const SACHTEXT = text("t1", "Fledermäuse in Deutschland", "Sachtext", [
  "An warmen Sommerabenden flattern sie lautlos über Gärten, Teiche und Straßenlaternen: Fledermäuse. Viele Menschen halten sie für kleine Vögel, manche fürchten sich sogar vor ihnen. Dabei sind Fledermäuse ganz besondere und sehr nützliche Tiere. In Deutschland leben etwa 25 verschiedene Arten. Alle stehen unter strengem Naturschutz, denn viele von ihnen sind selten geworden.",
  "Fledermäuse sind Säugetiere. Wie Katzen oder Hunde bringen sie lebende Junge zur Welt und säugen sie mit Milch. Sie sind aber die einzigen Säugetiere, die richtig fliegen können. Ihre Flügel bestehen aus einer dünnen, elastischen Haut. Sie ist zwischen den sehr langen Fingern, den Armen, dem Körper und den Beinen gespannt. Die meisten heimischen Arten sind erstaunlich klein: Die Zwergfledermaus zum Beispiel wiegt nur etwa fünf Gramm.",
  "Fledermäuse sind nachtaktiv. Erst wenn es dämmert, verlassen sie ihr Versteck und gehen auf die Jagd. Dabei nutzen sie die sogenannte Echoortung: Im Flug stoßen sie sehr hohe Rufe aus, die Menschen nicht hören können. Treffen diese Töne auf ein Hindernis oder auf ein Insekt, kommt ein Echo zurück. So erkennt die Fledermaus auch in völliger Dunkelheit, wo sich ihre Beute befindet. Heimische Fledermäuse fressen nur Insekten und andere kleine Tiere wie Spinnen. Eine einzige Zwergfledermaus kann in einer Nacht mehrere hundert Mücken fangen.",
  "Den Tag verschlafen Fledermäuse meist kopfüber hängend in einem Versteck, zum Beispiel in einer Baumhöhle, hinter einer Holzverkleidung oder auf einem Dachboden. Im Frühsommer treffen sich die Weibchen in großen Gruppen, den sogenannten Wochenstuben. Dort bringt jedes Weibchen meist nur ein einziges Junges im Jahr zur Welt. Im Winter finden Fledermäuse keine Insekten. Deshalb halten sie von etwa November bis März Winterschlaf, oft in Höhlen, Kellern oder alten Stollen. Das sind Gänge, die Bergleute früher in einen Berg gegraben haben. Im Winterschlaf sinkt die Körpertemperatur stark, und das Herz schlägt nur noch ganz langsam.",
  "Doch für Fledermäuse wird das Leben bei uns immer schwieriger. Weil auf Feldern und in Gärten Gift gegen Insekten gespritzt wird, finden sie weniger Nahrung. Alte Bäume mit Höhlen werden gefällt, und wenn Häuser renoviert werden, verschließt man oft Spalten und Dachböden. So verlieren die Tiere ihre Verstecke. Gefährlich ist es auch, wenn eine Fledermaus im Winterschlaf gestört wird. Jedes Aufwachen verbraucht viel von ihrem Fettvorrat. Passiert das zu oft, kann sie vor dem Frühling verhungern. Weil ein Weibchen nur ein Junges im Jahr bekommt, dauert es lange, bis sich eine Gruppe von solchen Verlusten erholt.",
  "Jeder kann etwas für Fledermäuse tun. Ein Fledermauskasten an der Hauswand oder an einem Baum ist ein neues Versteck. In einem Garten mit heimischen Blumen, Sträuchern und einem kleinen Teich gibt es viele Insekten. Höhlen und Stollen sollte man im Winter nicht betreten. Und wer eine hilflose Fledermaus findet, fasst sie nie mit bloßen Händen an. Stattdessen ruft man eine Fledermaus-Notrufstelle oder eine Tierarztpraxis an."
]);
const ZAEHLUNG = diagramm("t2", "Zählung: Fledermäuse im Winterquartier am Buchenhang", "Fledermäusen", [
  ["2018", 61], ["2019", 52], ["2020", 58], ["2021", 67], ["2022", 74], ["2023", 83], ["2024", 90], ["2025", 98], ["2026", 105]
], { hinweis: "Jedes Jahr im Januar zählen Mitglieder eines Naturschutzvereins die Fledermäuse, die im alten Stollen am Buchenhang Winterschlaf halten. Bis 2019 gingen im Winter oft Besucher mit Taschenlampen in den Stollen. Im Herbst 2019 hat der Verein ein Gitter vor den Eingang gebaut: Seitdem kommen keine Menschen mehr hinein – die Fledermäuse fliegen zwischen den Stäben hindurch." });

// Was in der Grafik steht – für den Erwartungshorizont (die KI bekommt je Aufgabe nur einen Text als Ausschnitt)
const GRAFIK = "Grafik „Zählung: Fledermäuse im Winterquartier am Buchenhang“ (jedes Jahr im Januar gezählt): 2018: 61 · 2019: 52 · 2020: 58 · 2021: 67 · 2022: 74 · 2023: 83 · 2024: 90 · 2025: 98 · 2026: 105. Unter der Grafik steht: Bis 2019 gingen im Winter oft Besucher mit Taschenlampen in den Stollen; im Herbst 2019 hat ein Naturschutzverein ein Gitter vor den Eingang gebaut, seitdem kommen keine Menschen mehr hinein. Bis 2019 wurden es also weniger Fledermäuse, seit 2020 jedes Jahr mehr – 2026 etwa doppelt so viele wie 2019.";
// Richtige Stichworte aus dem Sachtext, nach möglichen Ästen geordnet
const STICHWORTE = "Richtige Stichworte aus dem Sachtext, nach möglichen Ästen: Körper (Aussehen) – Säugetiere, säugen ihre Jungen mit Milch, einzige Säugetiere, die richtig fliegen, Flügel aus dünner Haut zwischen den langen Fingern, Armen, Körper und Beinen, Zwergfledermaus nur etwa 5 Gramm · " +
  "Jagd und Nahrung – nachtaktiv, jagen ab der Dämmerung, Echoortung (sehr hohe Rufe, die Menschen nicht hören, das Echo zeigt Hindernisse und Beute), nur Insekten und Spinnen, mehrere hundert Mücken in einer Nacht · " +
  "Lebensweise (Tag, Junge, Winter) – tagsüber meist kopfüber im Versteck (Baumhöhle, Holzverkleidung, Dachboden), Wochenstuben im Frühsommer, meist nur ein Junges im Jahr, Winterschlaf etwa November bis März in Höhlen, Kellern und Stollen, Körpertemperatur sinkt, Herz schlägt langsam · " +
  "Gefahren – Gift gegen Insekten (weniger Nahrung), alte Bäume werden gefällt, Spalten und Dachböden werden beim Renovieren verschlossen (Verstecke fehlen), Störung im Winterschlaf kostet Fettvorrat (sie können verhungern), nur ein Junges im Jahr (Verluste erholen sich langsam) · " +
  "Schutz (So kann man helfen) – etwa 25 Arten in Deutschland, alle streng geschützt, Fledermauskasten aufhängen, Garten mit heimischen Blumen, Sträuchern und Teich, Höhlen und Stollen im Winter nicht betreten, hilflose Fledermaus nicht mit bloßen Händen anfassen, Notrufstelle oder Tierarzt anrufen.";

/* ------------------------------ Aufgaben ------------------------------ */
const TEIL_A = "Teil A: Informationen entnehmen", TEIL_B = "Teil B: Eine Mindmap erstellen", TEIL_C = "Teil C: Deinen informierenden Text schreiben";
const R = "richtig", F = "falsch";

// Mindmap: vier Äste mit Oberbegriff und Stichworten, ein fünfter Ast ist freiwillig
const ast = (n, frei) => [
  { gruppe: "Ast " + n, label: "Oberbegriff", ...(frei ? { frei: true, zusatz: "freiwillig – wenn du ihn ausfüllst, zählen die vier besten Äste" } : {}) },
  { gruppe: "Ast " + n, label: "Stichworte", hilfe: "mindestens zwei, mit Komma getrennt", ...(frei ? { frei: true } : {}) }
];

const AUFGABEN = [
  // ---------- Teil A: Informationen entnehmen ----------
  c("Worüber informiert der Sachtext vor allem?", [
    "wie Fledermäuse leben, warum sie bei uns in Gefahr sind und wie man ihnen helfen kann",
    "wie man eine Fledermaus als Haustier hält und füttert",
    "warum Fledermäuse für Menschen gefährlich sind",
    "wie man Mücken im Garten mit Gift bekämpft"], 0,
    { teil: TEIL_A, text: "t1", hinweis: "Das Thema passt zum ganzen Text. Prüfe bei jeder Antwort, ob wirklich alle Absätze davon handeln." }),
  m("Lies den Sachtext genau. Stimmen diese Aussagen? Ordne jeder Aussage „richtig“ oder „falsch“ zu.", [
    ["Fledermäuse sind Vögel, die nur nachts fliegen.", F],
    ["Fledermäuse finden ihre Beute im Dunkeln mit Hilfe von Echos.", R],
    ["Heimische Fledermäuse fressen vor allem Obst.", F],
    ["Ein Fledermausweibchen bekommt meist nur ein Junges im Jahr.", R],
    ["Wird eine Fledermaus im Winterschlaf oft geweckt, kann sie verhungern.", R],
    ["Eine hilflose Fledermaus soll man mit bloßen Händen aufheben und mit nach Hause nehmen.", F]],
    { points: 3, text: "t1", hinweis: "Suche zu jeder Aussage die passende Stelle im Sachtext und vergleiche Wort für Wort." }),
  f("Lies in der Grafik ab und ergänze.", [
    feld("So viele Fledermäuse wurden im Januar 2019 gezählt:", ["52", "zweiundfünfzig", "52 Fledermäuse", "es waren 52"]),
    feld("In diesem Jahr wurden die meisten Fledermäuse gezählt:", ["2026", "im Jahr 2026", "Januar 2026", "im Januar 2026", "2026 (105)", "2026 mit 105", "2026 mit 105 Fledermäusen", "im Jahr 2026 (105)"]),
    feld("So viele Fledermäuse waren es 2026 mehr als 2019:", ["53", "dreiundfünfzig", "53 mehr", "53 Fledermäuse", "53 Fledermäuse mehr", "+53", "+ 53", "es waren 53 mehr"])
  ], { text: "t2", hinweis: "Lies die Zahlen hinter den Balken genau ab. „Wie viele mehr“ heißt: größere Zahl minus kleinere Zahl." }),
  a("Beschreibe mit der Grafik, wie sich die Zahl der Fledermäuse im Stollen entwickelt hat. Erkläre dann mit einer Information aus dem Sachtext, warum es seit dem Gitter mehr Fledermäuse geworden sind.",
    [kr("Entwicklung richtig beschrieben", 1, "Bis 2019 wurden es weniger (von 61 auf 52), seit 2020 jedes Jahr mehr – 2026 sind es 105, etwa doppelt so viele wie 2019. Eine richtige Beschreibung (erst weniger, dann jedes Jahr mehr) genügt; Zahlen sind nicht Pflicht. Nur „es wurden mehr“ ohne den Rückgang bis 2019 genügt auch."),
      kr("Gitter als Grund", 1, "Seit Herbst 2019 versperrt ein Gitter den Eingang (das steht unter der Grafik): Es gehen keine Menschen mehr in den Stollen, die Fledermäuse werden im Winterschlaf nicht mehr gestört."),
      kr("passende Information aus dem Sachtext", 1, "Wird eine Fledermaus im Winterschlaf gestört, wacht sie auf und verbraucht viel von ihrem Fettvorrat; passiert das oft, kann sie verhungern. Ohne Störung überleben also mehr Tiere den Winter. Auch richtig: Höhlen und Stollen soll man im Winter nicht betreten. " + GRAFIK)],
    "Bis 2019 wurden es weniger Fledermäuse, 2019 waren es nur noch 52. Seit 2020 werden es jedes Jahr mehr, 2026 waren es schon 105. Das liegt am Gitter: Seit Herbst 2019 kommen keine Menschen mehr in den Stollen. Im Sachtext steht, dass eine Fledermaus verhungern kann, wenn sie im Winterschlaf oft geweckt wird. Jetzt werden die Tiere nicht mehr gestört.",
    ["weniger|gesunken|abgenommen|52", "mehr|gestiegen|zugenommen|105|doppelt", "gitter", "gestört|stören|aufwach|geweckt|fett|verhunger"],
    { text: "t2", hilfe: "So kannst du beginnen: Bis 2019 … Seit 2020 … Das liegt wahrscheinlich daran, dass … Im Sachtext steht, dass …" }),

  // ---------- Teil B: Mindmap ----------
  a("Erstelle eine Mindmap zum Thema „Fledermäuse“ – das Thema steht in der Mitte. Lege mindestens vier Äste an: Schreibe an jeden Ast einen Oberbegriff und darunter mindestens zwei passende Stichworte aus dem Sachtext oder der Grafik. Nimm auch mindestens eine Information aus der Grafik auf. Stichworte genügen – keine ganzen Sätze.",
    [kr("passende Oberbegriffe", 2, "2 Punkte: vier passende, verschiedene Oberbegriffe, die jeweils einen Teil des Themas zusammenfassen, z. B. Körper (Aussehen) · Jagd und Nahrung · Lebensweise (Tag, Junge, Winterschlaf) · Gefahren · Schutz (So kann man helfen) · Zählung im Winterquartier. 1 Punkt: zwei oder drei passende Oberbegriffe. Ein ganzer Satz oder ein einzelnes Stichwort (z. B. „Mücken“) ist kein Oberbegriff."),
      kr("richtige Stichworte am passenden Ast", 4, "Je Ast 1 Punkt (höchstens 4), wenn dort mindestens zwei richtige Stichworte stehen, die zum Oberbegriff passen. Es zählen die vier besten Äste. Ein Stichwort am falschen Ast zählt dort nicht, eine falsche Information zählt nicht. " + STICHWORTE),
      kr("Stichworte statt ganzer Sätze", 1, "An den Ästen stehen kurze Stichworte, keine langen, aus dem Sachtext abgeschriebenen Sätze. Ein einzelner kurzer Satz ist noch in Ordnung."),
      kr("Information aus der Grafik", 1, "Mindestens ein richtiges Stichwort aus der Grafik, z. B. Zählung im Stollen am Buchenhang · 2019: 52, 2026: 105 · seit dem Gitter (Herbst 2019) jedes Jahr mehr Fledermäuse · ohne Störung überleben mehr. " + GRAFIK)],
    "Ast 1 – Oberbegriff: Körper · Stichworte: Säugetiere, einzige Säugetiere, die fliegen, Flügel aus Haut, Zwergfledermaus nur 5 g. Ast 2 – Jagd und Nahrung: nachtaktiv, Echoortung, nur Insekten, Hunderte Mücken pro Nacht. Ast 3 – Lebensweise: tagsüber kopfüber im Versteck, nur ein Junges im Jahr, Winterschlaf Nov. bis März. Ast 4 – Gefahren: Gift – weniger Insekten, Verstecke fehlen, Störung im Winterschlaf. Ast 5 – Schutz: Fledermauskasten, Garten mit Blumen und Teich, Gitter am Stollen: 2019 52, 2026 105.",
    ["säugetier|flügel|haut|gramm|körper|aussehen", "nacht|echo|insekt|mücke|nahrung|jagd", "winterschlaf|junge|kopfüber|versteck|lebensweise", "gift|gefahr|renovier|gestört|bäume", "kasten|garten|helfen|schutz|gitter|52|105"],
    { teil: TEIL_B, text: "t1", teile: ast(1).concat(ast(2), ast(3), ast(4), ast(5, true)),
      hilfe: "Frage dich bei jedem Absatz des Sachtextes: Worum geht es hier? Das ist dein Oberbegriff. Ein Ast kann zum Beispiel „Nahrung“ heißen." }),

  // ---------- Teil C: der informierende Text ----------
  a("Ab hier schreibst du deinen informierenden Text für die Kinder der 5. Klasse. Finde zuerst eine Überschrift, die zum Thema passt und neugierig macht. Schreibe nicht die Überschrift des Sachtextes ab.",
    [kr("passt zum Thema", 1, "Es geht erkennbar um Fledermäuse."),
      kr("macht neugierig", 1, "Eine Frage, ein Ausruf, ein Wortspiel oder eine Überschrift mit Unterzeile, die Kinder der 5. Klasse zum Lesen einlädt, z. B. „Lautlose Jäger der Nacht“, „Wer flattert da im Dunkeln?“, „Fledermäuse – kleine Helden in Gefahr!“. 0 Punkte: die Überschrift des Sachtextes abgeschrieben („Fledermäuse in Deutschland“) oder nur das Wort „Fledermäuse“.")],
    "Wer flattert da im Dunkeln? – Fledermäuse brauchen unsere Hilfe",
    ["fledermaus|fledermäuse|nacht|flatter|dunkel"],
    { teil: TEIL_C, teile: ["Überschrift"], hilfe: "Neugierig macht eine Überschrift zum Beispiel mit einer Frage, einem Ausruf oder einem Wortspiel." }),
  a("Schreibe die Einleitung: zwei bis vier Sätze, die die Kinder der 5. Klasse neugierig machen und sagen, worum es in deinem Text geht. Einzelheiten und Zahlen kommen erst in den Hauptteil, deine Meinung erst in den Schluss.",
    [kr("weckt Interesse", 1, "Eine Frage an die Leser, ein Vergleich oder eine überraschende Information, z. B. „Habt ihr an einem Sommerabend schon einmal einen kleinen Schatten über den Garten huschen sehen?“"),
      kr("sagt, worum es geht", 1, "Es wird klar, dass der Text über Fledermäuse informiert – z. B. wie sie leben, warum sie in Gefahr sind und wie man ihnen helfen kann."),
      kr("passt als Einleitung für die 5. Klasse", 1, "Zwei bis vier verständliche Sätze, die die Leser ansprechen oder leicht zu verstehen sind – noch ohne lange Aufzählung von Einzelheiten und Zahlen und ohne Meinung. Nur ein einziger Satz bekommt diesen Punkt nicht.")],
    "Habt ihr an einem Sommerabend schon einmal kleine Schatten über den Garten flattern sehen? Das waren wahrscheinlich Fledermäuse. In diesem Text erfahrt ihr, wie diese besonderen Tiere leben und warum sie unsere Hilfe brauchen.",
    ["habt ihr|kennt ihr|wisst ihr|wusstet|stellt euch|schon einmal", "fledermaus|fledermäuse", "erfahrt|erfahren|leben|gefahr|helfen|hilfe"],
    { text: "t1", teile: ["Einleitung"], hilfe: "Drei Tricks: eine Frage an die Leser („Habt ihr schon einmal …?“), ein Vergleich oder eine überraschende Information." }),
  s("Schreibe den Hauptteil: Informiere die Kinder der 5. Klasse in mindestens drei Absätzen über Fledermäuse. Nimm für jeden Absatz einen Ast deiner Mindmap und nutze Informationen aus dem Sachtext und aus der Grafik. Schreibe kurze Sätze, erkläre schwierige Wörter und schreibe mit eigenen Worten. Im Hauptteil stehen nur Tatsachen – deine Meinung kommt erst in den Schluss.",
    [kr("Inhalt", 4, "Richtige, wichtige Informationen aus dem Sachtext und der Grafik. 4 Punkte: Informationen aus mindestens drei Bereichen (z. B. Körper, Jagd und Nahrung, Lebensweise und Winterschlaf, Gefahren, Schutz) und mindestens eine Information aus der Grafik. 3 Punkte: drei Bereiche, aber nichts aus der Grafik – oder zwei Bereiche und die Grafik. 2 Punkte: zwei Bereiche. 1 Punkt: nur wenige einzelne Informationen. Jede falsche Information kostet einen Punkt. " + GRAFIK),
      kr("Aufbau in Absätzen", 2, "1 Punkt: mindestens drei Absätze, jeder Absatz hat ein eigenes Thema (wie ein Ast der Mindmap). 1 Punkt: Die Sätze eines Absatzes hängen zusammen und folgen sinnvoll aufeinander (z. B. mit außerdem, deshalb, dabei, zum Beispiel)."),
      kr("für die 5. Klasse geschrieben", 2, "1 Punkt: kurze, verständliche Sätze – meist ein Gedanke pro Satz. 1 Punkt: Mindestens zwei schwierige Wörter werden erklärt oder durch einfache ersetzt (z. B. Echoortung, Säugetier, nachtaktiv, Wochenstube, Winterquartier, Stollen), oder eine Zahl wird anschaulich gemacht (z. B. 5 Gramm – so schwer wie ein Blatt Papier)."),
      kr("sachlich und mit eigenen Worten", 2, "1 Punkt: nur Tatsachen – keine Meinung, nichts Erfundenes; im Präsens (was früher war, darf im Präteritum oder Perfekt stehen). 1 Punkt: mit eigenen Worten – keine ganzen Sätze aus dem Sachtext abgeschrieben (Fachwörter und Zahlen dürfen übernommen werden)."),
      kr("Sprachrichtigkeit", 2, "Rechtschreibung, Grammatik und Zeichensetzung. 2 Punkte: wenige Fehler. 1 Punkt: mehrere Fehler, der Text bleibt aber gut lesbar. 0 Punkte: sehr viele Fehler.", { rs: true })],
    { text: "t1", minWoerter: 90,
      teile: ["1. Absatz", "2. Absatz", "3. Absatz", { label: "4. Absatz", frei: true, hilfe: "freiwillig" }],
      expected: "1. Absatz: Fledermäuse sind Säugetiere. Das heißt: Die Mütter säugen ihre Jungen mit Milch, so wie Katzen. Fledermäuse sind die einzigen Säugetiere, die richtig fliegen können. Ihre Flügel sind aus dünner Haut. Die Zwergfledermaus wiegt nur fünf Gramm, so viel wie ein Blatt Papier. " +
        "2. Absatz: Fledermäuse sind nachtaktiv. Sie schlafen also am Tag und jagen in der Nacht. Dabei rufen sie ganz hoch, so hoch, dass wir Menschen es nicht hören. Das Echo zeigt ihnen, wo ein Insekt fliegt. Eine Zwergfledermaus fängt in einer Nacht Hunderte Mücken. " +
        "3. Absatz: Fledermäuse sind in Gefahr. Sie finden weniger Insekten, weil viel Gift gespritzt wird. Außerdem fehlen Verstecke, weil alte Bäume gefällt werden. Im Winter halten Fledermäuse Winterschlaf. Wenn man sie dabei stört, können sie verhungern. Vor einen alten Stollen am Buchenhang hat ein Verein deshalb ein Gitter gebaut. Seitdem werden es dort jedes Jahr mehr Fledermäuse: 2019 waren es 52, 2026 schon 105." }),
  a("Schreibe den Schluss: Fasse das Wichtigste in einem Satz zusammen. Sage dann deine eigene Meinung zum Thema und begründe sie mit einer Information aus dem Sachtext oder der Grafik. Schreibe zum Schluss einen Tipp oder eine Frage an die Kinder der 5. Klasse.",
    [kr("kurze Zusammenfassung", 1, "Ein Satz, der das Wichtigste des Textes kurz zusammenfasst, z. B. „Fledermäuse sind nützliche Insektenjäger, aber bei uns in Gefahr.“"),
      kr("eigene Meinung", 1, "Die eigene Meinung ist klar erkennbar („Ich finde …“, „Meiner Meinung nach …“). Jede Meinung zählt, auch eine kritische, wenn sie zum Thema passt."),
      kr("Begründung", 2, "2 Punkte: Die Meinung wird mit einer passenden Information aus dem Sachtext oder der Grafik begründet, z. B. eine Zwergfledermaus fängt in einer Nacht Hunderte Mücken · ein Weibchen bekommt nur ein Junges im Jahr · am Buchenhang hat das Gitter gezeigt, dass Schutz hilft. 1 Punkt: eine allgemeine Begründung ohne Information aus dem Material (z. B. „weil sie süß sind“). 0 Punkte: keine Begründung."),
      kr("Tipp oder Frage an die Leser", 1, "Ein passender Tipp oder eine Frage für Kinder der 5. Klasse, z. B. einen Fledermauskasten bauen, in der Dämmerung nach Fledermäusen Ausschau halten, Höhlen im Winter nicht betreten, eine hilflose Fledermaus nicht anfassen – oder „Habt ihr schon einmal eine Fledermaus gesehen?“")],
    "Zusammenfassung: Du siehst: Fledermäuse sind nützliche Jäger der Nacht, aber bei uns sind sie in Gefahr. · Meinung: Ich finde, dass wir Fledermäuse schützen müssen, weil eine einzige Zwergfledermaus in einer Nacht Hunderte Mücken fängt. · Tipp: Vielleicht könnt ihr mit euren Eltern einen Fledermauskasten aufhängen.",
    ["fledermaus|fledermäuse|gefahr|nützlich", "ich finde|meiner meinung|ich meine|mir ist wichtig|ich denke", "weil|denn|deshalb", "kasten|vielleicht|habt ihr|könnt ihr|beobacht|anfassen|nicht betreten"],
    { text: "t1", teile: [
      { label: "Zusammenfassung", hilfe: "„Du siehst: Fledermäuse …“" },
      { label: "Meine Meinung mit Begründung", hilfe: "„Ich finde …, weil …“ · „Meiner Meinung nach …, denn …“" },
      { label: "Tipp oder Frage an die Leser", hilfe: "„Vielleicht könnt ihr …“ · „Habt ihr schon einmal …?“" }] })
];

// R7 und M7: dieselben Aufgaben – der Notenschlüssel folgt dem Zug des Kindes
const ALLE = {
  kurz: "Informierender Text",
  scope: "Informationen entnehmen · Mindmap · informierender Text für die 5. Klasse mit eigener Meinung",
  minutes: 45,
  hinweis: "Deine Schreibaufgabe: Die 5. Klassen deiner Schule machen ein Projekt über Tiere in unserer Nähe. Du schreibst für sie einen informierenden Text über Fledermäuse. Lies zuerst den Sachtext und die Grafik genau (Knopf „📖 Text lesen“). Dann gehst du Schritt für Schritt vor: Informationen entnehmen (Teil A), eine Mindmap erstellen (Teil B), deinen Text schreiben – Überschrift, Einleitung, Hauptteil und Schluss mit deiner Meinung (Teil C). Einleitung, Hauptteil und Schluss zusammen sollen etwa so lang sein wie eine dreiviertel Seite von Hand: ungefähr 150 bis 200 Wörter. Arbeite allein. Nach der Abgabe kannst du nichts mehr ändern.",
  texte: [SACHTEXT, ZAEHLUNG]
};

module.exports = {
  "d7-p10-r-a": probe(10, "R", "A", { ...ALLE, title: "Probe 10 (R7): Einen informierenden Text schreiben", items: AUFGABEN }),
  "d7-p10-m-a": probe(10, "M", "A", { ...ALLE, title: "Probe 10 (M7): Einen informierenden Text schreiben", items: AUFGABEN }),
  // M7 mit R-Schlüssel (Fassung C): alles gleich, nur die Note nach dem R-Schlüssel (50 % = Note 3)
  "d7-p10-m-c": probe(10, "M", "C", { ...ALLE, title: "Probe 10 (M7): Einen informierenden Text schreiben (R-Schlüssel)", notenzug: "R", items: AUFGABEN })
};
