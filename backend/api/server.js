"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || "";
// Alle KI-Rückmeldungen dieses Servers (NT, Deutsch, Englisch, Informatik) laufen über Haiku 4.5.
// ANTHROPIC_MODEL bleibt nur als Ersatz, falls Haiku einmal nicht antwortet. (Mathe: eigener Dienst grumi-mathe-ki.)
const ANTHROPIC_MODEL_HAIKU = process.env.ANTHROPIC_MODEL_HAIKU || "claude-haiku-4-5";
const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-4-5";

// Gilt für jede KI-Bewertung in NT, Deutsch, Englisch und Informatik (Mathe hat einen eigenen Dienst):
// Die Musterlösung ist ein Beispiel, keine Checkliste – Kinder können selten alles aufschreiben, was dort steht.
// Ausnahme: Aufrufe mit optionen.milde === false (Klassenrat – dort wird nichts bewertet, sondern geprüft).
const KI_MILDE = [
  "Allgemein für jede Bewertung von Schülerantworten:",
  "- Die Schülerinnen und Schüler sind 12 bis 16 Jahre alt (bayerische Mittelschule). Bewerte wohlwollend wie eine freundliche Lehrkraft, nicht wie ein Prüfer.",
  "- Eine Musterlösung, Kriterienliste oder Stichwortliste ist ein Beispiel, keine Checkliste. Es ist für Schüler oft unmöglich, alles aufzuschreiben, was dort steht.",
  "- Trifft die Antwort den Kern der Frage, gilt sie als richtig bzw. bekommt volle oder fast volle Punkte – auch wenn Einzelheiten der Musterlösung fehlen.",
  "- Eigene Worte, kurze Antworten, Stichpunkte, Alltagssprache und andere sinnvolle Beispiele sind erlaubt.",
  "- Ziehe nur ab, wenn etwas fachlich falsch ist oder der Kern fehlt. Rechtschreib- und Grammatikfehler zählen nur, wenn genau das geprüft wird (z. B. Englisch-Grammatik oder Vokabeln).",
  "- Im Zweifel entscheide zugunsten der Schülerin oder des Schülers. Rückmeldungen sind ermutigend und nennen höchstens einen konkreten nächsten Schritt."
].join("\n");
function mitMilde(system) {
  if (Array.isArray(system)) return system.concat([{ type: "text", text: KI_MILDE }]);
  return String(system || "") + "\n\n" + KI_MILDE;
}
const TEACHER_PASSWORD = process.env.TEACHER_PASSWORD || "1982";
const SITE_USERNAME = process.env.SITE_USERNAME || "1";
const SITE_PASSWORD = process.env.SITE_PASSWORD || "2";
const AZURE_OPENAI_ENDPOINT = process.env.AZURE_OPENAI_ENDPOINT || "";
const AZURE_OPENAI_API_KEY = process.env.AZURE_OPENAI_API_KEY || "";
const AZURE_OPENAI_DEPLOYMENT = process.env.AZURE_OPENAI_DEPLOYMENT || "";
const AZURE_OPENAI_API_VERSION = process.env.AZURE_OPENAI_API_VERSION || "2024-10-21";
const AZURE_SPEECH_KEY = process.env.AZURE_SPEECH_KEY || process.env.SPEECH_KEY || "";
const AZURE_SPEECH_REGION = process.env.AZURE_SPEECH_REGION || process.env.SPEECH_REGION || "";
const AZURE_SPEECH_VOICE = process.env.AZURE_SPEECH_VOICE || "en-US-JennyNeural";

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const STATIC_ROOT = resolveStaticRoot();
const DATA_DIR = path.join(__dirname, "..", "data");
const STUDENTS_FILE = path.join(DATA_DIR, "students.json");
const PROGRESS_FILE = path.join(DATA_DIR, "progress.json");
const PICTURE_BASED_TALK_ROOT = resolveFirstExistingDir([
  path.join(__dirname, "..", "..", "mündlich_prüfung", "picture_based_talk"),
  path.join(__dirname, "..", "..", "muendlich_pruefung", "picture_based_talk"),
  path.join(__dirname, "..", "..", "muendliche_pruefung", "picture_based_talk"),
  path.join(__dirname, "..", "..", "mündliche_pruefung", "picture_based_talk")
]);

ensureDataFiles();

// --- Proben dauerhaft in Upstash (Datenbank grumiproben: UPSTASH_grumiproben, UPSTASH_grumiproben_token) ---
// Muss vor den Proben-Modulen stehen: holt nach Neustart und Deploy die Dateien in data/ zurueck.
const { registerProbenSpeicher } = require("./proben-speicher");
const probenSpeicher = registerProbenSpeicher(app, { dataDir: DATA_DIR });
// Proben: Anmeldung mit dem Code aus dem Lernfortschritt (nt9Fortschritt wird weiter unten angelegt)
const probeKindZumCode = (code, req) => nt9Fortschritt.kindZumCode(code, req);
// Note erst nach der Rückgabe: Die Antwort auf eine Abgabe nennt dem Kind weder Punkte noch Note noch Lösungen.
// Muss vor den Proben-Modulen stehen.
const { ABGABE_ROUTEN, abgabeOhneErgebnis } = require("./probe-kind");
app.use(ABGABE_ROUTEN, abgabeOhneErgebnis);
// Testregeln aller Proben (17.10.2026): länger als 1 Minute weg oder 2. Kopierversuch = Probe beendet, Note 6.
// Die Proben-Module melden sich selbst an (probe-regel.js); hier nur Zählung und „Note 6 aufheben“.
const { registerProbeRegel } = require("./probe-regel");
registerProbeRegel(app, { dataDir: DATA_DIR, kindZumCode: probeKindZumCode, teacherPassword: TEACHER_PASSWORD });
// Weiterbearbeiten nach der Abgabe (21.10.2026): Die Lehrkraft erlaubt es in der Verwaltung, das Kind öffnet die Probe wieder
// (solange sie freigeschaltet ist), seine Antworten kommen zurück, die neue Abgabe ersetzt die alte (probe-weiter.js).
const { registerProbeWeiter } = require("./probe-weiter");
registerProbeWeiter(app, { teacherPassword: TEACHER_PASSWORD });

// --- Vokabeltest-Modul (Freischaltung, Abgabe, Auswertung) ---
const { registerVokabeltestRoutes } = require("./vokabeltest");
const { TESTS: VOKABELTESTS } = require("./vokabeltest-daten");
const vokabeltest = registerVokabeltestRoutes(app, {
  dataDir: DATA_DIR,
  kindZumCode: probeKindZumCode,
  teacherPassword: TEACHER_PASSWORD,
  tests: VOKABELTESTS,
  hashSecret: process.env.VOKABELTEST_SECRET || TEACHER_PASSWORD + "|grumi",
  askAnthropic: askAnthropic,
  // Merkliste des Kindes: nur Wörter aus Tests, die schon zurückgegeben sind (probenRueckgabe wird weiter unten angelegt)
  zurueckgegeben: (abgabe) => Boolean(probenRueckgabe.stand("vokabeltest", abgabe))
});

// --- Netzwerktest-Modul (Informatik 9: Freischaltung, Abgabe, KI-Bewertung) ---
const { registerNetzwerktestRoutes } = require("./netzwerktest");
const { TESTS: NETZWERKTESTS } = require("./netzwerktest-daten");
const netzwerktest = registerNetzwerktestRoutes(app, {
  dataDir: DATA_DIR,
  kindZumCode: probeKindZumCode,
  teacherPassword: TEACHER_PASSWORD,
  tests: NETZWERKTESTS,
  hashSecret: process.env.VOKABELTEST_SECRET || TEACHER_PASSWORD + "|grumi",
  askAnthropic: askAnthropic
});

// --- Filius-Pruefung (Informatik 9: praktische Pruefung mit Dateiabgabe) ---
const { registerFiliusPruefungRoutes } = require("./filiuspruefung");
const { TESTS: FILIUSPRUEFUNGEN } = require("./filiuspruefung-daten");
const filiuspruefung = registerFiliusPruefungRoutes(app, {
  dataDir: DATA_DIR,
  kindZumCode: probeKindZumCode,
  teacherPassword: TEACHER_PASSWORD,
  tests: FILIUSPRUEFUNGEN,
  askAnthropic: askAnthropic,
  beispielDatei: path.join(__dirname, "..", "dateien", "beispiel-netz.fls")
});

// --- NT-Proben Klasse 7M (eigener Server war nirgends deployt) ---
const { registerNt7Routes } = require("./nt7");
const nt7Proben = registerNt7Routes(app, {
  dataDir: DATA_DIR,
  kindZumCode: probeKindZumCode,
  teacherPassword: TEACHER_PASSWORD,
  askAnthropic: askAnthropic
});

// --- Informatik 7 (7M und 7R): Proben 1 bis 5 je Zug, dieselbe Technik wie die NT-7-Proben ---
const inf7Proben = registerNt7Routes(app, {
  prefix: "/api/inf7",
  datei: "inf7-proben.json",
  tests: require("./inf7-fragen"),
  fach: "Informatik",
  service: "inf7-proben",
  csvName: "informatik7-proben.csv",
  dataDir: DATA_DIR,
  kindZumCode: probeKindZumCode,
  teacherPassword: TEACHER_PASSWORD,
  askAnthropic: askAnthropic
});

// --- Deutsch 7M: Argumentationstrainer mit revisionsfaehigem KI-Feedback ---
const { registerArgumentation7Routes, requireStudent: requireDe7Student, requireTeacher: requireDe7Teacher } = require("./argumentation7");
const DE7_SECRET = process.env.ARGUMENTATION7_SECRET || `${TEACHER_PASSWORD}|de7-argumentation`;
registerArgumentation7Routes(app, {
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  hashSecret: DE7_SECRET,
  askAnthropic,
  // Anmeldung mit dem Code aus dem Lernfortschritt (nt9Fortschritt wird weiter unten angelegt)
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req),
  // Modul neu beginnen: Stufen, die vor dem letzten Zurücksetzen bestanden wurden, zählen nicht mehr
  resetZeit: (code) => nt9Fortschritt.resetZeit(code, "d7-argumentationstrainer")
});

// --- Deutsch 7M/7R: Lernmodule Argumentieren und Diskutieren (Buch S. 22-25), gleiche Anmeldung wie der Trainer ---
const { registerDeutsch7ModuleRoutes } = require("./deutsch7-module");
const de7Module = registerDeutsch7ModuleRoutes(app, {
  dataDir: DATA_DIR,
  askAnthropic,
  requireStudent: (req, res) => requireDe7Student(req, res, DE7_SECRET),
  requireTeacher: (req, res) => requireDe7Teacher(req, res, TEACHER_PASSWORD)
});

// --- Deutsch 7M/7R Modul 6: Tisch-Duell, zwei Schueler pro Tisch, KI prueft jeden Beitrag vor dem Senden ---
const { registerDeutsch7TischDuellRoutes } = require("./deutsch7-tischduell");
const { TOPICS: DE7_TOPICS } = require("./argumentation7");
registerDeutsch7TischDuellRoutes(app, {
  askAnthropic,
  topics: DE7_TOPICS,
  storeEntry: de7Module.store,
  requireStudent: (req, res) => requireDe7Student(req, res, DE7_SECRET),
  requireTeacher: (req, res) => requireDe7Teacher(req, res, TEACHER_PASSWORD)
});

// --- Infoaustausch-Modul (Informatik 7 Lernbereich 1: Probe + KI-Rueckmeldung) ---
const { registerInfoaustauschRoutes } = require("./infoaustausch");
const { TESTS: INFOTESTS } = require("./infoaustausch-daten");
const infoaustausch = registerInfoaustauschRoutes(app, {
  dataDir: DATA_DIR,
  kindZumCode: probeKindZumCode,
  teacherPassword: TEACHER_PASSWORD,
  tests: INFOTESTS,
  hashSecret: process.env.VOKABELTEST_SECRET || TEACHER_PASSWORD + "|grumi",
  askAnthropic: askAnthropic
});

// --- Informatik 8M/8R: Uebungsstunden mit KI-Rueckmeldung + Probe (50 % = Note 3) ---
// Gleiche Routen wie Informatik 7, aber unter /api/informatik8 mit eigenem Schluessel.
// Die KI faellt auf Azure OpenAI zurueck, wenn Anthropic nicht antwortet.
const { TESTS: INF8TESTS, GRADE_SCALE: INF8_SCALE, KI_REGELN: INF8_REGELN } = require("./informatik8-daten");
const informatik8 = registerInfoaustauschRoutes(app, {
  prefix: "/api/informatik8",
  kindZumCode: probeKindZumCode,
  storeName: "informatik8",
  gradeScale: INF8_SCALE,
  kiRegeln: INF8_REGELN,
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  tests: INF8TESTS,
  hashSecret: process.env.VOKABELTEST_SECRET || TEACHER_PASSWORD + "|grumi",
  askAnthropic: askKiMitErsatz
});

// --- NT 9M/9R: Probe Organische Rohstoffe (Module 1 bis 6), gleiche Routen wie Informatik 7/8 unter /api/nt9probe ---
const { TESTS: NT9PROBEN, GRADE_SCALE: NT9_SCALE, KI_REGELN: NT9_REGELN } = require("./nt9-probe-daten");
const nt9Probe = registerInfoaustauschRoutes(app, {
  prefix: "/api/nt9probe",
  storeName: "nt9probe",
  kindZumCode: probeKindZumCode,
  gradeScale: NT9_SCALE,
  kiRegeln: NT9_REGELN,
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  tests: NT9PROBEN,
  hashSecret: process.env.VOKABELTEST_SECRET || TEACHER_PASSWORD + "|grumi",
  askAnthropic: askKiMitErsatz
});

// --- NT 9M/9R: KI-Rueckmeldung zu offenen Aufgaben ueber organische Rohstoffe ---
const { registerKohlenstoffRoutes } = require("./kohlenstoff");
registerKohlenstoffRoutes(app, { askAnthropic });

// --- NT 7M: KI-Rueckmeldung zu offenen Uebungsaufgaben im Lernmodul Luft ---
const { registerNt7UebungRoutes } = require("./nt7-uebung");
registerNt7UebungRoutes(app, { askAnthropic });
// NT 9M/9R Modul 2 (Biodiesel, Stärke, Nachhaltigkeit): gleiche Rückmeldung mit Tipp, eigene Route
// --- Informatik 8 (8M und 8R), Ausbau 2026/27: Proben 1 bis 5 je Zug, dieselbe Technik wie Informatik 7 ---
// (Die bisherige Probe „Digitaler Informationsaustausch“ läuft weiter unter /api/informatik8.)
const inf8Proben = registerNt7Routes(app, {
  prefix: "/api/inf8",
  datei: "inf8-proben.json",
  tests: require("./inf8-fragen"),
  fach: "Informatik",
  stufe: 8,
  service: "inf8-proben",
  csvName: "informatik8-proben.csv",
  dataDir: DATA_DIR,
  kindZumCode: probeKindZumCode,
  teacherPassword: TEACHER_PASSWORD,
  askAnthropic: askAnthropic
});

registerNt7UebungRoutes(app, { askAnthropic, route: "/api/nt9/uebung/feedback", klasse: "Klasse 9", thema: "Organische Rohstoffe (Kohlenstoff, Holz und Zellstoff, Raps, Biodiesel, Stärke, Nachhaltigkeit)" });

// NT 9M/9R Organische Rohstoffe: Anmeldung mit Code und Lernfortschritt fuer die Lehrkraft
// (dauerhaft in Upstash Redis, wenn UPSTASH_REDIS_REST_URL und UPSTASH_REDIS_REST_TOKEN gesetzt sind)
// Fortbildungs-Codes 010 bis 069 (Klassen 7zM … 9z, alles offen) – FORTBILDUNG_CODES=aus schaltet sie ab
const { registerNt9FortschrittRoutes, fortbildungAn } = require("./nt9-fortschritt");
const FORTBILDUNG = fortbildungAn(process.env);
const nt9Fortschritt = registerNt9FortschrittRoutes(app, { dataDir: DATA_DIR, teacherPassword: TEACHER_PASSWORD, fortbildung: FORTBILDUNG });

// Informatik 7: KI-Rückmeldung zu offenen Übungsaufgaben (ein kurzer Hinweis, nicht die Lösung)
registerNt7UebungRoutes(app, { askAnthropic, route: "/api/inf7/uebung/feedback", klasse: "Klasse 7", fach: "Informatik", thema: "Informatik (Internet und Sicherheit, Netzwerke, digitale Bilder, Vektorgrafik, Programmieren mit Scratch)" });

// Informatik 8: KI-Rückmeldung zu offenen Übungsaufgaben (ein kurzer Hinweis, nicht die Lösung)
registerNt7UebungRoutes(app, { askAnthropic, route: "/api/inf8/uebung/feedback", klasse: "Klasse 8", fach: "Informatik", thema: "Informatik (digitale Informationssysteme, Datenschutz und Big Data, Tabellenkalkulation mit Excel, Programmieren mit Scratch)" });

// Informatik 8: Excel-Aufträge – das Kind lädt seine gespeicherte Tabelle hoch, ein Prüfprogramm prüft die Punkte
// exakt, die KI schreibt die Rückmeldung (wie bei der Filius-Prüfung).
// Ist das Kind mit seinem Code angemeldet, wird die Datei für die Lehrkraft aufbewahrt (abgaben.js: ohne Namen,
// in der Datenbank der Proben; ansehen in der Verwaltung). Ohne Code wird nichts gespeichert.
const { abgabenSpeicher, abgabeMerker, registerAbgabenRoutes } = require("./abgaben");
const inf8Abgaben = abgabenSpeicher({ kurs: "inf8", dataDir: DATA_DIR });
const inf8Merke = abgabeMerker({ speicher: inf8Abgaben, stufe: 8, kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req) });
const { registerExcelPruefung } = require("./excelpruefung");
registerExcelPruefung(app, { askAnthropic, prefix: "/api/inf8", klasse: "8. Klasse", aufgaben: require("./inf8-excel-aufgaben"), merke: inf8Merke });
// Informatik 8: Scratch-Aufträge – gespeichertes Projekt (.sb3) hochladen, Prüfprogramm prüft exakt, KI schreibt die Rückmeldung
const { registerScratchPruefung } = require("./scratchpruefung");
registerScratchPruefung(app, { askAnthropic, prefix: "/api/inf8", klasse: "8. Klasse", merke: inf8Merke });
registerAbgabenRoutes(app, { prefix: "/api/inf8", stufe: 8, teacherPassword: TEACHER_PASSWORD, speicher: inf8Abgaben,
  excelAufgaben: require("./inf8-excel-aufgaben"), scratchModul: require("./inf8-scratch-aufgaben") });

