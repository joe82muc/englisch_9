"use strict";

// Deutsch 7, Probe 10 (R7 und M7) „Einen informierenden Text schreiben“ (seit 17.12.2026): der ganze Weg mit den echten
// Daten – Start ohne Lösungen, Felder je Teil, Abgabe, Auftrag an die KI, M- und R-Schlüssel, Notenschutz, Kopierversuch
// ohne Note 6 (mit Text vermerkt) und die Vorschau für die Lehrkraft.
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("fs");
const os = require("os");
const path = require("path");
const express = require("express");
const { registerD7ProbenRoutes } = require("./d7-proben");
const DATEN = require("./d7-proben-daten");
const vorschau = require("./proben-vorschau");

const PW = "Nur-ein-Test-4711";
const KINDER = { 101: { klasse: "7aM" }, 102: { klasse: "7aM", lrs: true }, 103: { klasse: "7aM" }, 104: { klasse: "7aM" }, 201: { klasse: "7b" }, 202: { klasse: "7b" } };
const kindZumCode = async (code) => {
  const k = KINDER[Number(code)];
  return k ? { code: String(code).padStart(3, "0"), klasse: k.klasse, zug: /M$/.test(k.klasse) ? "7M" : "7R", lrs: Boolean(k.lrs) } : null;
};
const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
const M = "d7-p10-m-a", R = "d7-p10-r-a";

// So schickt die Seite (7M/Deutsch/probe.js) eine Antwort in Teilen: je Feld eine Zeile „Name: Text“
const teilName = (t) => (typeof t === "string" ? t : (t.gruppe ? t.gruppe + " – " : "") + t.label);
const teilVorn = (n) => n + (/[.:]$/.test(n) ? " " : ": ");
const inTeilen = (item, werte) => (item.teile.length === 1 ? werte[0] : item.teile.map((t, j) => [t, werte[j] || ""]).filter(([t, w]) => w || !t.frei).map(([t, w]) => teilVorn(teilName(t)) + w).join("\n"));

// richtig: alle geschlossenen Aufgaben richtig · halb: alle geschlossenen falsch, offene Antworten mit „HALB“ (die KI-Attrappe gibt dann halbe Punkte)
function antworten(id, art) {
  return DATEN[id].items.map((it) => {
    if (it.type === "choice") return art === "halb" ? (it.answer + 1) % it.options.length : it.answer;
    if (it.type === "match") return it.pairs.map((p) => (art === "halb" ? (p[1] === "richtig" ? "falsch" : "richtig") : p[1]));
    if (it.type === "felder") return it.felder.map((f) => (art === "halb" ? "0" : f.loesungen[0]));
    if (!it.teile) return (art === "halb" ? "HALB" : "Antwort") + " in einem Feld";
    return inTeilen(it, it.teile.map((t, j) => (typeof t !== "string" && t.frei ? "" : (art === "halb" ? "HALB " : "Antwort ") + (j + 1))));
  });
}

async function mitServer(lauf) {
  const auftraege = [];
  const askAnthropic = async (system, user) => {
    const a = JSON.parse(user), halb = /HALB/.test(a.schuelerantwort);
    auftraege.push({ system, a });
    const punkte = a.erwartungshorizont.map((k) => (halb ? Math.ceil(k.hoechstpunkte / 2) : k.hoechstpunkte));
    if (/schreiben|Rasterzeile/.test(system) && a.erwartungshorizont.length === 5) return JSON.stringify({ punkte, begruendung: punkte.map(() => "passt"), gelungen: ["Drei Absätze"], arbeiten: [], hinweis: "Weiter so.", kategorien: [] });
    return JSON.stringify({ punkte, korrektur: "Passt.", hinweis: "", kategorie: "" });
  };
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "d7-probe10-"));
  const app = express();
  app.use(express.json());
  registerD7ProbenRoutes(app, { dataDir, teacherPassword: PW, kindZumCode, askAnthropic, kiPauseMs: 40, nachholenMs: 0 });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (route, body) => fetch(base + "/api/d7/proben/" + route, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    .then(async (r) => ({ status: r.status, data: await r.json().catch(() => null) }));
  const get = (route) => fetch(base + "/api/d7/proben/" + route).then((r) => r.json());
  const lehrer = (route, body) => post("teacher/" + route, { password: PW, ...body });
  const fertig = async (id, n) => { for (let i = 0; i < 400; i++) { const r = (await lehrer("results", { testId: id })).data.submissions; if (r.length >= n && r.every((x) => x.status !== "eingegangen")) return r; await warte(25); } throw new Error("KI wurde nicht fertig"); };
  try { await lauf({ post, get, lehrer, fertig, auftraege }); } finally { server.close(); fs.rmSync(dataDir, { recursive: true, force: true }); }
}

