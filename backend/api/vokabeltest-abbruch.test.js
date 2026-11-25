"use strict";

// Testregeln der Vokabeltests (16.10.2026): 5× verlassen oder 2. Kopierversuch -> Test beendet, Note 6;
// der Server zählt mit (/vorfall), die Lehrkraft kann die Note 6 aufheben (/abbruch).
// Seit 21.10.2026 (Englisch): Verlassen gibt keine Note 6 mehr (nur Warnung und Vermerk), schon der 1. Kopierversuch = Note 6.
// Seit 24.11.2026 (Deutsch und Englisch, Wunsch der Lehrkraft: „… nicht aus irgendwelchen gründen automatisch abgeben und mit 6
// bewertet werden. vermerke kopierversuche deutlich und auch was kopiert wurde“): keine automatische Note 6, kein automatisches
// Abgeben (auch nicht durch den Server), Kopierversuche mit Text in der Abgabe. Schon gespeicherte Note 6 bleibt.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const express = require("express");
const { registerVokabeltestRoutes, TEST_REGEL } = require("./vokabeltest");

const TESTS = {
  "e9r-u1-x": { id: "e9r-u1-x", title: "Test X", unit: "Englisch 9R / Unit 1", classLevel: "9R", gradeScale: "9R", direction: "de-en", items: [
    { prompt: "Hund", solutions: ["dog"], direction: "de-en" },
    { prompt: "Katze", solutions: ["cat"], direction: "de-en" }
  ] }
};
const kindZumCode = async (code) => (code === "000" ? { code, klasse: "Lehrkraft", zug: "", lrs: false, lehrer: true }
  : /^\d{3}$/.test(code) ? { code, klasse: "9a", zug: "R", lrs: false } : null);
const NEU = { verlassen: 0, kopieren: 0, wegSekunden: 0, ruheMinuten: 0, vermerk: true };

let server, basis, dataDir, vt;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "vt-abbruch-"));
  const app = express();
  app.use(express.json());
  vt = registerVokabeltestRoutes(app, { automatischTaktMs: 3600000, dataDir, teacherPassword: "pw", tests: TESTS, hashSecret: "x", kindZumCode, askAnthropic: async () => "" });
  await new Promise((resolve) => { server = app.listen(0, "127.0.0.1", resolve); });
  basis = `http://127.0.0.1:${server.address().port}`;
  await post("/api/vokabeltest/unlock", { password: "pw", testId: "e9r-u1-x", open: true });
});
test.after(() => server && server.close());

async function post(route, body) {
  const res = await fetch(basis + route, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, data: await res.json() };
}
const abgabe = async (code) => (await post("/api/vokabeltest/results", { password: "pw", testId: "e9r-u1-x" })).data.submissions.find((s) => s.code === code);

test("Regel (seit 24.11.2026): keine Note 6, kein automatisches Abgeben, Kopierversuche mit Text vermerken", () => {
  assert.deepEqual(TEST_REGEL, NEU);
});

test("Start nennt Regel und bisherige Zahlen; der Server zählt mit und nimmt den höchsten Stand", async () => {
  const s1 = await post("/api/vokabeltest/start", { testId: "e9r-u1-x", code: "101" });
  assert.equal(s1.status, 200);
  assert.deepEqual(s1.data.regel, NEU);
  assert.deepEqual(s1.data.vorfaelle, { verlassen: 0, kopieren: 0, wegSumme: 0, weg: null, aktiv: null });
  assert.equal(s1.data.weiter, undefined);

  assert.equal((await post("/api/vokabeltest/vorfall", { testId: "e9r-u1-x", code: "101", verlassen: 3, wegSumme: 40 })).status, 200);
  // ein zweites Gerät mit niedrigeren Zahlen setzt nichts zurück
  const v = await post("/api/vokabeltest/vorfall", { testId: "e9r-u1-x", code: "101", verlassen: 1, kopieren: 0 });
  assert.equal(v.data.verlassen, 3);
  assert.equal(v.data.kopieren, 0);
  const s2 = await post("/api/vokabeltest/start", { testId: "e9r-u1-x", code: "101" });
  assert.deepEqual(s2.data.vorfaelle, { verlassen: 3, kopieren: 0, wegSumme: 40, weg: null, aktiv: null });

  // ohne gültigen Code nichts
  assert.equal((await post("/api/vokabeltest/vorfall", { testId: "e9r-u1-x", code: "000", verlassen: 9 })).status, 403);
});