// --- Informatik 9 (9M und 9R gemeinsam), Ausbau 2026/27: fünf Module, fünf Proben. R9 und M9 lernen dasselbe und
// schreiben dieselben Proben – Notenschlüssel R für beide (notenzug: 50 % = Note 3). Die Kennungen inf9-p<N>-r und
// inf9-p<N>-m haben denselben Inhalt; es gibt zwei, damit die Lehrkraft je Klasse getrennt freischalten kann.
// (Der bisherige Filius-Kurs läuft weiter unter /api/netzwerktest und /api/filiuspruefung.)
const inf9Proben = registerNt7Routes(app, {
  prefix: "/api/inf9",
  datei: "inf9-proben.json",
  tests: require("./inf9-fragen"),
  fach: "Informatik",
  stufe: 9,
  notenzug: "R",
  service: "inf9-proben",
  csvName: "informatik9-proben.csv",
  dataDir: DATA_DIR,
  kindZumCode: probeKindZumCode,
  teacherPassword: TEACHER_PASSWORD,
  askAnthropic: askAnthropic,
  // Probe 1b: die Filius-Aufgabe übernimmt die beste Abgabe aus der Einheit N1 (filius-modul.js, Abgaben-Speicher inf9)
  modulAbgabe: (student, kennung) => {
    const klasse = require("./nt9-fortschritt").klasseNorm(student && student.klasse);
    return klasse ? inf9Abgaben.hole(klasse, String(student.code), kennung) : null;
  }
});
// Informatik 9: KI-Rückmeldung zu offenen Übungsaufgaben (ein kurzer Hinweis, nicht die Lösung)
registerNt7UebungRoutes(app, { askAnthropic, route: "/api/inf9/uebung/feedback", klasse: "Klasse 9", fach: "Informatik", thema: "Informatik (Netzwerke mit Filius, Internet: URL, DNS, HTTP und HTTPS, Tabellenkalkulation mit Excel: Funktionen und Diagramme, Programmieren mit Scratch)" });
// Informatik 9: Excel- und Scratch-Aufträge hochladen (wie Informatik 8); mit Code wird die Datei für die Lehrkraft aufbewahrt
const inf9Abgaben = abgabenSpeicher({ kurs: "inf9", dataDir: DATA_DIR });
const inf9Merke = abgabeMerker({ speicher: inf9Abgaben, stufe: 9, kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req) });
registerExcelPruefung(app, { askAnthropic, prefix: "/api/inf9", klasse: "9. Klasse", aufgaben: require("./inf9-excel-aufgaben"), merke: inf9Merke });
registerScratchPruefung(app, { askAnthropic, prefix: "/api/inf9", klasse: "9. Klasse", modul: require("./inf9-scratch-aufgaben"), merke: inf9Merke });
// Informatik 9: Filius-Aufträge in den Einheiten (N1: Netz eines Ladens) – sofort bewertet (Prüfprogramm + KI), mit Code
// aufbewahrt (beste Abgabe zählt); die Punkte übernimmt Probe 1b (nt7.js, ausModul)
const { registerFiliusModulPruefung } = require("./filius-modul");
registerFiliusModulPruefung(app, { askAnthropic, prefix: "/api/inf9", aufgaben: require("./inf9-filius-aufgaben").AUFGABEN, speicher: inf9Abgaben, stufe: 9,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req), klasseNorm: require("./nt9-fortschritt").klasseNorm });
registerAbgabenRoutes(app, { prefix: "/api/inf9", stufe: 9, teacherPassword: TEACHER_PASSWORD, speicher: inf9Abgaben,
  excelAufgaben: require("./inf9-excel-aufgaben"), scratchModul: require("./inf9-scratch-aufgaben"), filiusAufgaben: require("./inf9-filius-aufgaben").AUFGABEN });

// --- NT 8 (8M und 8R): je Themenbereich eine Probe, R8/M8 × Variante A und Nachschreibprobe B (nt8-block-*.js).
// Dieselbe Technik wie die NT-7-Proben, dazu: Beginn und Zwischenstand auf dem Server (sitzung), weitere Aufgabenarten
// samt Bauaufgaben im NT-Labor und Korrektur jeder Aufgabe durch die Lehrkraft (erweitert). Kein zweites System. ---
const nt8Proben = registerNt7Routes(app, {
  prefix: "/api/nt8",
  datei: "nt8-proben.json",
  tests: require("./nt8-fragen"),
  fach: "Natur-und-Technik",
  stufe: 8,
  service: "nt8-proben",
  csvName: "nt8-proben.csv",
  erweitert: true,
  sitzung: true,
  dataDir: DATA_DIR,
  kindZumCode: probeKindZumCode,
  teacherPassword: TEACHER_PASSWORD,
  askAnthropic: askAnthropic
});
// NT 8: KI-Rückmeldung zu offenen Übungsaufgaben der Lernmodule und der Probe-Vorbereitung (ein kurzer Hinweis, nicht die Lösung)
registerNt7UebungRoutes(app, { askAnthropic, route: "/api/nt8/uebung/feedback", klasse: "Klasse 8", thema: "Natur und Technik 8 (Magnetismus, Induktion, Energie, Mensch und Gesundheit, Atome und Ionen, chemische Reaktionen, Säuren, Laugen und Salze)" });
// GPG 8: KI-Rückmeldung zu offenen Aufgaben der Lernmodule (ein kurzer Hinweis, nicht die Lösung)
registerNt7UebungRoutes(app, { askAnthropic, route: "/api/gpg8/uebung/feedback", klasse: "Klasse 8", fach: "Geschichte/Politik/Geographie", thema: "Geschichte/Politik/Geographie 8 (Nordamerika, USA und Energie, Weimarer Republik, NS-Diktatur und Zweiter Weltkrieg, Widerstand und Nachkriegszeit, Grundrechte und Gesetzgebung, politische Teilhabe und Sozialstaat, Landwirtschaft und Nachhaltigkeit)" });

// --- NT 7: Themen und Module je Klasse freischalten (Übersicht 7M/NT, Verwaltung „Natur und Technik“) ---
const { registerNt7FreigabeRoutes } = require("./nt7-freigabe");
registerNt7FreigabeRoutes(app, {
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});
// --- Informatik 7: Module und Einheiten je Klasse freischalten (Übersicht 7M/Informatik, Verwaltung „Informatik“) ---
registerNt7FreigabeRoutes(app, {
  prefix: "/api/inf7",
  datei: "inf7-freigabe.json",
  name: "Informatik-7-Freigabe",
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});
// --- Informatik 8: Module und Einheiten je Klasse freischalten (Übersicht 8M/Informatik, Verwaltung „Informatik“) ---
registerNt7FreigabeRoutes(app, {
  prefix: "/api/inf8",
  datei: "inf8-freigabe.json",
  name: "Informatik-8-Freigabe",
  stufe: 8,
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});
// --- Informatik 9: Module und Einheiten je Klasse freischalten (Übersicht 9M/Informatik, Verwaltung „Informatik“) ---
registerNt7FreigabeRoutes(app, {
  prefix: "/api/inf9",
  datei: "inf9-freigabe.json",
  name: "Informatik-9-Freigabe",
  stufe: 9,
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});
// --- NT 8: Themenbereiche und Module je Klasse freischalten (Übersichten 8M/NT und 8R/NT, Verwaltung „Natur und Technik“) ---
registerNt7FreigabeRoutes(app, {
  prefix: "/api/nt8",
  datei: "nt8-freigabe.json",
  name: "NT-8-Freigabe",
  stufe: 8,
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});
// --- GPG 8: Themenbereiche und Module je Klasse freischalten (Übersichten 8M/GPG und 8R/GPG, Verwaltung „GPG“) ---
registerNt7FreigabeRoutes(app, {
  prefix: "/api/gpg8",
  datei: "gpg8-freigabe.json",
  name: "GPG-8-Freigabe",
  stufe: 8,
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});
// --- Deutsch 7: Themenbereiche und Module je Klasse freischalten (Übersicht 7M/Deutsch, Verwaltung „Deutsch“) ---
registerNt7FreigabeRoutes(app, {
  prefix: "/api/d7",
  datei: "d7-freigabe.json",
  name: "Deutsch-7-Freigabe",
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});

// --- Englisch 7, 8 und 9: Units und Seiten je Klasse freischalten (Übersichten 7/Englisch_7, 8R/Englisch,
// 9M/Englisch_9, 9R/Englisch; Verwaltung „Englisch“). 9M und 9R teilen sich /api/e9 – der Stand ist je Klasse. ---
[7, 8, 9].forEach((stufe) => registerNt7FreigabeRoutes(app, {
  prefix: "/api/e" + stufe,
  datei: "e" + stufe + "-freigabe.json",
  name: "Englisch-" + stufe + "-Freigabe",
  stufe,
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
}));

// --- NT 9: Themenbereiche und Seiten je Klasse sperren oder freischalten (Übersichten 9M/NT_9 und 9R/NT_9, Verwaltung
// „Natur und Technik“). Die Seiten sind von sich aus offen; gespeichert wird nur, was die Lehrkraft setzt. ---
registerNt7FreigabeRoutes(app, {
  prefix: "/api/n9",
  datei: "n9-freigabe.json",
  name: "NT-9-Freigabe",
  stufe: 9,
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});

// --- Deutsch 7: Proben 1 bis 8 (je R7/M7, Variante A und Nachschreiber-Variante B). Die KI korrigiert vor, die
// Lehrkraft prüft und gibt die korrigierte Probe an das Kind zurück (d7-proben.js). ---
const { registerD7ProbenRoutes } = require("./d7-proben");
const d7Proben = registerD7ProbenRoutes(app, {
  // feste Temperatur für jede KI-Bewertung der Probe („für alle Proben“, Lehrkraft 14.11.2026)
  temperatur: 0,
  dataDir: DATA_DIR,
  kindZumCode: probeKindZumCode,
  teacherPassword: TEACHER_PASSWORD,
  askAnthropic: askAnthropic
});
// --- Deutsch 7: Schreibtrainer der Lernmodule (Rückmeldung in fünf Teilen, Fassungen für die Lehrkraft aufbewahrt) ---
const { registerD7TexteRoutes } = require("./d7-texte");
registerD7TexteRoutes(app, {
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  askAnthropic: askAnthropic,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req),
  // Modul neu begonnen: Fassungen von davor kommen nicht mehr in das Schreibfeld zurück
  resetZeit: (code, modul) => nt9Fortschritt.resetZeit(code, modul)
});
// --- Deutsch 8 (8M und 8R): dieselben Bausteine wie Deutsch 7 mit stufe: 8 – Freischalten je Klasse (/api/d8),
// Proben 1 bis 8 je R8/M8 × A/B (/api/d8/proben, Daten in d8-proben/), Schreibtrainer (/api/d8/schreiben, /texte),
// Rückmeldung zu offenen Übungsaufgaben (/api/d8/uebung/feedback). Kein zweites System: nur andere Daten. ---
registerNt7FreigabeRoutes(app, {
  prefix: "/api/d8",
  datei: "d8-freigabe.json",
  name: "Deutsch-8-Freigabe",
  stufe: 8,
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});
const d8Proben = registerD7ProbenRoutes(app, {
  // feste Temperatur für jede KI-Bewertung der Probe („für alle Proben“, Lehrkraft 14.11.2026)
  temperatur: 0,
  dataDir: DATA_DIR,
  prefix: "/api/d8/proben",
  datei: "d8-proben.json",
  tests: require("./d8-proben-daten"),
  stufe: 8,
  // Deutsch 8: Zeit und Zwischenstand auf dem Server, Planung zu Schreibaufgaben, Fehlermarkierungen
  sitzung: true,
  marken: true,
  kindZumCode: probeKindZumCode,
  teacherPassword: TEACHER_PASSWORD,
  askAnthropic: askAnthropic
});
registerD7TexteRoutes(app, {
  dataDir: DATA_DIR,
  stufe: 8,
  teacherPassword: TEACHER_PASSWORD,
  askAnthropic: askAnthropic,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});
registerNt7UebungRoutes(app, { askAnthropic, route: "/api/d8/uebung/feedback", klasse: "Klasse 8", fach: "Deutsch", thema: "Deutsch (Lesen, Sachtexte und Medien, Argumentieren, Literatur und Textanalyse, Schreiben, Beruf und Kommunikation, Grammatik, Rechtschreibung)" });
// --- Englisch 9 (9R): Die Skill-Module (Listening, Reading, Speaking, Writing, Mediation, Quali-Fit) nutzen die Bausteine
// von Deutsch 7/8 mit. Schreibtrainer und Schülertexte: /api/e9/schreiben, /api/e9/texte (Datei e9-texte.json), Rückmeldung
// zu offenen Übungsaufgaben: /api/e9/uebung/feedback. Freischalten läuft wie bisher über /api/e9 (nt7-freigabe.js). ---
registerD7TexteRoutes(app, {
  dataDir: DATA_DIR,
  stufe: 9,
  fach: { kurz: "e", name: "Englisch" },
  teacherPassword: TEACHER_PASSWORD,
  askAnthropic: askAnthropic,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});
registerNt7UebungRoutes(app, { askAnthropic, route: "/api/e9/uebung/feedback", klasse: "Klasse 9", fach: "Englisch", sprache: "en", thema: "Englisch 9 (Australia, India, South Africa, New Zealand; Gesundheit und Dienstleistungen; Arbeitswelt und Bewerbung; Hören, Lesen, Schreiben, Sprachmittlung)" });
// --- Englisch 7 (7M/7R): Rückmeldung zu offenen Übungsaufgaben der Module mit den Deutsch-7-Bausteinen (seit 09.11.2026:
// Mediation in Unit 1 mit der Sprechblasen-Kette aus 9R/Englisch/e9-kit.js). Freischalten und Lernstand wie bisher über /api/e7. ---
registerNt7UebungRoutes(app, { askAnthropic, route: "/api/e7/uebung/feedback", klasse: "Klasse 7", fach: "Englisch", sprache: "en", thema: "Englisch 7 (England, Wales und Schottland, Irland, USA; Alltagssituationen wie Einkaufen, Fahrkarten, Essen bestellen, nach dem Weg fragen; Sprachmittlung)" });
// Englisch 7 (seit 14.11.2026, Ausbau Units 2–4): Schreibtrainer, Schreibwerkstatt und Schülertexte der Module wie bei
// Englisch 9 – /api/e7/schreiben, /api/e7/texte, Datei e7-texte.json (gespiegelt über das Präfix /api/e7).
registerD7TexteRoutes(app, {
  dataDir: DATA_DIR,
  stufe: 7,
  fach: { kurz: "e", name: "Englisch" },
  teacherPassword: TEACHER_PASSWORD,
  askAnthropic: askAnthropic,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});
// Englisch 9R: die großen Proben (eine je Unit, Variante A und Nachschreiber B) – dieselben Routen wie Deutsch 8
// (KI-Vorkorrektur, Lehrkraft prüft, Rückgabe; Sitzung mit Zeit und Zwischenstand, Fehlermarkierungen), dazu Hörtexte.
// Den Hörtext hören die Kinder nicht am eigenen Gerät: Die Lehrkraft spielt die Aufnahme in der Verwaltung für alle ab.
const e9Proben = registerD7ProbenRoutes(app, {
  // feste Temperatur für jede KI-Bewertung der Probe („für alle Proben“, Lehrkraft 14.11.2026)
  temperatur: 0,
  dataDir: DATA_DIR,
  prefix: "/api/e9/proben",
  datei: "e9-proben.json",
  tests: require("./e9-proben-daten"),
  stufe: 9,
  fach: { kurz: "e", name: "Englisch" },
  hoerZentral: true,
  hoerOrdner: path.join(__dirname, "e9-proben", "audio"),
  sitzung: true,
  marken: true,
  kindZumCode: probeKindZumCode,
  teacherPassword: TEACHER_PASSWORD,
  askAnthropic: askAnthropic
});
// Englisch 7 (7M/7R, seit 09.11.2026): die großen Proben – eine je Unit, dieselben Routen wie Englisch 9 (KI-Vorkorrektur,
// Lehrkraft prüft, Rückgabe, Sitzung, Fehlermarkierungen, Hörtext zentral). Je Probe zwei Fassungen e7-p<nr>-r-a und
// e7-p<nr>-m-a mit denselben Aufgaben: freigeschaltet wird je Klasse, die Note folgt dem Zug (M 50 % = 4, R 50 % = 3).
const e7Proben = registerD7ProbenRoutes(app, {
  dataDir: DATA_DIR,
  prefix: "/api/e7/proben",
  datei: "e7-proben.json",
  tests: require("./e7-proben-daten"),
  stufe: 7,
  fach: { kurz: "e", name: "Englisch" },
  hoerZentral: true,
  hoerOrdner: path.join(__dirname, "e7-proben", "audio"),
  sitzung: true,
  marken: true,
  // Wünsche der Lehrkraft vom 09.11.2026 (nur Englisch 7): Die KI streicht Falsches durch und schreibt die Verbesserung
  // daneben; bei Notenschutz (LRS) prüft sie falsche Eintragungen in Feldern – nur die Schreibweise falsch = volle Punkte.
  ausbessern: true,
  lrsFelder: true,
  // „reinkopieren ist verboten und wird protokolliert“: Einfügen bleibt gesperrt, jeder Versuch wird festgehalten, keine Note 6
  // (seit 24.11.2026 für alle Deutsch- und Englisch-Proben, probe-regel.js REGEL_VERMERK)
  kopierenNurVermerk: true,
  // „die ki soll mit einheitlicher temperatur die probe auswerten“ (14.11.2026): jede Bewertung mit Temperatur 0
  temperatur: 0,
  kindZumCode: probeKindZumCode,
  teacherPassword: TEACHER_PASSWORD,
  askAnthropic: askAnthropic
});
// Deutsch 7: KI-Rückmeldung zu offenen Übungsaufgaben der Lernmodule (ein kurzer Hinweis, nicht die Lösung)
// nachsicht: Die KI lässt mehr durch (Wunsch vom 12.10.2026, erst nur Deutsch 7) – der Kern genügt.
registerNt7UebungRoutes(app, { askAnthropic, route: "/api/d7/uebung/feedback", klasse: "Klasse 7", fach: "Deutsch", nachsicht: true, thema: "Deutsch (Erzählen, Sachtexte, Argumentieren, Literatur und Medien, Grammatik, Rechtschreibung)" });

// --- Klassenbereich der Startseite: Hausaufgabenheft und Klassenrat-Briefkasten (die KI prüft jede Nachricht) ---
const { registerKlasseRoutes } = require("./klasse");
registerKlasseRoutes(app, {
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  askKi: (system, user, maxTokens) => askKiMitErsatz(system, user, maxTokens, { milde: false }),
  kalenderTermine: (klasse) => probenKalender.heft(klasse),
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});

// --- SCHILF „GRUMI selbst bauen“: Umfrage fuer das Kollegium (kollegium/schilf.html), nur mit dem Schluessel aus dem
// QR-Code des Aushangs; Probe-Codes reihum aus der Fortbildungsklasse 7zM (011 … 019, 010) ---
const { registerSchilfRoutes } = require("./schilf");
const { lehrerCode: schilfLehrerCode } = require("./nt9-fortschritt");
registerSchilfRoutes(app, {
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  lehrerCode: () => schilfLehrerCode(process.env),
  probeCodes: FORTBILDUNG ? ["011", "012", "013", "014", "015", "016", "017", "018", "019", "010"] : []
});

// Gemeinsamer Probenkalender: eigene Lehrkraft-Zugaenge, Klassenansicht ueber den vorhandenen Code.
const { registerKalenderRoutes } = require("./kalender/server/kalender");
const { upstashZugang: kalenderUpstash } = require("./nt9-fortschritt");
const probenKalender = registerKalenderRoutes(app, {
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  redis: kalenderUpstash(process.env, "UPSTASH_grumiproben", "UPSTASH_grumiproben_token"),
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req),
  klassenLaden: () => nt9Fortschritt.klassenLaden()
});