test("Probe 10: zuerst gesperrt, je Zug eine Fassung, Start mit Sachtext, Grafik und Feldern – ohne Lösungen", () => mitServer(async ({ post, get, lehrer }) => {
  const liste = (await get("list")).tests.filter((t) => t.nr === 10);
  assert.deepEqual(liste.map((t) => [t.id, t.unlocked, t.maxPoints, t.itemCount]).sort(), [[M, false, 40, 9], [R, false, 40, 9]], "zuerst gesperrt");
  // Testregeln Deutsch: nichts beendet die Probe, keine automatische Note 6, Kopierversuche mit Text
  for (const t of liste) assert.deepEqual([t.wegSekunden, t.kopieren, t.verlassen, t.vermerk], [0, 0, 0, true], t.id);
  assert.equal((await post("start", { testId: M, code: "101" })).data.error, "locked");
  for (const id of [M, R]) assert.equal((await lehrer("unlock", { testId: id, open: true })).status, 200);
  assert.equal((await post("start", { testId: M, code: "201" })).data.error, "falscher_zug", "R7-Kind bekommt nicht die M7-Fassung");
  assert.equal((await post("start", { testId: R, code: "101" })).data.error, "falscher_zug", "M7-Kind bekommt nicht die R7-Fassung");
  const r = await post("start", { testId: R, code: "201" }), mm = await post("start", { testId: M, code: "101" });
  assert.equal(r.status, 200); assert.equal(mm.status, 200);
  assert.deepEqual(r.data.items.map((i) => i.prompt), mm.data.items.map((i) => i.prompt), "R7 und M7: dieselben Aufgaben");
  assert.match(r.data.test.hinweis, /5\. Klassen/); assert.match(r.data.test.hinweis, /dreiviertel Seite/);
  assert.deepEqual(r.data.test.vermerk, true);
  assert.deepEqual(r.data.texte.map((t) => t.typ), ["text", "diagramm"]);
  assert.equal(r.data.texte[1].werte.length, 9); assert.match(r.data.texte[1].hinweis, /Gitter/);
  const items = r.data.items, roh = JSON.stringify(items);
  for (const geheim of ["kriterien", "erwartet", "expected", "keywords", "answer", "loesungen", "Richtige Stichworte", "2026: 105", "Lautlose Jäger"]) assert.ok(!roh.includes(geheim), "Lösung im Start: " + geheim);
  assert.deepEqual(items.filter((i) => i.teil).map((i) => i.nr), [1, 5, 6], "Überschriften Teil A, B, C");
  const mindmap = items[4];
  assert.equal(mindmap.teile.length, 10);
  assert.deepEqual(mindmap.teile[1], { label: "Stichworte", gruppe: "Ast 1", hilfe: "mindestens zwei, mit Komma getrennt" });
  assert.equal(mindmap.teile[8].frei, true); assert.match(mindmap.teile[8].zusatz, /freiwillig/);
  const haupt = items.find((i) => i.type === "schreiben");
  assert.equal(haupt.minWoerter, 90);
  assert.deepEqual(haupt.teile, ["1. Absatz", "2. Absatz", "3. Absatz", { label: "4. Absatz", hilfe: "freiwillig", frei: true }]);
  assert.deepEqual(haupt.raster.map((z) => z.name + ":" + z.punkte), ["Inhalt:4", "Aufbau in Absätzen:2", "für die 5. Klasse geschrieben:2", "sachlich und mit eigenen Worten:2", "Sprachrichtigkeit:2"], "das Kind sieht das Raster mit Punkten");
  assert.deepEqual(items[8].teile.map((t) => t.label), ["Zusammenfassung", "Meine Meinung mit Begründung", "Tipp oder Frage an die Leser"]);
}));