test("Ohne Regelverstoß: Note nach Punkten, Zahlen stehen in der Abgabe", async () => {
  const r = await post("/api/vokabeltest/submit", { testId: "e9r-u1-x", code: "101", answers: ["dog", "cat"], verlassen: 2, regel: true, kopierversuche: 0 });
  assert.equal(r.status, 200);
  const rec = await abgabe("101");
  assert.equal(rec.grade, 1);
  assert.equal(rec.verlassen, 3, "der Server hatte schon 3 gezählt");
  assert.equal(rec.wegSekunden, 40);
  assert.equal(rec.kopierversuche, 0);
  assert.equal(rec.abbruch, undefined);
  // nach der Abgabe ist der Zwischenstand weg
  const vf = JSON.parse(fs.readFileSync(path.join(dataDir, "vokabeltest_vorfaelle.json"), "utf8"));
  assert.equal(vf.vorfaelle["e9r-u1-x|code|101"], undefined);
});

test("Oft verlassen: keine Note 6 – auch wenn eine ältere Seite noch „verlassen“ meldet", async () => {
  const r = await post("/api/vokabeltest/submit", { testId: "e9r-u1-x", code: "102", answers: ["dog", "cat"], verlassen: 5, regel: true,
    kopierversuche: 0, abbruch: { grund: "verlassen" } });
  assert.equal(r.status, 200);
  const rec = await abgabe("102");
  assert.equal(rec.score, 2);
  assert.equal(rec.grade, 1);
  assert.equal(rec.abbruch, undefined);
  assert.equal(rec.verlassen, 5, "das Verlassen steht weiter in der Abgabe");
});

test("Kopierversuche: keine Note 6 (auch wenn eine ältere Seite „kopieren“ meldet) – Zahl, Text und Aufgabe stehen in der Abgabe", async () => {
  const lang = "x".repeat(400);
  await post("/api/vokabeltest/submit", { testId: "e9r-u1-x", code: "103", answers: ["dog", ""], regel: true, kopierversuche: 3, regelKopieren: 1, abbruch: { grund: "kopieren" },
    protokoll: { wechsel: [], spruenge: [],
      kopieren: [{ zeit: "2026-11-24T09:14:05.000Z", art: "copy", zeichen: 3, text: "dog", feld: "Aufgabe 1 (Hund)" }],
      einfuegen: [{ zeit: "2026-11-24T09:15:00.000Z", art: "paste", zeichen: 3, woerter: 1, erlaubt: false, text: "cat", feld: "Aufgabe 2 (Katze)" },
        { zeit: "2026-11-24T09:16:00.000Z", art: "drop", zeichen: 400, woerter: 1, erlaubt: false, text: lang, feld: "Aufgabe 2 (Katze)" }] } });
  const rec = await abgabe("103");
  assert.equal(rec.score, 1);
  assert.equal(rec.grade, 3, "50 % im R-Schlüssel – keine Note 6");
  assert.equal(rec.abbruch, undefined);
  assert.equal(rec.kommentar, undefined);
  assert.equal(rec.kopierversuche, 3);
  assert.deepEqual(rec.protokoll.kopieren, [{ zeit: "2026-11-24T09:14:05.000Z", art: "copy", zeichen: 3, text: "dog", feld: "Aufgabe 1 (Hund)" }]);
  assert.equal(rec.protokoll.einfuegen[0].text, "cat");
  assert.equal(rec.protokoll.einfuegen[0].art, "paste");
  assert.equal(rec.protokoll.einfuegen[1].art, "drop");
  assert.equal(rec.protokoll.einfuegen[1].text.length, 300, "der Text ist auf 300 Zeichen gekürzt");
  // eine Abgabe ohne Abbruch lässt sich nicht „aufheben“
  assert.equal((await post("/api/vokabeltest/abbruch", { password: "pw", submissionId: rec.id, aufheben: true })).status, 409);
});