// --- Sprachfahnen (zuerst Informatik 8): Lernseiten auf Englisch, Ukrainisch, Ungarisch, Kroatisch – die KI übersetzt
// jedes Textstück einmal, danach kommt es aus dem Speicher (uebersetzungen-<sprache>.json, nach Upstash gespiegelt) ---
const { registerUebersetzen } = require("./uebersetzen");
registerUebersetzen(app, {
  dataDir: DATA_DIR,
  askKi: (system, user, maxTokens) => askKiMitErsatz(system, user, maxTokens, { milde: false }),
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});

// --- Deutsch 9M/9R Grammatik: KI-Zweitmeinung, wenn eine Umformung von der Lösung abweicht (nur mit Code) ---
const { registerDeutsch9GrammatikRoutes } = require("./deutsch9-grammatik");
registerDeutsch9GrammatikRoutes(app, {
  askKi: askKiMitErsatz,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});

// --- Informatik 9: KI-Lernhilfe unter jeder Aufgabe (kleiner Tipp, konkreter Hinweis, Schritt für Schritt – nie die Lösung) ---
const { registerInf9HilfeRoutes } = require("./inf9-hilfe");
registerInf9HilfeRoutes(app, {
  askKi: askKiMitErsatz,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});

// --- Englisch 9R/9M Schreiben: Blogpost mit KI-Korrektur, Punkten und Note nach dem Zug des Kindes (nur mit Code) ---
const { registerE9SchreibenRoutes } = require("./e9-schreiben");
registerE9SchreibenRoutes(app, {
  askKi: askKiMitErsatz,
  // unterschreibt die Belege (gleicher Text = gleiche Note); fest, damit Belege einen Neustart überstehen
  geheim: (process.env.VOKABELTEST_SECRET || TEACHER_PASSWORD + "|grumi") + "|englisch-schreiben",
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});

// --- NT 9M/9R Modul 7: Diskussionsrunde zum Erdöl (allein gegen KI-Rollen oder 2 bis 4 Kinder am Tisch) ---
const { registerNt9DiskussionRoutes } = require("./nt9-diskussion");
registerNt9DiskussionRoutes(app, {
  askAnthropic: askKiMitErsatz,
  kindZumCode: (code, req) => nt9Fortschritt.kindZumCode(code, req)
});

// --- Grammatik Englisch 9R/9M, 7R/7M und 8M (Grammatikproben + Kurztests, KI-Bewertung; R 50 % = Note 3, M 50 % = Note 4) ---
const { registerGrammatik9rRoutes } = require("./grammatik9r");
const { TESTS: GRAMMATIK9R } = require("./grammatik9r-daten");
const { TESTS: GRAMMATIK7 } = require("./grammatik7-daten");
// Englisch 8M: je Unit zwei kleine Grammatikproben (e8m-u<N>-gp1, -gp2)
const { TESTS: GRAMMATIK8M } = require("./grammatik8m-daten");
const grammatik = registerGrammatik9rRoutes(app, {
  dataDir: DATA_DIR,
  kindZumCode: probeKindZumCode,
  teacherPassword: TEACHER_PASSWORD,
  tests: { ...GRAMMATIK9R, ...GRAMMATIK7, ...GRAMMATIK8M },
  hashSecret: process.env.VOKABELTEST_SECRET || TEACHER_PASSWORD + "|grumi",
  askAnthropic: askAnthropic
});

// --- Notenuebersicht je Klasse: alle Proben mit Code (fuer proben-verwalten.html) ---
const { registerProbenNotenRoutes } = require("./proben-noten");
const PROBEN_QUELLEN = [
    { modul: "vokabeltest", fach: "Englisch", abgaben: vokabeltest.abgaben, schluessel: vokabeltest.schluessel },
    { modul: "grammatik9r", fach: "Englisch", abgaben: grammatik.abgaben, schluessel: grammatik.schluessel },
    { modul: "nt7", fach: "NT", abgaben: nt7Proben.abgaben, schluessel: nt7Proben.schluessel },
    { modul: "nt8", fach: "NT", abgaben: nt8Proben.abgaben, schluessel: nt8Proben.schluessel },
    { modul: "d7proben", fach: "Deutsch", abgaben: d7Proben.abgaben, schluessel: d7Proben.schluessel },
    { modul: "d8proben", fach: "Deutsch", abgaben: d8Proben.abgaben, schluessel: d8Proben.schluessel },
    { modul: "e9proben", fach: "Englisch", abgaben: e9Proben.abgaben, schluessel: e9Proben.schluessel },
    { modul: "e7proben", fach: "Englisch", abgaben: e7Proben.abgaben, schluessel: e7Proben.schluessel },
    { modul: "infoaustausch", fach: "Informatik", abgaben: infoaustausch.abgaben, schluessel: infoaustausch.schluessel },
    { modul: "inf7", fach: "Informatik", abgaben: inf7Proben.abgaben, schluessel: inf7Proben.schluessel },
    { modul: "informatik8", fach: "Informatik", abgaben: informatik8.abgaben, schluessel: informatik8.schluessel },
    { modul: "inf8", fach: "Informatik", abgaben: inf8Proben.abgaben, schluessel: inf8Proben.schluessel },
    { modul: "inf9", fach: "Informatik", abgaben: inf9Proben.abgaben, schluessel: inf9Proben.schluessel },
    { modul: "nt9probe", fach: "NT", abgaben: nt9Probe.abgaben, schluessel: nt9Probe.schluessel },
    { modul: "netzwerktest", fach: "Informatik", abgaben: netzwerktest.abgaben, schluessel: netzwerktest.schluessel },
    { modul: "filiuspruefung", fach: "Informatik", abgaben: filiuspruefung.abgaben, schluessel: filiuspruefung.schluessel }
];
// --- Korrigierte Proben an die Kinder zurückgeben (alle Fächer): Startseite „Zurückbekommen“, Korrekturseite, Druck ---
// Papierproben: Korrekturblatt als PDF je Kind (ohne Namen), steht mit unter „Zurückbekommen“ (papierproben.js)
const { registerPapierprobenRoutes } = require("./papierproben");
const papierproben = registerPapierprobenRoutes(app, {
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  kindZumCode: probeKindZumCode
});
const { registerProbenRueckgabeRoutes } = require("./proben-rueckgabe");
const probenRueckgabe = registerProbenRueckgabeRoutes(app, {
  dataDir: DATA_DIR,
  teacherPassword: TEACHER_PASSWORD,
  kindZumCode: probeKindZumCode,
  quellen: PROBEN_QUELLEN,
  zusatz: (kind) => papierproben.meine(kind)
});
registerProbenNotenRoutes(app, {
  teacherPassword: TEACHER_PASSWORD,
  kindZumCode: (code) => nt9Fortschritt.kindZumCode(code),
  quellen: PROBEN_QUELLEN,
  rueckgabe: (modul, abgabe) => probenRueckgabe.stand(modul, abgabe)
});

// --- Vorschau jeder Probe für die Lehrkraft (Verwaltung: „Vorschau · PDF“). Eine Route für alle Probenarten; sie
// liest nur die Aufgaben und ändert nichts an Freischaltung oder Abgaben. Die Namen entsprechen js/proben-module.js. ---
const { registerProbenVorschau } = require("./proben-vorschau");
const probenVorschau = registerProbenVorschau(app, {
  teacherPassword: TEACHER_PASSWORD,
  quellen: {
    vokabeltest: { form: "vokabel", tests: VOKABELTESTS },
    grammatik9r: { form: "grammatik", tests: { ...GRAMMATIK9R, ...GRAMMATIK7, ...GRAMMATIK8M } },
    nt7: { form: "nt", tests: require("./nt7-fragen") },
    nt8: { form: "nt", tests: require("./nt8-fragen") },
    inf7: { form: "nt", tests: require("./inf7-fragen") },
    inf8: { form: "nt", tests: require("./inf8-fragen") },
    inf9: { form: "nt", tests: require("./inf9-fragen") },
    d7proben: { form: "deutsch", tests: require("./d7-proben-daten") },
    d8proben: { form: "deutsch", tests: require("./d8-proben-daten") },
    e9proben: { form: "deutsch", tests: require("./e9-proben-daten") },
    e7proben: { form: "deutsch", tests: require("./e7-proben-daten") },
    infoaustausch: { form: "info", tests: INFOTESTS },
    nt9probe: { form: "info", tests: NT9PROBEN },
    netzwerktest: { form: "info", tests: NETZWERKTESTS },
    filiuspruefung: { form: "info", tests: FILIUSPRUEFUNGEN }
  }
});

// Aufgabenlösungen und Schülerdaten dürfen nicht über den statischen Dateiserver erreichbar sein – auch nicht über
// Umwege in der Adresse wie /%62ackend/… (statisch.js prüft den Ort der Datei, nicht die Schreibweise der Adresse).
const { geschuetzterDateiserver } = require("./statisch");
app.use(geschuetzterDateiserver(STATIC_ROOT, path.join(__dirname, "..")));

if (PICTURE_BASED_TALK_ROOT) {
  app.use("/picture-based-talk", express.static(PICTURE_BASED_TALK_ROOT));
}

app.get("/api/picture-based-talk/images", (_req, res) => {
  if (!PICTURE_BASED_TALK_ROOT) {
    return res.status(404).json({ ok: false, error: "picture_based_talk_not_found" });
  }

  const files = fs.readdirSync(PICTURE_BASED_TALK_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => /\.(png|jpe?g|webp|gif|svg)$/i.test(name));

  const images = files.map((name) => ({
    name,
    url: `/picture-based-talk/${encodeURIComponent(name)}`
  }));

  return res.json({ ok: true, images });
});

app.get("/", (_req, res) => {
  const indexAtRoot = path.join(STATIC_ROOT, "index.html");
  if (fs.existsSync(indexAtRoot)) return res.sendFile(indexAtRoot);
  return res.send("Englisch 9 hint server laeuft. OK");
});

// Diagnose: prueft mit einer Mini-Anfrage, ob die Anthropic-KI antwortet (Ergebnis 10 min zwischengespeichert, ohne Schluessel)
let aiCheckCache = null;
app.get("/api/health/ai", async (_req, res) => {
  if (aiCheckCache && Date.now() - aiCheckCache.at < 10 * 60 * 1000) return res.json(aiCheckCache.result);
  const results = [];
  for (const model of uniqueModels([ANTHROPIC_MODEL_HAIKU, "claude-haiku-4-5", ANTHROPIC_MODEL])) {
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model, max_tokens: 5, messages: [{ role: "user", content: "Antworte nur mit OK." }] })
      });
      const raw = await response.text();
      let message = "";
      try { const data = JSON.parse(raw); message = data?.error?.message || data?.error?.type || ""; } catch (_error) { message = raw.slice(0, 120); }
      results.push({ model, status: response.status, ok: response.ok, error: response.ok ? "" : String(message).slice(0, 160) });
    } catch (error) {
      results.push({ model, status: 0, ok: false, error: String(error.message || error).slice(0, 160) });
    }
  }
  const result = { ok: results.some((item) => item.ok), keyConfigured: Boolean(ANTHROPIC_API_KEY), results, time: new Date().toISOString() };
  aiCheckCache = { at: Date.now(), result };
  return res.json(result);
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "englisch_9",
    version: "2026-12-17-notenschluessel-punkte",
    // Ohne eigenes Passwort bei Render gälte das Ersatz-Passwort aus dem Quelltext – dann wären alle Lehrerseiten offen
    lehrerPasswortGesetzt: Boolean(process.env.TEACHER_PASSWORD),
    // Probenarten, die die Verwaltung als Vorschau zeigen kann (/api/proben/vorschau)
    probenVorschau: probenVorschau.module,
    nt9Fortschritt: nt9Fortschritt.store.art,
    // Fortbildungs-Codes für Lehrkräfte (nt9-fortschritt.js) an oder aus
    fortbildungCodes: FORTBILDUNG,
    probenSpeicher: probenSpeicher.art,
    kalenderHeft: true,
    kalenderDedupliziert: true,
    time: new Date().toISOString(),
    staticRoot: STATIC_ROOT,
    ai: {
      keyConfigured: Boolean(ANTHROPIC_API_KEY),
      model: ANTHROPIC_MODEL_HAIKU,
      ersatzModell: ANTHROPIC_MODEL,
      azureOpenAiConfigured: Boolean(AZURE_OPENAI_ENDPOINT && AZURE_OPENAI_API_KEY && AZURE_OPENAI_DEPLOYMENT),
      azureSpeechConfigured: Boolean(AZURE_SPEECH_KEY && AZURE_SPEECH_REGION),
      azureSpeechRegion: AZURE_SPEECH_REGION
    }
  });
});

const sessions = new Map();
const siteSessions = new Map();

app.post("/api/site/login", (req, res) => {
  const username = clean(req.body?.username);
  const password = clean(req.body?.password);

  if (username !== SITE_USERNAME || password !== SITE_PASSWORD) {
    return res.status(401).json({ ok: false, error: "Benutzername oder Passwort falsch." });
  }

  const token = uid("site");
  siteSessions.set(token, { createdAt: new Date().toISOString() });
  return res.json({ ok: true, token });
});

app.get("/api/site/verify", (req, res) => {
  const token = getAuthToken(req);
  if (!token || !siteSessions.has(token)) {
    return res.status(401).json({ ok: false, error: "Nicht autorisiert." });
  }
  return res.json({ ok: true });
});

app.post("/api/site/logout", (req, res) => {
  const token = getAuthToken(req);
  if (token) siteSessions.delete(token);
  return res.json({ ok: true });
});

app.post("/api/auth/login", (req, res) => {
  const firstName = clean(req.body?.firstName);
  const lastName = clean(req.body?.lastName);
  const className = clean(req.body?.className);
  const password = clean(req.body?.password);

  if (!firstName || !lastName || !className) {
    return res.status(400).json({ error: "Vorname, Name und Klasse sind erforderlich." });
  }
  if (password !== TEACHER_PASSWORD) {
    return res.status(401).json({ error: "Passwort ist falsch." });
  }

  const db = loadStudents();
  const normKey = normalizeKey(firstName, lastName, className);
  let student = db.students.find((s) => s.normKey === normKey);
  const now = new Date().toISOString();

  if (!student) {
    student = {
      id: uid("stu"),
      firstName,
      lastName,
      className,
      normKey,
      createdAt: now,
      lastLoginAt: now
    };
    db.students.push(student);
  } else {
    student.lastLoginAt = now;
  }

  saveStudents(db);

  const token = uid("tok");
  sessions.set(token, { studentId: student.id, createdAt: now });

  return res.json({
    ok: true,
    token,
    student: {
      id: student.id,
      firstName: student.firstName,
      lastName: student.lastName,
      className: student.className,
      displayName: `${student.firstName} ${student.lastName}`
    }
  });
});

app.post("/api/auth/logout", authRequired, (req, res) => {
  const token = getAuthToken(req);
  if (token) sessions.delete(token);
  return res.json({ ok: true });
});

app.get("/api/auth/me", authRequired, (req, res) => {
  return res.json({ ok: true, student: req.student });
});

app.post("/api/progress/record", authRequired, (req, res) => {
  const payload = req.body || {};
  const exerciseId = clean(payload.exerciseId);
  if (!exerciseId) {
    return res.status(400).json({ error: "exerciseId fehlt." });
  }

  const rec = {
    id: uid("prg"),
    studentId: req.student.id,
    exerciseId,
    exerciseName: clean(payload.exerciseName) || exerciseId,
    unit: clean(payload.unit) || "",
    category: clean(payload.category) || "",
    percent: clampPercent(payload.percent),
    score: numberOr(payload.score, null),
    total: numberOr(payload.total, null),
    completed: Boolean(payload.completed),
    durationSec: numberOr(payload.durationSec, null),
    meta: safeMeta(payload.meta),
    createdAt: new Date().toISOString()
  };

  const db = loadProgress();
  db.records.push(rec);
  saveProgress(db);

  return res.json({ ok: true, record: rec });
});

app.get("/api/progress/me", authRequired, (req, res) => {
  const db = loadProgress();
  const records = db.records.filter((r) => r.studentId === req.student.id);
  return res.json({ ok: true, records });
});

app.get("/api/progress/overview", authRequired, (req, res) => {
  const db = loadProgress();
  const records = db.records.filter((r) => r.studentId === req.student.id);
  return res.json({ ok: true, overview: buildStudentOverview(records), recordsCount: records.length });
});

app.post("/api/teacher/overview", (req, res) => {
  const password = clean(req.body?.password);
  if (password !== TEACHER_PASSWORD) {
    return res.status(401).json({ error: "Passwort ist falsch." });
  }

  const students = loadStudents().students;
  const allRecords = loadProgress().records;

  const byStudent = students.map((s) => {
    const records = allRecords.filter((r) => r.studentId === s.id);
    const ov = buildStudentOverview(records);
    return {
      student: {
        id: s.id,
        firstName: s.firstName,
        lastName: s.lastName,
        className: s.className
      },
      summary: {
        exercisesDone: ov.length,
        avgPercent: average(ov.map((x) => x.bestPercent)),
        completedExercises: ov.filter((x) => x.completed).length
      },
      exercises: ov
    };
  });

  return res.json({ ok: true, students: byStudent });
});

const VOCAB_LIBRARY = {
  unit3: {
    role_model: [
      { en: "honest", de: "ehrlich" },
      { en: "reliable", de: "zuverlaessig" },
      { en: "helpful", de: "hilfsbereit" },
      { en: "kind", de: "freundlich" },
      { en: "strong", de: "stark" },
      { en: "determined", de: "entschlossen" },
      { en: "considerate", de: "ruecksichtsvoll" },
      { en: "I admire ... because ...", de: "Ich bewundere ... weil ..." }
    ],
    accident: [
      { en: "witness", de: "Zeuge" },
      { en: "accident", de: "Unfall" },
      { en: "ambulance", de: "Krankenwagen" },
      { en: "I arrived at ...", de: "Ich kam um ... an." },
      { en: "before", de: "vor" },
      { en: "after", de: "nach" },
      { en: "at the time", de: "zu der Zeit" },
      { en: "Can you explain in more detail?", de: "Kannst du genauer erklaeren?" }
    ]
  },
  unit4: {
    intro: [
      { en: "careers", de: "Berufe" },
      { en: "advisor", de: "Berater; Beraterin" },
      { en: "volunteer", de: "Freiwilliger; Freiwillige" },
      { en: "emergency service", de: "Notdienst; Rettungsdienst" },
      { en: "health", de: "Gesundheit" },
      { en: "member", de: "Mitglied" },
      { en: "club", de: "Verein" },
      { en: "Maori", de: "Maori" }
    ],
    topic1: [
      { en: "suitability", de: "Eignung; Tauglichkeit" },
      { en: "to complete", de: "ausfuellen; machen" },
      { en: "result", de: "Ergebnis" },
      { en: "mechanic", de: "Mechaniker; Mechanikerin" },
      { en: "compromise", de: "Kompromiss" },
      { en: "conflict", de: "Konflikt; Auseinandersetzung" },
      { en: "support", de: "Unterstuetzung; Hilfe" },
      { en: "to take an exam", de: "eine Pruefung schreiben" }
    ],
    topic2: [
      { en: "retail", de: "Einzelhandel" },
      { en: "option", de: "Moeglichkeit; Option; Wahl" },
      { en: "shop assistant", de: "Verkaeufer; Verkaeuferin" },
      { en: "apprenticeship", de: "Ausbildung; Lehre" },
      { en: "supplier", de: "Zulieferer; Anbieter" },
      { en: "warehouse", de: "Lager; Lagerhalle" },
      { en: "to donate", de: "spenden; stiften" },
      { en: "to reduce", de: "reduzieren; verringern" }
    ],
    text: [
      { en: "chief", de: "Haeuptling" },
      { en: "to found", de: "gruenden" },
      { en: "although", de: "obwohl" },
      { en: "to feel sorry for", de: "Mitleid haben mit" },
      { en: "stingray", de: "Stachelrochen" },
      { en: "dolphin", de: "Delfin" },
      { en: "to point", de: "zeigen" },
      { en: "bottom", de: "Grund; Boden" }
    ],
    writing: [
      { en: "full-time", de: "Vollzeit" },
      { en: "excellent", de: "hervorragend; exzellent" },
      { en: "enquiry", de: "Anfrage" },
      { en: "qualified", de: "qualifiziert" },
      { en: "enclosed", de: "beigefuegt; anbei" },
      { en: "RE", de: "Betr." },
      { en: "certificate", de: "Zertifikat; Bescheinigung" },
      { en: "employer", de: "Arbeitgeber; Arbeitgeberin" }
    ]
  }
};

