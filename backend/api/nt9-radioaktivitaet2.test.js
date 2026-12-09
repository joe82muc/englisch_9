"use strict";

// NT 9, Probe 2 Radioaktivität (09.12.2026): Module R1 bis R5, 50 Punkte, jede Aufgabe 1 oder 2 Punkte, Animationen,
// einfache offene Fragen, gleiche Aufgaben für 9M (M-Schlüssel) und 9R (R-Schlüssel) – und nur hier: keine Note 6 und kein
// Beenden bei Verlassen oder Kopierversuchen, keine automatische Abgabe.
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("fs");
const os = require("os");
const path = require("path");
const express = require("express");
const { registerInfoaustauschRoutes } = require("./infoaustausch");
const { TESTS, GRADE_SCALE, KI_REGELN } = require("./nt9-probe-daten");
const { ITEMS } = require("./nt9-radioaktivitaet2");
const ERSTE = require("./nt9-block-radioaktivitaet");

const PW = "Nur-ein-Test-4711";
const KINDER = { 301: "9aM", 302: "9aM", 303: "9aM", 401: "9b", 402: "9b" };
const kindZumCode = async (code) => (KINDER[code] ? { code: String(code), klasse: KINDER[code] } : null);
const IDS = ["nt9m-radioaktivitaet2", "nt9r-radioaktivitaet2"];
const MODULE = ["ra-nachweis", "ra-strahlungsarten", "ra-halbwertszeit", "ra-c14", "ra-folgen"];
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
const ARTEN = ["alpha", "beta", "gamma", "α", "β", "γ", "helium", "elektron", "welle"];
const VERBOTEN = {
  "ra2-becquerel": ["uran", "strahlung", "strahlt", "unsichtbar", "von selbst"],
  "ra2-nebel": ["verschiedene arten", "strahlungsart", "gekrümmt", ...ARTEN],
  "ra2-zaehler": ["nullrate", "umgebung", "abzieh", "differenz"],
  "ra2-abschirm": ARTEN,
  "ra2-feld": [...ARTEN, "negativ", "positiv", "geladen", "masse", "schwer", "leicht"],
  "ra2-muenzen": ["zufall", "abweich", "wahrscheinlich"],
  "ra2-kurve": ["halbwertszeit", "hälfte", "200 kerne"],
  "ra2-c14weg": ["höhenstrahlung", "kosmisch", "stickstoff", "fotosynthese", "nahrung", "zerfällt", "zerfall"],
  "ra2-c14kurve": ["17 190", "17190", "17.190", "drei halbwertszeiten", "3 halbwertszeiten"],
  "ra2-zelle": ["repar", "mutation", "überlast", "abwehr", "krebs"],
  "ra2-dosis": ["hälfte", "winzig", "drittel"]
};
const bildName = (bild) => bild.replace(/^assets\/probe\//, "").replace(/\.svg$/, "");

async function mitServer(lauf) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "nt9-radioaktivitaet2-"));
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

