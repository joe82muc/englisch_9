"use strict";

// Notenschlüssel in Punkten (probe-kind.js notenSchluessel): bei jeder Probe in der Lehrer-Auswertung und in der
// Korrektur der Kinder – „mit wie vielen Punkten welche Note“. Er muss genau zur Note passen, die die Probe vergibt.
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("fs");
const os = require("os");
const path = require("path");
const express = require("express");
const { notenSchluessel, punktStufe, GRADE_SCALE_M, GRADE_SCALE_R } = require("./probe-kind");
const { registerProbenRueckgabeRoutes } = require("./proben-rueckgabe");

const note = (skala) => (p) => (skala.find((s) => p >= s.min) || { grade: 6 }).grade;
const kurz = (s) => s.map((x) => [x.note, x.von, x.bis]);
const stufe = (s, p) => s.find((x) => p <= x.von && p >= x.bis);

test("Notenschlüssel: M und R für 40 Punkte mit halben Punkten", () => {
  assert.deepEqual(kurz(notenSchluessel(40, note(GRADE_SCALE_M), { schritt: 0.5 })),
    [[1, 40, 37], [2, 36.5, 32.5], [3, 32, 27], [4, 26.5, 20], [5, 19.5, 12], [6, 11.5, 0]]);
  assert.deepEqual(kurz(notenSchluessel(40, note(GRADE_SCALE_R), { schritt: 0.5 })),
    [[1, 40, 35], [2, 34.5, 29.5], [3, 29, 20], [4, 19.5, 15], [5, 14.5, 8], [6, 7.5, 0]]);
});

test("Notenschlüssel: ganze Punkte, gerundete und ungerundete Prozent", () => {
  // 34 von 37 = 91,9 %: gerundet 92 % = Note 1 (Vokabeltest, Informatik), ungerundet Note 2 (NT, Deutsch)
  assert.equal(stufe(notenSchluessel(37, note(GRADE_SCALE_M), { gerundet: true }), 34).note, 1);
  assert.equal(stufe(notenSchluessel(37, note(GRADE_SCALE_M)), 34).note, 2);
  // jede Punktzahl liegt in genau einer Stufe, und die Stufe gibt dieselbe Note wie die Probe
  [7, 13, 20, 30, 37, 38, 40, 51].forEach((t) => [true, false].forEach((gerundet) => [GRADE_SCALE_M, GRADE_SCALE_R].forEach((skala) => {
    const s = notenSchluessel(t, note(skala), { gerundet });
    for (let p = 0; p <= t; p++) {
      const treffer = s.filter((x) => p <= x.von && p >= x.bis);
      assert.equal(treffer.length, 1, t + " P, " + p);
      const proz = gerundet ? Math.round(p / t * 100) : p / t * 100;
      assert.equal(treffer[0].note, note(skala)(proz), t + " P, " + p + " P");
    }
  })));
  // Noten ohne Punktzahl fehlen (3 Punkte: nicht jede Note ist möglich), die Stufen schließen lückenlos an
  const klein = notenSchluessel(3, note(GRADE_SCALE_M));
  assert.deepEqual(kurz(klein), [[1, 3, 3], [4, 2, 2], [5, 1, 1], [6, 0, 0]]);   // 2 von 3 = 66,7 % = Note 4
  assert.deepEqual(notenSchluessel(0, note(GRADE_SCALE_M)), []);
  assert.deepEqual(notenSchluessel(10, null), []);
});

test("Punktstufe: 0,5 sobald halbe Punkte vorkommen", () => {
  assert.equal(punktStufe({ score: 6, total: 10, details: [{ points: 1, maxPoints: 1 }] }), 1);
  assert.equal(punktStufe({ score: 6.5, total: 10, details: [] }), 0.5);
  assert.equal(punktStufe({ score: 6, total: 10, details: [{ points: 0.5, maxPoints: 1 }] }), 0.5);
  assert.equal(punktStufe(null), 1);
});

const PW = "Nur-ein-Test-4711";
const kindZumCode = async (code) => (String(code) === "101" ? { code: "101", klasse: "7aM", zug: "M", lrs: false } : null);
test("Rückgabe: Schlüssel je Abgabe für die Lehrerseite und in der Korrektur des Kindes", async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "schluessel-"));
  const nt = [{ id: "a1", testId: "nt7-p1-m", testTitle: "NT 7 – Probe 1", code: "101", className: "7aM", zug: "M", grade: 3, score: 21, total: 30, percent: 70,
    submittedAt: "2026-12-10T08:00:00.000Z", details: [{ nr: 1, type: "choice", prompt: "?", given: "a", expected: "a", points: 21, maxPoints: 30 }] }];
  const quellen = [
    { modul: "nt7", fach: "NT", abgaben: () => nt, schluessel: (r) => notenSchluessel(r.total, note(GRADE_SCALE_M), { schritt: punktStufe(r) }) },
    { modul: "ohne", fach: "NT", abgaben: () => [] }];
  const app = express(); app.use(express.json());
  registerProbenRueckgabeRoutes(app, { dataDir, teacherPassword: PW, kindZumCode, quellen });
  const server = await new Promise((ok) => { const s = app.listen(0, () => ok(s)); });
  const post = (route, body) => fetch(`http://127.0.0.1:${server.address().port}/api/proben/rueckgabe/${route}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    .then(async (x) => ({ status: x.status, data: await x.json().catch(() => null) }));
  try {
    const st = (await post("stand", { password: PW, modul: "nt7" })).data;
    assert.deepEqual(stufe(st.schluessel.a1, 21), { note: 3, von: 24, bis: 21 });
    assert.equal((await post("stand", { password: PW })).data.schluessel, undefined, "ohne Modul kein Schlüssel");
    assert.deepEqual((await post("stand", { password: PW, modul: "ohne" })).data.schluessel, {}, "Modul ohne Schlüssel-Funktion");
    assert.equal((await post("stand", { modul: "nt7" })).status, 401, "nur für die Lehrkraft");
    await post("freigeben", { password: PW, eintraege: [{ modul: "nt7", id: "a1" }] });
    const k = (await post("ansehen", { code: "101", modul: "nt7", id: "a1" })).data.korrektur;
    assert.equal(stufe(k.schluessel, k.score).note, 3);
    assert.deepEqual(k.schluessel[0], { note: 1, von: 30, bis: 28 });
  } finally { await new Promise((ok) => server.close(ok)); fs.rmSync(dataDir, { recursive: true, force: true }); }
});

// Alle Probenarten liefern ihren Schlüssel (server.js gibt ihn über PROBEN_QUELLEN weiter)
test("Jede Probenart hat eine Schlüssel-Funktion in PROBEN_QUELLEN", () => {
  const quelle = fs.readFileSync(path.join(__dirname, "server.js"), "utf8");
  const block = quelle.slice(quelle.indexOf("const PROBEN_QUELLEN = ["), quelle.indexOf("];", quelle.indexOf("const PROBEN_QUELLEN = [")));
  const zeilen = block.split("\n").filter((z) => /modul:/.test(z));
  assert.ok(zeilen.length >= 16);
  zeilen.forEach((z) => assert.match(z, /schluessel: (\w+)\.schluessel \}/, z.trim()));
});