app.get("/api/vocab/options", authRequired, (_req, res) => {
  const units = Object.entries(VOCAB_LIBRARY).map(([unitKey, sections]) => ({
    unit: unitKey,
    sections: Object.entries(sections).map(([sectionKey, words]) => ({ section: sectionKey, count: words.length }))
  }));
  return res.json({ ok: true, units });
});

app.post("/api/vocab/generate", authRequired, (req, res) => {
  const unit = clean(req.body?.unit || "unit4").toLowerCase();
  const section = clean(req.body?.section || "all").toLowerCase();
  const direction = clean(req.body?.direction || "mixed").toLowerCase();
  const limit = Math.min(Math.max(Number(req.body?.limit || 20), 5), 120);

  const unitData = VOCAB_LIBRARY[unit];
  if (!unitData) return res.status(400).json({ error: "Unit nicht gefunden." });

  let pool = [];
  if (section === "all") Object.values(unitData).forEach((arr) => { pool = pool.concat(arr); });
  else pool = unitData[section] || [];

  if (!pool.length) return res.status(400).json({ error: "Kein Vokabelbereich gefunden." });

  const shuffled = shuffle(pool).slice(0, Math.min(limit, pool.length));
  const cards = shuffled.map((v) => {
    const dir = direction === "mixed" ? (Math.random() < 0.5 ? "en-de" : "de-en") : direction;
    const prompt = dir === "en-de" ? v.en : v.de;
    const solution = dir === "en-de" ? v.de : v.en;
    const answers = String(solution).split(/[;,]/).map((x) => x.trim()).filter(Boolean);

    return { id: uid("voc"), unit, section, direction: dir, prompt, answers, solution };
  });

  return res.json({ ok: true, cards, timerSec: 5 });
});

app.post("/api/vocab/example", async (req, res) => {
  try {
    const word = clean(req.body?.word);
    const meaning = clean(req.body?.meaning || "");
    const topic = clean(req.body?.topic || "topic2").toLowerCase();
    const level = clean(req.body?.level || "A2+");
    const providerRaw = clean(req.body?.provider || "anthropic").toLowerCase();
    const provider = providerRaw === "azure" ? "azure" : "anthropic";
    const sentenceModeRaw = clean(req.body?.sentenceMode || "mixed").toLowerCase();
    const allowedModes = new Set(["mixed", "daily", "definition", "paraphrase"]);
    const sentenceMode = allowedModes.has(sentenceModeRaw) ? sentenceModeRaw : "mixed";
    const modeForPrompt = sentenceMode === "mixed" ? ["daily", "definition", "paraphrase"][Math.floor(Math.random() * 3)] : sentenceMode;
    const variationSeed = String(req.body?.variationSeed || Date.now());
    const previousSentences = Array.isArray(req.body?.previousSentences)
      ? req.body.previousSentences.map((s) => String(s || "").trim()).filter(Boolean).slice(-8)
      : [];
    if (!word) return res.status(400).json({ error: "word fehlt." });

    let sentence = "";
    let source = "fallback";

    const system = [
      "You are an English teacher assistant for German grade 9 students.",
      "Write exactly one short and natural English example sentence.",
      "Use level as requested (A2, A2+, or B1).",
      "Keep it simple and school-friendly. Max 16 words.",
      "Use the given word exactly once.",
      "The sentence must match the real meaning of the word.",
      "Vary the wording each time.",
      "Do not repeat any previous sentence from the provided list.",
      "No list, no explanation, sentence only."
    ].join("\n");
    const userPrompt = `Word: ${word}\nMeaning hint (German): ${meaning || "-"}\nTopic: ${topic}\nLevel: ${level}\nSentence mode: ${modeForPrompt}\nVariation: ${variationSeed}\nPrevious: ${previousSentences.join(" || ") || "-"}`;

    if (provider === "anthropic") {
      if (ANTHROPIC_API_KEY) {
        try {
          const raw = await askAnthropic(system, userPrompt, 110);
          sentence = normalizeEnglishSentence(raw);
          source = sentence ? "anthropic" : source;
        } catch (aiError) {
          console.error("Anthropic-Fehler bei /api/vocab/example:", aiError.message);
        }
      }
      if (!sentence && AZURE_OPENAI_ENDPOINT && AZURE_OPENAI_API_KEY && AZURE_OPENAI_DEPLOYMENT) {
        try {
          const aiRaw = await askAzureOpenAI(system, userPrompt, 120);
          sentence = normalizeEnglishSentence(aiRaw);
          source = sentence ? "azure-openai-fallback" : source;
        } catch (aiError) {
          console.error("Azure-Fehler bei /api/vocab/example:", aiError.message);
        }
      }
    } else {
      if (AZURE_OPENAI_ENDPOINT && AZURE_OPENAI_API_KEY && AZURE_OPENAI_DEPLOYMENT) {
        try {
          const aiRaw = await askAzureOpenAI(system, userPrompt, 120);
          sentence = normalizeEnglishSentence(aiRaw);
          source = sentence ? "azure-openai" : source;
        } catch (aiError) {
          console.error("Azure-Fehler bei /api/vocab/example:", aiError.message);
        }
      }
      if (!sentence && ANTHROPIC_API_KEY) {
        try {
          const raw = await askAnthropic(system, userPrompt, 110);
          sentence = normalizeEnglishSentence(raw);
          source = sentence ? "anthropic-fallback" : source;
        } catch (aiError) {
          console.error("Anthropic-Fehler bei /api/vocab/example:", aiError.message);
        }
      }
    }

    if (!sentence) {
      sentence = buildFallbackExampleSentence(word, topic, level, previousSentences, modeForPrompt, meaning);
      source = "fallback";
    }

    return res.json({ ok: true, sentence, source });
  } catch (error) {
    console.error("Fehler bei /api/vocab/example:", error.message);
    const word = clean(req.body?.word || "word");
    const meaning = clean(req.body?.meaning || "");
    const topic = clean(req.body?.topic || "topic2").toLowerCase();
    const level = clean(req.body?.level || "A2+");
    const sentenceModeRaw = clean(req.body?.sentenceMode || "mixed").toLowerCase();
    const allowedModes = new Set(["mixed", "daily", "definition", "paraphrase"]);
    const sentenceMode = allowedModes.has(sentenceModeRaw) ? sentenceModeRaw : "mixed";
    const modeForPrompt = sentenceMode === "mixed" ? ["daily", "definition", "paraphrase"][Math.floor(Math.random() * 3)] : sentenceMode;
    const previousSentences = Array.isArray(req.body?.previousSentences)
      ? req.body.previousSentences.map((s) => String(s || "").trim()).filter(Boolean).slice(-8)
      : [];
    return res.status(200).json({ ok: true, sentence: buildFallbackExampleSentence(word, topic, level, previousSentences, modeForPrompt, meaning), source: "fallback-error" });
  }
});

/* ---------- Sprachausgabe (Azure) mit Zwischenspeicher ----------
   Jedes Wort wird nur einmal bei Azure erzeugt und danach aus dem Arbeitsspeicher geliefert
   (spart das Azure-Kontingent und ist sofort da). GET liefert dieselbe Datei mit langer
   Browser-Zwischenspeicherung. Erlaubt sind nur einige englische Stimmen und kurze Texte. */