test("Probe 10: Abgabe – KI korrigiert die offenen Aufgaben, M-Schlüssel und R-Schlüssel, Notenschutz 38 Punkte", () => mitServer(async ({ post, lehrer, fertig, auftraege }) => {
  for (const id of [M, R]) await lehrer("unlock", { testId: id, open: true });
  assert.equal((await post("submit", { testId: M, code: "101", answers: antworten(M, "richtig") })).status, 200);
  assert.equal((await post("submit", { testId: M, code: "102", answers: antworten(M, "richtig") })).status, 200);
  assert.equal((await post("submit", { testId: M, code: "104", answers: antworten(M, "halb") })).status, 200);
  assert.equal((await post("submit", { testId: R, code: "202", answers: antworten(R, "halb") })).status, 200);
  const m = await fertig(M, 3), r = await fertig(R, 1);
  const kind = (rows, code) => rows.find((x) => x.code === code);
  assert.deepEqual([kind(m, "101").score, kind(m, "101").total, String(kind(m, "101").grade)], [40, 40, "1"]);
  assert.deepEqual([kind(m, "102").score, kind(m, "102").total], [38, 38], "Notenschutz: Rechtschreibung (2 Punkte) zählt nicht");
  // gleiche Leistung (23 von 40 = 57 %): M-Schlüssel Note 4, R-Schlüssel Note 3
  assert.deepEqual([kind(m, "104").score, kind(m, "104").percent, String(kind(m, "104").grade)], [23, 57, "4"], "M7: 50 % = Note 4");
  assert.deepEqual([kind(r, "202").score, kind(r, "202").percent, String(kind(r, "202").grade)], [23, 57, "3"], "R7: 50 % = Note 3");
  // Die KI bekommt Raster bzw. Erwartungshorizont, die Felder mit Namen und das Material
  const haupt = auftraege.find((x) => x.a.erwartungshorizont.length === 5);
  assert.match(haupt.system, /getrennte Felder/);
  assert.match(haupt.a.schuelerantwort, /^1\. Absatz: /);
  assert.match(haupt.a.mindestlaenge, /^90 Wörter/);
  assert.match(haupt.a.textausschnitt, /Fledermäuse in Deutschland/);
  assert.match(JSON.stringify(haupt.a.erwartungshorizont), /2026: 105/, "Hauptteil: die KI kennt die Grafik");
  const grafik = auftraege.find((x) => /Grafik, wie sich die Zahl/.test(x.a.aufgabe));
  assert.match(grafik.a.textausschnitt, /^Diagramm „Zählung: Fledermäuse im Winterquartier am Buchenhang“/);
  assert.match(JSON.stringify(grafik.a.erwartungshorizont), /Gitter/);
  const mindmap = auftraege.find((x) => /Mindmap/.test(x.a.aufgabe));
  assert.match(mindmap.a.schuelerantwort, /Ast 1 – Oberbegriff: /);
  assert.ok(!/Ast 5/.test(mindmap.a.schuelerantwort), "leerer freiwilliger Ast fehlt");
  const ueberschrift = auftraege.find((x) => /Überschrift, die zum Thema passt/.test(x.a.aufgabe));
  assert.ok(!/getrennte Felder/.test(ueberschrift.system), "bei nur einem Feld kein Hinweis auf Felder");
  assert.equal(auftraege.filter((x) => x.a.probe === "Probe 10 (R7): Einen informierenden Text schreiben")[0].a.klasse.slice(0, 2), "R7");
}));

