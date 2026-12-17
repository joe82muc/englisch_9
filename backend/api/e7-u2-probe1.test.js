"use strict";

// Englisch 7M, Unit 2, Probe 1 (17.12.2026): 15 unregelmäßige Verben als Tabelle wie im Buch + 15 Vokabeln bis
// „time of year“ = 30 Punkte, M-Schlüssel, keine Note 6, Kopierversuche mit Text
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const express = require("express");
const { registerVokabeltestRoutes, verbFormen } = require("./vokabeltest");
const { TESTS } = require("./vokabeltest-daten");

const ID = "e7m-u2-probe1";
// Die drei Formen und das Deutsch genau wie in der „List of irregular verbs“ im Buch (S. 118–119)
const BUCH = {
  "be": ["was, were", "been", "sein"], "buy": ["bought", "bought", "kaufen"], "choose": ["chose", "chosen", "(aus)wählen"],
  "cost": ["cost", "cost", "kosten"], "drink": ["drank", "drunk", "trinken"], "eat": ["ate", "eaten", "essen"],
  "fly": ["flew", "flown", "fliegen"], "forget": ["forgot", "forgotten", "vergessen"], "go": ["went", "gone", "gehen; fahren"],
  "lose": ["lost", "lost", "verlieren"], "run": ["ran", "run", "laufen; rennen"], "see": ["saw", "seen", "sehen"],
  "think": ["thought", "thought", "denken; glauben"], "throw": ["threw", "thrown", "werfen"], "write": ["wrote", "written", "schreiben"]
};

test("Daten: nur 7M, 30 Aufgaben, 15 Verben wie im Buch, durcheinander, dann 15 Vokabeln", () => {
  const t = TESTS[ID];
  assert.ok(t, "Probe vorhanden");
  assert.equal(TESTS["e7r-u2-probe1"], undefined, "nur 7M");
  assert.equal(t.classLevel, "7M");
  assert.equal(t.gradeScale, undefined, "M-Zug-Schlüssel (50 % = Note 4)");
  assert.equal(t.items.length, 30, "30 Punkte");
  const verben = t.items.slice(0, 15), vokabeln = t.items.slice(15);
  verben.forEach((it, i) => {
    const f = verbFormen(it.solutions);
    assert.equal(f.length, 1, "Aufgabe " + (i + 1) + " ist eine Verbaufgabe");
    const [inf, past, pp] = f[0];
    const buch = BUCH[inf[0]];
    assert.ok(buch, inf[0] + " steht in der Buchliste");
    assert.equal(past.join(", "), buch[0], inf[0] + ": simple past wie im Buch");
    assert.equal(pp.join(", "), buch[1], inf[0] + ": past participle wie im Buch");
    assert.equal(it.prompt, buch[2], inf[0] + ": Deutsch wie im Buch");
  });
  assert.equal(new Set(verben.map((it) => it.prompt)).size, 15, "15 verschiedene Verben");
  const reihe = verben.map((it) => verbFormen(it.solutions)[0][0][0]);
  assert.notDeepEqual(reihe, [...reihe].sort(), "nicht alphabetisch wie im Buch");
  vokabeln.forEach((it) => assert.equal(verbFormen(it.solutions).length, 0, it.prompt + " ist eine Vokabel"));
  assert.equal(vokabeln[vokabeln.length - 1].prompt, "Jahreszeit", "letzte Vokabel: time of year");
  // Vokabeln aus dem Stoff bis „time of year“: alle stehen so schon in Vokabeltest 1 oder 2 von 7M
  const bisher = new Map([...TESTS["e7m-u2-test1"].items, ...TESTS["e7m-u2-test2"].items].map((it) => [it.prompt, it]));
  const nachFilm = ["Requisit", "Grund", "heben; hochheben", "schwer", "selten", "Kette", "zum Beispiel", "Universität", "Partnerstadt"];
  vokabeln.forEach((it) => {
    assert.ok(bisher.has(it.prompt), it.prompt + " kommt in den Vokabeltests von Unit 2 vor");
    assert.ok(!nachFilm.includes(it.prompt), it.prompt + " liegt nicht nach time of year");
  });
});

let server, basis;
const kindZumCode = async (code) => (/^7\d\d$/.test(code) ? { code, klasse: "7aM", lrs: false } : null);
test.before(async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "e7-u2-probe1-"));
  const app = express();
  app.use(express.json());
  registerVokabeltestRoutes(app, { dataDir, teacherPassword: "pw", tests: TESTS, hashSecret: "x", kindZumCode, askAnthropic: async () => "" });
  await new Promise((resolve) => { server = app.listen(0, "127.0.0.1", resolve); });
  basis = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server && server.close());