test("Kopierprotokoll vom Server: was die Seite während des Tests gemeldet hat (/vorfall), steht in der Abgabe – auch ohne Protokoll der Seite", async () => {
  await post("/api/vokabeltest/start", { testId: "e9r-u1-x", code: "104" });
  await post("/api/vokabeltest/vorfall", { testId: "e9r-u1-x", code: "104", verlassen: 5, kopieren: 1,
    kopierLog: [{ zeit: "2026-11-24T10:14:00.000Z", art: "paste", zeichen: 3, text: "cat", feld: "Aufgabe 2 (Katze)" }] });
  // eine zweite Meldung (anderes Gerät) ergänzt, die erste bleibt
  await post("/api/vokabeltest/vorfall", { testId: "e9r-u1-x", code: "104", kopieren: 2,
    kopierLog: [{ zeit: "2026-11-24T10:15:00.000Z", art: "copy", zeichen: 4, text: "Hund", feld: "Aufgabe 1 (Hund)" }] });
  await post("/api/vokabeltest/submit", { testId: "e9r-u1-x", code: "104", answers: ["dog", "cat"], verlassen: 4, regel: true, kopierversuche: 0, regelKopieren: 0 });
  const rec = await abgabe("104");
  assert.equal(rec.grade, 1);
  assert.equal(rec.abbruch, undefined);
  assert.equal(rec.kopierversuche, 2);
  assert.equal(rec.verlassen, 5);
  assert.equal(rec.protokoll.einfuegen[0].text, "cat");
  assert.equal(rec.protokoll.kopieren[0].text, "Hund");
  assert.equal(rec.protokoll.kopieren[0].feld, "Aufgabe 1 (Hund)");
  // CSV-Export: Spalte „Kopierversuche“ mit der Zahl und „Kopiert (Text)“
  const res = await fetch(basis + "/api/vokabeltest/export", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: "pw", testId: "e9r-u1-x" }) });
  const csv = await res.text();
  assert.match(csv.split("\r\n")[0], /"Kopierversuche";"Kopiert \(Text\)"/);
  assert.match(csv, /"2";"eingefügt \(Aufgabe 2 \(Katze\)\): cat \| kopiert \(Aufgabe 1 \(Hund\)\): Hund"/);
});

test("Ältere, noch offene Seite (ohne regelKopieren): auch der 2. Kopierversuch gibt keine Note 6", async () => {
  await post("/api/vokabeltest/submit", { testId: "e9r-u1-x", code: "118", answers: ["dog", "cat"], regel: true, kopierversuche: 2, abbruch: { grund: "kopieren" } });
  const r2 = await abgabe("118");
  assert.equal(r2.grade, 1);
  assert.equal(r2.abbruch, undefined);
  assert.equal(r2.kopierversuche, 2);
});

