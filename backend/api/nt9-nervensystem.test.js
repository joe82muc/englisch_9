"use strict";

// NT 9, Probe Nervensystem (25.11.2026): nach Regelhefteinträgen und Modulen N1 bis N6, 12 Animationen, 7 offene Fragen,
// 50 Punkte, 45 Minuten, übliche Testregeln; gleiche Aufgaben für 9M (M-Schlüssel) und 9R (R-Schlüssel).
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("fs");
const os = require("os");
const path = require("path");
const express = require("express");
const { registerInfoaustauschRoutes } = require("./infoaustausch");
const { TESTS, GRADE_SCALE, KI_REGELN } = require("./nt9-probe-daten");
const { ITEMS } = require("./nt9-nervensystem");

const PW = "Nur-ein-Test-4711";
const KINDER = { 301: "9aM", 302: "9aM", 401: "9b", 402: "9b" };
const kindZumCode = async (code) => (KINDER[code] ? { code: String(code), klasse: KINDER[code] } : null);
const IDS = ["nt9m-nervensystem", "nt9r-nervensystem"];
const MODULE = ["ns-reiz", "ns-aufbau", "ns-gedaechtnis", "ns-reflexe", "ns-vegetativ", "ns-schutz"];
const punkteVon = (it) => (it.type === "match" ? it.rows.length : it.points);
// Schätzung wie in block-proben.test.js / pruefe-block.js
const minuten = (it) => (it.type === "choice" ? 0.75 : it.type === "text" ? 1 + 0.9 * it.points : 0.5 + 0.4 * it.rows.length);
// richtige Klick-Antworten, bis genau soll Punkte erreicht sind; Textaufgaben bleiben leer
function antwortenMit(t, soll) {
  let summe = 0;
  return t.items.map((it) => {
    if (it.type === "text") return "";
    const leer = it.type === "match" ? it.rows.map(() => null) : null;
    if (summe + punkteVon(it) > soll) return leer;
    summe += punkteVon(it);
    return it.type === "match" ? it.rows.map((r) => r.answer) : it.answer;
  });
}