const SPRECH_STIMMEN = new Set(["en-GB-SoniaNeural", "en-GB-RyanNeural", "en-US-JennyNeural", "en-US-GuyNeural", "en-GB-LibbyNeural"]);
const SPRECH_CACHE = new Map(); // "stimme|text" -> Buffer (älteste fliegen zuerst raus)
const SPRECH_CACHE_MAX = 2500;
const SPRECH_NEU_JE_IP = new Map(); // IP -> { n, bis } – neue Azure-Anfragen je Stunde
function sprechStimme(v) {
  const voice = clean(v || AZURE_SPEECH_VOICE || "en-GB-SoniaNeural");
  return SPRECH_STIMMEN.has(voice) ? voice : "en-GB-SoniaNeural";
}
async function azureSprechen(text, voice, ip) {
  const key = voice + "|" + text;
  const alt = SPRECH_CACHE.get(key);
  if (alt) { SPRECH_CACHE.delete(key); SPRECH_CACHE.set(key, alt); return alt; }
  const jetzt = Date.now(), e = SPRECH_NEU_JE_IP.get(ip);
  if (!e || e.bis < jetzt) SPRECH_NEU_JE_IP.set(ip, { n: 1, bis: jetzt + 3600000 });
  else if (++e.n > 400) { const err = new Error("zu_viele"); err.status = 429; throw err; }
  const ssml = `<speak version='1.0' xml:lang='en-US'><voice name='${escapeXml(voice)}'>${escapeXml(text)}</voice></speak>`;
  const endpoint = `https://${AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": AZURE_SPEECH_KEY,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
      "User-Agent": "englisch_9"
    },
    body: ssml
  });
  if (!response.ok) {
    const err = new Error("azure_speech_error");
    err.status = 502;
    err.detail = "Azure HTTP " + response.status + ": " + (await response.text()).replace(/\s+/g, " ").slice(0, 200);
    throw err;
  }
  const buf = Buffer.from(await response.arrayBuffer());
  SPRECH_CACHE.set(key, buf);
  if (SPRECH_CACHE.size > SPRECH_CACHE_MAX) SPRECH_CACHE.delete(SPRECH_CACHE.keys().next().value);
  return buf;
}
async function sprechAntwort(req, res, text, voiceRaw, langCache) {
  try {
    const t = clean(text).slice(0, 220);
    if (!t) return res.status(400).json({ error: "text fehlt." });
    if (!AZURE_SPEECH_KEY || !AZURE_SPEECH_REGION) return res.status(503).json({ error: "azure_speech_not_configured" });
    const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.ip || "?";
    const buf = await azureSprechen(t, sprechStimme(voiceRaw), ip);
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", langCache ? "public, max-age=2592000, immutable" : "no-store");
    return res.status(200).send(buf);
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ error: "zu_viele_anfragen" });
    console.error("Fehler bei /api/speech/speak:", error.message, error.detail || "");
    return res.status(error.status || 500).json({ error: "speech_failed", detail: error.detail || "" });
  }
}
app.post("/api/speech/speak", (req, res) => sprechAntwort(req, res, req.body?.text, req.body?.voice, false));
app.get("/api/speech/speak", (req, res) => sprechAntwort(req, res, req.query.text, req.query.voice, true));

const SYSTEM_PROMPT = `Du bist ein freundlicher Englischlehrer fuer eine 9. Klasse (Gymnasium, Bayern).

DEINE REGELN:
- Schreibe IMMER in vollstaendigen deutschen Saetzen (2-3 Saetze)
- Gib NIE die Loesung direkt an
- Erklaere WARUM die Grammatikregel so ist
- Benutze ermutigende Sprache
- Wenn der Schueler fast richtig liegt, sag das
- Maximal 60 Woerter`;

const ACCIDENT_PROMPT = `Du bist ein freundlicher Englischlehrer fuer eine 9. Klasse (Gymnasium, Bayern).
Thema: Talking about an accident - englische Dialogsituationen (Polizist / Zeuge).

REGELN:
- Schreibe auf Deutsch
- 2-4 Saetze
- Ermutigend und konkret
- Gib kurze Beispielsatz-Ideen auf Englisch
- Max. 80 Woerter`;

app.post("/api/hint", async (req, res) => {
  try {
    const studentAnswer = String(req.body?.studentAnswer ?? req.body?.userAnswer ?? "").trim();
    const correctAnswer = String(req.body?.correctAnswer ?? "").trim();
    const exerciseContext = String(req.body?.exerciseContext ?? req.body?.prompt ?? "").trim();
    const step = Number(req.body?.step || 1);

    if (!studentAnswer) return res.status(400).json({ error: "studentAnswer fehlt." });
    if (!ANTHROPIC_API_KEY || !correctAnswer) return res.json({ hint: buildStepHint(studentAnswer, step) });

    const userMessage = `Aufgabe/Kontext: "${exerciseContext}"
Schuelerantwort: "${studentAnswer}"
Richtige Antwort (nicht verraten!): "${correctAnswer}"
Gib einen hilfreichen Tipp auf Deutsch.`;

    const hint = await askAnthropic(SYSTEM_PROMPT, userMessage, 170);
    return res.json({ hint: hint || buildStepHint(studentAnswer, step) });
  } catch (error) {
    console.error("Fehler bei /api/hint:", error.message);
    return res.status(200).json({ hint: buildStepHint(String(req.body?.studentAnswer || req.body?.userAnswer || ""), Number(req.body?.step || 1)) });
  }
});

app.post("/api/hint-accident", async (req, res) => {
  try {
    const studentAnswer = String(req.body?.studentAnswer ?? req.body?.userAnswer ?? "").trim();
    const correctAnswer = String(req.body?.correctAnswer ?? "").trim();
    const exerciseContext = String(req.body?.exerciseContext ?? req.body?.prompt ?? "").trim();
    const step = Number(req.body?.step || 1);

    if (!studentAnswer) return res.status(400).json({ error: "studentAnswer fehlt." });
    if (!ANTHROPIC_API_KEY || !correctAnswer) return res.json({ hint: buildStepHint(studentAnswer, step) });

    const userMessage = `Aufgabe/Kontext: "${exerciseContext}"
Schuelerantwort: "${studentAnswer}"
Richtige Antwort (nicht verraten!): "${correctAnswer}"
Gib einen hilfreichen Tipp auf Deutsch.`;

    const hint = await askAnthropic(ACCIDENT_PROMPT, userMessage, 190);
    return res.json({ hint: hint || buildStepHint(studentAnswer, step) });
  } catch (error) {
    console.error("Fehler bei /api/hint-accident:", error.message);
    return res.status(200).json({ hint: buildStepHint(String(req.body?.studentAnswer || req.body?.userAnswer || ""), Number(req.body?.step || 1)) });
  }
});

app.post("/api/korrektur", async (req, res) => {
  try {
    const studentAnswer = String(req.body?.studentAnswer ?? req.body?.userAnswer ?? "").trim();
    if (studentAnswer.length < 3) return res.status(400).json({ error: "Text zu kurz." });

    if (!ANTHROPIC_API_KEY) {
      const suggestion = localGermanGrammarFix(studentAnswer);
      return res.json({ suggestion, corrected: suggestion, changes: "Lokale Korrektur ohne KI." });
    }

    const system = `Du bist ein Englischlehrer. Korrigiere den Text eines Schuelers (9. Klasse, Thema: Unfallbericht).
Antworte nur als JSON: {"corrected":"...","changes":"..."}`;
    const raw = await askAnthropic(system, studentAnswer, 420);

    let corrected = studentAnswer;
    let changes = "Korrektur durchgefuehrt.";

    if (raw) {
      try {
        const clean = raw.replace(/```json\s*/g, "").replace(/```/g, "").trim();
        const parsed = JSON.parse(clean);
        corrected = String(parsed.corrected || studentAnswer);
        changes = String(parsed.changes || changes);
      } catch (_e) {
        corrected = localGermanGrammarFix(studentAnswer);
        changes = raw;
      }
    }

    return res.json({ suggestion: corrected, corrected, changes });
  } catch (error) {
    console.error("Fehler bei /api/korrektur:", error.message);
    const studentAnswer = String(req.body?.studentAnswer ?? req.body?.userAnswer ?? "").trim();
    const suggestion = localGermanGrammarFix(studentAnswer);
    return res.status(200).json({ suggestion, corrected: suggestion, changes: "Fallback wegen Serverfehler." });
  }
});

app.post("/api/conversation", async (req, res) => {
  try {
    const studentMessage = String(req.body?.studentMessage ?? req.body?.message ?? "").trim();
    if (studentMessage.length < 2) return res.status(400).json({ error: "studentMessage fehlt." });

    if (!ANTHROPIC_API_KEY) {
      return res.json({
        reply: "Great start. Tell me one more detail about what you saw.",
        correction: "",
        hint: "Nutze einen kurzen Satz mit Zeitangabe (z.B. at 5 pm).",
        score: 1
      });
    }

    const system = `Du bist ein freundlicher Ranger in einem Nationalpark.
Du sprichst mit einem Schueler (Englisch Niveau A2).
Antworte exakt als JSON mit Feldern: reply, correction, hint, score.`;

    const raw = await askAnthropic(system, studentMessage, 320);
    if (!raw) {
      return res.json({
        reply: "Good effort. Can you describe the scene in one more sentence?",
        correction: "",
        hint: "Achte auf einfache Saetze in der Vergangenheit.",
        score: 1
      });
    }

    try {
      const clean = raw.replace(/```json\s*/g, "").replace(/```/g, "").trim();
      const parsed = JSON.parse(clean);
      return res.json({
        reply: String(parsed.reply || ""),
        correction: String(parsed.correction || ""),
        hint: String(parsed.hint || ""),
        score: Number(parsed.score === 0 ? 0 : 1)
      });
    } catch (_e) {
      return res.json({ reply: raw, correction: "", hint: "", score: 1 });
    }
  } catch (error) {
    console.error("Fehler bei /api/conversation:", error.message);
    return res.status(500).json({ error: "Serverfehler." });
  }
});

app.post("/api/mediation/hint", async (req, res) => {
  const userAnswer = String(req.body?.userAnswer ?? "").trim();
  const step = Number(req.body?.step || 1);
  if (!userAnswer) return res.json({ hint: "Bitte zuerst eine kurze Antwort eingeben." });
  return res.json({ hint: buildStepHint(userAnswer, step) });
});

app.post("/api/mediation/grammar", async (req, res) => {
  const userAnswer = String(req.body?.userAnswer ?? "").trim();
  return res.json({ suggestion: localGermanGrammarFix(userAnswer) });
});

app.post("/api/role-model/help", async (req, res) => {
  try {
    const userText = String(req.body?.userText ?? "").trim();
    if (userText.length < 5) return res.status(400).json({ hint: "Bitte schreibe zuerst einen kurzen Text." });

    if (!ANTHROPIC_API_KEY) {
      return res.json({ hint: "Fallback ohne KI-Key: Nutze mindestens 2 Eigenschaften und 1 because-Satz.", source: "fallback-no-key" });
    }

    const system = `Du bist ein freundlicher Englischlehrer fuer die 9. Klasse.
Gib kurzes Feedback zu einem Role-Model-Text.
- Antworte auf Deutsch in 2-3 Saetzen
- Keine komplette Musterloesung
- Nenne 1 Staerke und 1 naechsten Verbesserungsschritt`;

    const user = `Schuelertext:\n${userText}\n\nGib eine kurze KI-Hilfe.`;
    const hint = await askAnthropic(system, user, 190);

    return res.json({ hint: hint || "Guter Anfang. Ergaenze eine zweite Eigenschaft und einen klaren because-Satz.", source: "anthropic" });
  } catch (error) {
    console.error("Fehler bei /api/role-model/help:", error.message);
    return res.status(200).json({ hint: "KI gerade nicht erreichbar. Verbessere zuerst einen because-Satz.", source: "fallback-error" });
  }
});


app.post("/api/check-quality", async (req, res) => {
  try {
    const answer = String(req.body?.answer ?? req.body?.studentAnswer ?? "").trim();
    const task = String(req.body?.task ?? req.body?.context ?? "").trim();
    const minWords = Math.max(3, Number(req.body?.minWords || 6));
    const minSpelling = Math.max(70, Math.min(100, Number(req.body?.minSpelling || 90)));

    if (!answer) {
      return res.status(400).json({ error: "answer fehlt." });
    }

    const words = answer.split(/\s+/).filter(Boolean);
    const fallbackCorrect = words.length >= minWords && answer.length >= 20;

    if (!ANTHROPIC_API_KEY) {
      return res.json({
        ok: true,
        correct: fallbackCorrect,
        verdict: fallbackCorrect ? "Richtig" : "Noch nicht vollständig",
        reason: fallbackCorrect ? "Inhalt wirkt vollständig genug." : "Bitte noch etwas genauer und vollständiger antworten.",
        source: "fallback-no-key",
        spelling: fallbackCorrect ? 90 : 70
      });
    }

    const system = `Du bist Englischlehrer (9. Klasse).\nBewerte eine Schuelerantwort fair und wohlwollend.\nAntworte NUR als JSON: {"correct":true|false,"reason":"...","spelling":0-100}.\nRegeln:\n- correct=true, wenn die Antwort zur Aufgabe passt, die geforderte Zeitform stimmt und die Rechtschreibung ungefaehr bei minSpelling liegt. Einzelne Tippfehler sind kein Grund fuer correct=false.\n- Wenn Zeitform falsch ist (z.B. when ... come statt came), dann correct=false.\n- spelling ist deine geschaetzte Rechtschreib-Qualitaet in Prozent.`;

    const user = `Aufgabe: ${task || "Freie Antwort"}\nAntwort: ${answer}\nMindestwoerter: ${minWords}\nMindestrechtschreibung: ${minSpelling}%`;
    const raw = await askAnthropic(system, user, 180);

    let correct = fallbackCorrect;
    let spelling = fallbackCorrect ? 90 : 70;
    let reason = correct ? "Antwort wirkt gut und vollständig." : "Antwort ist noch nicht vollständig genug.";

    if (raw) {
      try {
        const clean = raw.replace(/```json\s*/g, "").replace(/```/g, "").trim();
        const parsed = JSON.parse(clean);
        const parsedSpelling = Number(parsed.spelling);
        spelling = Number.isFinite(parsedSpelling) ? Math.max(0, Math.min(100, parsedSpelling)) : spelling;
        correct = Boolean(parsed.correct) && spelling >= minSpelling;
        reason = String(parsed.reason || reason);
      } catch (_e) {
        // fallback remains active
      }
    }

    return res.json({
      ok: true,
      correct,
      verdict: correct ? "Richtig" : "Noch nicht vollständig",
      spelling,
      reason,
      source: "anthropic"
    });
  } catch (error) {
    console.error("Fehler bei /api/check-quality:", error.message);
    const answer = String(req.body?.answer ?? req.body?.studentAnswer ?? "").trim();
    const words = answer.split(/\s+/).filter(Boolean);
    const correct = words.length >= 6 && answer.length >= 20;
    return res.status(200).json({
      ok: true,
      correct,
      verdict: correct ? "Richtig" : "Noch nicht vollständig",
      spelling: correct ? 90 : 70,
      reason: correct ? "Antwort wirkt gut und vollständig." : "Bitte noch etwas genauer und vollständiger antworten.",
      source: "fallback-error"
    });
  }
});

const NT_APP8_TASKS = {
  A: {
    question: "Erklaere, wie ein Szintigramm erstellt wird.",
    modelAnswer: "Dem Patienten werden winzige Mengen radioaktiver Iod-Isotope in die Blutbahn gespritzt. Da sich die radioaktiven Isotope chemisch genauso verhalten wie normales Iod, gelangen sie in die Schilddruese und reichern sich dort an. Die radioaktiven Strahlen, die jetzt ausgesendet werden, koennen mit einem Messgeraet aufgezeichnet und am Computer zu einem Bild der Schilddruese zusammengesetzt werden. Dieses Abbild nennt man Szintigramm.",
    keyConcepts: ["iod-isotope", "blutbahn", "schilddruese", "messgeraet", "abbild/szintigramm"],
    criteria: [
      { id: "stoffgabe", concept: "iod-isotope/blutbahn", target: "radioaktive Iod-Isotope in die Blutbahn" },
      { id: "anreicherung", concept: "schilddruese", target: "Anreicherung in der Schilddruese" },
      { id: "messung", concept: "messgeraet/strahlen", target: "Aussendung und Messung der Strahlung" },
      { id: "bildentstehung", concept: "computer/bild/abbild/szintigramm", target: "Zusammensetzen zum Bild (Szintigramm)" },
      { id: "logik", concept: "prozesslogik", target: "logische Reihenfolge mit Ursache-Wirkung" }
    ],
    logicConnectors: ["zuerst", "dann", "danach", "weil", "dadurch", "deshalb"]
  },
  B: {
    question: "Begruende, warum die Leckstellensuche mit Xenon eine sinnvolle Methode ist.",
    modelAnswer: "Die Leckstellensuche in unterirdisch verlegten Gasleitungen kann sehr aufwaendig sein, da man Leitungen ueber laengere Strecken aufgraben muss. Um den Aufwand zu minimieren, versetzt man das Erdgas mit dem radioaktiven Gas Xenon. Mithilfe eines Geiger-Mueller-Zaehler kann man feststellen, wo Gas zusammen mit Xenon austritt und so die Leckstelle gezielt finden.",
    keyConcepts: ["unterirdische leitungen", "aufgraben/aufwand", "xenon", "geiger-mueller-zaehler", "leckstelle/austritt"],
    criteria: [
      { id: "problem", concept: "unterirdische leitungen/aufgraben/aufwand", target: "Problem: aufwaendige Lecksuche durch Aufgraben" },
      { id: "xenon", concept: "xenon/erdgas", target: "Xenon wird dem Erdgas beigemischt" },
      { id: "messprinzip", concept: "geiger-mueller-zaehler", target: "Messung mit Geiger-Mueller-Zaehler" },
      { id: "nutzwert", concept: "austritt/leckstelle", target: "Austritt zeigt Leckstelle gezielt" },
      { id: "logik", concept: "prozesslogik", target: "klare Begruendung, warum Methode sinnvoll ist" }
    ],
    logicConnectors: ["weil", "um ... zu", "dadurch", "deshalb", "so kann"]
  }
};

app.post("/api/nt/app8/evaluate", async (req, res) => {
  try {
    const taskId = clean(req.body?.taskId || "").toUpperCase();
    const answer = String(req.body?.answer ?? req.body?.studentAnswer ?? "").trim();
    const customQuestion = clean(req.body?.question || "");
    const customModelAnswer = clean(req.body?.modelAnswer || "");
    const minWords = Math.max(8, Number(req.body?.minWords || 12));

    if (!answer) return res.status(400).json({ error: "answer fehlt." });

    const task = NT_APP8_TASKS[taskId] || null;
    const question = customQuestion || (task ? task.question : "");
    const modelAnswer = customModelAnswer || (task ? task.modelAnswer : "");
    const keyConcepts = Array.isArray(req.body?.keyConcepts)
      ? req.body.keyConcepts.map((x) => clean(x)).filter(Boolean)
      : (task ? task.keyConcepts : []);
    const criteria = Array.isArray(req.body?.criteria)
      ? req.body.criteria.map((c) => ({
          id: clean(c?.id),
          concept: clean(c?.concept),
          target: clean(c?.target)
        })).filter((c) => c.id && c.target)
      : (task ? task.criteria : []);
    const logicConnectors = Array.isArray(req.body?.logicConnectors)
      ? req.body.logicConnectors.map((x) => clean(x).toLowerCase()).filter(Boolean)
      : (task ? task.logicConnectors : []);

    if (!question || !modelAnswer) {
      return res.status(400).json({ error: "question und modelAnswer (oder gueltige taskId) sind erforderlich." });
    }

    const fallback = evaluateNtAnswerFallback({
      answer,
      question,
      keyConcepts,
      criteria,
      logicConnectors,
      minWords
    });

    if (!ANTHROPIC_API_KEY) {
      return res.json({
        ok: true,
        source: "fallback-no-key",
        ...fallback
      });
    }

    const system = [
      "Du bist ein freundlicher, fairer NT-Lehrer (9. Klasse, bayerische Mittelschule).",
      "Pruefe eine Schuelerantwort gegen die Musterloesung. Die Musterloesung ist ein Beispiel, keine Checkliste: Die Antwort muss nicht alles enthalten, was dort steht.",
      "Wichtig: Begriffe aufzuzaehlen reicht NICHT. Der inhaltliche Zusammenhang und die Logik sind entscheidend.",
      "Bewerte mit diesem Rubriksystem: pro Kriterium sind nur 2, 1 oder 0 Punkte erlaubt.",
      "2 Punkte = der Kern ist richtig und nachvollziehbar erklaert (eigene Worte, auch kurz).",
      "1 Punkt = richtiger Ansatz, aber noch ungenau oder nur angedeutet.",
      "0 Punkte = fachlich falsch oder gar keine Erklaerung.",
      "Kriterien, die fuer diese Frage nebensaechlich sind oder die die Antwort sinngemaess schon abdeckt, bekommen 2 Punkte. Eine Antwort, die den Kern trifft, ist mindestens Teilweise, meist Richtig.",
      "Ignoriere Rechtschreibung und Grammatik komplett; bewerte nur Fachinhalt + Logik.",
      "Es gibt 5 Kriterien, also max. 10 Punkte pro Aufgabe.",
      "Antworte nur als JSON ohne Markdown.",
      'Schema: {"points":0-10,"verdict":"Richtig|Teilweise|Ueberarbeiten","isLogical":true|false,"feedback":"2-4 Saetze ohne Musterloesung","criteria":[{"id":"...","score":0|1|2,"note":"..."}],"missing":["..."],"strength":["..."],"scores":{"logic":0-100,"content":0-100,"terminology":0-100}}'
    ].join("\n");

    const user = [
      `Frage: ${question}`,
      `Musterloesung (nur fuer Bewertung): ${modelAnswer}`,
      `Kriterien (5x): ${criteria.map((c, i) => `${i + 1}) ${c.id}: ${c.target}`).join(" | ") || "-"}`,
      `Erwartete Schluesselkonzepte: ${keyConcepts.join(", ") || "-"}`,
      `Schuelerantwort: ${answer}`,
      `Mindestlaenge: ${minWords} Woerter`
    ].join("\n\n");

    const raw = await askAnthropic(system, user, 420);
    const parsed = parseNtEvaluation(raw);
    if (!parsed) {
      return res.json({ ok: true, source: "fallback-parse", ...fallback });
    }

    const points = clampNtPoints10(parsed.points);
    return res.json({
      ok: true,
      source: "anthropic",
      points,
      verdict: String(parsed.verdict || (points >= 8 ? "Richtig" : points >= 4 ? "Teilweise" : "Ueberarbeiten")),
      isLogical: Boolean(parsed.isLogical),
      feedback: String(parsed.feedback || fallback.feedback),
      criteria: Array.isArray(parsed.criteria)
        ? parsed.criteria.map((c) => ({
            id: String(c?.id || ""),
            score: clampCriterionScore(c?.score),
            note: String(c?.note || "")
          })).slice(0, 5)
        : fallback.criteria,
      missing: Array.isArray(parsed.missing) ? parsed.missing.map((x) => String(x)).slice(0, 6) : fallback.missing,
      strength: Array.isArray(parsed.strength) ? parsed.strength.map((x) => String(x)).slice(0, 4) : fallback.strength,
      scores: {
        logic: clampPercent(parsed.scores?.logic ?? fallback.scores.logic),
        content: clampPercent(parsed.scores?.content ?? fallback.scores.content),
        terminology: clampPercent(parsed.scores?.terminology ?? fallback.scores.terminology)
      }
    });
  } catch (error) {
    console.error("Fehler bei /api/nt/app8/evaluate:", error.message);
    const answer = String(req.body?.answer ?? req.body?.studentAnswer ?? "").trim();
    const taskId = clean(req.body?.taskId || "").toUpperCase();
    const task = NT_APP8_TASKS[taskId] || null;
    const fallback = evaluateNtAnswerFallback({
      answer,
      question: clean(req.body?.question || (task ? task.question : "")),
      keyConcepts: task ? task.keyConcepts : [],
      criteria: task ? task.criteria : [],
      logicConnectors: task ? task.logicConnectors : [],
      minWords: Math.max(8, Number(req.body?.minWords || 12))
    });
    return res.status(200).json({ ok: true, source: "fallback-error", ...fallback });
  }
});

const NT_APP10_KEY_CONCEPTS = [
  "u-235",
  "neutron",
  "spaltung",
  "truemmerkern",
  "energie",
  "kettenreaktion",
  "moderator",
  "graphit",
  "kritische masse",
  "absorber",
  "1:1"
];

const NT_APP4_KEY_CONCEPTS = [
  "alpha",
  "beta",
  "gamma",
  "heliumkern",
  "elektron",
  "elektromagnetische welle",
  "ladung",
  "positiv",
  "negativ",
  "nicht abgelenkt",
  "papier",
  "aluminium",
  "blei",
  "rauchmelder",
  "americium",
  "medizin",
  "lebensmittel",
  "nicht radioaktiv"
];

app.post("/api/nt/app10/coach", async (req, res) => {
  try {
    const answer = String(req.body?.answer ?? req.body?.studentAnswer ?? "").trim();
    const question = clean(req.body?.question || "Erklaere die Kettenreaktion in 2-4 logischen Saetzen.");
    const stepRequested = Number(req.body?.step || 0);

    if (!answer) {
      return res.status(400).json({ ok: false, error: "answer fehlt." });
    }

    const base = buildNtApp10CoachFallback({ answer, question, stepRequested });

    if (!ANTHROPIC_API_KEY) {
      return res.json({ ok: true, source: "fallback-no-key", ...base });
    }

    const system = [
      "Du bist ein NT-Lehrer (9. Klasse, Bayern) mit Fokus auf kleinschrittiges Coaching.",
      "Ziel: Schueler sollen in kleinen Schritten zu 2-3 korrekten Loesungssaetzen kommen.",
      "Wichtig: Gib NICHT die komplette Musterloesung aus.",
      "Stattdessen: nenne naechste Mikro-Schritte und Satzrahmen mit Luecken (__).",
      "Ton: klar, freundlich, konkret, schuelernah.",
      "Antworte NUR als JSON.",
      'Schema: {"feedback":"...","nextStep":1|2|3|4,"microTasks":["..."],"sentenceFrames":["..."],"checklist":["..."],"rewriteHint":"..."}'
    ].join("\n");

    const user = [
      `Frage: ${question}`,
      `Schuelerantwort: ${answer}`,
      `Voranalyse (intern): Punkte=${base.points}/10, Note=${base.grade}, Schritt=${base.step}`,
      `Gefundene Konzepte: ${base.meta.foundConcepts.join(", ") || "-"}`,
      `Fehlende Konzepte: ${base.missing.join(", ") || "-"}`,
      "Erzeuge ein kleinschrittiges Coaching fuer den naechsten Lernschritt."
    ].join("\n\n");

    const raw = await askAnthropic(system, user, 420);
    const parsed = parseNtApp10CoachJson(raw);

    if (!parsed) {
      return res.json({ ok: true, source: "fallback-parse", ...base });
    }

    const nextStep = inferNtApp10Step(Number(parsed.nextStep || base.step), base.points);
    const microTasks = Array.isArray(parsed.microTasks)
      ? parsed.microTasks.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 4)
      : base.microTasks;
    const sentenceFrames = Array.isArray(parsed.sentenceFrames)
      ? parsed.sentenceFrames.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 4)
      : base.sentenceFrames;
    const checklist = Array.isArray(parsed.checklist)
      ? parsed.checklist.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 5)
      : base.checklist;

    return res.json({
      ok: true,
      source: "anthropic",
      points: base.points,
      grade: base.grade,
      verdict: base.verdict,
      step: nextStep,
      feedback: String(parsed.feedback || base.feedback),
      microTasks: microTasks.length ? microTasks : base.microTasks,
      sentenceFrames: sentenceFrames.length ? sentenceFrames : base.sentenceFrames,
      checklist: checklist.length ? checklist : base.checklist,
      rewriteHint: String(parsed.rewriteHint || base.rewriteHint),
      missing: base.missing,
      strengths: base.strengths,
      meta: base.meta
    });
  } catch (error) {
    console.error("Fehler bei /api/nt/app10/coach:", error.message);
    const answer = String(req.body?.answer ?? req.body?.studentAnswer ?? "").trim();
    const question = clean(req.body?.question || "Erklaere die Kettenreaktion in 2-4 logischen Saetzen.");
    const stepRequested = Number(req.body?.step || 0);
    const fallback = buildNtApp10CoachFallback({ answer, question, stepRequested });
    return res.status(200).json({ ok: true, source: "fallback-error", ...fallback });
  }
});

function buildNtApp10CoachFallback({ answer, question, stepRequested }) {
  const text = String(answer || "").trim();
  const lower = text.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);
  const foundConcepts = NT_APP10_KEY_CONCEPTS.filter((c) => {
    if (c === "truemmerkern") return /truemmerkern|tr[üu]mmerkern/i.test(text);
    if (c === "1:1") return /1\s*:\s*1/.test(lower) || /eins\s*zu\s*eins/.test(lower);
    if (c === "u-235") return /u\s*-?\s*235/.test(lower);
    return lower.includes(c);
  });

  const logicHits = ["weil", "dadurch", "damit", "deshalb", "dann", "somit", "so dass"].filter((w) => lower.includes(w)).length;
  const sentenceCount = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean).length;

  let points = 0;
  points += Math.min(6, foundConcepts.length * 0.8);
  if (sentenceCount >= 2) points += 1;
  if (logicHits >= 1) points += 1.5;
  if (logicHits >= 2) points += 1.5;
  points = clampNtPoints10(points);

  const grade = computeNtGradeFrom10(points);
  const step = inferNtApp10Step(stepRequested, points);
  const missing = NT_APP10_KEY_CONCEPTS.filter((c) => !foundConcepts.includes(c)).slice(0, 6);

  const stepKits = {
    1: {
      feedback: "Guter Start. Wir bauen jetzt zuerst die Grundkette in kurzen Teilsaetzen auf.",
      microTasks: [
        "Nenne zuerst den Ausloeser: Neutron trifft U-235.",
        "Schreibe dann, was direkt passiert: Spaltung in Truemmerkerne.",
        "Ergaenze erst danach den Energie-Aspekt."
      ],
      sentenceFrames: [
        "Ein Neutron trifft auf ____. ",
        "Dadurch spaltet sich der Kern in ____. ",
        "Dabei wird ____ frei."
      ],
      checklist: [
        "Mindestens 2 vollstaendige Saetze",
        "U-235 genannt",
        "Spaltung + Energie genannt"
      ],
      rewriteHint: "Verbinde zuerst nur Ausloeser und direkte Folge in zwei klaren Saetzen."
    },
    2: {
      feedback: "Die Basis stimmt. Jetzt ergaenzen wir die Kettenreaktion mit Ursache und Wirkung.",
      microTasks: [
        "Erklaere, dass neue Neutronen weitere Kerne spalten.",
        "Nutze mindestens ein Logik-Wort (z. B. dadurch, deshalb).",
        "Halte die Reihenfolge im Ablauf ein."
      ],
      sentenceFrames: [
        "Bei der Spaltung entstehen neue ____. ",
        "Diese treffen weitere ____ und loesen neue Spaltungen aus.",
        "So entsteht eine ____."
      ],
      checklist: [
        "Ablauf logisch verknuepft",
        "Neutronen als Folge genannt",
        "Begriff Kettenreaktion korrekt verwendet"
      ],
      rewriteHint: "Schreibe einen dritten Satz, der klar zeigt, wie aus einer Spaltung viele werden."
    },
    3: {
      feedback: "Inhaltlich gut. Jetzt fehlt die kontrollierte Variante im Kraftwerk.",
      microTasks: [
        "Baue Moderatoren oder Absorber passend ein.",
        "Erklaere kurz den Sinn der Steuerung.",
        "Nutze den 1:1-Gedanken fuer stabile Leistung."
      ],
      sentenceFrames: [
        "Moderatoren bremsen die ____ ab.",
        "Absorber fangen ueberschuessige ____ ein.",
        "Bei einer kontrollierten Reaktion gilt ungefaehr ____ (ein Neutron loest eine neue Spaltung aus)."
      ],
      checklist: [
        "Steuerung erklaert",
        "Moderator/Absorber fachlich richtig",
        "1:1-Verhaeltnis sinngemaess enthalten"
      ],
      rewriteHint: "Ergaenze einen Satz, der den Unterschied zwischen unkontrolliert und kontrolliert zeigt."
    },
    4: {
      feedback: "Sehr nah an einer Musterantwort. Jetzt nur noch sprachlich praezise und kompakt formulieren.",
      microTasks: [
        "Pruefe Fachbegriffe auf Genauigkeit.",
        "Verkuerze zu 2-4 klaren Loesungssaetzen.",
        "Achte auf klare Reihenfolge: Ausloeser -> Folge -> Steuerung."
      ],
      sentenceFrames: [
        "Ausloeser: ____.",
        "Folgekette: ____.",
        "Kontrolle im Kraftwerk: ____.",
        "Bedingung: kritische Masse von ____ muss erreicht sein."
      ],
      checklist: [
        "2-4 klare Saetze",
        "Fachlich vollstaendig",
        "Logik durchgehend nachvollziehbar"
      ],
      rewriteHint: "Formuliere jetzt deine Endversion mit maximal vier praezisen Saetzen."
    }
  };

  const kit = stepKits[step] || stepKits[2];
  const verdict = points >= 8 ? "Richtig" : points >= 4 ? "Teilweise" : "Ueberarbeiten";

  return {
    points,
    grade,
    verdict,
    step,
    feedback: kit.feedback,
    microTasks: kit.microTasks,
    sentenceFrames: kit.sentenceFrames,
    checklist: kit.checklist,
    rewriteHint: kit.rewriteHint,
    missing,
    strengths: foundConcepts.slice(0, 6),
    meta: {
      question,
      wordCount: words.length,
      sentenceCount,
      logicHits,
      foundConcepts
    }
  };
}

app.post("/api/nt/app4/coach", async (req, res) => {
  try {
    const answer = String(req.body?.answer ?? req.body?.studentAnswer ?? "").trim();
    const question = clean(req.body?.question || "Erklaere Alpha-, Beta- und Gammastrahlung in 2-4 logischen Saetzen.");
    const stepRequested = Number(req.body?.step || 0);

    if (!answer) {
      return res.status(400).json({ ok: false, error: "answer fehlt." });
    }

    const base = buildNtApp4CoachFallback({ answer, question, stepRequested });

    if (!ANTHROPIC_API_KEY) {
      return res.json({ ok: true, source: "fallback-no-key", ...base });
    }

    const system = [
      "Du bist ein NT-Lehrer (9. Klasse, Bayern) mit Fokus auf kleinschrittiges Coaching.",
      "Thema: Strahlungsarten (Alpha, Beta, Gamma) und Anwendungen im Alltag.",
      "Ziel: Schueler sollen in kleinen Schritten zu 2-4 korrekten Loesungssaetzen kommen.",
      "Wichtig: Gib NICHT die komplette Musterloesung aus.",
      "Stattdessen: nenne naechste Mikro-Schritte und Satzrahmen mit Luecken (__).",
      "Ton: klar, freundlich, konkret, schuelernah.",
      "Antworte NUR als JSON.",
      'Schema: {"feedback":"...","nextStep":1|2|3|4,"microTasks":["..."],"sentenceFrames":["..."],"checklist":["..."],"rewriteHint":"..."}'
    ].join("\n");

    const user = [
      `Frage: ${question}`,
      `Schuelerantwort: ${answer}`,
      `Voranalyse (intern): Punkte=${base.points}/10, Note=${base.grade}, Schritt=${base.step}`,
      `Gefundene Konzepte: ${base.meta.foundConcepts.join(", ") || "-"}`,
      `Fehlende Konzepte: ${base.missing.join(", ") || "-"}`,
      "Erzeuge ein kleinschrittiges Coaching fuer den naechsten Lernschritt."
    ].join("\n\n");

    const raw = await askAnthropic(system, user, 420);
    const parsed = parseNtApp10CoachJson(raw);

    if (!parsed) {
      return res.json({ ok: true, source: "fallback-parse", ...base });
    }

    const nextStep = inferNtApp10Step(Number(parsed.nextStep || base.step), base.points);
    const microTasks = Array.isArray(parsed.microTasks)
      ? parsed.microTasks.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 4)
      : base.microTasks;
    const sentenceFrames = Array.isArray(parsed.sentenceFrames)
      ? parsed.sentenceFrames.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 4)
      : base.sentenceFrames;
    const checklist = Array.isArray(parsed.checklist)
      ? parsed.checklist.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 5)
      : base.checklist;

    return res.json({
      ok: true,
      source: "anthropic",
      points: base.points,
      grade: base.grade,
      verdict: base.verdict,
      step: nextStep,
      feedback: String(parsed.feedback || base.feedback),
      microTasks: microTasks.length ? microTasks : base.microTasks,
      sentenceFrames: sentenceFrames.length ? sentenceFrames : base.sentenceFrames,
      checklist: checklist.length ? checklist : base.checklist,
      rewriteHint: String(parsed.rewriteHint || base.rewriteHint),
      missing: base.missing,
      strengths: base.strengths,
      meta: base.meta
    });
  } catch (error) {
    console.error("Fehler bei /api/nt/app4/coach:", error.message);
    const answer = String(req.body?.answer ?? req.body?.studentAnswer ?? "").trim();
    const question = clean(req.body?.question || "Erklaere Alpha-, Beta- und Gammastrahlung in 2-4 logischen Saetzen.");
    const stepRequested = Number(req.body?.step || 0);
    const fallback = buildNtApp4CoachFallback({ answer, question, stepRequested });
    return res.status(200).json({ ok: true, source: "fallback-error", ...fallback });
  }
});

function buildNtApp4CoachFallback({ answer, question, stepRequested }) {
  const text = String(answer || "").trim();
  const lower = text.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);

  const foundConcepts = NT_APP4_KEY_CONCEPTS.filter((c) => {
    if (c === "alpha") return /\b(alpha|α)\b/i.test(text);
    if (c === "beta") return /\b(beta|β)\b/i.test(text);
    if (c === "gamma") return /\b(gamma|γ)\b/i.test(text);
    if (c === "heliumkern") return /heliumkern|heliumkerne|2 protonen/i.test(lower);
    if (c === "elektron") return /elektron|elektronen/i.test(lower);
    if (c === "elektromagnetische welle") return /elektromagnetisch|welle/i.test(lower);
    if (c === "nicht abgelenkt") return /nicht abgelenkt|keine ablenkung/i.test(lower);
    if (c === "americium") return /americium|am-?241/i.test(lower);
    if (c === "nicht radioaktiv") return /nicht radioaktiv|wird nicht radioaktiv/i.test(lower);
    return lower.includes(c);
  });

  const logicHits = ["weil", "dadurch", "deshalb", "dann", "zum beispiel", "im vergleich", "waehrend", "wahrend"].filter((w) => lower.includes(w)).length;
  const sentenceCount = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean).length;

  let points = 0;
  points += Math.min(6, foundConcepts.length * 0.6);
  if (sentenceCount >= 2) points += 1;
  if (sentenceCount >= 3) points += 1;
  if (logicHits >= 1) points += 1;
  if (logicHits >= 2) points += 1;
  points = clampNtPoints10(points);

  const grade = computeNtGradeFrom10(points);
  const step = inferNtApp10Step(stepRequested, points);
  const missing = NT_APP4_KEY_CONCEPTS.filter((c) => !foundConcepts.includes(c)).slice(0, 6);

  const stepKits = {
    1: {
      feedback: "Guter Start. Wir sichern zuerst die Grundlagen zu Alpha, Beta und Gamma.",
      microTasks: [
        "Nenne alle drei Strahlungsarten explizit.",
        "Ordne jeder Art kurz die Zusammensetzung zu.",
        "Ergaenze die Ladung (positiv/negativ/keine)."
      ],
      sentenceFrames: [
        "Alpha-Strahlung besteht aus ____. ",
        "Beta-Strahlung besteht aus ____ und ist ____ geladen.",
        "Gamma-Strahlung ist eine ____ mit ____ Ladung."
      ],
      checklist: [
        "Alpha, Beta und Gamma genannt",
        "Teilchen vs. Welle korrekt",
        "Ladungen fachlich richtig"
      ],
      rewriteHint: "Formuliere zuerst drei kurze Saetze: je ein Satz pro Strahlungsart."
    },
    2: {
      feedback: "Die Basis stimmt. Jetzt vergleichen wir Reichweite und Abschirmung.",
      microTasks: [
        "Erklaere, was Alpha, Beta und Gamma abschirmt.",
        "Nutze Vergleichswoerter (waehrend, dagegen, im Vergleich).",
        "Nenne mindestens ein korrektes Material pro Strahlungsart."
      ],
      sentenceFrames: [
        "Alpha wird schon durch ____ abgeschirmt.",
        "Beta braucht zur Abschirmung ____.",
        "Gamma ist am durchdringendsten und braucht ____."
      ],
      checklist: [
        "Papier, Aluminium, Blei korrekt zugeordnet",
        "Durchdringung richtig verglichen",
        "Mindestens 3 logische Saetze"
      ],
      rewriteHint: "Baue einen Vergleichssatz ein, der alle drei Arten direkt gegeneinander stellt."
    },
    3: {
      feedback: "Sehr gut. Jetzt kommt die Anwendung im Alltag (Rauchmelder, Medizin, Lebensmittel).",
      microTasks: [
        "Nenne eine Anwendung mit Strahlungsart (z. B. Rauchmelder).",
        "Erklaere den Nutzen in der Medizin in einem Satz.",
        "Erwaehne bei Lebensmitteln, dass Bestrahlung nicht automatisch radioaktiv macht."
      ],
      sentenceFrames: [
        "Im Rauchmelder wird meist ____ verwendet, weil ____.",
        "In der Medizin nutzt man ____ zum ____.",
        "Bestrahlte Lebensmittel sind danach ____."
      ],
      checklist: [
        "Mindestens eine Alltagsanwendung korrekt",
        "Nutzen fachlich passend erklaert",
        "Keine fachlichen Widersprueche"
      ],
      rewriteHint: "Ergaenze einen vierten Satz mit einer konkreten Alltagsanwendung."
    },
    4: {
      feedback: "Fast fertig. Jetzt nur noch praezise, kurz und fachlich sauber formulieren.",
      microTasks: [
        "Streiche Wiederholungen und halte 3-4 Saetze ein.",
        "Pruefe Fachbegriffe und Zuordnungen.",
        "Achte auf klare Reihenfolge: Art -> Eigenschaft -> Anwendung."
      ],
      sentenceFrames: [
        "Alpha/Beta/Gamma unterscheiden sich in ____ und ____.",
        "Die Abschirmung erfolgt durch ____ / ____ / ____.",
        "Eine typische Anwendung ist ____.",
        "Deshalb gilt: ____."
      ],
      checklist: [
        "3-4 klare Saetze",
        "Fachlich konsistent",
        "Saubere Struktur"
      ],
      rewriteHint: "Schreibe jetzt deine Endversion in maximal vier praezisen Saetzen."
    }
  };

  const kit = stepKits[step] || stepKits[2];
  const verdict = points >= 8 ? "Richtig" : points >= 4 ? "Teilweise" : "Ueberarbeiten";

  return {
    points,
    grade,
    verdict,
    step,
    feedback: kit.feedback,
    microTasks: kit.microTasks,
    sentenceFrames: kit.sentenceFrames,
    checklist: kit.checklist,
    rewriteHint: kit.rewriteHint,
    missing,
    strengths: foundConcepts.slice(0, 6),
    meta: {
      question,
      wordCount: words.length,
      sentenceCount,
      logicHits,
      foundConcepts
    }
  };
}

function computeNtGradeFrom10(points) {
  const p = Math.max(0, Math.min(10, Number(points) || 0));
  if (p >= 9) return 1;
  if (p >= 8) return 2;
  if (p >= 6) return 3;
  if (p >= 5) return 4;
  if (p >= 3) return 5;
  return 6;
}

function inferNtApp10Step(stepRequested, points) {
  const req = Number(stepRequested);
  if (Number.isFinite(req) && req >= 1 && req <= 4) return Math.round(req);
  const p = Number(points) || 0;
  if (p <= 2) return 1;
  if (p <= 5) return 2;
  if (p <= 7) return 3;
  return 4;
}

function parseNtApp10CoachJson(raw) {
  if (!raw) return null;
  try {
    const cleanRaw = String(raw).replace(/```json\s*/gi, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleanRaw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch (_e) {
    return null;
  }
}
app.post("/api/picture-description/feedback", async (req, res) => {
  try {
    const text = clean(req.body?.text);
    const imageDescription = clean(req.body?.imageDescription || "ein Bild mit Personen");
    const targetMin = 100;
    const targetMax = 100;

    if (!text) return res.status(400).json({ ok: false, error: "text fehlt." });

    const words = text.split(/\s+/).filter(Boolean).length;
    const quick = {
      hasIntro: /\b(this picture shows|in this picture (i can see|you can see)|the picture shows)\b/i.test(text),
      hasLocation: /\b(foreground|background|on the left|on the right|in the middle|at the top|at the bottom)\b/i.test(text),
      hasPeople: /\b(there (is|are)|people|person|boy|girl|man|woman|family|friends)\b/i.test(text),
      hasPresentProgressive: /\b(am|is|are)\s+\w+ing\b/i.test(text),
      hasOpinion: /\b(i think|in my opinion|i like|i don't like|the atmosphere is|it looks)\b/i.test(text)
    };

    const missingBlocks = [];
    if (!quick.hasIntro) missingBlocks.push("Einleitung (z. B. 'This picture shows ...')");
    if (!quick.hasLocation) missingBlocks.push("Ortsangaben (foreground/background/left/right)");
    if (!quick.hasPeople) missingBlocks.push("klare Personenbeschreibung");
    if (!quick.hasPresentProgressive) missingBlocks.push("Present Progressive (is/are + Verb-ing)");
    if (!quick.hasOpinion) missingBlocks.push("eigene Meinung / Atmosphaere");

    const baseSystem = [
      "Du bist ein freundlicher Englischlehrer fuer Klasse 9 (A2+/B1).",
      "Bewerte eine Bildbeschreibung mit Fokus auf Verstaendlichkeit (wichtiger als Perfektion).",
      "Fehler bei Grammatik leicht gewichten. Bildvokabular belohnen (foreground/background/left/right/middle).",
      "Nutze diese KI-Kriterien (je 0-4 Punkte):",
      "1) Inhalt: Personen, Ort, wichtige Details; Bildvokabular vorhanden.",
      "2) Wortschatz: passende einfache Woerter + Adjektive + Kleidung.",
      "3) Satzbau: vollstaendige einfache Saetze + Verbindungswoerter.",
      "4) Struktur: logisch foreground -> middle -> background, mindestens 6-8 Saetze fuer volle Punkte.",
      "Achte zusaetzlich auf Logik: allgemein -> Ort -> Personen -> Handlungen -> Meinung.",
      "Gib NUR valides JSON im folgenden Format zurueck:",
      "{",
      "  \"summary\": \"...\",",
      "  \"strengths\": [\"...\"],",
      "  \"missing\": [\"...\"],",
      "  \"rubric\": {",
      "    \"content\": { \"score\": 0-4, \"note\": \"...\" },",
      "    \"vocabulary\": { \"score\": 0-4, \"note\": \"...\" },",
      "    \"sentence_build\": { \"score\": 0-4, \"note\": \"...\" },",
      "    \"structure\": { \"score\": 0-4, \"note\": \"...\" }",
      "  },",
      "  \"logic\": { \"score\": 1-5, \"status\": \"stark|teilweise|schwach\", \"details\": [\"...\"] },",
      "  \"next_steps\": [\"...\"],",
      "  \"example_upgrade\": \"ein verbesserter Beispielsatz\"",
      "}",
      "Keine Markdown-Ausgabe, keine Erklaerungen ausserhalb des JSON."
    ].join("\n");

    const userPrompt = [
      `Bildkontext: ${imageDescription}`,
      `Text (${words} Woerter):`,
      text,
      "",
      "Pruefe besonders, was inhaltlich noch fehlt und ob die Aussagen logisch zusammenhaengen."
    ].join("\n");

    let ai = null;
    if (ANTHROPIC_API_KEY) {
      try {
        const raw = await askAnthropic(baseSystem, userPrompt, 420);
        ai = parsePictureFeedbackJson(raw);
      } catch (_e) {
        ai = null;
      }
    }

    const fallback = buildPictureFeedbackFallback({ text, words, missingBlocks, quick, targetMin, targetMax });
    const fallbackRubric = buildPictureRubricFallback({ text, words, quick });

    const logicScore = Number(ai?.logic?.score);
    const finalLogicScore = Number.isFinite(logicScore) ? Math.max(1, Math.min(5, Math.round(logicScore))) : fallback.logic.score;
    const rubric = normalizePictureRubric(ai?.rubric, fallbackRubric);

    const payload = {
      ok: true,
      feedback: {
        summary: String(ai?.summary || fallback.summary),
        strengths: Array.isArray(ai?.strengths) && ai.strengths.length ? ai.strengths.slice(0, 5).map((x) => String(x)) : fallback.strengths,
        missing: Array.isArray(ai?.missing) && ai.missing.length ? ai.missing.slice(0, 6).map((x) => String(x)) : fallback.missing,
        logic: {
          score: finalLogicScore,
          status: String(ai?.logic?.status || fallback.logic.status),
          details: Array.isArray(ai?.logic?.details) && ai.logic.details.length ? ai.logic.details.slice(0, 4).map((x) => String(x)) : fallback.logic.details
        },
        next_steps: Array.isArray(ai?.next_steps) && ai.next_steps.length ? ai.next_steps.slice(0, 4).map((x) => String(x)) : fallback.next_steps,
        example_upgrade: String(ai?.example_upgrade || fallback.example_upgrade),
        rubric,
        wordCount: words,
        target: { min: targetMin, max: targetMax }
      }
    };

    return res.json(payload);
  } catch (error) {
    console.error("Fehler bei /api/picture-description/feedback:", error.message);
    return res.status(500).json({ ok: false, error: "picture_feedback_failed" });
  }
});

app.post("/api/picture-description/rewrite-sentence", async (req, res) => {
  try {
    const text = clean(req.body?.text);
    const imageDescription = clean(req.body?.imageDescription || "a photo with people");
    const step = Math.max(1, Math.min(5, Number(req.body?.step || 1)));
    const stepExpectation = getPictureStepExpectation(step);
    const canAnthropic = Boolean(ANTHROPIC_API_KEY);
    const canAzure = Boolean(AZURE_OPENAI_ENDPOINT && AZURE_OPENAI_API_KEY && AZURE_OPENAI_DEPLOYMENT);

    if (!text || text.length < 3) {
      return res.status(400).json({ ok: false, error: "text fehlt oder ist zu kurz." });
    }

    if (!canAnthropic && !canAzure) {
      return res.status(503).json({
        ok: false,
        error: "ai_unavailable",
        message: "Keine KI fuer Korrektur konfiguriert (Anthropic/Azure OpenAI)."
      });
    }

    const system = [
      "Du bist ein Englischlehrer fuer Klasse 9 (A2/B1).",
      "Korrigiere NUR Grammatik und Rechtschreibung, ohne Inhalt stark zu veraendern.",
      "Pruefe ausserdem, ob der Satz logisch zum Bildkontext passt.",
      "Pruefe wohlwollend, ob der Satz zum erwarteten Schritt passt: Es reicht, wenn die wichtigste Information sinngemaess enthalten ist.",
      "Antworte NUR als valides JSON in diesem Format:",
      "{",
      "  \"correctedText\": \"...\",",
      "  \"imageMatch\": {",
      "    \"status\": \"passt|unsicher|passt_nicht\",",
      "    \"reason\": \"...\"",
      "  }",
      "}",
      "Regeln:",
      "- correctedText muss genau ein korrekter englischer Satz sein.",
      "- Nur wenn die wichtigste Information des Schritts fehlt oder falsch ist, setze status auf 'passt_nicht'; wenn du unsicher bist, auf 'passt'.",
      "- Keine Erklaerungen ausserhalb des JSON.",
      "- Wenn unklar, nimm status=unsicher."
    ].join("\n");

    const userPrompt = [
      `Schritt: ${step}`,
      `Erwartung fuer diesen Schritt: ${stepExpectation}`,
      `Bildkontext: ${imageDescription}`,
      "",
      "Schuelersatz:",
      text
    ].join("\n");

    let raw = "";
    let source = "";
    let lastError = null;

    if (canAnthropic) {
      try {
        raw = await askAnthropic(system, userPrompt, 240);
        source = raw ? "anthropic" : "";
      } catch (e) {
        lastError = e;
      }
    }
    if (!raw && canAzure) {
      try {
        raw = await askAzureOpenAI(system, userPrompt, 260);
        source = raw ? "azure-openai" : source;
      } catch (e) {
        lastError = e;
      }
    }

    if (!raw) {
      return res.status(502).json({
        ok: false,
        error: "ai_no_response",
        message: "KI konnte keine Korrektur liefern.",
        detail: lastError ? String(lastError.message || "unknown_error").slice(0, 220) : "no_response"
      });
    }

    const parsed = parsePictureSentenceRewriteJson(raw);
    if (!parsed?.correctedText) {
      return res.status(502).json({
        ok: false,
        error: "ai_invalid_response",
        message: "KI-Antwort konnte nicht als JSON gelesen werden."
      });
    }

    let correctedText = normalizeEnglishSentence(parsed.correctedText);
    correctedText = normalizePictureStudentTypos(correctedText);

    let imageMatch = {
      status: normalizeImageMatchStatus(parsed?.imageMatch?.status || "unsicher"),
      reason: String(parsed?.imageMatch?.reason || "KI-Bewertung ohne Begruendung.").trim()
    };

    const ruleCheck = evaluatePictureSentenceRules({ text: correctedText, imageDescription, step });
    imageMatch = mergeImageMatch(imageMatch, ruleCheck);

    return res.json({
      ok: true,
      correctedText,
      imageMatch,
      source
    });
  } catch (error) {
    console.error("Fehler bei /api/picture-description/rewrite-sentence:", error.message);
    return res.status(500).json({ ok: false, error: "rewrite_sentence_failed" });
  }
});
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server laeuft auf Port ${PORT}`);
    console.log(`Static root: ${STATIC_ROOT}`);
  });
}
module.exports = app;

function evaluateNtAnswerFallback({ answer, question, keyConcepts, criteria, logicConnectors, minWords }) {
  const text = String(answer || "").trim();
  const words = text.split(/\s+/).filter(Boolean);
  const lower = text.toLowerCase();

  const foundConcepts = (keyConcepts || []).filter((k) => {
    const candidates = String(k).toLowerCase().split("/").map((x) => x.trim()).filter(Boolean);
    return candidates.some((c) => lower.includes(c));
  });
  const conceptRatio = keyConcepts?.length ? foundConcepts.length / keyConcepts.length : 0;

  const connectorHits = (logicConnectors || []).filter((c) => lower.includes(String(c).toLowerCase())).length;
  const hasEnoughContent = words.length >= Math.max(6, Math.floor(minWords * 0.6));
  const sentenceCount = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean).length;
  const hasProcessFlow = sentenceCount >= 2 && /(wird|wurden|gelangt|gelangen|dann|dadurch|so|um|anschlie|anschlie)/i.test(text);
  const looksLikeKeywordList = words.length <= 8 && connectorHits === 0 && sentenceCount <= 1;
  const looksLogical = hasEnoughContent && (connectorHits >= 1 || hasProcessFlow) && !looksLikeKeywordList;

  const criteriaList = Array.isArray(criteria) && criteria.length
    ? criteria
    : (keyConcepts || []).slice(0, 5).map((k, i) => ({ id: `k${i + 1}`, concept: k, target: k }));

  const criteriaScores = criteriaList.map((c) => {
    if (String(c.id).toLowerCase() === "logik" || String(c.concept).toLowerCase() === "prozesslogik") {
      const score = looksLogical ? 2 : (hasEnoughContent ? 1 : 0);
      return { id: c.id, score, note: score === 2 ? "Logische Verknuepfung klar." : score === 1 ? "Logik teilweise vorhanden." : "Logik fehlt." };
    }
    const candidates = String(c.concept || "").toLowerCase().split("/").map((x) => x.trim()).filter(Boolean);
    const hasConcept = candidates.some((k) => lower.includes(k));
    const score = hasConcept ? (looksLogical ? 2 : (hasEnoughContent ? 1 : 0)) : 0;
    return {
      id: c.id,
      score,
      note: score === 2 ? "Fachbegriff + logische Erklaerung." : score === 1 ? "Fachbegriff da, aber ungenau erklaert." : "Nur Fachbegriff oder fachlich falsch."
    };
  });
  const points = Number(criteriaScores.reduce((sum, c) => sum + Number(c.score || 0), 0).toFixed(1));

  const missing = (keyConcepts || []).filter((k) => !foundConcepts.includes(k)).slice(0, 6);
  const strength = [];
  if (foundConcepts.length) strength.push(`Fachbegriffe genutzt: ${foundConcepts.join(", ")}`);
  if (connectorHits > 0) strength.push("Logik-Woerter erkennbar (z. B. weil/dadurch).");

  const feedback = points >= 8.5
    ? "Inhalt und Ablauf sind logisch und fachlich stimmig. Du erklaerst die Kernschritte fair und praezise."
    : points >= 4
      ? "Die Grundidee ist erkennbar, aber einige Punkte sind noch zu knapp erklaert. Verknuepfe Fachbegriffe staerker mit Ursache und Wirkung."
      : "Aktuell reichen Begriffe allein noch nicht aus. Erklaere die Fachbegriffe in vollstaendigen, logischen Saetzen.";

  return {
    points,
    verdict: points >= 8 ? "Richtig" : points >= 4 ? "Teilweise" : "Ueberarbeiten",
    isLogical: looksLogical,
    feedback,
    criteria: criteriaScores,
    missing,
    strength,
    scores: {
      logic: Math.min(100, (hasEnoughContent ? 45 : 20) + connectorHits * 15),
      content: Math.round(conceptRatio * 100),
      terminology: Math.round(conceptRatio * 100)
    },
    meta: {
      wordCount: words.length,
      foundConcepts: foundConcepts.length,
      totalConcepts: keyConcepts?.length || 0,
      connectorHits
    },
    question
  };
}

function parseNtEvaluation(raw) {
  if (!raw) return null;
  try {
    const cleanRaw = String(raw).replace(/```json\s*/gi, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleanRaw);
    if (typeof parsed !== "object" || parsed === null) return null;
    return parsed;
  } catch (_e) {
    return null;
  }
}

