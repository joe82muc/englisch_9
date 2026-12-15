"use strict";

/**
 * Informatik 7 (7R und 7M): Proben zu den fünf Modulen, je eine Fassung für R-Klassen (zug "R") und M-Klassen
 * (zug "M"). Lösungen und Erwartungshorizont bleiben ausschließlich im Backend (nie in das Website-Repo kopieren).
 *
 *   thema: Modul der Übersicht (7M/Informatik/themen.js), unter dem die Probe steht:
 *          sicher · filius · gimp · inkscape · scratch
 *   choice: 1 Punkt · match: 1 Punkt je Paar (jedes Ziel kommt genau einmal vor) ·
 *   order: 1 Punkt je Schritt an der richtigen Stelle · text: 1 Punkt je Kriterium
 *   expected = Musterlösung, criteria = Erwartungshorizont (je Kriterium 1 Punkt), keywords = Stichwortgruppen
 *   für die vorläufige Bewertung ohne KI. Bilder liegen in 7M/Informatik/assets/proben (eigene Zeichnungen,
 *   ohne Kommentare im Quelltext – die Dateien sind öffentlich).
 *
 * Jede Probe dauert etwa 15 bis 20 Minuten. R: Ankreuzen, Zuordnen, Reihenfolge, wenig Text.
 * M: derselbe Stoff, dazu Fehler finden und kurz begründen.
 * Aufgaben einer Probe, für die es schon Abgaben gibt, nicht mehr verändern (die Antwortreihenfolge hängt am Text).
 */

const c = (prompt, options, answer, extra) => ({ type: "choice", prompt, options, answer, points: 1, ...(extra || {}) });
const m = (prompt, pairs, extra) => ({ type: "match", prompt, pairs, points: pairs.length, ...(extra || {}) });
const o = (prompt, steps, extra) => ({ type: "order", prompt, steps, points: steps.length, ...(extra || {}) });
const t = (prompt, expected, criteria, keywords, extra) => ({ type: "text", prompt, expected, criteria, keywords, points: criteria.length, ...(extra || {}) });
// Richtig/falsch (1 Punkt je Aussage) und mehrere richtige Antworten (answers = Indizes, 1 Punkt je richtigem Kreuz,
// 1 Punkt Abzug je falschem Kreuz, nie unter 0) – ausgewertet wie in NT 8 (nt7.js)
const rf = (prompt, statements, extra) => ({ type: "tf", prompt, statements, points: statements.length, ...(extra || {}) });
const mk = (prompt, options, answers, extra) => ({ type: "multi", prompt, options, answers, points: answers.length, ...(extra || {}) });

/* Probe 1b (18.10.2026): nach den Hefteinträgen der Einheiten 1 bis 3 (7M/Informatik/arbeitsblaetter/I1–I3).
   Wunsch der Lehrkraft: nur zum Anklicken, keine offenen Fragen – dazu eine E-Mail wie in der Einheit „Kommunikation
   im Alltag“ (An, Cc, Bcc, Betreff, Text, Anhang). Empfänger und Anhang prüft der Schlüssel, Betreff und Text die KI
   (Aufgabenart "email" in nt7.js). Dieselben Aufgaben für 7R und 7M, Notenschlüssel R für beide (notenzug: "R").
   modul/modulTitel: Einheit, in der der Stoff steht (steht bei der Aufgabe und in der Rückgabe). */
const E1 = { modul: "alltag", modulTitel: "Kommunikation im Alltag" };
const E2 = { modul: "sicher-gefaehrlich", modulTitel: "Sicher oder gefährlich?" };
const E3 = { modul: "rechte", modulTitel: "Rechte im Internet" };
const HEFT_ITEMS = [
  m("Welcher Weg passt? Ordne jeder Situation den passenden Weg zu.",
    [["Du fragst deinen Freund kurz, ob er heute Zeit hat.", "Messenger"], ["Du beschwerst dich bei einem Online-Shop: Deine Lieferung ist kaputt.", "E-Mail"],
      ["Du willst mit deiner Tante in Spanien sprechen und sie dabei sehen.", "Videokonferenz"], ["Ihr schreibt zu dritt zur selben Zeit an einem Plakattext.", "Gemeinsames Dokument"]], E1),
  c("Wofür ist das Feld Bcc in einer E-Mail da?",
    ["Wer dort steht, bekommt die E-Mail auch – die anderen sehen die Adresse nicht.", "Wer dort steht, bekommt die E-Mail auch – alle anderen sehen die Adresse.", "Dort steht kurz und knapp, worum es in der ganzen E-Mail geht.", "Dort hängt man eine Datei wie ein Foto oder ein Referat an."], 0, E1),
  o("Mia schickt Tom eine Nachricht. Toms Handy ist gerade ausgeschaltet. Bringe den Weg der Nachricht in die richtige Reihenfolge.",
    ["Mia tippt auf „Senden“.", "Die Nachricht geht über das Internet zum Server des Dienstes.", "Der Server hebt die Nachricht auf.", "Tom schaltet sein Handy ein und bekommt die Nachricht."], E1),
  rf("Richtig oder falsch? Entscheide bei jeder Aussage.",
    [["Mit digitalen Nachrichten erreicht man schnell Menschen, die weit weg wohnen.", true], ["Geschriebene Nachrichten versteht man nie falsch.", false],
      ["Ständig neue Nachrichten können beim Lernen ablenken.", true]], E1),
  m("Ordne jedem Begriff die passende Erklärung zu.",
    [["Spam", "unerwünschte Nachricht an sehr viele Menschen, meist Werbung"], ["Phishing", "gefälschte Nachricht, mit der Betrüger nach Passwörtern fischen"],
      ["Datenspur", "alles, was Apps und Seiten über dich sammeln"], ["Berechtigung", "das, was du einer App erlaubst, z. B. die Kamera"]], E2),
  mk("Lies die Nachricht. Kreuze alle vier Warnzeichen für Phishing an. Für ein falsches Kreuz gibt es einen Punkt Abzug.\n" +
    "„Sehr geehrter Kunde, Ihr Konto bei der Stadtbank wird heute gesperrt! Bestätigen Sie sofort Ihre PIN: stadtbank.example.pin-pruefen.example – Ihre Stadtbank“",
    ["unpersönliche Anrede („Sehr geehrter Kunde“)", "Zeitdruck und Drohung („heute gesperrt“, „sofort“)", "Sie will deine PIN.", "Der Link führt zu einer fremden Seite.",
      "Der Name „Stadtbank“ steht am Ende.", "Die Nachricht ist kurz."], [0, 1, 2, 3], E2),
  c("Was tust du mit so einer Nachricht?",
    ["Nicht antippen, nichts eingeben, löschen oder melden.", "Schnell die PIN eingeben, damit das Konto nicht gesperrt wird.", "Nur kurz auf den Link tippen und schauen.", "Die Nachricht an alle Freunde weiterschicken."], 0, E2),
  c("Die echte Seite des Sportvereins heißt tsv-musterstadt.example. Welche Adresse gehört wirklich zum Verein?",
    ["https://www.tsv-musterstadt.example/training", "https://tsv-musterstadt.example.gratis-trikot.example", "https://www.tsv-musterstatd.example/training", "http://tsv-musterstadt-gewinn.example/preis"], 0, E2),
  rf("Eine App fragt nach einer Berechtigung. Richtig oder falsch?",
    [["Eine Navi-App braucht deinen Standort.", true], ["Eine Taschenlampen-App braucht deine Kontakte.", false], ["Ein Rechenspiel braucht das Mikrofon.", false]], E2),
  c("Welches Passwort ist am sichersten?",
    ["Wk7!sTb#29qM", "lena2013", "123456789", "passwort!"], 0, E2),
  c("Wie gehst du richtig mit Passwörtern um?",
    ["Für jeden Dienst ein eigenes Passwort – und ich verrate es niemandem.", "Ein einziges Passwort für alle Konten – dann vergesse ich es nicht.", "Ich verrate es nur meiner besten Freundin, der vertraue ich ja.", "Ich schreibe es in den Klassenchat, falls ich es mal vergesse."], 0, E2),
  rf("Darfst du das posten? Richtig oder falsch?",
    [["Ich darf ein Selfie posten, auf dem nur ich zu sehen bin.", true], ["Ich darf ein Gruppenfoto posten, obwohl zwei Kinder darauf „Nein“ gesagt haben.", false],
      ["Ich darf ein Foto vom Schulgarten ohne Menschen posten, das ich selbst gemacht habe.", true], ["Ich darf ein heimliches Video aus der Umkleide in die Klassengruppe schicken.", false]], E3),
  c("Elif ist 12. Ihre Freundin will ein Foto posten, auf dem Elif gut zu erkennen ist. Wer muss meistens zustimmen?",
    ["Elif und ihre Eltern", "Nur die Freundin, die das Foto gemacht hat", "Niemand – Elif ist ja noch ein Kind", "Nur die Klassenlehrerin"], 0, E3),
  m("Ordne jedem Begriff die passende Erklärung zu.",
    [["Urheber", "wer ein Foto, Lied oder einen Text selbst erschaffen hat"], ["freie Lizenz", "Erlaubnis für alle unter Bedingungen, z. B. den Namen nennen"],
      ["Abmahnung", "Brief: Man soll aufhören und muss oft Geld bezahlen"]], E3),
  c("Welches fremde Bild darfst du ohne zu fragen auf deine Internetseite stellen?",
    ["ein Foto mit freier CC-Lizenz – du hältst die Bedingungen ein", "ein Foto aus der Bildersuche – du nennst die Seite dazu", "das Profilbild einer Sängerin – du schreibst ihren Namen dazu", "ein Bild aus dem Netz – du schreibst „Quelle: Internet“"], 0, E3),
  m("Du zeigst im Referat das Foto „Fuchs im Schnee“ von Tom Weber. Du hast es am 15.10.2026 auf tierbilder.example/fuchs gefunden. Ordne die Angaben der Quelle zu.",
    [["Wer hat es gemacht?", "Tom Weber"], ["Wie heißt es?", "„Fuchs im Schnee“"], ["Wo habe ich es gefunden?", "tierbilder.example/fuchs"], ["Wann habe ich es abgerufen?", "am 15.10.2026"]], E3),
  o("Jemand beleidigt dich immer wieder im Klassenchat. Bringe die Schritte in die richtige Reihenfolge.",
    ["Nicht antworten und nicht zurückbeleidigen.", "Bildschirmfotos als Beweis machen.", "Die Bildschirmfotos einer Vertrauensperson zeigen.", "Zusammen mit der Vertrauensperson blockieren und beim Dienst melden."], E3),
  c("Welcher Kommentar ist fair?",
    ["„Tolles Foto! Die Farben gefallen mir.“", "„Du bist so peinlich 😂“", "„Keiner will dich in der Gruppe.“", "„Schickt das Video an alle, das ist lustig!“"], 0, E3),
  {
    type: "email", ...E1, points: 8,
    prompt: "Schreibe eine E-Mail. Du hast ein Referat über Bienen gemacht. Schicke es deiner Lehrerin Frau Nowak. Ben hat dir geholfen. Er soll die E-Mail auch bekommen – das dürfen alle sehen. Dein Vater möchte eine Kopie. Seine Adresse soll aber niemand sehen. Schreibe einen kurzen Betreff, eine Anrede, zwei kurze, höfliche Sätze und einen Gruß mit deinem Namen. Hänge das Referat an (Büroklammer).",
    // Kontakte in gemischter Reihenfolge und ohne An/Cc/Bcc – das entscheidet das Kind
    kontakte: [{ name: "Papa", adresse: "papa@post.example" }, { name: "Frau Nowak (deine Lehrerin)", adresse: "nowak@schule.example" }, { name: "Ben (hat dir geholfen)", adresse: "ben@post.example" }],
    soll: { an: "nowak@schule.example", cc: "ben@post.example", bcc: "papa@post.example", anhang: "referat-bienen.pdf" },
    dateien: ["urlaub-strand.jpg", "referat-bienen.pdf", "hausaufgabe-mathe.pdf", "lieblingslied.mp3"],
    expected: "An: nowak@schule.example · Cc: ben@post.example · Bcc: papa@post.example · Anhang: referat-bienen.pdf\nBetreff: Mein Referat über Bienen\nSehr geehrte Frau Nowak, im Anhang schicke ich Ihnen mein Referat über Bienen. Ben hat mir dabei geholfen. Mit freundlichen Grüßen, Lea",
    // Nur Betreff und Text – das bewertet die KI (je Kriterium 1 Punkt); An, Cc, Bcc und Anhang zählt der Schlüssel (je 1 Punkt)
    textBeispiel: "Betreff: Mein Referat über Bienen\nSehr geehrte Frau Nowak, im Anhang schicke ich Ihnen mein Referat über Bienen. Ben hat mir dabei geholfen. Mit freundlichen Grüßen, Lea",
    criteria: ["Betreff: kurz und passend – er sagt, worum es geht (z. B. „Referat über Bienen“, „Mein Referat“)",
      "Anrede am Anfang des Textes (z. B. „Sehr geehrte Frau Nowak,“ oder „Liebe Frau Nowak,“; „Hallo Frau Nowak“ gilt auch – nur „Hey“ oder keine Anrede nicht)",
      "mindestens ein ganzer Satz, der sagt, was geschickt wird (das Referat) – ob „du“ oder „Sie“, ist egal",
      "Gruß am Ende, ausgeschrieben (z. B. „Mit freundlichen Grüßen“ oder „Viele Grüße“ – nur „LG“ reicht nicht), und ein Name"],
    keywords: ["referat|biene", "sehr geehrte|liebe frau|hallo frau|guten tag", "anhang|anbei|schicke|sende|geschickt", "grüße|grüßen|gruß|gruesse|grusse"]
  }
];