// Seit 17.12.2026 („kannst du noch r version erstellen … alles gleich nun r-schlüssel“): M7 Fassung C mit R-Schlüssel
const MR = "d7-p10-m-c";
test("Probe 10 M7 mit R-Schlüssel (Fassung C): gesperrt unsichtbar, dieselben Aufgaben, Note nach R-Schlüssel, nur eine Fassung je Kind", () => mitServer(async ({ post, get, lehrer, fertig }) => {
  assert.ok(!(await get("list")).tests.some((t) => t.id === MR), "gesperrt steht C nicht in der Liste der Kinder");
  const alle = (await get("list?alle=1")).tests.find((t) => t.id === MR);
  assert.deepEqual([alle.unlocked, alle.maxPoints, alle.itemCount, alle.notenzug, alle.variante, Boolean(alle.eigen)], [false, 40, 9, "R", "C", false], "die Verwaltung sieht C mit R-Schlüssel");
  assert.equal((await post("start", { testId: MR, code: "101" })).data.error, "locked");
  await lehrer("unlock", { testId: MR, open: true });
  assert.ok((await get("list")).tests.some((t) => t.id === MR && t.unlocked), "offen sehen die Kinder C");
  assert.equal((await post("start", { testId: MR, code: "201" })).data.error, "falscher_zug", "nur für M7");
  const c = await post("start", { testId: MR, code: "101" });
  assert.equal(c.status, 200);
  await lehrer("unlock", { testId: M, open: true });
  const a = await post("start", { testId: M, code: "103" });
  // (Antworten zum Ankreuzen und Zuordnen mischt der Start je Kind – verglichen werden Aufgaben, Punkte und Felder)
  const kern = (items) => items.map((i) => [i.type, i.prompt, i.points, i.teil, JSON.stringify(i.teile), i.minWoerter, [...(i.options || i.labels || [])].sort().join("|")]);
  assert.deepEqual(kern(c.data.items), kern(a.data.items), "dieselben Aufgaben wie Fassung A");
  assert.deepEqual(c.data.texte, a.data.texte, "derselbe Sachtext und dieselbe Grafik");
  // gleiche Leistung (23 von 40 = 57 %): Fassung C gibt Note 3 (R-Schlüssel), Fassung A Note 4 (M-Schlüssel)
  assert.equal((await post("submit", { testId: MR, code: "101", answers: antworten(MR, "halb") })).status, 200);
  assert.equal((await post("submit", { testId: M, code: "104", answers: antworten(M, "halb") })).status, 200);
  assert.equal((await post("submit", { testId: MR, code: "102", answers: antworten(MR, "richtig") })).status, 200);
  const [rc, ra] = [await fertig(MR, 2), await fertig(M, 1)];
  const kind = (rows, code) => rows.find((x) => x.code === code);
  assert.deepEqual([kind(rc, "101").score, kind(rc, "101").percent, String(kind(rc, "101").grade)], [23, 57, "3"], "M7 Fassung C: R-Schlüssel, 50 % = Note 3");
  assert.deepEqual([kind(ra, "104").score, String(kind(ra, "104").grade)], [23, "4"], "M7 Fassung A: weiter M-Schlüssel");
  assert.deepEqual([kind(rc, "102").score, kind(rc, "102").total, String(kind(rc, "102").grade)], [38, 38, "1"], "Notenschutz auch in C");
  // Notenschlüssel in Punkten: je Fassung (Liste) und je Abgabe (deren gewertete Punkte) – passend zur Note
  const stufe = (s, p) => s.find((x) => p <= x.von && p >= x.bis);
  assert.deepEqual(alle.schluessel.map((x) => [x.note, x.von, x.bis]), [[1, 40, 35], [2, 34.5, 29.5], [3, 29, 20], [4, 19.5, 15], [5, 14.5, 8], [6, 7.5, 0]], "Fassung C: R-Schlüssel für 40 Punkte");
  assert.deepEqual((await get("list?alle=1")).tests.find((t) => t.id === M).schluessel.map((x) => [x.note, x.von, x.bis]),
    [[1, 40, 37], [2, 36.5, 32.5], [3, 32, 27], [4, 26.5, 20], [5, 19.5, 12], [6, 11.5, 0]], "Fassung A: M-Schlüssel für 40 Punkte");
  assert.deepEqual(stufe(kind(rc, "101").schluessel, 23), { note: 3, von: 29, bis: 20 });
  assert.deepEqual(stufe(kind(ra, "104").schluessel, 23), { note: 4, von: 26.5, bis: 20 });
  assert.deepEqual(kind(rc, "102").schluessel[0], { note: 1, von: 38, bis: 33.5 }, "Notenschutz: Schlüssel für die 38 gewerteten Punkte");
  [...rc, ...ra].forEach((r) => assert.equal(String(stufe(r.schluessel, r.score).note), String(r.grade), "Schlüssel passt zur Note"));
  // das Kind sieht den Schlüssel in seiner Korrektur (nach der Freigabe)
  const id101 = kind(rc, "101").id;
  await lehrer("bestaetigen", { submissionId: id101 });
  assert.equal((await lehrer("freigeben", { submissionId: id101 })).status, 200);
  const ko = (await post("korrektur", { testId: MR, code: "101" })).data.korrektur;
  assert.deepEqual(stufe(ko.schluessel, ko.score), { note: 3, von: 29, bis: 20 });
  // dieselbe Probe: Wer C abgegeben hat, kann A nicht mehr beginnen – und umgekehrt
  assert.equal((await post("start", { testId: M, code: "101" })).data.error, "already_submitted");
  assert.equal((await post("start", { testId: MR, code: "104" })).data.error, "already_submitted");
}));