function clampCriterionScore(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  if (n >= 1.75) return 2;
  if (n >= 0.5) return 1;
  return 0;
}

function clampNtPoints10(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  const clamped = Math.max(0, Math.min(10, n));
  return Math.round(clamped);
}

/* KI-Anfragen: Zeitgrenze und Drossel. Gibt eine ganze Klasse gleichzeitig eine Probe ab, laufen sonst Dutzende
   Anfragen auf einmal los (Sperre beim Anbieter) oder eine hängende Anfrage hält die Abgabe auf. Höchstens
   KI_GLEICHZEITIG Anfragen laufen zugleich; wer länger als KI_WARTEN_MS ansteht oder nach KI_ANTWORT_MS keine
   Antwort hat, bekommt einen Fehler – jede Probe hat dafür eine Bewertung ohne KI. */
const KI_GLEICHZEITIG = 8, KI_WARTEN_MS = 10000, KI_ANTWORT_MS = 20000;
let kiLaeuft = 0;
const kiSchlange = [];
function kiPlatz() {
  if (kiLaeuft < KI_GLEICHZEITIG) { kiLaeuft++; return Promise.resolve(); }
  return new Promise((ok, fehler) => {
    const eintrag = { ok, timer: setTimeout(() => {
      const i = kiSchlange.indexOf(eintrag);
      if (i >= 0) kiSchlange.splice(i, 1);
      fehler(new Error("KI ausgelastet"));
    }, KI_WARTEN_MS) };
    kiSchlange.push(eintrag);
  });
}
function kiFrei() {
  const naechster = kiSchlange.shift();
  if (naechster) { clearTimeout(naechster.timer); naechster.ok(); } else kiLaeuft--;
}
async function askAnthropic(system, user, maxTokens, optionen) {
  if (!ANTHROPIC_API_KEY) return "";
  await kiPlatz();
  try { return await anthropicAnfrage(system, user, maxTokens, optionen); } finally { kiFrei(); }
}