const post = async (route, body) => {
  const res = await fetch(basis + "/api/vokabeltest/" + route, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, data: await res.json() };
};
// Richtige Antworten so, wie die Testseite sie schickt: die drei Tabellenfelder mit „, “ verbunden
const richtig = () => TESTS[ID].items.map((it) => {
  const f = verbFormen(it.solutions);
  return f.length ? f[0].map((a) => a[0]).join(", ") : it.solutions[0].split(";")[0].trim();
});

test("Ablauf: zuerst gesperrt, Start kennzeichnet die Verben, 30 von 30, Fehler zählen je Zeile", async () => {
  const liste = (await fetch(basis + "/api/vokabeltest/list").then((r) => r.json())).tests.find((t) => t.id === ID);
  assert.equal(liste.unlocked, false, "zuerst gesperrt");
  assert.equal(liste.itemCount, 30);
  assert.equal((await post("start", { testId: ID, code: "701" })).status, 403);
  assert.equal((await post("unlock", { password: "pw", testId: ID, open: true })).status, 200);

  const start = await post("start", { testId: ID, code: "701" });
  assert.equal(start.status, 200);
  assert.equal(start.data.items.filter((it) => it.verb).length, 15, "15 Aufgaben mit verb: true");
  assert.ok(start.data.items.slice(0, 15).every((it) => it.verb) && start.data.items.slice(15).every((it) => !it.verb));
  assert.ok(!JSON.stringify(start.data).includes("thrown"), "keine Lösungen beim Start");
  assert.deepEqual([start.data.regel.verlassen, start.data.regel.kopieren], [0, 0], "Verlassen und Kopieren: keine Note 6");
  assert.equal(start.data.regel.vermerk, true, "Kopierversuche werden vermerkt");

  const voll = await post("submit", { testId: ID, code: "701", answers: richtig() });
  assert.equal(voll.status, 200);
  const rv = voll.data.result;
  assert.deepEqual([rv.score, rv.total, rv.grade], [30, 30, 1]);

  // was oder were reicht, „to“ vor dem Infinitiv stört nicht, time of the year zählt
  const a = richtig();
  a[5] = "be, was, been"; a[0] = "to see, saw, seen"; a[29] = "time of the year";
  // Zeile mit einer falschen Form = 0 Punkte, leeres Feld (Testseite schickt ___) = 0 Punkte
  a[1] = "buy, buyed, bought"; a[2] = "write, ___, written"; a[16] = "contest";
  const r = (await post("submit", { testId: ID, code: "702", answers: a })).data.result;
  assert.equal(r.score, 27, "3 Fehler");
  assert.equal(r.details[5].correct && r.details[0].correct && r.details[29].correct, true);
  assert.match(r.details[1].comment, /simple past|bought/, "Hinweis, welche Form nicht stimmt");
  assert.equal(r.details[2].correct, false);
  // M-Schlüssel: 15 von 30 = 50 % = Note 4
  const h = richtig().map((x, i) => (i % 2 ? "" : x));
  const rh = (await post("submit", { testId: ID, code: "703", answers: h })).data.result;
  assert.deepEqual([rh.score, rh.percent, rh.grade], [15, 50, 4]);
});

test("Kopierversuch beendet die Probe nicht und steht mit Text in der Abgabe", async () => {
  await post("unlock", { password: "pw", testId: ID, open: true });
  await post("start", { testId: ID, code: "704" });
  const v = await post("vorfall", { testId: ID, code: "704", verlassen: 3, kopieren: 2, answers: richtig(),
    kopierLog: [{ zeit: new Date().toISOString(), art: "paste", zeichen: 4, text: "seen" }] });
  assert.equal(v.status, 200);
  const ab = await post("submit", { testId: ID, code: "704", answers: richtig(), verlassen: 3, regel: true, kopierversuche: 2,
    protokoll: { einfuegen: [{ zeit: new Date().toISOString(), art: "paste", zeichen: 4, text: "seen", erlaubt: false }] } });
  assert.equal(ab.status, 200);
  assert.equal(ab.data.result.grade, 1, "keine Note 6");
  const erg = await post("results", { password: "pw", testId: ID });
  const s = erg.data.submissions.find((x) => x.code === "704");
  assert.ok(s, "Abgabe da");
  assert.equal(s.grade, 1);
  assert.match(JSON.stringify(s), /seen/, "Text des Kopierversuchs ist festgehalten");
});