test("Aufbau: 50 Punkte, jede Aufgabe 1 oder 2 Punkte, R1 bis R5 je 9 Punkte mit offener Frage und Animationen, Transfer am Schluss", () => {
  for (const [id, zug] of [[IDS[0], "M"], [IDS[1], "R"]]) {
    const t = TESTS[id];
    assert.deepEqual([t.id, t.title, t.classLevel, t.thema, t.minutes, t.notenzug, t.abgabeMinuten, t.wegSekunden, t.kopieren, t.alt],
      [id, `Probe 2 Radioaktivität (9${zug})`, "9" + zug, "radioaktivitaet", 45, zug, undefined, 0, 0, undefined], id + ": ohne Note 6, ohne Uhr");
    assert.ok(t.unit.startsWith(`NT 9${zug} · Radioaktivität R1–R5: `), id + ": unit");
    assert.ok(t.items.length >= 36 && t.items.length <= 40, id + ": " + t.items.length + " Aufgaben");
    assert.equal(t.items.reduce((s, it) => s + punkteVon(it), 0), 50, id);
    t.items.forEach((it, i) => assert.ok([1, 2].includes(punkteVon(it)), id + " Aufgabe " + (i + 1) + ": " + punkteVon(it) + " Punkte"));
    const zeit = t.items.reduce((s, it) => s + minuten(it), 0);
    assert.ok(zeit >= 38 && zeit <= 46, id + ": etwa " + zeit.toFixed(0) + " Minuten");
    const klick = t.items.filter((it) => it.type !== "text").reduce((s, it) => s + punkteVon(it), 0);
    assert.ok(klick >= 35, id + ": " + klick + " Punkte mit Ankreuzen und Zuordnen");
    assert.ok(t.items.filter((it) => it.type === "match").length >= 5, id + ": Zuordnen");
    const offen = t.items.filter((it) => it.type === "text");
    assert.ok(offen.length >= 5 && offen.length <= 8, id + ": " + offen.length + " offene Fragen");
    MODULE.forEach((m) => {
      const teil = t.items.filter((it) => it.modul === m && !it.transfer);
      const p = teil.reduce((s, it) => s + punkteVon(it), 0);
      assert.equal(p, 9, id + " " + m + ": " + p + " Punkte");
      assert.ok(teil.some((it) => it.type === "text"), id + " " + m + ": offene Frage");
      assert.ok(teil.some((it) => it.type === "match"), id + " " + m + ": Zuordnen");
      assert.ok(teil.filter((it) => it.image).length >= 2, id + " " + m + ": Animationen");
    });
    const transfer = t.items.filter((it) => it.transfer);
    assert.equal(transfer.reduce((s, it) => s + punkteVon(it), 0), 5, id + ": Transfer");
    assert.ok(t.items.slice(-transfer.length).every((it) => it.transfer && it.teil === "Transfer"), id + ": Transfer am Schluss");
    t.items.forEach((it, i) => {
      const wo = id + " Aufgabe " + (i + 1);
      assert.ok(MODULE.includes(it.modul) && it.modulTitel.length > 10, wo);
      assert.equal(it.teil, it.transfer ? "Transfer" : it.modulTitel, wo + ": teil");
      assert.ok(["choice", "match", "text"].includes(it.type), wo);
      if (it.type === "choice") { assert.equal(it.options.length, 4, wo); assert.equal(new Set(it.options).size, 4, wo); assert.ok(it.answer >= 0 && it.answer < 4 && it.points === 1, wo); }
      if (it.type === "match") {
        assert.equal(it.rows.length, 2, wo + ": Zuordnen mit genau zwei Zeilen (2 Punkte)");
        assert.equal(new Set(it.options).size, it.options.length, wo); assert.equal(it.points, 2, wo);
        it.rows.forEach((r) => assert.ok(r.answer >= 0 && r.answer < it.options.length, wo));
      }
      if (it.type === "text") {
        assert.ok(it.expected.length > 40 && it.kriterien.length > 60 && it.keywords.length >= 8 && it.keywordsVoll === 2 && [1, 2].includes(it.points) && it.lines >= 2, wo);
        assert.ok(it.keywords.every((k) => k === k.toLowerCase()), wo + ": Stichwörter klein");
      }
      if (it.image) assert.ok(/^assets\/probe\/ra2-[a-z0-9]+\.svg$/.test(it.image) && it.imageAlt.length >= 60, wo + ": Bild");
    });
    const bilder = new Set(t.items.filter((it) => it.image).map((it) => it.image));
    assert.equal(bilder.size, 11, id + ": " + bilder.size + " verschiedene Animationen");
    bilder.forEach((b) => assert.ok(VERBOTEN[bildName(b)], b + ": Liste der verbotenen Wörter fehlt"));
  }
  // beim Schreiben steht die richtige Antwort zuerst (gemischt wird beim Laden)
  ITEMS.filter((it) => it.type === "choice").forEach((it) => assert.equal(it.answer, 0, it.prompt));
  // gleiche Aufgaben in beiden Kennungen (nur die Antwortreihenfolge ist je Kennung gemischt)
  assert.deepEqual(TESTS[IDS[0]].items.map((it) => it.prompt), TESTS[IDS[1]].items.map((it) => it.prompt));
  assert.equal(new Set(ITEMS.map((it) => it.prompt)).size, ITEMS.length, "kein Fragetext doppelt");
  // kein Fragetext wortgleich mit der ersten Radioaktivitäts-Probe (die bleibt unverändert)
  const alt = new Set(JSON.stringify(ERSTE).match(/"prompt":"(?:[^"\\]|\\.)*"/g).map((p) => JSON.parse(p.slice(9))));
  ITEMS.forEach((it) => assert.ok(!alt.has(it.prompt), "wortgleich mit Probe 1: " + it.prompt));
  // die richtige Antwort liegt nicht immer an derselben Stelle
  for (const id of IDS) {
    const stellen = TESTS[id].items.filter((it) => it.type === "choice").map((it) => it.answer);
    assert.ok(new Set(stellen).size >= 3, id + " gemischt: " + stellen.join(""));
  }
});