test("Schon gespeicherte Abgabe mit Note 6 bleibt (auch nach dem Neuwerten); die Lehrkraft hebt sie auf und setzt sie wieder", async () => {
  // eine Abgabe von vor dem 24.11.2026 (1. Kopierversuch = Note 6) direkt in die Datei legen
  const datei = path.join(dataDir, "vokabeltest_abgaben.json"), db = JSON.parse(fs.readFileSync(datei, "utf8"));
  const alt = { ...db.submissions.find((s) => s.code === "103"), id: "vt_alt_119", code: "119", studentKey: "code|119", firstName: "Code 119",
    grade: 6, kopierversuche: 1, abbruch: { grund: "kopieren", verlassen: 0, kopierversuche: 1, zeit: "2026-11-20T08:00:00.000Z", text: "Test beendet: Versuch zu kopieren oder einzufügen (in Englisch ohne Vorwarnung). Deshalb Note 6." },
    kommentar: "Test beendet: Versuch zu kopieren oder einzufügen (in Englisch ohne Vorwarnung). Deshalb Note 6." };
  db.submissions.push(alt);
  fs.writeFileSync(datei, JSON.stringify(db));
  let rec = await abgabe("119");
  assert.equal(rec.grade, 6);
  // Punkte ändern rechnet neu – die Note 6 bleibt, bis die Lehrkraft sie aufhebt
  assert.equal((await post("/api/vokabeltest/override", { password: "pw", submissionId: rec.id, nr: 2, points: 1 })).status, 200);
  assert.equal((await abgabe("119")).grade, 6);
  assert.equal((await post("/api/vokabeltest/abbruch", { password: "falsch", submissionId: rec.id, aufheben: true })).status, 401);
  const auf = await post("/api/vokabeltest/abbruch", { password: "pw", submissionId: rec.id, aufheben: true });
  assert.equal(auf.data.grade, 1);
  rec = await abgabe("119");
  assert.equal(rec.abbruch.aufgehoben, true);
  assert.equal(rec.kommentar, undefined);
  const wieder = await post("/api/vokabeltest/abbruch", { password: "pw", submissionId: rec.id, aufheben: false });
  assert.equal(wieder.data.grade, 6);
  assert.match((await abgabe("119")).kommentar, /kopieren oder einzufügen/);
});

test("Alte Seite ohne Regel: keine Note 6, auch bei vielen Wechseln", async () => {
  await post("/api/vokabeltest/submit", { testId: "e9r-u1-x", code: "105", answers: ["dog", "cat"], verlassen: 7 });
  const rec = await abgabe("105");
  assert.equal(rec.grade, 1);
  assert.equal(rec.abbruch, undefined);
});

test("Abgabe gelöscht (neu schreiben): die Zählung beginnt von vorn", async () => {
  await post("/api/vokabeltest/start", { testId: "e9r-u1-x", code: "106" });
  await post("/api/vokabeltest/vorfall", { testId: "e9r-u1-x", code: "106", verlassen: 2 });
  await post("/api/vokabeltest/submit", { testId: "e9r-u1-x", code: "106", answers: ["dog", "cat"], regel: true });
  // nach der Abgabe nimmt der Server keine Meldungen mehr an
  assert.equal((await post("/api/vokabeltest/vorfall", { testId: "e9r-u1-x", code: "106", verlassen: 3 })).status, 409);
  const rec = await abgabe("106");
  assert.equal((await post("/api/vokabeltest/delete-submission", { password: "pw", submissionId: rec.id })).status, 200);
  const s = await post("/api/vokabeltest/start", { testId: "e9r-u1-x", code: "106" });
  assert.deepEqual(s.data.vorfaelle, { verlassen: 0, kopieren: 0, wegSumme: 0, weg: null, aktiv: null });
});

test("Länger als 1 Minute weg: keine Note 6, die Sekunden stehen als Vermerk in der Abgabe", async () => {
  await post("/api/vokabeltest/submit", { testId: "e9r-u1-x", code: "107", answers: ["dog", "cat"], regel: true, wegSumme: 75, abbruch: { grund: "weg", sekunden: 75 } });
  const rec = await abgabe("107");
  assert.equal(rec.score, 2);
  assert.equal(rec.grade, 1);
  assert.equal(rec.abbruch, undefined);
  assert.equal(rec.wegSekunden, 75);
});