test("Probe 10: Kopierversuche geben keine Note 6 – Zahl und Text stehen in der Abgabe", () => mitServer(async ({ post, lehrer, fertig }) => {
  await lehrer("unlock", { testId: M, open: true });
  assert.equal((await post("submit", { testId: M, code: "103", answers: antworten(M, "richtig"), regel: true, kopierversuche: 3, abbruch: { grund: "kopieren" }, verlassen: 4, wegSumme: 300,
    protokoll: { kopieren: [{ zeit: "2026-12-17T08:05:00.000Z", art: "copy", zeichen: 26, text: "Fledermäuse sind Säugetiere.", feld: "Aufgabe 8 · 1. Absatz" }],
      einfuegen: [{ zeit: "2026-12-17T08:06:00.000Z", art: "paste", zeichen: 26, woerter: 3, erlaubt: false, text: "Fledermäuse sind Säugetiere.", feld: "Aufgabe 8 · 1. Absatz" }] } })).status, 200);
  const [k] = await fertig(M, 1);
  assert.equal(String(k.grade), "1"); assert.equal(k.abbruch, undefined); assert.equal(k.kopierversuche, 3);
  assert.equal(k.protokoll.kopieren[0].text, "Fledermäuse sind Säugetiere.");
  assert.equal(k.protokoll.einfuegen[0].feld, "Aufgabe 8 · 1. Absatz");
}));

test("Probe 10: Vorschau für die Lehrkraft zeigt Grafik, Felder und 40 Punkte", () => {
  const v = vorschau.vorschau("deutsch", DATEN[R]);
  assert.equal(v.items.reduce((s, i) => s + i.points, 0), 40);
  assert.equal(v.items.find((i) => i.type === "schreiben").teile.length, 4);
  assert.equal(v.items[4].teile.length, 10);
});