/* Probe 4b (15.12.2026): nur die Einheit V1 „Raster oder Vektor?“ (raster-vektor). Wunsch der Lehrkraft: mit Animationen,
   nur Ankreuzen und Zuordnen (keine offenen Fragen). Dieselben Aufgaben für 7R und 7M; die Note nach dem Schlüssel des
   Zuges (inf7-p4b-r: R-Schlüssel, 50 % = Note 3 · inf7-p4b-m: M-Schlüssel, 50 % = Note 4) – darum kein notenzug.
   Beispiele, Namen und Maße kommen in der Einheit nicht vor. Bilder: p4b-*.svg in 7M/Informatik/assets/proben
   (eigene Zeichnungen, .codex-build/informatik7-werkzeug/proben4b-bilder.js); die mit „-ani“ bewegen sich. */
const ZOOM = { image: "assets/proben/p4b-zoom-ani.svg", imageAlt: "Animation: Zwei Bilder zeigen dasselbe rote Herz. Beide werden gleichzeitig 8-fach vergrößert, bis man nur noch den oberen linken Rand sieht, und dann wieder verkleinert. Bild 1: Der Rand bleibt eine glatte, scharfe Linie. Bild 2: Der Rand besteht aus Treppenstufen aus Quadraten." };
const V1_ITEMS = [
  c("Sieh dir die Animation an: Beide Bilder zeigen dasselbe Herz und werden gleich stark vergrößert. Welche Aussage stimmt?",
    ["Bild 2 ist eine Rastergrafik, Bild 1 eine Vektorgrafik.", "Bild 1 ist eine Rastergrafik, Bild 2 eine Vektorgrafik.", "Bild 1 und Bild 2 sind beide Rastergrafiken.", "Bild 1 und Bild 2 sind beide Vektorgrafiken."], 0, ZOOM),
  c("Sieh dir die Animation noch einmal an. Warum wird der Rand in Bild 2 beim Vergrößern treppig?",
    ["Jedes Pixel wird einfach zu einem großen Quadrat.", "Der Computer zeichnet die Formen jedes Mal neu.", "Beim Vergrößern kommen neue Pixel in die Datei.", "Die Kontur des Herzens wird immer breiter."], 0, ZOOM),
  m("Ordne jedem Fachbegriff die passende Erklärung zu.",
    [["Pixel", "kleinstes farbiges Quadrat in einem Bild"], ["Vektorgrafik", "Bild aus Formen wie Kreisen und Linien"], ["Rastergrafik", "Bild aus einem Gitter von Bildpunkten"], ["Objekt", "ein einzelnes Teil einer Vektorgrafik"]]),
  rf("Richtig oder falsch? Entscheide bei jeder Aussage.",
    [["Eine Rastergrafik ist ein Gitter aus Pixeln – jedes Pixel hat genau eine Farbe.", true], ["In der Datei einer Vektorgrafik steht die Farbe jedes einzelnen Pixels.", false],
      ["Eine Vektorgrafik bleibt in jeder Größe scharf.", true], ["Ein Bild aus dem Scanner ist eine Vektorgrafik.", false]]),
  c("In der Animation wird ein Bild Pixel für Pixel in einer Datei gespeichert. Das Bild ist 8 Pixel breit und 5 Pixel hoch. Wie viele Zahlen stehen am Ende in der Datei?",
    ["40", "13", "8", "5"], 0,
    { image: "assets/proben/p4b-datei-ani.svg", imageAlt: "Animation: Links ein Bild aus 8 mal 5 Pixeln in Hellblau, Orange und Schwarz. Ein roter Rahmen springt von Pixel zu Pixel durch die Zeilen 1 und 2. Rechts in der Datei erscheint dabei für jedes Pixel eine Zahl: Zeile 1: 0 0 1 1 1 0 0 0, Zeile 2: 0 1 1 2 1 1 0 1. Für die Zeilen 3 bis 5 stehen nur Pünktchen. Legende: 0 = hellblau, 1 = orange, 2 = schwarz." }),
  c("In einer Datei steht diese kleine Rastergrafik (0 = weiß, 1 = blau, 2 = rot). Welches Bild gehört zu der Datei?\nZeile 1: 0 1 1 0\nZeile 2: 1 2 2 1\nZeile 3: 0 1 1 0",
    ["Bild C", "Bild A", "Bild B", "Bild D"], 0,
    { image: "assets/proben/p4b-welches.svg", imageAlt: "Vier kleine Bilder aus je 4 mal 3 Pixeln. Bild A: oben und unten zwei blaue Pixel in der Mitte, in der Mitte eine Zeile aus vier blauen Pixeln. Bild B: oben und unten blau außen und weiß innen, in der Mitte rot außen und blau innen. Bild C: oben und unten zwei blaue Pixel in der Mitte, in der Mitte blau außen und rot innen. Bild D: oben und unten zwei blaue Pixel in der Mitte, in der Mitte rot außen und blau innen." }),
  c("In der Animation wird eine Vektorgrafik am Bildschirm vergrößert: Zoom von 100 % auf 400 %. Vorher stand in der Datei: „Kreis1: Radius = 10 mm“. Was steht nach dem Zoomen in der Datei?",
    ["Radius = 10 mm", "Radius = 40 mm", "Radius = 2,5 mm", "Radius = 100 mm"], 0,
    { image: "assets/proben/p4b-lupe-ani.svg", imageAlt: "Animation: Ein Fenster eines Zeichenprogramms mit der Datei Zeichnung.svg. Oben rechts steht zuerst „Zoom: 100 %“, dann „Zoom: 400 %“. Ein kleiner blauer Kreis wird dabei am Bildschirm viermal so groß und bleibt glatt, dann wieder klein." }),
  m("Sieh dir die Animation an: Bei Rechteck1 ändert sich in jedem Schritt genau ein Attributwert. Welches Attribut ändert sich in welchem Schritt?",
    [["Schritt 1", "Füllfarbe"], ["Schritt 2", "Breite"], ["Schritt 3", "Drehwinkel"], ["Schritt 4", "Konturbreite"]],
    { image: "assets/proben/p4b-attribute-ani.svg", imageAlt: "Animation auf Kästchenpapier (1 Kästchen = 10 mm): Rechteck1 ist am Anfang blau, 4 Kästchen breit, 2 Kästchen hoch, mit dünnem schwarzem Rand. Schritt 1: Das Rechteck wird innen orange. Schritt 2: Es wird 6 Kästchen breit. Schritt 3: Es wird schräg gestellt. Schritt 4: Sein schwarzer Rand wird viel dicker." }),
  c("Nele ändert in ihrer Vektorgrafik die Füllfarbe von Kreis2 von rot auf grün. Was stimmt?",
    ["Kreis2 bleibt dasselbe Objekt, nur ein Attributwert ändert sich.", "Kreis2 wird gelöscht, und dafür entsteht ein neues Objekt.", "Das Attribut von Kreis2 heißt ab jetzt nicht mehr Füllfarbe.", "Jedes Pixel von Kreis2 bekommt in der Datei eine neue Zahl."], 0),
  m("Ein Satz aus der Beschreibung einer Vektorgrafik: „Dreieck3 hat die Konturfarbe blau.“ Was ist was? Ordne zu.",
    [["Dreieck3", "Objekt"], ["Konturfarbe", "Attribut"], ["blau", "Attributwert"]]),
  m("Im Bild siehst du Rechteck5 auf Kästchenpapier (1 Kästchen = 10 mm). Stell seine Objektkarte richtig ein: Ordne jedem Attribut den passenden Attributwert zu.",
    [["Höhe", "40 mm"], ["Füllfarbe", "lila"], ["Breite", "30 mm"], ["Konturfarbe", "gelb"]],
    { image: "assets/proben/p4b-rechteck.svg", imageAlt: "Kästchenpapier, 1 Kästchen = 10 mm. Darauf Rechteck5: innen lila, mit gelbem Rand, 3 Kästchen breit und 4 Kästchen hoch." }),
  mk("Welche Angaben passen zu Kreis4 im Bild (1 Kästchen = 10 mm)? Kreuze die beiden passenden an. Für ein falsches Kreuz gibt es einen Punkt Abzug.",
    ["Radius = 15 mm", "Radius = 30 mm", "Breite (ohne Kontur) = 30 mm", "Konturfarbe = grün", "Füllfarbe = blau"], [0, 2],
    { image: "assets/proben/p4b-kreis.svg", imageAlt: "Kästchenpapier, 1 Kästchen = 10 mm. Darauf Kreis4: innen orange, mit blauem Rand. Er ist 3 Kästchen breit und 3 Kästchen hoch." }),
  mk("Welche Bilder speichert man am besten als Vektorgrafik? Kreuze alle drei an. Für ein falsches Kreuz gibt es einen Punkt Abzug.",
    ["Wappen der Schule – klein auf dem Ausweis, riesig auf der Fahne", "Piktogramm „Erste Hilfe“ für Aufkleber und Türschild", "Plan des Schulgeländes, in den man weit hineinzoomt",
      "Handyfoto vom Sportfest mit vielen bunten Trikots", "eingescannte Seite aus einem alten Schulbuch", "Bildschirmfoto von einem Videoanruf mit Oma"], [0, 1, 2]),
  m("Ordne jeder Datei die passende Beschreibung zu.",
    [["fahrradtour.jpg", "Rastergrafik – vor allem für Fotos"], ["wegweiser.svg", "Vektorgrafik – Formen statt Pixel"], ["tanzender-hund.gif", "Rastergrafik – auch kurze bewegte Bilder"], ["chat-ausschnitt.png", "Rastergrafik – auch mit durchsichtigem Hintergrund"]]),
  c("Tim benennt seine Datei urlaub.jpg in urlaub.svg um. Was stimmt jetzt?",
    ["Es bleibt eine Rastergrafik aus Pixeln.", "Es ist jetzt eine Vektorgrafik aus Formen.", "Das Bild wird jetzt doppelt so groß.", "Die Pixel werden jetzt zu Kreisen."], 0),
  c("Warum speichert man ein Handyfoto als Rastergrafik und nicht als Vektorgrafik?",
    ["Es hat sehr viele Farben und feine Übergänge.", "Rastergrafiken bleiben beim Vergrößern scharf.", "Vektorgrafiken können keine Farben speichern.", "Fotos bestehen nur aus Kreisen und Linien."], 0)
];