// Website-Ordner (GRUMI) mit den Bildern: neben dem Repo (9/Englisch_9/backend/api → ../../../..) oder über GRUMI_DIR.
// Fehlt er (z. B. auf dem Server), werden die Datei-Prüfungen übersprungen.
const GRUMI = [process.env.GRUMI_DIR, path.join(__dirname, "..", "..", "..", "..")].find((d) => d && fs.existsSync(path.join(d, "9M", "NT_9")));
const bildDatei = (ordner, bild) => path.join(GRUMI, ordner, "NT_9", "App12_Organische_Rohstoffe", bild);
// Was in einer Bilddatei und in der Bildbeschreibung nicht stehen darf (die Lösung der Bildaufgabe) – die Kinder können die Datei öffnen
const VERBOTEN = {
  "ns-weg": ["reizaufnahme", "erregung", "sensorisch", "motorisch", "verarbeitung", "sinneszell"],
  "ns-lineal": ["reaktionszeit", "ablenkung", "länger", "kürzer"],
  "ns-gehirn": ["großhirn", "grosshirn", "kleinhirn", "zwischenhirn", "mittelhirn", "verlängert"],
  "ns-synapse": ["endknöpfchen", "überträger", "spalt", "impuls", "einbahn", "richtung", "botenstoff", "synapse"],
  "ns-modell": ["ultrakurz", "kurzzeit", "langzeit", "gedächtnis", "filter"],
  "ns-kurve": ["vergess", "langsamer", "wiederhol"],
  "ns-knie": ["sensorisch", "motorisch", "rückenmark", "gehirn", "sinneszell", "reflexbogen"],
  "ns-herd": ["rückenmark", "sensorisch", "motorisch", "umgeschaltet", "kürzer", "entscheid", "schmerz"],
  "ns-schreck": ["sympathikus", "adrenalin", "nebenniere"],
  "ns-wippe": ["sympathikus", "gegenspieler"],
  "ns-schaedel": ["hirnhaut", "spinngeweb", "schädelknochen", "gehirnflüssigkeit", "kopfhaut"],
  "ns-helm": ["schaumstoff", "zusammengedrückt"]
};
const bildName = (bild) => bild.replace(/^assets\/probe\//, "").replace(/\.svg$/, "");

async function mitServer(lauf) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "nt9-nervensystem-"));
  const app = express();
  app.use(express.json());
  registerInfoaustauschRoutes(app, { prefix: "/api/nt9probe", storeName: "nt9probe", kindZumCode, gradeScale: GRADE_SCALE, kiRegeln: KI_REGELN,
    dataDir, teacherPassword: PW, tests: TESTS });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (route, body) => fetch(base + "/api/nt9probe" + route, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    .then(async (r) => ({ status: r.status, data: await r.json().catch(() => null) }));
  const get = (route) => fetch(base + "/api/nt9probe" + route).then((r) => r.json());
  try {
    for (const id of IDS) assert.equal((await post("/unlock", { password: PW, testId: id, open: true })).status, 200);
    const abgaben = async (testId) => (await post("/results", { password: PW, testId })).data.submissions;
    await lauf({ post, get, abgaben });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
}

test("Aufbau: 50 Punkte, N1 bis N6 je 7 bis 8 Punkte mit genau einer offenen Frage, Transfer am Schluss, Animationen aus allen Modulen", () => {
  for (const [id, zug] of [[IDS[0], "M"], [IDS[1], "R"]]) {
    const t = TESTS[id];
    assert.deepEqual([t.id, t.title, t.classLevel, t.thema, t.minutes, t.notenzug, t.abgabeMinuten, t.wegSekunden, t.kopieren, t.alt],
      [id, `Probe Nervensystem (9${zug})`, "9" + zug, "nervensystem", 45, zug, undefined, undefined, undefined, undefined], id + ": übliche Testregeln, ohne Uhr");
    assert.ok(t.unit.startsWith(`NT 9${zug} · Nervensystem: `), id + ": unit");
    assert.ok(t.items.length >= 24 && t.items.length <= 28, id + ": " + t.items.length + " Aufgaben");
    assert.equal(t.items.reduce((s, it) => s + punkteVon(it), 0), 50, id);
    const zeit = t.items.reduce((s, it) => s + minuten(it), 0);
    assert.ok(zeit >= 38 && zeit <= 46, id + ": etwa " + zeit.toFixed(0) + " Minuten");
    const klick = t.items.filter((it) => it.type !== "text").reduce((s, it) => s + punkteVon(it), 0);
    assert.ok(klick >= 25, id + ": " + klick + " Punkte mit Ankreuzen und Zuordnen");
    MODULE.forEach((m) => {
      const teil = t.items.filter((it) => it.modul === m && !it.transfer);
      const p = teil.reduce((s, it) => s + punkteVon(it), 0);
      assert.ok(p >= 7 && p <= 8, id + " " + m + ": " + p + " Punkte");
      assert.equal(teil.filter((it) => it.type === "text").length, 1, id + " " + m + ": genau eine offene Frage");
      assert.ok(teil.filter((it) => it.image).length >= 2, id + " " + m + ": Animationen");
    });
    const transfer = t.items.filter((it) => it.transfer);
    const pt = transfer.reduce((s, it) => s + punkteVon(it), 0);
    assert.ok(pt >= 4 && pt <= 5, id + ": Transfer " + pt + " Punkte");
    assert.ok(transfer.filter((it) => it.type === "text").length <= 1, id + ": höchstens eine offene Frage im Transfer");
    assert.ok(t.items.slice(-transfer.length).every((it) => it.transfer && it.teil === "Transfer"), id + ": Transfer am Schluss");
    t.items.forEach((it, i) => {
      const wo = id + " Aufgabe " + (i + 1);
      assert.ok(MODULE.includes(it.modul) && it.modulTitel.length > 10, wo);
      assert.equal(it.teil, it.transfer ? "Transfer" : it.modulTitel, wo + ": teil");
      assert.ok(["choice", "match", "text"].includes(it.type), wo);
      if (it.type === "choice") { assert.equal(it.options.length, 4, wo); assert.equal(new Set(it.options).size, 4, wo); assert.ok(it.answer >= 0 && it.answer < 4 && it.points === 1, wo); }
      if (it.type === "match") { assert.equal(new Set(it.options).size, it.options.length, wo); assert.equal(it.points, it.rows.length, wo); it.rows.forEach((r) => assert.ok(r.answer >= 0 && r.answer < it.options.length, wo)); }
      if (it.type === "text") {
        assert.ok(it.expected.length > 60 && it.kriterien.length > 60 && it.keywords.length >= 8 && it.keywordsVoll === 2 && it.points >= 2 && it.points <= 3 && it.lines >= 4, wo);
        assert.ok(it.keywords.every((k) => k === k.toLowerCase()), wo + ": Stichwörter klein");
      }
      if (it.image) assert.ok(/^assets\/probe\/ns-[a-z0-9]+\.svg$/.test(it.image) && it.imageAlt.length >= 60, wo + ": Bild");
    });
    const bilder = new Set(t.items.filter((it) => it.image).map((it) => it.image));
    assert.ok(bilder.size >= 10 && bilder.size <= 12, id + ": " + bilder.size + " verschiedene Animationen");
    bilder.forEach((b) => assert.ok(VERBOTEN[bildName(b)], b + ": Liste der verbotenen Wörter fehlt"));
  }
  // beim Schreiben steht die richtige Antwort zuerst (gemischt wird beim Laden)
  ITEMS.filter((it) => it.type === "choice").forEach((it) => assert.equal(it.answer, 0, it.prompt));
  // gleiche Aufgaben in beiden Kennungen (nur die Antwortreihenfolge ist je Kennung gemischt)
  assert.deepEqual(TESTS[IDS[0]].items.map((it) => it.prompt), TESTS[IDS[1]].items.map((it) => it.prompt));
  assert.equal(new Set(ITEMS.map((it) => it.prompt)).size, ITEMS.length, "kein Fragetext doppelt");
  // die richtige Antwort liegt nicht immer an derselben Stelle
  for (const id of IDS) {
    const stellen = TESTS[id].items.filter((it) => it.type === "choice").map((it) => it.answer);
    assert.ok(new Set(stellen).size >= 3, id + " gemischt: " + stellen.join(""));
  }
});

test("Modul-Titel wie in themen.js (9M und 9R)", { skip: !GRUMI && "Website-Ordner nicht gefunden" }, () => {
  for (const ordner of ["9M", "9R"]) {
    const themen = fs.readFileSync(path.join(GRUMI, ordner, "NT_9", "themen.js"), "utf8");
    for (const it of TESTS[IDS[0]].items.filter((x) => !x.transfer)) {
      assert.ok(new RegExp(`id: "${it.modul}"[^}]*titel: "${it.modulTitel}"`).test(themen), ordner + ": " + it.modul + " = " + it.modulTitel);
    }
  }
});

test("Bilder: in 9M und 9R gleich, ohne Kommentar, ohne Lösungswörter", { skip: !GRUMI && "Website-Ordner nicht gefunden" }, () => {
  const t = TESTS[IDS[0]];
  for (const it of t.items.filter((x) => x.image)) {
    const name = bildName(it.image), wo = it.image;
    const m = fs.readFileSync(bildDatei("9M", it.image), "utf8");
    assert.equal(fs.readFileSync(bildDatei("9R", it.image), "utf8"), m, wo + ": 9M und 9R gleich");
    assert.ok(m.startsWith("<svg") && m.includes("prefers-reduced-motion") && m.includes("@keyframes"), wo + ": animiertes SVG");
    assert.ok(!m.includes("<!--"), wo + ": kein Kommentar im SVG");
    const datei = m.toLowerCase(), alt = it.imageAlt.toLowerCase();
    VERBOTEN[name].forEach((w) => {
      assert.ok(!datei.includes(w), wo + ": „" + w + "“ steht in der Datei");
      assert.ok(!alt.includes(w), wo + ": „" + w + "“ steht in der Bildbeschreibung");
    });
    // Lösungen der Aufgabe selbst: richtige Zuordnungen und Stichwörter der offenen Frage
    if (it.type === "match") it.rows.forEach((r) => assert.ok(!datei.includes(it.options[r.answer].toLowerCase()), wo + ": Lösung „" + it.options[r.answer] + "“ in der Datei"));
    if (it.type === "choice") assert.ok(!datei.includes(it.options[it.answer].toLowerCase()), wo + ": Lösung in der Datei");
    if (it.type === "text") it.keywords.filter((k) => /^[a-zäöüß]{5,}$/.test(k)).forEach((k) => assert.ok(!datei.includes(k), wo + ": Stichwort „" + k + "“ in der Datei"));
  }
});

test("Liste und Start: Notenschlüssel je Kennung, keine Lösungen", async () => {
  await mitServer(async ({ post, get }) => {
    const liste = (await get("/list")).tests;
    for (const [id, zug] of [[IDS[0], "M"], [IDS[1], "R"]]) {
      const t = liste.find((x) => x.id === id);
      assert.deepEqual([t.maxPoints, t.notenzug, t.wegSekunden, t.abgabeMinuten, t.unlocked], [50, zug, undefined, undefined, true], id);
    }
    const start = await post("/start", { testId: IDS[1], code: "401" });
    assert.equal(start.status, 200);
    assert.equal(start.data.items.length, TESTS[IDS[1]].items.length);
    start.data.items.forEach((it) => {
      assert.ok(it.answer === undefined && it.expected === undefined && it.kriterien === undefined && it.keywords === undefined, "keine Lösungen");
      if (it.type === "match") assert.ok(it.rows.every((r) => typeof r === "string"));
    });
    assert.ok(start.data.items.filter((it) => it.image).every((it) => it.imageAlt.length >= 60));
  });
});

test("M-Schlüssel für 9M (25 von 50 Punkten = Note 4), R-Schlüssel für 9R (Note 3); Verlassen über eine Minute = Note 6", async () => {
  await mitServer(async ({ post, abgaben }) => {
    const m = TESTS[IDS[0]], r = TESTS[IDS[1]];
    await post("/start", { testId: m.id, code: "301" });
    assert.equal((await post("/submit", { testId: m.id, code: "301", answers: antwortenMit(m, 25), regel: true })).status, 200);
    await post("/start", { testId: r.id, code: "401" });
    assert.equal((await post("/submit", { testId: r.id, code: "401", answers: antwortenMit(r, 25), regel: true })).status, 200);
    const [recM] = await abgaben(m.id), [recR] = await abgaben(r.id);
    assert.deepEqual([recM.score, recM.total, recM.percent, recM.notenzug, recM.grade], [25, 50, 50, "M", 4]);
    assert.deepEqual([recR.score, recR.total, recR.percent, recR.notenzug, recR.grade], [25, 50, 50, "R", 3]);
    // offene Fragen ohne Antwort: 0 Punkte
    assert.ok(recM.details.filter((d) => d.type === "text").every((d) => d.points === 0));

    // übliche Testregeln: insgesamt über eine Minute weg = Note 6
    await post("/start", { testId: m.id, code: "302" });
    const weg = await post("/submit", { testId: m.id, code: "302", answers: antwortenMit(m, 30), regel: true, verlassen: 3, wegSumme: 90, abbruch: { grund: "weg", sekunden: 90 } });
    assert.equal(weg.status, 200);
    const rec6 = (await abgaben(m.id)).find((x) => x.code === "302");
    assert.equal(rec6.grade, 6);
    assert.ok(rec6.abbruch);
  });
});