async function anthropicAnfrage(system, user, maxTokens, optionen) {
  const apiKey = ANTHROPIC_API_KEY;
  if (!apiKey) return "";

  const modelCandidates = uniqueModels([
    ANTHROPIC_MODEL_HAIKU,
    "claude-haiku-4-5",
    ANTHROPIC_MODEL
  ]);
  if (!optionen || optionen.milde !== false) system = mitMilde(system);

  let lastError = null;

  for (const model of modelCandidates) {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: AbortSignal.timeout(KI_ANTWORT_MS),
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        ...(temperaturFuer(model, optionen) === undefined ? {} : { temperature: temperaturFuer(model, optionen) }),
        system,
        messages: [{ role: "user", content: user }]
      })
    });

    if (response.ok) {
      const data = await response.json();
      if (!Array.isArray(data?.content)) return "";
      return data.content.filter((item) => item && item.type === "text").map((item) => item.text || "").join("\n").trim();
    }

    const raw = await response.text();
    const compact = raw.slice(0, 250);

    const maybeModelError = response.status === 404 || (response.status === 400 && /model/i.test(compact));
    if (maybeModelError) {
      lastError = new Error(`Anthropic HTTP ${response.status} (${model}): ${compact}`);
      continue;
    }

    throw new Error(`Anthropic HTTP ${response.status} (${model}): ${compact}`);
  }

  throw lastError || new Error("Anthropic call failed on all model candidates.");
}

/* optionen.temperatur (z. B. 0 für gleichbleibende Bewertungen, Englisch Schreiben): Nur ältere Modelle nehmen
   temperature an – Haiku 4.5, Sonnet 4.x, Opus bis 4.6, Claude 3. Die neueren (Sonnet 5, Opus 4.7 und später …)
   antworten darauf mit Fehler 400; dort bleibt die Angabe weg. Ohne optionen.temperatur ändert sich nichts. */
function temperaturFuer(model, optionen) {
  const t = optionen && optionen.temperatur;
  if (typeof t !== "number" || !Number.isFinite(t)) return undefined;
  return /^claude-(haiku-4|sonnet-4|opus-4-[0-6](?!\d)|opus-4$|3)/.test(String(model)) ? t : undefined;
}

function uniqueModels(models) {
  const seen = new Set();
  const out = [];
  for (const m of models) {
    const v = String(m || "").trim();
    if (!v || seen.has(v)) continue;
    seen.add(v);
    out.push(v);
  }
  return out;
}

// Erst Anthropic, bei Fehler oder leerer Antwort Azure OpenAI (z. B. wenn das Anthropic-Guthaben leer ist)
async function askKiMitErsatz(system, user, maxTokens, optionen) {
  let fehler = null;
  if (ANTHROPIC_API_KEY) {
    try {
      const raw = await askAnthropic(system, user, maxTokens, optionen);
      if (raw) return raw;
    } catch (e) {
      fehler = e;
    }
  }
  if (AZURE_OPENAI_ENDPOINT && AZURE_OPENAI_API_KEY && AZURE_OPENAI_DEPLOYMENT) {
    return askAzureOpenAI(system, user, maxTokens, optionen);
  }
  if (fehler) throw fehler;
  return "";
}

async function askAzureOpenAI(system, user, maxTokens, optionen) {
  if (!optionen || optionen.milde !== false) system = mitMilde(system);
  if (!AZURE_OPENAI_ENDPOINT || !AZURE_OPENAI_API_KEY || !AZURE_OPENAI_DEPLOYMENT) return "";
  const base = AZURE_OPENAI_ENDPOINT.replace(/\/+$/, "");
  const url = `${base}/openai/deployments/${AZURE_OPENAI_DEPLOYMENT}/chat/completions?api-version=${AZURE_OPENAI_API_VERSION}`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": AZURE_OPENAI_API_KEY
    },
    body: JSON.stringify({
      temperature: optionen && typeof optionen.temperatur === "number" ? optionen.temperatur : 0.35,
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user }
      ]
    })
  });
  if (!response.ok) {
    const raw = await response.text();
    throw new Error(`Azure OpenAI HTTP ${response.status}: ${raw.slice(0, 250)}`);
  }
  const data = await response.json();
  return String(data?.choices?.[0]?.message?.content || "").trim();
}