const PROBEN = {
  /* ================= Probe 1: Internet und Sicherheit (Modul 1) ================= */
  "inf7-p1-r": {
    id: "inf7-p1-r", zug: "R", thema: "sicher", minutes: 20,
    title: "Probe 1 (7R): Internet und Sicherheit",
    scope: "Wege der Kommunikation, E-Mail, Weg einer Nachricht, Spam und Phishing, Passwörter, Rechte im Netz",
    items: [
      c("Dein Fahrradlicht geht nicht mehr. Du möchtest viele Menschen fragen, die sich damit auskennen. Alle sollen die Antworten mitlesen können. Welcher Weg passt am besten?",
        ["Eine Frage in einem Forum", "Eine E-Mail an einen Freund", "Eine Videokonferenz mit der Klasse", "Ein gemeinsames Dokument"], 0),
      m("Ordne jedem Feld einer E-Mail zu, wofür es da ist.",
        [["Betreff", "Thema der E-Mail in wenigen Wörtern"], ["An", "Empfänger der Nachricht"], ["Bcc", "Kopie, die für die anderen unsichtbar bleibt"], ["Cc", "Kopie, die für alle sichtbar ist"]]),
      o("Elif schickt Jonas eine Nachricht. Das Handy von Jonas ist ausgeschaltet. Bringe den Weg der Nachricht in die richtige Reihenfolge.",
        ["Elif tippt auf „Senden“.", "Über das Internet kommt die Nachricht zum Server des Dienstes.", "Der Server hebt die Nachricht auf.", "Das Handy von Jonas geht online und bekommt die Nachricht."]),
      c("Du bekommst diese Nachricht: „Ihr Konto bei der Stadtbank wird heute gesperrt. Melden Sie sich sofort hier an: stadtbank.example.kunden-hilfe.example“. Was ist das?",
        ["Ein Betrugsversuch – jemand will an dein Passwort kommen.", "Eine echte Nachricht der Bank – du solltest dich schnell anmelden.", "Eine Warnung vor Betrügern – die Bank will dich schützen.", "Ein Versehen – die Nachricht war für jemand anderen bestimmt."], 0),
      c("Welche Adresse gehört wirklich zum Spieleladen „Spielekiste“?",
        ["www.spielekiste.example/angebote", "spielekiste.example.gratis-punkte.example/angebote", "www.spilekiste.example/angebote", "www.spielekiste-gewinn.example/angebote"], 0),
      m("Ordne jedem Begriff die passende Erklärung zu.",
        [["Spam", "Massen-Nachrichten, meist Werbung"], ["Phishing", "gefälschte Nachricht, die Passwörter stiehlt"], ["Kettenbrief", "Nachricht, die du weiterschicken sollst"], ["Falschmeldung", "erfundene Meldung, die aufregen soll"]]),
      c("Was macht ein Passwort sicher?",
        ["Es ist lang und mischt Buchstaben, Zahlen und Sonderzeichen.", "Es ist kurz und einfach, damit man es sich gut merken kann.", "Es besteht aus dem eigenen Vornamen und dem Geburtsjahr.", "Es ist genau dasselbe Passwort wie bei den besten Freunden."], 0),
      c("Eine Wecker-App möchte auf deine Fotos und deinen Standort zugreifen. Was machst du?",
        ["Ich lehne beides ab – ein Wecker braucht das nicht.", "Ich lehne ab – einer App darf man nie etwas erlauben.", "Ich erlaube beides – sonst klingelt der Wecker nicht.", "Ich erlaube beides – Apps fragen nur, was sie brauchen."], 0),
      m("Ordne zu: Was bedeutet das?",
        [["Recht am eigenen Bild", "Wer zu erkennen ist, entscheidet über das Foto."], ["Urheberrecht", "Wer etwas erschafft, bestimmt, wer es nutzen darf."], ["Quelle", "Sie nennt, woher ein Bild oder Text stammt."]]),
      c("Auf dem Wandertag hast du ein lustiges Foto von Samira gemacht. Sie möchte nicht, dass es in den Klassenchat kommt. Was ist richtig?",
        ["Ich schicke es nicht – Samira entscheidet über ihr Bild.", "Ich schicke es nicht – Fotos vom Wandertag sind immer verboten.", "Ich darf es schicken, weil ich das Foto selbst gemacht habe.", "Ich darf es schicken – der Klassenchat ist ja nicht öffentlich."], 0),
      c("In der Klassengruppe wird ein Mitschüler seit Tagen beleidigt. Was hilft ihm am meisten?",
        ["Ich halte zu ihm und hole eine Lehrkraft dazu.", "Ich lache mit, damit ich nicht selbst gemobbt werde.", "Ich leite die Nachrichten an andere Klassen weiter.", "Ich tue nichts – das hört von allein wieder auf."], 0),
      c("Welches Bild darfst du ohne zu fragen auf deine eigene Internetseite stellen?",
        ["ein Landschaftsfoto, das du selbst gemacht hast", "ein Foto aus der Bildersuche, bei dem nichts dabeisteht", "eine Seite aus einem Buch, die du abfotografiert hast", "das Profilbild einer bekannten Sängerin"], 0),
      t("Du bekommst diese SMS: „Mobinet: Deine Rechnung ist offen. Zahle bis heute 20 Uhr unter mobinet.example.rechnung-zahlen.example, sonst wird dein Handy gesperrt.“ Nenne zwei Warnzeichen und schreibe, was du mit der SMS machst. Stichworte genügen.",
        "Warnzeichen: Die SMS macht Zeitdruck („bis heute 20 Uhr“) und droht damit, das Handy zu sperren. Die Adresse gehört nicht zu Mobinet, denn direkt vor der Endung steht „rechnung-zahlen“. Ich tippe den Link nicht an, gebe nichts ein, lösche die SMS und sage es einem Erwachsenen.",
        ["ein richtiges Warnzeichen (z. B. Zeitdruck, Drohung, Geld zahlen über einen Link, fremde Adresse)", "ein zweites richtiges Warnzeichen", "richtige Reaktion (z. B. Link nicht antippen, nichts eingeben, löschen, einem Erwachsenen sagen)"],
        ["zeitdruck|20 uhr|heute|schnell|eilig|droh|sperr", "adresse|endung|rechnung-zahlen|geld|zahlen|unbekannt", "nicht an|nichts ein|lösch|ignorier|erwachsen|eltern|melde"])
    ]
  },
  "inf7-p1-m": {
    id: "inf7-p1-m", zug: "M", thema: "sicher", minutes: 20,
    title: "Probe 1 (7M): Internet und Sicherheit",
    scope: "E-Mail, Weg einer Nachricht, Spam und Phishing, Passwörter, Rechte im Netz, bearbeitete Bilder",
    items: [
      c("Du lädst per E-Mail 25 Familien zum Klassenfest ein. Niemand soll die Adressen der anderen sehen. In welches Feld schreibst du die Adressen?",
        ["Bcc", "Cc", "An", "Betreff"], 0),
      c("Ben stellt ein fremdes Foto auf seine Internetseite und schreibt darunter: „Quelle: Internet“. Was stimmt?",
        ["Das reicht nicht – er braucht eine Erlaubnis oder eine freie Lizenz.", "Das reicht – mit einer Quelle darf man jedes Bild veröffentlichen.", "Das reicht, wenn er das Foto vorher etwas verkleinert oder dreht.", "Das ist gar nicht nötig – Bilder im Internet gehören allen."], 0),
      o("Sofia schickt Herrn Kaya am Abend eine E-Mail. Sein Computer ist ausgeschaltet. Bringe den Weg der E-Mail in die richtige Reihenfolge.",
        ["Sofia klickt auf „Senden“.", "Sofias Computer schickt die E-Mail über das Internet los.", "Der Server des E-Mail-Dienstes nimmt die E-Mail an und speichert sie.", "Am nächsten Morgen schaltet Herr Kaya seinen Computer ein und öffnet den Posteingang.", "Der Server schickt die E-Mail an seinen Computer – jetzt kann er sie lesen."]),
      c("Welche Adresse führt wirklich zur Seite der Stadtbank?",
        ["https://www.stadtbank.example/anmelden", "https://stadtbank.example.sicherheit-pruefen.example/anmelden", "https://www.stadtbamk.example/anmelden", "https://anmelden-stadtbank.example.kundendienst.example"], 0),
      m("Um welche Art von Nachricht handelt es sich?",
        [["„Nur heute: 90 % Rabatt auf alle Uhren!“ – an Tausende verschickt", "Spam"], ["„Ihr Konto wird gesperrt. Bestätigen Sie hier Ihr Passwort.“", "Phishing"], ["„Schicke das an 15 Leute, sonst hast du 7 Jahre Pech.“", "Kettenbrief"], ["„UNGLAUBLICH!!! Ab Montag sind Handys für alle unter 16 verboten!“ – ohne Quelle", "Falschmeldung"]]),
      c("Eine Taschenrechner-App verlangt Zugriff auf deine Kontakte, das Mikrofon und deinen Standort. Was ist die beste Entscheidung?",
        ["Ablehnen – ein Taschenrechner braucht nichts davon.", "Ablehnen – einer App darf man grundsätzlich nichts erlauben.", "Alles erlauben – sonst rechnet die App vielleicht falsch.", "Nur den Standort erlauben – der ist immer harmlos."], 0),
      c("Welche Aussage über Passwörter stimmt?",
        ["Für jedes Konto nimmt man ein eigenes, langes Passwort.", "Ein kurzes Passwort reicht, wenn ein Sonderzeichen vorkommt.", "Am sichersten ist der eigene Vorname mit dem Geburtsjahr.", "Ein gutes Passwort darf man der besten Freundin verraten."], 0),
      m("Worum geht es in diesem Fall?",
        [["Jemand postet ohne zu fragen ein Foto, auf dem du gut zu erkennen bist.", "Recht am eigenen Bild"], ["Jemand lädt dein selbst gemaltes Bild unter seinem Namen hoch.", "Urheberrecht"], ["Jemand beleidigt dich seit Wochen immer wieder im Klassenchat.", "Cybermobbing"]]),
      t("Du bekommst diese E-Mail: „Hallo Nutzer, dein Abo bei Filmkiste endet heute!!! Gib bis 18 Uhr deine Kartennummer ein: filmkiste.example.abo-verlaengern.example – sonst kannst du ab morgen nichts mehr ansehen.“ Nenne zwei Warnzeichen und begründe, warum du dort nichts eingibst. Stichworte genügen.",
        "Warnzeichen: Die E-Mail macht Zeitdruck („bis 18 Uhr“) und droht damit, dass ich nichts mehr ansehen kann. Die Anrede ist unpersönlich („Hallo Nutzer“), und die Adresse gehört nicht zu Filmkiste, denn direkt vor der Endung steht „abo-verlaengern“. Ich gebe nichts ein, weil Betrüger mit der Kartennummer Geld stehlen können. Ein echter Anbieter fragt so etwas nie per E-Mail.",
        ["ein richtiges Warnzeichen (z. B. Zeitdruck, Drohung, unpersönliche Anrede, gefälschte Adresse, viele Ausrufezeichen)", "ein zweites richtiges Warnzeichen", "Begründung: Mit der Kartennummer können Betrüger Geld stehlen – ein echter Anbieter fragt nie per E-Mail danach"],
        ["zeitdruck|18 uhr|heute|schnell|eilig|sofort|droh", "adresse|endung|anrede|nutzer|ausrufezeichen|abo-verlaengern", "betrüger|betrug|stehlen|klauen|geld|fragt nie|nie per|nie nach|missbrauch|abbuchen"]),
      t("Für dein Referat verwendest du ein Foto aus dem Internet. Erkläre, warum du die Quelle angeben musst, und nenne zwei Angaben, die zu einer Quelle gehören. Stichworte genügen.",
        "Das Foto hat jemand anderes gemacht – diese Person ist der Urheber. Mit der Quelle zeige ich, von wem das Foto stammt und wo ich es gefunden habe. Zur Quelle gehören zum Beispiel der Name des Urhebers und die Internetadresse, dazu der Titel und das Datum, an dem ich das Bild abgerufen habe.",
        ["Begründung: Das Foto ist nicht von mir, es gehört dem Urheber – nur mit Quelle darf ich es im Referat zeigen (man sieht, woher es stammt)", "zwei passende Angaben (z. B. Name des Urhebers, Titel, Internetadresse, Datum des Abrufs)"],
        ["urheber|gehört|nicht von mir|jemand anderes|fremd|stammt", "name|adresse|link|seite|datum|titel"]),
      t("Ein Beitrag zeigt ein Foto mit dem Text: „So voll war es gestern im Freibad!“ Später kommt heraus: Das Foto wurde am Computer bearbeitet, die Menschen wurden mehrfach hineinkopiert. Erkläre, warum bearbeitete Bilder ein Problem sein können, und nenne eine Möglichkeit, ein Bild zu überprüfen. Stichworte genügen.",
        "Viele Menschen glauben einem Bild sofort. So verbreitet sich eine falsche Nachricht schnell, obwohl sie nicht stimmt. Ich prüfe, wer das Bild veröffentlicht hat und ob andere Quellen dasselbe zeigen.",
        ["Problem: Bilder wirken wie ein Beweis – ein falscher Eindruck verbreitet sich", "eine Möglichkeit zu prüfen (z. B. wer hat es veröffentlicht, andere Quellen suchen, mit anderen Bildern vergleichen, genau hinsehen, nachfragen)"],
        ["glauben|beweis|falsch|täusch|stimmt nicht|verbreitet|lüge", "quelle|wer |vergleich|woanders|nachfragen|suchen|prüf|hinsehen|genau|doppelt"])
    ]
  },

  /* ================= Probe 1b: Internet und Sicherheit nach den Hefteinträgen (Einheiten 1–3) ================= */
  // Zwei Kennungen mit demselben Inhalt, damit die Lehrkraft 7R und 7M getrennt freischalten kann (wie Informatik 9)
  "inf7-p1b-r": {
    id: "inf7-p1b-r", zug: "R", thema: "sicher", minutes: 30, notenzug: "R",
    title: "Probe 1b (7R): Internet und Sicherheit – Hefteinträge",
    scope: "Einheiten 1 bis 3 nach den Hefteinträgen: Wege der Kommunikation, E-Mail mit Cc, Bcc und Anhang, Server, Phishing, Adressen, Apps, Passwörter, Recht am eigenen Bild, Urheberrecht, Quelle, Cybermobbing",
    items: HEFT_ITEMS
  },
  "inf7-p1b-m": {
    id: "inf7-p1b-m", zug: "M", thema: "sicher", minutes: 30, notenzug: "R",
    title: "Probe 1b (7M): Internet und Sicherheit – Hefteinträge",
    scope: "Einheiten 1 bis 3 nach den Hefteinträgen: Wege der Kommunikation, E-Mail mit Cc, Bcc und Anhang, Server, Phishing, Adressen, Apps, Passwörter, Recht am eigenen Bild, Urheberrecht, Quelle, Cybermobbing",
    items: HEFT_ITEMS
  },

  /* ================= Probe 2: Netzwerke mit Filius (Modul 2) ================= */
  "inf7-p2-r": {
    id: "inf7-p2-r", zug: "R", thema: "filius", minutes: 20,
    title: "Probe 2 (7R): Netzwerke mit Filius",
    scope: "IP-Adresse, Switch und Sternnetz, Ping, Fehler finden, Server und Webseite, Router und Gateway",
    items: [
      c("Wozu braucht jedes Gerät in einem Netzwerk eine eigene IP-Adresse?",
        ["Damit Daten das richtige Gerät erreichen.", "Damit das Gerät schneller rechnen kann.", "Damit niemand das Gerät benutzen kann.", "Damit das Gerät weniger Strom braucht."], 0),
      m("Ordne jedem Begriff die passende Erklärung zu.",
        [["Router", "verbindet zwei Netze miteinander"], ["Webserver", "Programm, das Webseiten bereithält"], ["Webbrowser", "Programm, das Webseiten anzeigt"], ["Befehlszeile", "hier tippt man zum Beispiel ping ein"]]),
      c("Im Jugendtreff hängen drei Rechner an einem Gerät in der Mitte. Im Bild fehlt sein Name. Welches Gerät ist das?",
        ["ein Switch", "ein Server", "ein Notebook", "ein Kabel"], 0,
        { image: "assets/proben/netz-treff.svg", imageAlt: "Drei Rechner mit den Namen Theke (192.168.5.21), Büro (192.168.5.22) und Spielecke (192.168.5.23). Von jedem führt ein Kabel zu einem Gerät in der Mitte, das mit einem Fragezeichen markiert ist." }),
      c("Im Netz des Jugendtreffs haben die Rechner die Adressen 192.168.5.21, 192.168.5.22 und 192.168.5.23. Ein vierter Rechner kommt dazu. Welche Adresse passt?",
        ["192.168.5.24", "192.168.5.22", "192.168.6.24", "192.5.168.24"], 0),
      o("Du willst in Filius prüfen, ob zwei Rechner sich erreichen. Bringe die Schritte in die richtige Reihenfolge.",
        ["Zwei Rechner auf die weiße Fläche ziehen", "Die beiden Rechner mit einem Kabel verbinden", "In den Aktionsmodus wechseln", "Auf einem der Rechner die Befehlszeile installieren", "Den Befehl ping mit der Adresse des anderen Rechners tippen"]),
      c("Am Ende eines Pings steht: „4 Paket(e) gesendet, 0 Paket(e) empfangen, 100% Paketverlust“. Was bedeutet das?",
        ["Der andere Rechner hat nicht geantwortet.", "Alle vier Pakete sind gut angekommen.", "Der andere Rechner hat vier Programme.", "Das Netzwerk arbeitet besonders schnell."], 0),
      c("Drei Rechner sind in einem Netz. Ihre Adressen: 192.168.4.51, 192.168.4.52 und 192.168.4.52. Was stimmt hier nicht?",
        ["Zwei Rechner haben dieselbe Adresse.", "Die Adressen sind alle viel zu lang.", "Drei Rechner sind für ein Netz zu viel.", "Die Rechner brauchen noch ein Passwort."], 0),
      m("Was macht welcher Knopf in Filius?",
        [["Hammer", "Entwurfsmodus"], ["grüner Pfeil", "Aktionsmodus"], ["rotes Kabel", "Verbindung"], ["Diskette", "Speichern"]]),
      c("Emre ruft an seinem Laptop den Busfahrplan im Internet ab. Welches Gerät ist dabei der Client?",
        ["Emres Laptop", "der Rechner der Busfirma", "der Switch in der Schule", "das Kabel zum Internet"], 0),
      c("In Filius ist auf einem Rechner der Webserver installiert. Der Ping vom Notebook an diesen Rechner klappt. Trotzdem zeigt der Browser des Notebooks: „Server konnte nicht erreicht werden!“ Woran liegt es wahrscheinlich?",
        ["Der Webserver wurde nicht gestartet.", "Der Browser ist dafür viel zu neu.", "Der Switch ist dafür viel zu klein.", "Die Webseite ist insgesamt zu groß."], 0),
      c("Sieh dir das Bild an. Der Rechner K1 soll den Rechner L1 im anderen Netz erreichen. Was muss bei K1 als Gateway eingetragen sein?",
        ["192.168.5.1", "192.168.8.1", "192.168.8.21", "192.168.5.22"], 0,
        { image: "assets/proben/zwei-netze-r.svg", imageAlt: "Zwei Netze. Netz K: die Rechner K1 (192.168.5.21) und K2 (192.168.5.22) an einem gemeinsamen Gerät. Netz L: die Rechner L1 (192.168.8.21) und L2 (192.168.8.22) an einem gemeinsamen Gerät. Dazwischen steht ein Router. Sein Anschluss zu Netz K hat die Adresse 192.168.5.1, sein Anschluss zu Netz L die Adresse 192.168.8.1." }),
      c("Welche zwei Rechner liegen im selben Netz?",
        ["192.168.3.14 und 192.168.3.70", "192.168.3.14 und 192.168.4.14", "192.168.4.3 und 192.168.3.4", "192.168.6.14 und 192.168.7.14"], 0),
      t("Im Netz des Jugendtreffs schickt der Rechner „Theke“ einen Ping an den Rechner „Büro“. Es kommt nur „Timeout!“. a) Nenne zwei Dinge, die du nachprüfst. b) Wie testest du danach, ob es wieder klappt? Stichworte genügen.",
        "a) Ich prüfe, ob vom Rechner „Büro“ ein Kabel zum Switch führt. Ich prüfe, ob seine IP-Adresse stimmt und zum Netz passt. b) Danach schicke ich noch einmal einen Ping.",
        ["a) eine richtige Prüfung (z. B. Kabel zum Switch vorhanden)", "a) eine zweite richtige Prüfung (z. B. IP-Adresse richtig eingetragen, keine doppelte Adresse, beim Ping nicht vertippt)", "b) erneuter Test mit ping"],
        ["kabel|verbunden|verbindung|angeschlossen|switch", "adresse|vertippt|zahl|nummer|ip-|ip,|, ip|und ip|die ip|ip prüf|ip stimm|ip richtig|ip falsch", "ping"])
    ]
  },
  "inf7-p2-m": {
    id: "inf7-p2-m", zug: "M", thema: "filius", minutes: 20,
    title: "Probe 2 (7M): Netzwerke mit Filius",
    scope: "IP-Adresse und Netz, Switch, Ping und Fehlermeldungen, Server und Webseite, Router und Gateway, Fehler finden und begründen",
    items: [
      c("Im Netz einer Werkstatt haben drei Rechner die Adressen 192.168.7.31, 192.168.7.32 und 192.168.7.33. Welche Adresse kann ein vierter Rechner bekommen?",
        ["192.168.7.34", "192.168.7.32", "192.168.9.34", "192.7.168.34"], 0),
      m("Ordne jedem Begriff die passende Erklärung zu.",
        [["Switch", "verteilt Pakete innerhalb eines Netzes"], ["Router", "reicht Pakete in ein anderes Netz weiter"], ["Webserver", "Programm, das Webseiten bereithält"], ["Client", "Rechner, der einen Dienst abruft"]]),
      o("Du rufst in Filius eine Webseite ab. Bringe in die richtige Reihenfolge, was dabei passiert.",
        ["Du tippst die Adresse des Servers in den Browser.", "Dein Rechner schickt eine Anfrage los.", "Über den Switch kommt die Anfrage beim Server an.", "Der Webserver schickt die Seite zurück.", "Im Browser erscheint die Seite."]),
      c("Der Rechner 192.168.3.14 will vier andere Rechner erreichen. Bei welchem geht das nur über das Gateway?",
        ["192.168.4.14", "192.168.3.70", "192.168.3.15", "192.168.3.200"], 0),
      c("Sieh dir das Bild an. Welche Adresse trägst du beim Rechner L2 als Gateway ein?",
        ["192.168.9.1", "192.168.7.1", "192.168.9.21", "192.168.7.22"], 0,
        { image: "assets/proben/zwei-netze-m.svg", imageAlt: "Zwei Netze. Netz K: die Rechner K1 (192.168.7.21) und K2 (192.168.7.22) an einem Switch. Netz L: die Rechner L1 (192.168.9.21) und L2 (192.168.9.22) an einem Switch. Dazwischen steht ein Router. Sein Anschluss zu Netz K hat die Adresse 192.168.7.1, sein Anschluss zu Netz L die Adresse 192.168.9.1." }),
      c("An einem Switch hängen die Rechner „Kasse“, „Lager“ und „Werkbank“. „Kasse“ schickt ein Paket an „Lager“. Bei wem kommt es an?",
        ["nur bei „Lager“", "bei „Lager“ und „Werkbank“", "bei allen Rechnern im Haus", "bei keinem Rechner"], 0),
      c("Nach einem Ping stehen im Datenaustausch vier Zeilen „Echo Request (ping)“ und vier Zeilen „Echo Reply (pong)“. Was bedeutet das?",
        ["Alle vier Anfragen wurden beantwortet.", "Vier Pakete gingen unterwegs verloren.", "Der Ping wurde achtmal neu gestartet.", "Der andere Rechner ist ausgeschaltet."], 0),
      m("Filius zeigt eine Meldung. Was ist der Grund?",
        [["viermal „Timeout!“", "die Anfrage geht los, aber es kommt keine Antwort zurück"], ["„Zieladresse nicht erreichbar“", "der Absender kennt keinen Weg in das andere Netz"], ["„Maximale Anzahl angeschlossener Geräte überschritten“", "der Anschluss des Rechners ist schon belegt"]]),
      t("Im Bild siehst du das Netz eines Jugendtreffs. Darin stecken zwei Fehler. Nenne beide Fehler und schreibe zu jedem, wie du ihn behebst. Stichworte genügen.",
        "Fehler 1: Der Rechner „Büro“ hat kein Kabel zum Switch. Behebung: Ich verbinde ihn mit dem Switch. Fehler 2: „Theke“ und „Spielecke“ haben dieselbe Adresse 192.168.7.31. Behebung: Einer der beiden bekommt eine freie Adresse, zum Beispiel 192.168.7.33.",
        ["Fehler erkannt: Der Rechner „Büro“ ist nicht mit dem Switch verbunden (Kabel fehlt)", "Behebung: Kabel vom Rechner „Büro“ zum Switch legen", "Fehler erkannt: Zwei Rechner haben dieselbe Adresse", "Behebung: einem der beiden Rechner eine freie Adresse geben"],
        ["kabel|verbunden|verbindung|angeschlossen|büro", "verbinde|anschlie|ansteck|einsteck|kabel legen|kabel ziehen|kabel zum|kabel dran|kabel hin|hinzufüg|anbring", "selbe|gleich|doppel|zweimal|zwei mal|2 mal|2x|identisch", "änder|andere adresse|andere ip|neue adresse|neue ip|freie adresse|eigene adresse|eigene ip|andere nummer|andere zahl|.33|.34"],
        { image: "assets/proben/netz-pruefen.svg", imageAlt: "Ein Switch und drei Rechner: Theke (192.168.7.31), Büro (192.168.7.32) und Spielecke (192.168.7.31). Zum Switch führen zwei Kabel: eines vom Rechner Theke und eines vom Rechner Spielecke." }),
      t("In der Werkstatt ist auf dem Rechner „Lager“ ein Webserver installiert. Vom Rechner „Kasse“ aus klappt der Ping an „Lager“. Im Browser von „Kasse“ ist die Adresse richtig getippt. Trotzdem steht dort: „Server konnte nicht erreicht werden!“ a) Was ist also in Ordnung? b) Was ist wahrscheinlich der Fehler? Stichworte genügen.",
        "a) Der Rechner „Lager“ ist erreichbar: Kabel und Adresse stimmen, sonst würde der Ping nicht klappen. b) Das Programm Webserver läuft nicht – es wurde nicht gestartet oder wieder angehalten.",
        ["a) der Rechner ist erreichbar – Kabel und Adresse stimmen", "b) das Programm Webserver läuft nicht (nicht gestartet oder angehalten)"],
        ["erreichbar|verbindung|verbunden|kabel|adresse|antwortet|rechner ist da", "programm|gestartet|starten|angehalten|läuft nicht|nicht läuft|nicht an|ist aus|gestoppt|einschalten|anmachen|angemacht"]),
      t("Zwei Netze sind über einen Router verbunden. a) Wozu braucht ein Rechner ein Gateway? b) Welche Adresse trägst du als Gateway ein? Stichworte genügen.",
        "a) Das Gateway ist der Ausgang aus dem eigenen Netz: Dorthin schickt der Rechner alle Pakete, die in ein anderes Netz sollen. b) Eingetragen wird die Adresse des Routers im eigenen Netz.",
        ["a) Zweck: Pakete in ein anderes Netz schicken (Ausgang aus dem eigenen Netz)", "b) die Adresse des Routers („im eigenen Netz“ muss nicht dabeistehen; „im anderen Netz“ ist falsch)"],
        ["anderes netz|andere netz|anderen netz|zweite netz|zweiten netz|ausgang|hinaus|raus|aus dem netz|aus seinem netz|außerhalb|fremde", "router"])
    ]
  },

  /* ================= Probe 4: Vektorgrafik mit Inkscape (Modul 4, seit 26.11.2026) =================
     Stoff der Einheiten V1 bis V4 (raster-vektor, inkscape-start, objekte, logo). Beispiele, Namen und Maße
     kommen in keiner Einheit vor (gegengelesen und überarbeitet am 26.11.2026). Bilder: p4-zoom.svg,
     p4-rechtecke.svg, p4-kreis.svg (eigene Zeichnungen), p4-leiste.png (eigene Aufnahme aus Inkscape 1.4.3,
     Rechteck 60 × 25 mm), p4-werkzeuge-r.png / -m.png (Werkzeug-Symbole aus Inkscape 1.4.3, nummeriert). */
  "inf7-p4-r": {
    id: "inf7-p4-r", zug: "R", thema: "inkscape", minutes: 20,
    title: "Probe 4 (7R): Vektorgrafik mit Inkscape",
    scope: "Raster- und Vektorgrafik, Dateiformate, Objekt – Attribut – Attributwert, Werkzeuge und Arbeitsschritte in Inkscape, Anordnen und Gruppieren, Rechte bei Logos",
    items: [
      c("Beide Bilder zeigen denselben Ausschnitt, gleich stark vergrößert. Welches Bild ist eine Vektorgrafik?",
        ["Bild B – der Rand bleibt glatt.", "Bild A – man sieht die Pixel.", "Beide – sie zeigen dasselbe.", "Keines – das geht nur bei Fotos."], 0,
        { image: "assets/proben/p4-zoom.svg", imageAlt: "Zwei stark vergrößerte Ausschnitte desselben orangen Kreises. Bild A: Der Rand besteht aus Treppenstufen aus kleinen Quadraten. Bild B: Der Rand ist eine glatte Linie." }),
      c("Lars vergrößert ein Foto sehr stark. Danach wirkt es treppig. Woran liegt das?",
        ["Seine Pixel werden einfach größer.", "Der Computer zeichnet alles neu.", "Es hat zu wenige Farben.", "Seine Kontur ist zu dick."], 0),
      m("Ordne jedem Dateiformat die passende Beschreibung zu.",
        [["SVG", "Vektorgrafik – so speichert Inkscape seine Bilder"], ["JPG", "Rastergrafik – oft für Fotos"], ["PNG", "Rastergrafik – Hintergrund kann durchsichtig sein"]]),
      m("In der Beschreibung einer Vektorgrafik steht: „Kreis2 hat den Radius 12 mm.“ Ordne jedem Teil den Fachbegriff zu: Objekt, Attribut oder Attributwert.",
        [["Radius", "Attribut"], ["Kreis2", "Objekt"], ["12 mm", "Attributwert"]]),
      c("Welches Rechteck passt zu dieser Objektkarte?\nRechteck4: Breite = 60 mm, Höhe = 30 mm, Füllfarbe = grün",
        ["Rechteck B", "Rechteck A", "Rechteck C", "Rechteck D"], 0,
        { image: "assets/proben/p4-rechtecke.svg", imageAlt: "Vier Rechtecke auf Kästchenpapier, 1 Kästchen = 10 mm. A: grün, 3 Kästchen breit und 6 Kästchen hoch. B: grün, 6 Kästchen breit und 3 Kästchen hoch. C: lila, 6 Kästchen breit und 3 Kästchen hoch. D: grün, 6 Kästchen breit und 6 Kästchen hoch." }),
      m("Das Bild zeigt vier Werkzeug-Symbole aus Inkscape. Mit welchem Symbol machst du was?",
        [["Symbol 1", "den Namen der Klasse in die Grafik setzen"], ["Symbol 2", "ein fertiges Objekt anklicken und verschieben"], ["Symbol 3", "eine runde Sonne zeichnen"], ["Symbol 4", "eine Fläche mit vier Ecken aufziehen"]],
        { image: "assets/proben/p4-werkzeuge-r.png", imageAlt: "Vier Werkzeug-Symbole aus Inkscape. Symbol 1: ein großes A mit grünem Strich. Symbol 2: ein Mauspfeil. Symbol 3: ein rosa Kreis. Symbol 4: ein rosa Quadrat." }),
      c("Du zeichnest mit dem Kreis-Werkzeug. Wie wird die Form ein genauer Kreis und keine Ellipse?",
        ["Beim Ziehen die Taste Strg gedrückt halten.", "Beim Ziehen die Taste Esc gedrückt halten.", "Nach dem Zeichnen die Tasten Strg + S drücken.", "Vor dem Zeichnen die Tasten Strg + D drücken."], 0),
      c("Das Bild zeigt die Leiste des Rechteck-Werkzeugs. Was stimmt für das gewählte Rechteck?",
        ["Es ist 60 mm breit und 25 mm hoch.", "Es ist 25 mm breit und 60 mm hoch.", "Es ist 60 mm breit und 60 mm hoch.", "Es ist um 25 Grad gedreht worden."], 0,
        { image: "assets/proben/p4-leiste.png", imageAlt: "Ausschnitt aus Inkscape: Leiste „Ändern: B: 60,000 H: 25,000 Rx: 0,000 Ry: 0,000 mm“, darunter ein gewähltes dunkelblaues Rechteck." }),
      o("Du willst ein rotes Rechteck zeichnen und als neue Datei speichern. Bringe die Schritte in die richtige Reihenfolge.",
        ["Das Rechteck-Werkzeug anklicken", "Auf der Seite ein Rechteck aufziehen", "Das neue Rechteck ist ausgewählt: unten in der Palette auf Rot klicken", "Datei → Speichern unter… wählen, einen Namen eintippen und „Speichern“ klicken"]),
      c("Lukas zeichnet einen Schneemann aus drei weißen Kreisen. Danach zeichnet er ein großes blaues Rechteck als Himmel. Jetzt ist der Schneemann nicht mehr zu sehen. Was hilft?",
        ["Den Himmel nach ganz unten absenken (Taste Ende).", "Den Himmel nach ganz oben anheben (Taste Pos1).", "Den Himmel wählen und mit Strg + G gruppieren.", "Die ganze Datei noch einmal als PNG exportieren."], 0),
      c("Warum gruppiert man Objekte, die zusammengehören (Strg + G)?",
        ["Damit die Teile beim Verschieben zusammenbleiben.", "Damit alle Teile dieselbe Füllfarbe bekommen.", "Damit Inkscape die Datei als PNG speichert.", "Damit die Teile durchsichtig werden."], 0),
      c("Die Fußball-AG braucht ein Zeichen für ihr Plakat. Was ist erlaubt?",
        ["Aus Kreis, Fünfecken und Text ein eigenes Zeichen bauen.", "Das Zeichen eines bekannten Fußballvereins abzeichnen.", "Ein frei lizenziertes Bild nehmen, ohne den Urheber zu nennen.", "Ein fremdes Vereinszeichen nehmen und nur umfärben."], 0),
      t("Der Schulverein braucht ein Symbol für kleine Sticker (3 cm) und für ein großes Banner (3 m). a) Als welche Art von Grafik zeichnest du es? Begründe. b) Nenne eine Regel für ein gutes Symbol. Stichworte genügen.",
        "a) Als Vektorgrafik, denn sie bleibt beim Vergrößern scharf und wird nicht pixelig. b) Einfache Formen und wenige Farben, damit man es auch klein gut erkennt.",
        ["a) Vektorgrafik (oder SVG)", "a) Begründung: bleibt beim Vergrößern scharf, wird nicht pixelig, wird neu gezeichnet (nicht: „hat mehr Pixel“)", "b) eine passende Regel (z. B. einfache Formen, wenige Farben, auch klein gut erkennbar, passt zum Zweck, eigene Idee)"],
        ["vektor|svg", "scharf|glatt|treppig|pixelig|neu gez|zeichnet|rechn|beliebig", "einfach|wenig|erkenn|klar|zweck|versteh|große form|unterschied|eigene"])
    ]
  },
  "inf7-p4-m": {
    id: "inf7-p4-m", zug: "M", thema: "inkscape", minutes: 20,
    title: "Probe 4 (7M): Vektorgrafik mit Inkscape",
    scope: "Raster- und Vektorgrafik erklären, Dateiformate, Objekt – Attribut – Attributwert, Werkzeuge und Arbeitsschritte in Inkscape, Anordnen, Exportieren, Rechte bei Logos, Fehler finden und begründen",
    items: [
      m("Welches Dateiformat passt? Ordne zu.",
        [["Klassenzeichen, das auf Anstecker und auf eine Hauswand soll", "SVG"], ["Foto vom Ausflug an den See", "JPG"], ["Symbol mit durchsichtigem Hintergrund für ein Programm ohne SVG", "PNG"]]),
      c("Beide Bilder zeigen denselben Ausschnitt, gleich stark vergrößert. Welche Aussage stimmt?",
        ["A ist eine Rastergrafik, B eine Vektorgrafik.", "A ist eine Vektorgrafik, B eine Rastergrafik.", "A und B sind beide Vektorgrafiken.", "A und B sind beide Rastergrafiken."], 0,
        { image: "assets/proben/p4-zoom.svg", imageAlt: "Zwei stark vergrößerte Ausschnitte desselben orangen Kreises. Bild A: Der Rand besteht aus Treppenstufen aus kleinen Quadraten. Bild B: Der Rand ist eine glatte Linie." }),
      t("Erkläre: Warum bleibt eine Vektorgrafik beim Vergrößern scharf, eine Rastergrafik aber nicht? Stichworte genügen.",
        "Bei der Vektorgrafik sind die Formen beschrieben (z. B. Mittelpunkt und Radius). Beim Vergrößern rechnet der Computer neu und zeichnet die Formen neu. Eine Rastergrafik hat eine feste Zahl von Pixeln – sie werden nur größer, neue Bildpunkte kommen nicht dazu. Darum wird sie treppig.",
        ["Vektorgrafik: Formen sind beschrieben (Attribute wie Radius, Mittelpunkt) und werden beim Vergrößern neu berechnet oder neu gezeichnet", "Rastergrafik: feste Zahl von Pixeln, die beim Vergrößern nur größer werden (es kommen keine neuen dazu) – nicht nur „sie wird pixelig“"],
        ["beschrieb|berechn|form|zeichn|neu gemalt|malt|objekt|attribut|radius|mittelpunkt", "fest|nur größer|einfach größer|keine neuen|gleich viele|größer gemacht|aufgeblasen|gestreckt"]),
      m("Im Bild siehst du das Objekt Kreis3 auf Kästchenpapier (1 Kästchen = 10 mm). Ordne jedem Attribut seinen Attributwert zu.",
        [["Füllfarbe", "grün"], ["Radius", "20 mm"], ["Konturfarbe", "rot"], ["Breite (ohne Kontur)", "40 mm"]],
        { image: "assets/proben/p4-kreis.svg", imageAlt: "Kästchenpapier, 1 Kästchen = 10 mm. Darauf ein grüner Kreis mit rotem Rand. Er ist 4 Kästchen breit und 4 Kästchen hoch, sein Mittelpunkt liegt auf einem Kreuzungspunkt der Linien." }),
      m("Das Bild zeigt vier Werkzeug-Symbole aus Inkscape. Mit welchem Symbol machst du was?",
        [["Symbol 1", "ein rundes Rad zeichnen"], ["Symbol 2", "ein Abzeichen mit fünf Zacken zeichnen"], ["Symbol 3", "eine Überschrift über das Bild setzen"], ["Symbol 4", "eine Gruppe anklicken und drehen"]],
        { image: "assets/proben/p4-werkzeuge-m.png", imageAlt: "Vier Werkzeug-Symbole aus Inkscape. Symbol 1: ein rosa Kreis. Symbol 2: ein rosa Fünfeck mit kleinem Stern. Symbol 3: ein großes A mit grünem Strich. Symbol 4: ein Mauspfeil." }),
      c("Im XML-Editor steht beim gewählten Kreis in der Spalte „Name“ der Eintrag r und in der Spalte „Wert“ die Zahl 12. Was bedeutet das?",
        ["Der Radius des Kreises beträgt 12 mm.", "Der Kreis ist insgesamt 12 mm breit.", "Der Kreis ist um 12 Grad gedreht.", "Der Kreis ist das 12. Objekt im Bild."], 0),
      o("Drei gleich große Kreise sollen genau untereinander stehen. Bringe die Schritte in die richtige Reihenfolge.",
        ["Mit dem Kreis-Werkzeug einen Kreis zeichnen", "Strg + D drücken und die Kopie nach unten ziehen – das noch einmal", "Alle Kreise auswählen", "Im Fenster „Ausrichten und verteilen“ auf „Vertikal zentrieren“ klicken"]),
      c("Auf Ninas Plakat liegt ein gelber Stern hinter einem grünen Rechteck und ist kaum zu sehen. Der Stern soll ganz nach vorne. Was macht sie?",
        ["Stern wählen, dann Objekt → Nach ganz oben anheben", "Stern wählen, dann Objekt → Nach ganz unten absenken", "Rechteck wählen, dann Objekt → Nach ganz oben anheben", "Stern und Rechteck wählen und mit Strg + G gruppieren"], 0),
      t("Emil will sein Symbol als PNG mit 400 Pixeln Breite exportieren. Er tippt bei „Breite“ 400 ein und klickt sofort auf „Exportieren“. Die PNG-Datei ist aber nur 227 Pixel breit. a) Was hat er vergessen? b) Später braucht er das Symbol viel größer, für ein Plakat. Wie bekommt er ein scharfes Bild? Stichworte genügen.",
        "a) Nach der Zahl hätte er die Eingabetaste drücken müssen, erst dann gilt die neue Breite. b) Er öffnet seine SVG-Datei in Inkscape und exportiert noch einmal mit einer größeren Breite – das kleine PNG vergrößert er nicht.",
        ["a) nach der Zahl die Eingabetaste drücken (den Wert bestätigen)", "b) aus der SVG-Datei in Inkscape neu exportieren, mit größerer Breite (nicht das kleine PNG vergrößern)"],
        ["eingabe|enter|bestätig|return", "svg|inkscape|neu export|nochmal export|noch einmal export|erneut export|exportiert noch|größer export"]),
      c("Welche Aussage über Logos stimmt?",
        ["Fremde Logos darf man nicht als eigenes Zeichen nutzen.", "Ein Logo darf jeder nutzen, wenn er die Farben ein wenig verändert.", "Logos aus dem Internet darf man frei verwenden, weil alle sie sehen.", "Ein frei lizenziertes Bild darf man ohne Namen des Urhebers nutzen."], 0),
      t("Du planst ein Piktogramm „Tischtennis“ für den Pausenhof. Nenne zwei Objekte, aus denen du es baust, mit je einem Attribut und einem passenden Attributwert. Schreibe so: Objekt – Attribut = Attributwert.",
        "Kreis1 (der Ball) – Füllfarbe = orange. Rechteck1 (die Platte) – Breite = 60 mm.",
        ["ein Objekt (Form oder Teil des Bildes) mit einem Attribut und einem dazu passenden Attributwert", "ein zweites, anderes Objekt mit einem Attribut und einem dazu passenden Attributwert"],
        ["kreis|rechteck|ellipse|linie|stern|dreieck|text|vieleck|ball|platte|netz|schläger", "farbe|radius|breite|höhe|kontur|drehwinkel|position|schrift"])
    ]
  },

  /* ================= Probe 4b: Raster oder Vektor? (nur Einheit V1, seit 15.12.2026) ================= */
  "inf7-p4b-r": {
    id: "inf7-p4b-r", zug: "R", thema: "inkscape", minutes: 25,
    title: "Probe 4b (7R): Raster oder Vektor?",
    scope: "Einheit V1: Raster- und Vektorgrafik beim Vergrößern, wie die Datei das Bild speichert, Objekt – Attribut – Attributwert, Objektkarten, Raster oder Vektor im Alltag, Dateiformate JPG, PNG, GIF und SVG",
    items: V1_ITEMS
  },
  "inf7-p4b-m": {
    id: "inf7-p4b-m", zug: "M", thema: "inkscape", minutes: 25,
    title: "Probe 4b (7M): Raster oder Vektor?",
    scope: "Einheit V1: Raster- und Vektorgrafik beim Vergrößern, wie die Datei das Bild speichert, Objekt – Attribut – Attributwert, Objektkarten, Raster oder Vektor im Alltag, Dateiformate JPG, PNG, GIF und SVG",
    items: V1_ITEMS
  }
};

// als Kopie: Das Mischen verändert die Aufgaben
module.exports = JSON.parse(JSON.stringify(PROBEN));

// Antwortreihenfolge fest mischen (beim Schreiben steht die richtige Antwort meist an derselben Stelle), siehe proben-mischen.js
require("./proben-mischen").mischeAlle(module.exports);

// nur für Tests: die Vorlage ohne Mischen
Object.defineProperty(module.exports, "__vorlage", { value: PROBEN, enumerable: false });
// (c, m, o, t, rf, mk werden mit den Proben gebraucht)
void [c, m, o, t, rf, mk];