test("Hat eine ältere, noch offene Seite doch automatisch abgegeben (5 Minuten Ruhe): Note nach Punkten, nur ein Vermerk", async () => {
  await post("/api/vokabeltest/submit", { testId: "e9r-u1-x", code: "108", answers: ["dog", ""], regel: true, automatisch: "ruhe" });
  const rec = await abgabe("108");
  assert.equal(rec.grade, 3, "50 % im R-Schlüssel");
  assert.equal(rec.automatisch, "ruhe");
  assert.equal(rec.abbruch, undefined);
  // ein unbekannter Grund wird nicht übernommen
  await post("/api/vokabeltest/submit", { testId: "e9r-u1-x", code: "109", answers: ["dog", "cat"], regel: true, automatisch: "irgendwas" });
  assert.equal((await abgabe("109")).automatisch, undefined);
});

test("Der Server gibt nicht mehr von selbst ab – weder nach 5 Minuten weg noch nach 30 Minuten ohne Meldung; das Kind gibt später selbst ab", async () => {
  await post("/api/vokabeltest/start", { testId: "e9r-u1-x", code: "110" });
  const weg = new Date().toISOString();
  const v = await post("/api/vokabeltest/vorfall", { testId: "e9r-u1-x", code: "110", verlassen: 1, kopieren: 0, wegSumme: 12, sichtbar: false, weg,
    aktiv: weg, answers: ["dog", "kat"], testDate: "2026-10-17" });
  assert.equal(v.status, 200);
  await post("/api/vokabeltest/vorfall", { testId: "e9r-u1-x", code: "111", sichtbar: true, aktiv: new Date().toISOString(), answers: ["dog", ""] });
  // Start auf einem anderen Gerät erfährt, seit wann die Seite verlassen ist und wie lange schon insgesamt
  const s = await post("/api/vokabeltest/start", { testId: "e9r-u1-x", code: "110" });
  assert.equal(s.data.vorfaelle.weg, weg);
  assert.equal(s.data.vorfaelle.wegSumme, 12);
  assert.equal(await vt.automatischAbgeben(Date.now() + 6 * 60 * 1000), 0, "nach 6 Minuten weg: nichts abgegeben");
  assert.equal(await vt.automatischAbgeben(Date.now() + 31 * 60 * 1000), 0, "nach 31 Minuten ohne Meldung: nichts abgegeben");
  assert.equal(await abgabe("110"), undefined);
  assert.equal(await abgabe("111"), undefined);
  // die Seite meldet weiter, das Kind gibt selbst ab
  assert.equal((await post("/api/vokabeltest/vorfall", { testId: "e9r-u1-x", code: "110", sichtbar: true })).status, 200);
  assert.equal((await post("/api/vokabeltest/submit", { testId: "e9r-u1-x", code: "110", answers: ["dog", "kat"], regel: true, wegSumme: 400 })).status, 200);
  const rec = await abgabe("110");
  assert.equal(rec.grade, 3, "50 % im R-Schlüssel – Verlassen gibt keine Note 6");
  assert.equal(rec.automatisch, undefined);
  assert.equal(rec.wegSekunden, 400);
});

test("Summe aus mehreren Wechseln: auch 61 Sekunden oder mehr geben keine Note 6 – der höchste Stand steht als Vermerk da", async () => {
  await post("/api/vokabeltest/submit", { testId: "e9r-u1-x", code: "114", answers: ["dog", "cat"], regel: true, wegSumme: 61 });
  const rec = await abgabe("114");
  assert.equal(rec.grade, 1);
  assert.equal(rec.abbruch, undefined);
  assert.equal(rec.wegSekunden, 61);
  // Server kennt die höhere Summe (anderes Gerät)
  await post("/api/vokabeltest/vorfall", { testId: "e9r-u1-x", code: "116", wegSumme: 70 });
  await post("/api/vokabeltest/submit", { testId: "e9r-u1-x", code: "116", answers: ["dog", "cat"], regel: true, wegSumme: 10 });
  const r116 = await abgabe("116");
  assert.equal(r116.grade, 1);
  assert.equal(r116.wegSekunden, 70);
});