test("Modul-Titel wie in themen.js (9M und 9R), Probe in beiden themen.js eingetragen", { skip: !GRUMI && "Website-Ordner nicht gefunden" }, () => {
  for (const ordner of ["9M", "9R"]) {
    const themen = fs.readFileSync(path.join(GRUMI, ordner, "NT_9", "themen.js"), "utf8");
    for (const it of TESTS[IDS[0]].items.filter((x) => !x.transfer)) {
      assert.ok(new RegExp(`id: "${it.modul}"[^}]*titel: "${it.modulTitel}"`).test(themen), ordner + ": " + it.modul + " = " + it.modulTitel);
    }
    const kennung = ordner === "9M" ? IDS[0] : IDS[1];
    assert.ok(themen.includes(`"${kennung}": "radioaktivitaet"`), ordner + ": " + kennung + " in proben");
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
  }
});

test("Liste und Start: Notenschlüssel je Kennung, ohne Note-6-Regel, keine Lösungen", async () => {
  await mitServer(async ({ post, get }) => {
    const liste = (await get("/list")).tests;
    for (const [id, zug] of [[IDS[0], "M"], [IDS[1], "R"]]) {
      const t = liste.find((x) => x.id === id);
      assert.deepEqual([t.maxPoints, t.notenzug, t.wegSekunden, t.kopieren, t.abgabeMinuten, t.unlocked], [50, zug, 0, 0, undefined, true], id);
    }
    const start = await post("/start", { testId: IDS[1], code: "401" });
    assert.equal(start.status, 200);
    assert.deepEqual([start.data.test.wegSekunden, start.data.test.kopieren, start.data.test.notenzug], [0, 0, "R"], "/start nennt die Regeln");
    assert.equal(start.data.items.length, TESTS[IDS[1]].items.length);
    start.data.items.forEach((it) => {
      assert.ok(it.answer === undefined && it.expected === undefined && it.kriterien === undefined && it.keywords === undefined, "keine Lösungen");
      if (it.type === "match") assert.ok(it.rows.every((r) => typeof r === "string"));
    });
    assert.ok(start.data.items.filter((it) => it.image).every((it) => it.imageAlt.length >= 60));
  });
});

test("M-Schlüssel für 9M (25 von 50 Punkten = Note 4), R-Schlüssel für 9R (Note 3); Verlassen und Kopieren geben nie Note 6", async () => {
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

    // insgesamt 5 Minuten weg und 4 Kopierversuche – auch wenn eine ältere Seite „beendet“ meldet: keine Note 6, nur Vermerk
    await post("/start", { testId: m.id, code: "302" });
    const weg = await post("/submit", { testId: m.id, code: "302", answers: antwortenMit(m, 30), regel: true, verlassen: 6, wegSumme: 300,
      kopierversuche: 4, abbruch: { grund: "weg", sekunden: 300 } });
    assert.equal(weg.status, 200);
    const recWeg = (await abgaben(m.id)).find((x) => x.code === "302");
    assert.equal(recWeg.score, 30);
    assert.notEqual(recWeg.grade, 6);
    assert.ok(!recWeg.abbruch, "kein Abbruch");
    assert.equal(recWeg.wegSekunden, 300, "Vermerk für die Lehrkraft");

    await post("/start", { testId: m.id, code: "303" });
    const kopie = await post("/submit", { testId: m.id, code: "303", answers: antwortenMit(m, 40), regel: true, kopierversuche: 5,
      abbruch: { grund: "kopieren" } });
    assert.equal(kopie.status, 200);
    const recKopie = (await abgaben(m.id)).find((x) => x.code === "303");
    assert.ok(recKopie.grade < 6 && !recKopie.abbruch, "Kopierversuche: keine Note 6");
  });
});