function normalizeEnglishSentence(raw) {
  let text = String(raw || "").replace(/["`]/g, "").replace(/\s+/g, " ").trim();
  if (!text) return "";
  text = text.split("\n")[0].trim();
  text = text.replace(/^\d+[\).\s-]*/, "").trim();
  if (!/[.!?]$/.test(text)) text += ".";
  if (text.length > 180) text = text.slice(0, 179).trim() + ".";
  return text;
}

function buildFallbackExampleSentence(word, topic, level, previousSentences, mode, meaning) {
  const cleanWord = String(word || "word").trim() || "word";
  const lower = cleanWord.toLowerCase();
  const levelKey = String(level || "A2+").toUpperCase();
  const modeKey = String(mode || "daily").toLowerCase();
  const meaningHint = String(meaning || "").trim();
  const previous = Array.isArray(previousSentences) ? new Set(previousSentences.map((s) => String(s || "").trim())) : new Set();

  const modeSentences = {
    daily: [
      `I used "${lower}" in a short conversation after school.`,
      `Today I heard "${lower}" in a normal daily situation.`,
      `My friend and I used "${lower}" while talking about our day.`
    ],
    definition: [
      `"${lower}" means ${meaningHint || "something important in this topic"}.`,
      `In simple words, "${lower}" is ${meaningHint || "a useful term for Unit 4"}.`,
      `A short definition: "${lower}" is ${meaningHint || "a key word in this lesson"}.`
    ],
    paraphrase: [
      `You can say "${lower}" when you want to describe ${meaningHint || "this idea"} in another way.`,
      `Another way to explain "${lower}" is to use easy words for ${meaningHint || "its meaning"}.`,
      `I can paraphrase "${lower}" by describing ${meaningHint || "it"} in simple English.`
    ]
  };

  if (modeSentences[modeKey]) {
    const filteredMode = modeSentences[modeKey].filter((s) => !previous.has(s));
    const useMode = filteredMode.length ? filteredMode : modeSentences[modeKey];
    return useMode[Math.floor(Math.random() * useMode.length)];
  }

  const byTopic = {
    writing: [
      `I used "${lower}" in my short application letter.`,
      `In writing class, I practiced "${lower}" today.`,
      `My teacher liked my sentence with "${lower}".`
    ],
    text: [
      `In the story, "${lower}" was an important word.`,
      `I understood the text better after learning "${lower}".`,
      `We found "${lower}" in the reading task today.`
    ],
    topic1: [
      `I can use "${lower}" when talking about jobs.`,
      `In careers class, we practiced "${lower}" together.`,
      `My partner used "${lower}" in a good sentence.`
    ],
    topic2: [
      `At work, "${lower}" is useful in daily tasks.`,
      `In the shop role-play, I used "${lower}" correctly.`,
      `We needed "${lower}" in our business exercise.`
    ],
    intro: [
      `Today we learned "${lower}" in Unit 4.`,
      `Our class practiced "${lower}" with simple examples.`,
      `I can remember "${lower}" from today's lesson.`
    ],
    more: [
      `I used "${lower}" while talking about New Zealand.`,
      `In our project, "${lower}" was a helpful word.`,
      `We built a short dialogue with "${lower}".`
    ]
  };
  const simple = [
    `Today we practiced "${lower}" in English class.`,
    `I can use "${lower}" in a correct sentence now.`,
    `My classmate and I used "${lower}" in a dialogue.`
  ];
  let pool = byTopic[topic] || simple;
  if (levelKey === "B1") {
    pool = pool.concat([
      `I can use "${lower}" confidently when explaining my ideas.`,
      `During discussion, I used "${lower}" in a clear sentence.`
    ]);
  }
  const filtered = pool.filter((s) => !previous.has(s));
  const use = filtered.length ? filtered : pool;
  const idx = Math.floor(Math.random() * use.length);
  return use[idx];
}

function escapeXml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function resolveFirstExistingDir(candidates) {
  for (const candidate of candidates || []) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return "";
}
function resolveStaticRoot() {
  const candidates = [__dirname, path.join(__dirname, ".."), path.join(__dirname, "..", "..")];
  for (const dir of candidates) {
    const hasIndex = fs.existsSync(path.join(dir, "index.html"));
    const hasUnit3 = fs.existsSync(path.join(dir, "unit3"));
    if (hasIndex || hasUnit3) return dir;
  }
  return __dirname;
}

function buildStepHint(userAnswer, step) {
  const ans = String(userAnswer || "").trim();
  if (!ans) return "Bitte zuerst eine kurze Antwort eingeben.";
  if (step <= 1) return "Schritt 1: Pruefe, ob dein Inhalt zur Aufgabe passt. Nutze ein Schluesselwort aus der Aufgabe.";
  if (step === 2) return "Schritt 2: Formuliere den Satz knapper und klarer. Achte auf eine vollstaendige Satzstruktur.";
  if (step === 3) return "Schritt 3: Feinschliff bei Grammatik und Rechtschreibung (Gross-/Kleinschreibung, Artikel, Punkt).";
  return "Naechster Schritt: Vergleiche deine Antwort mit der Aufgabenfrage und verbessere nur ein Detail.";
}

function localGermanGrammarFix(input) {
  let text = String(input || "").trim();
  if (!text) return "Bitte Text eingeben.";
  text = text.replace(/\s+/g, " ");
  text = text.replace(/\bprozent\b/gi, "Prozent");
  text = text.replace(/\bnotaufnahme\b/gi, "Notaufnahme");
  text = text.replace(/\bkrankenhaus\b/gi, "Krankenhaus");
  text = text.replace(/\bgegend\b/gi, "Gegend");
  text = text.charAt(0).toUpperCase() + text.slice(1);
  if (!/[.!?]$/.test(text)) text += ".";
  return text;
}

function authRequired(req, res, next) {
  const token = getAuthToken(req);
  if (!token || !sessions.has(token)) return res.status(401).json({ error: "Nicht angemeldet." });
  const session = sessions.get(token);
  const student = loadStudents().students.find((s) => s.id === session.studentId);
  if (!student) {
    sessions.delete(token);
    return res.status(401).json({ error: "Session ungueltig." });
  }
  req.student = { id: student.id, firstName: student.firstName, lastName: student.lastName, className: student.className, displayName: `${student.firstName} ${student.lastName}` };
  next();
}

function getAuthToken(req) {
  const auth = String(req.headers.authorization || "");
  if (!auth.toLowerCase().startsWith("bearer ")) return "";
  return auth.slice(7).trim();
}

function parsePictureFeedbackJson(raw) {
  if (!raw) return null;
  try {
    const cleanRaw = String(raw).replace(/```json\s*/gi, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleanRaw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch (_e) {
    return null;
  }
}

function parsePictureSentenceRewriteJson(raw) {
  if (!raw) return null;
  try {
    const cleanRaw = String(raw).replace(/```json\s*/gi, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleanRaw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch (_e) {
    return null;
  }
}

function normalizeImageMatchStatus(status) {
  const key = String(status || "").trim().toLowerCase();
  if (key === "passt" || key === "ok" || key === "fit") return "passt";
  if (key === "passt_nicht" || key === "falsch" || key === "no_fit") return "passt_nicht";
  return "unsicher";
}

function getPictureStepExpectation(step) {
  const s = Number(step) || 1;
  if (s === 1) return "General introduction to the picture (e.g. 'This picture shows ...').";
  if (s === 2) return "Place description with location markers (foreground/background/left/right/middle).";
  if (s === 3) return "People description (who they are, look, clothes).";
  if (s === 4) return "Actions in Present Progressive (am/is/are + verb-ing).";
  return "Opinion or atmosphere (e.g. I think..., The atmosphere is ...).";
}

function mergeImageMatch(primary, secondary) {
  const rank = { passt: 0, unsicher: 1, passt_nicht: 2 };
  const a = normalizeImageMatchStatus(primary?.status);
  const b = normalizeImageMatchStatus(secondary?.status);
  const worst = rank[a] >= rank[b] ? a : b;
  const reasons = [String(primary?.reason || "").trim(), String(secondary?.reason || "").trim()].filter(Boolean);
  return {
    status: worst,
    reason: reasons.join(" ")
  };
}

function evaluatePictureSentenceRules({ text, imageDescription, step }) {
  const sentence = String(text || "").trim();
  const lowerText = sentence.toLowerCase();
  const lowerImage = String(imageDescription || "").toLowerCase();

  const imageTokens = lowerImage.split(/[^a-z]+/).filter((w) => w.length >= 4);
  const textTokens = new Set(lowerText.split(/[^a-z]+/).filter(Boolean));
  const overlap = imageTokens.filter((t) => textTokens.has(t)).length;

  let imageStatus = "unsicher";
  let imageReason = "Bildbezug ist moeglich, aber noch nicht eindeutig.";
  if (overlap >= 2) {
    imageStatus = "passt";
    imageReason = "Mehrere Inhalte passen zum ausgewaehlten Bild.";
  }
  if (/\b(snow|classroom|kitchen|bedroom|office|hospital)\b/.test(lowerText) && !/\b(snow|classroom|kitchen|bedroom|office|hospital)\b/.test(lowerImage)) {
    imageStatus = "passt_nicht";
    imageReason = "Der Satz nennt Inhalte, die nicht zum Bildkontext passen.";
  }

  let stepStatus = "passt";
  let stepReason = "Der Satz passt zum erwarteten Schritt.";
  const s = Number(step) || 1;

  if (s === 1) {
    const ok = /\b(this picture shows|in this picture (i can see|you can see)|the picture shows)\b/i.test(sentence);
    if (!ok) {
      stepStatus = "unsicher";
      stepReason = "Schritt 1 braucht eine klare Einleitung (z. B. 'This picture shows ...').";
    }
  } else if (s === 2) {
    const ok = /\b(foreground|background|on the left|on the right|in the middle|at the top|at the bottom)\b/i.test(sentence);
    if (!ok) {
      stepStatus = "passt_nicht";
      stepReason = "Schritt 2 braucht Ortsangaben wie foreground/background/left/right.";
    }
  } else if (s === 3) {
    const ok = /\b(there (is|are)|people|person|boy|girl|man|woman|family|friends|wearing|looks like)\b/i.test(sentence);
    if (!ok) {
      stepStatus = "unsicher";
      stepReason = "Schritt 3 sollte Personen oder Kleidung klar beschreiben.";
    }
  } else if (s === 4) {
    const ok = /\b(am|is|are)\s+\w+ing\b/i.test(sentence);
    if (!ok) {
      stepStatus = "passt_nicht";
      stepReason = "Schritt 4 verlangt Present Progressive (am/is/are + Verb-ing).";
    }
  } else if (s === 5) {
    const ok = /\b(i think|in my opinion|i like|i don't like|the atmosphere is|it looks)\b/i.test(sentence);
    if (!ok) {
      stepStatus = "unsicher";
      stepReason = "Schritt 5 sollte Meinung oder Atmosphaere enthalten.";
    }
  }

  return mergeImageMatch(
    { status: imageStatus, reason: imageReason },
    { status: stepStatus, reason: stepReason }
  );
}

function buildPictureSentenceRewriteFallback({ text, imageDescription, step }) {
  let corrected = normalizeEnglishSentence(text);
  corrected = normalizePictureStudentTypos(corrected);

  const check = evaluatePictureSentenceRules({
    text: corrected,
    imageDescription,
    step
  });

  return {
    correctedText: corrected,
    imageMatch: check
  };
}

function normalizePictureStudentTypos(input) {
  let out = String(input || "");
  out = out
    .replace(/\bi\b/g, "I")
    .replace(/\bim\b/gi, "I'm")
    .replace(/\bi'm\b/gi, "I'm")
    .replace(/\bdont\b/gi, "don't")
    .replace(/\bdoesnt\b/gi, "doesn't")
    .replace(/\bisnt\b/gi, "isn't")
    .replace(/\baren't\b/gi, "aren't")
    .replace(/\bpeoples\b/gi, "people")
    .replace(/\bchilds\b/gi, "children")
    .replace(/\bfreinds\b/gi, "friends")
    .replace(/\bfrends\b/gi, "friends")
    .replace(/\bnthe\b/gi, "in the")
    .replace(/\bi nthe\b/gi, "in the")
    .replace(/\bbackgrund\b/gi, "background")
    .replace(/\bbakground\b/gi, "background")
    .replace(/\belefant\b/gi, "elephant")
    .replace(/\bgirafe\b/gi, "giraffe")
    .replace(/\bthare\b/gi, "there")
    .replace(/\bthexare\b/gi, "there are");
  out = out.replace(/\s+/g, " ").trim();
  if (out) out = out.charAt(0).toUpperCase() + out.slice(1);
  if (out && !/[.!?]$/.test(out)) out += ".";
  return out;
}

function buildPictureFeedbackFallback({ text, words, missingBlocks, quick, targetMin, targetMax }) {
  const sentences = String(text || "").split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const connectors = (String(text || "").match(/\b(and|because|while|then|also|after that|first|finally|however)\b/gi) || []).length;

  let logicScore = 5;
  if (sentences.length < 3) logicScore -= 1;
  if (connectors < 1) logicScore -= 1;
  if (!quick.hasLocation || !quick.hasPresentProgressive) logicScore -= 1;
  logicScore = Math.max(1, Math.min(5, logicScore));

  const logicStatus = logicScore >= 4 ? "stark" : logicScore >= 3 ? "teilweise" : "schwach";
  const logicDetails = [];
  if (sentences.length < 3) logicDetails.push("Die Beschreibung ist noch zu kurz fuer einen klaren Gedankengang.");
  if (connectors < 1) logicDetails.push("Nutze Verbindungswoerter (z. B. 'and', 'because', 'while') fuer bessere Logik.");
  if (!quick.hasLocation) logicDetails.push("Die Raumlogik fehlt teilweise (foreground/background/left/right).");
  if (!quick.hasPresentProgressive) logicDetails.push("Handlungen im Present Progressive fehlen fuer eine stimmige Situationsbeschreibung.");
  if (!logicDetails.length) logicDetails.push("Die Abfolge der Informationen wirkt insgesamt logisch und gut nachvollziehbar.");

  const strengths = [];
  if (quick.hasIntro) strengths.push("Du hast eine erkennbare Einleitung.");
  if (quick.hasLocation) strengths.push("Du nutzt Ortsangaben.");
  if (quick.hasPeople) strengths.push("Personen werden genannt.");
  if (quick.hasPresentProgressive) strengths.push("Present Progressive ist vorhanden.");
  if (quick.hasOpinion) strengths.push("Eine eigene Meinung/Atmosphaere ist enthalten.");
  if (!strengths.length) strengths.push("Du hast eine gute Basis gestartet.");

  const nextSteps = [
    missingBlocks[0] ? `Ergaenze zuerst: ${missingBlocks[0]}.` : "Formuliere die Einleitung noch praeziser.",
    words < targetMin ? `Erweitere auf mindestens ${targetMin} Woerter mit konkreten Details.` : words > targetMax ? `Kuerze auf maximal ${targetMax} Woerter und streiche Wiederholungen.` : "Behalte die gute Laenge bei und verbessere Details.",
    "Ordne deine Saetze klar: allgemein -> Ort -> Personen -> Handlungen -> Meinung."
  ];

  return {
    summary: "Dein Text ist ein guter Anfang. Mit klareren Details und besserer Satzverknuepfung wird er deutlich staerker.",
    strengths,
    missing: missingBlocks.length ? missingBlocks : ["Keine groesseren Inhaltsluecken erkannt."],
    logic: {
      score: logicScore,
      status: logicStatus,
      details: logicDetails
    },
    next_steps: nextSteps,
    example_upgrade: "In the foreground, two friends are sharing food, while another boy is talking and smiling."
  };
}

function clampRubricScore0to4(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(4, Math.round(n)));
}

function buildPictureRubricFallback({ text, words, quick }) {
  const lower = String(text || "").toLowerCase();
  const sentenceCount = String(text || "").split(/[.!?]+/).map((s) => s.trim()).filter(Boolean).length;
  const connectorHits = (lower.match(/\b(and|also|then|because|while|in the background|in the foreground)\b/g) || []).length;
  const adjectiveHits = (lower.match(/\b(happy|sunny|beautiful|relaxed|excited|friendly|warm)\b/g) || []).length;
  const clothingHits = (lower.match(/\b(t-?shirt|jacket|jeans|hat|shirt|clothes|wearing)\b/g) || []).length;
  const vocabHits = (lower.match(/\b(jeep|safari|animal|animals|camera|cameras|guide|elephant|giraffe)\b/g) || []).length;
  const positionHits = (lower.match(/\b(foreground|background|left|right|middle)\b/g) || []).length;

  let content = 1;
  if (quick.hasPeople) content += 1;
  if (positionHits >= 1) content += 1;
  if (vocabHits >= 2) content += 1;
  content = Math.max(0, Math.min(4, content));

  let vocabulary = 1;
  if (vocabHits >= 2) vocabulary += 1;
  if (adjectiveHits >= 1) vocabulary += 1;
  if (clothingHits >= 1) vocabulary += 1;
  vocabulary = Math.max(0, Math.min(4, vocabulary));

  let sentenceBuild = 1;
  if (sentenceCount >= 3) sentenceBuild += 1;
  if (connectorHits >= 1) sentenceBuild += 1;
  if (quick.hasPresentProgressive) sentenceBuild += 1;
  sentenceBuild = Math.max(0, Math.min(4, sentenceBuild));

  let structure = 1;
  if (quick.hasLocation) structure += 1;
  if (sentenceCount >= 6) structure += 1;
  if (positionHits >= 2) structure += 1;
  structure = Math.max(0, Math.min(4, structure));

  const total = content + vocabulary + sentenceBuild + structure;
  const level = total >= 13 ? "sehr gut" : total >= 10 ? "gut" : total >= 7 ? "solide" : "ausbaufähig";

  return {
    content: { score: content, max: 4, note: "Personen, Ort und wichtige Bilddetails sind erkennbar." },
    vocabulary: { score: vocabulary, max: 4, note: "Passender Wortschatz und Adjektive werden genutzt." },
    sentence_build: { score: sentenceBuild, max: 4, note: "Saetze sind meist verstaendlich und verbunden." },
    structure: { score: structure, max: 4, note: "Die Beschreibung ist grob logisch geordnet." },
    total: { score: total, max: 16, level }
  };
}

function normalizePictureRubric(aiRubric, fallbackRubric) {
  const fb = fallbackRubric || buildPictureRubricFallback({ text: "", words: 0, quick: {} });
  const src = aiRubric && typeof aiRubric === "object" ? aiRubric : {};

  const contentScore = clampRubricScore0to4(src?.content?.score ?? src?.inhalt?.score ?? fb.content.score);
  const vocabScore = clampRubricScore0to4(src?.vocabulary?.score ?? src?.wortschatz?.score ?? fb.vocabulary.score);
  const sentenceScore = clampRubricScore0to4(src?.sentence_build?.score ?? src?.satzbau?.score ?? fb.sentence_build.score);
  const structureScore = clampRubricScore0to4(src?.structure?.score ?? src?.struktur?.score ?? fb.structure.score);

  const total = contentScore + vocabScore + sentenceScore + structureScore;
  const level = total >= 13 ? "sehr gut" : total >= 10 ? "gut" : total >= 7 ? "solide" : "ausbaufähig";

  return {
    content: {
      score: contentScore,
      max: 4,
      note: String(src?.content?.note || src?.inhalt?.note || fb.content.note || "")
    },
    vocabulary: {
      score: vocabScore,
      max: 4,
      note: String(src?.vocabulary?.note || src?.wortschatz?.note || fb.vocabulary.note || "")
    },
    sentence_build: {
      score: sentenceScore,
      max: 4,
      note: String(src?.sentence_build?.note || src?.satzbau?.note || fb.sentence_build.note || "")
    },
    structure: {
      score: structureScore,
      max: 4,
      note: String(src?.structure?.note || src?.struktur?.note || fb.structure.note || "")
    },
    total: {
      score: total,
      max: 16,
      level
    }
  };
}
function clean(v) { return String(v || "").trim(); }

function normalizeKey(firstName, lastName, className) {
  return `${firstName}|${lastName}|${className}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
}

function uid(prefix) { return `${prefix}_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`; }

function clampPercent(p) {
  const n = Number(p);
  if (Number.isNaN(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function numberOr(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function safeMeta(meta) {
  if (!meta || typeof meta !== "object") return {};
  try { return JSON.parse(JSON.stringify(meta)); } catch (_e) { return {}; }
}

function ensureDataFiles() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STUDENTS_FILE)) fs.writeFileSync(STUDENTS_FILE, JSON.stringify({ students: [] }, null, 2), "utf8");
  if (!fs.existsSync(PROGRESS_FILE)) fs.writeFileSync(PROGRESS_FILE, JSON.stringify({ records: [] }, null, 2), "utf8");
}

function loadStudents() {
  try { return JSON.parse(fs.readFileSync(STUDENTS_FILE, "utf8")); } catch (_e) { return { students: [] }; }
}

function saveStudents(data) { fs.writeFileSync(STUDENTS_FILE, JSON.stringify(data, null, 2), "utf8"); }

function loadProgress() {
  try { return JSON.parse(fs.readFileSync(PROGRESS_FILE, "utf8")); } catch (_e) { return { records: [] }; }
}

function saveProgress(data) { fs.writeFileSync(PROGRESS_FILE, JSON.stringify(data, null, 2), "utf8"); }

function shuffle(arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function average(nums) {
  if (!nums.length) return 0;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

function buildStudentOverview(records) {
  const byExercise = new Map();
  for (const r of records) {
    const key = String(r.exerciseId || "");
    if (!key) continue;
    if (!byExercise.has(key)) byExercise.set(key, []);
    byExercise.get(key).push(r);
  }

  const overview = [];
  for (const [exerciseId, recs] of byExercise.entries()) {
    recs.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
    const latest = recs[recs.length - 1];
    const bestPercent = Math.max(...recs.map((r) => Number(r.percent || 0)));
    overview.push({
      exerciseId,
      exerciseName: latest.exerciseName || exerciseId,
      unit: latest.unit || "",
      category: latest.category || "",
      attempts: recs.length,
      completed: recs.some((r) => r.completed),
      latestPercent: Number(latest.percent || 0),
      bestPercent,
      lastAt: latest.createdAt
    });
  }

  overview.sort((a, b) => String(b.lastAt).localeCompare(String(a.lastAt)));
  return overview;
}









