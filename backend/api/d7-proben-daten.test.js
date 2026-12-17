"use strict";

// Deutsch 7: die Proben selbst (d7-proben/p<nr>.js) – Aufbau, Punkte, Anteil offener Aufgaben und vor allem:
// Variante B ist gleichwertig zu Variante A, aber nicht dieselbe Probe.
const assert = require("node:assert/strict");
const test = require("node:test");
const { vorbereiten, maxPoints, anteile } = require("./d7-proben");
const Zeilen = require("./d7-zeilen");
const ROH = require("./d7-proben-daten");
const PROBEN = vorbereiten(JSON.parse(JSON.stringify(ROH)));
const VORLAGE = ROH.__vorlage;

const NUMMERN = [...new Set(Object.values(PROBEN).map((p) => p.nr))].sort((a, b) => a - b);
const TEXTPROBEN = new Set([1, 2, 3, 4, 5, 9, 10]);         // hier kommen mindestens 50 % der Punkte aus offenen Aufgaben
const LANGTEXT = new Set([2, 3, 5, 10]);                  // hier steht ein längerer Lesetext
const fassung = (nr, zug, v) => PROBEN["d7-p" + nr + "-" + zug + "-" + v];
// Probe 6 für M7: Variante B wurde am 12.10.2026 gelöscht; seit 14.10.2026 steht dort die Nachholprobe (Wunsch der
// Lehrkraft) – leichter, eigene Punktzahl, nur Aufgaben mit Schlüssel, R-Schlüssel. Sie ist nicht „gleichwertig“ zu A.
const NACHHOL = new Set(["6-m"]);
const istNachhol = (nr, zug, v) => v === "b" && NACHHOL.has(nr + "-" + zug);
// Proben, die es nur in einzelnen Fassungen gibt: Probe 9 „Einen Aufruf schreiben“ (seit 06.11.2026) nur für M7, nur A;
// Probe 10 „Einen informierenden Text schreiben“ (seit 17.12.2026) für R7 und M7, nur A
const EINZEL = { 9: ["m-a"], 10: ["r-a", "m-a"] };
// Proben, bei denen R7 und M7 dieselbe Probe schreiben (nur der Notenschlüssel folgt dem Zug): Probe 10 (seit 17.12.2026)
const GLEICH = new Set([10]);
const gibtEs = (nr, zug, v) => !EINZEL[nr] || EINZEL[nr].includes(zug + "-" + v);
const saetze = (p) => p.texte.flatMap((t) => (t.absaetze || t.verse || []).join(" ").split(/(?<=[.!?])\s+/)).map((s) => s.trim()).filter((s) => s.length > 25);
const woerter = (p) => p.texte.reduce((n, t) => n + (t.absaetze || t.verse ? Zeilen.woerter(t) : 0), 0);

test("Es gibt mindestens eine Probe, und jede hat vier Fassungen (R7/M7, A/B)", () => {
  assert.ok(NUMMERN.length >= 1, "noch keine Probe");
  for (const nr of NUMMERN) for (const zug of ["r", "m"]) for (const v of ["a", "b"]) {
    const p = fassung(nr, zug, v);
    if (!gibtEs(nr, zug, v)) { assert.equal(p, undefined, `Probe ${nr}: Fassung ${zug}-${v} soll es nicht geben`); continue; }
    assert.ok(p, `Probe ${nr}: Fassung ${zug}-${v} fehlt`);
    assert.equal(p.zug, zug.toUpperCase()); assert.equal(p.variante, v.toUpperCase()); assert.equal(p.nr, nr);
    assert.match(p.title, new RegExp("^Probe " + nr + " \\((R7|M7)\\): "), p.id + ": Titel");
    assert.ok(p.kurz && p.scope && p.minutes >= 20 && p.minutes <= 90, p.id + ": kurz, scope, minutes");
    assert.equal(/Variante B/.test(p.title), v === "b" && !istNachhol(nr, zug, v), p.id + ": „Variante B“ im Titel");
    assert.equal(/ – Nachholprobe$/.test(p.title), istNachhol(nr, zug, v), p.id + ": „Nachholprobe“ im Titel");
    assert.equal(p.notenzug, istNachhol(nr, zug, v) ? "R" : undefined, p.id + ": Notenschlüssel");
    // seit 15.10.2026: Die Nachholprobe schreiben alle – auch wer Probe 6 schon geschrieben hat (eigen)
    assert.equal(Boolean(p.eigen), istNachhol(nr, zug, v), p.id + ": eigenständige Probe");
  }
});

for (const nr of NUMMERN) {
  test(`Probe ${nr}: Aufgaben sind vollständig und eindeutig`, () => {
    for (const zug of ["r", "m"]) for (const v of ["a", "b"]) {
      if (!gibtEs(nr, zug, v)) continue;
      const p = fassung(nr, zug, v), wo = (i) => `${p.id} Aufgabe ${i + 1}: `;
      assert.ok(p.items.length >= 6 && p.items.length <= 16, p.id + ": 6 bis 16 Aufgaben");
      p.items.forEach((it, i) => {
        assert.ok(it.prompt.length >= 12, wo(i) + "Aufgabenstellung zu kurz");
        if (it.type === "choice") {
          assert.ok(it.options.length >= 3 && new Set(it.options).size === it.options.length, wo(i) + "mindestens 3 verschiedene Antworten");
        }
        if (it.type === "match") {
          const ziele = it.pairs.map((x) => x[1]);
          assert.equal(new Set(it.pairs.map((x) => x[0])).size, it.pairs.length, wo(i) + "linke Seite doppelt");
          // Die Seite zeigt die Ziele alphabetisch: Die Lösung darf nicht einfach „der Reihe nach“ sein
          if (new Set(ziele).size === ziele.length && ziele.length >= 3) {
            const sortiert = ziele.slice().sort((a, b) => a.localeCompare(b, "de"));
            assert.notDeepEqual(ziele, sortiert, wo(i) + "Lösung der Zuordnung ist „der Reihe nach“ – Paare umstellen oder Ziele umbenennen");
          }
        }
        if (it.type === "order") assert.notDeepEqual(it.steps, it.steps.slice().sort((a, b) => a.localeCompare(b, "de")), wo(i) + "Lösung ist alphabetisch – Schritte umformulieren");
        if (it.type === "felder") it.felder.forEach((f) => assert.ok(f.loesungen.every((l) => String(l).trim()), wo(i) + "leere Lösung"));
        if (it.type === "offen") {
          assert.ok(it.expected && it.expected.length >= 15, wo(i) + "Beispiellösung fehlt");
          assert.ok(Array.isArray(it.keywords) && it.keywords.length >= 1, wo(i) + "Stichwörter fehlen");
          assert.ok(it.kriterien.every((k) => Number.isInteger(k.punkte) && k.punkte >= 1 && k.punkte <= 4), wo(i) + "Kriterien: 1 bis 4 ganze Punkte");
          assert.ok(it.kriterien.filter((k) => k.erwartet).length >= 1, wo(i) + "mindestens ein Kriterium braucht „erwartet“");
          const frage = it.prompt.toLocaleLowerCase("de");
          it.keywords.forEach((g) => g.split("|").forEach((w) => assert.ok(w.trim().length >= 2 && w === w.toLocaleLowerCase("de"), wo(i) + "Stichwort „" + w + "“ (klein schreiben, mindestens 2 Zeichen)")));
          assert.ok(it.points <= 8, wo(i) + "offene Aufgabe mit mehr als 8 Punkten – als s(…) mit Raster schreiben");
          void frage;
        }
        if (it.type === "schreiben") {
          assert.ok(it.raster.length >= 3 && it.raster.every((k) => k.text), wo(i) + "Raster: mindestens drei Zeilen, jede mit Beschreibung");
          // Antwort in Teilen (teile, je Baustein ein Feld): ohne Mindestzahl an Wörtern
          assert.ok(it.minWoerter >= 30 || Array.isArray(it.teile), wo(i) + "minWoerter fehlt");
          assert.ok(it.raster.filter((k) => k.rs).length <= 1, wo(i) + "höchstens eine Rasterzeile für die Rechtschreibung");
        }
        if (it.text) assert.ok(p.texte.some((t) => t.id === it.text), wo(i) + "Text fehlt");
      });
      p.texte.forEach((t) => { if (t.zeilen) assert.ok(t.zeilen.every((z) => z.t.length <= 60 || !/\s/.test(z.t)), p.id + ": Zeile länger als 60 Zeichen"); assert.ok(t.titel, p.id + ": Text ohne Titel"); });
    }
  });

  test(`Probe ${nr}: Punkte und Anteil offener Aufgaben`, () => {
    for (const zug of ["r", "m"]) for (const v of ["a", "b"]) {
      if (!gibtEs(nr, zug, v)) continue;
      const p = fassung(nr, zug, v), max = maxPoints(p), a = anteile(p);
      assert.ok(max >= 24 && max <= 44, `${p.id}: ${max} Punkte (erwartet 24 bis 44)`);
      const offen = a.offen / max;
      if (TEXTPROBEN.has(nr)) assert.ok(offen >= 0.5 && offen <= 0.85, `${p.id}: ${Math.round(offen * 100)} % offene Punkte (erwartet 50 bis 85 %)`);
      // Probe 6 für M7 hat auf Wunsch der Lehrkraft nur eine kurze offene Aufgabe (2 von 31 Punkten), die Nachholprobe keine
      else if (istNachhol(nr, zug, v)) assert.equal(a.offen, 0, `${p.id}: Nachholprobe ohne offene Aufgabe`);
      else if (NACHHOL.has(nr + "-" + zug)) assert.ok(offen >= 0.05 && offen <= 0.45, `${p.id}: ${Math.round(offen * 100)} % offene Punkte (5 bis 45 %)`);
      else assert.ok(offen >= 0.08 && offen <= 0.45, `${p.id}: ${Math.round(offen * 100)} % offene Punkte (Grammatik/Rechtschreibung: 8 bis 45 %)`);
      if (LANGTEXT.has(nr)) {
        const n = woerter(p), [von, bis] = zug === "r" ? [280, 470] : [390, 640];
        assert.ok(n >= von && n <= bis, `${p.id}: Lesetext hat ${n} Wörter (erwartet ${von} bis ${bis})`);
      }
      if (zug === "r" && TEXTPROBEN.has(nr)) {
        const offene = p.items.filter((i) => i.type === "offen");
        assert.ok(offene.filter((i) => i.hilfe).length >= Math.floor(offene.length / 2), p.id + ": R7 braucht Hilfen (hilfe:) bei mindestens der Hälfte der offenen Aufgaben");
      }
    }
    if (gibtEs(nr, "m", "a") && gibtEs(nr, "r", "a")) assert.ok(maxPoints(fassung(nr, "m", "a")) >= maxPoints(fassung(nr, "r", "a")), "M7 hat mindestens so viele Punkte wie R7");
  });

  test(`Probe ${nr}: Variante B ist gleichwertig, aber eine andere Probe`, () => {
    for (const zug of ["r", "m"]) {
      if (!gibtEs(nr, zug, "a") || !gibtEs(nr, zug, "b")) continue;      // nur eine Fassung (Probe 9)
      const a = fassung(nr, zug, "a"), b = fassung(nr, zug, "b");
      if (istNachhol(nr, zug, "b")) {
        // Nachholprobe: dieselben Aufgaben der Reihe nach, aber leichter – weniger Punkte, kein Satz aus Fassung A
        assert.equal(b.items.length, a.items.length, zug + ": Nachholprobe hat so viele Aufgaben wie Fassung A");
        assert.ok(maxPoints(b) < maxPoints(a), `${zug}: Nachholprobe ${maxPoints(b)} Punkte, Fassung A ${maxPoints(a)}`);
        const alles = (p) => new Set(p.items.flatMap((i) => [i.prompt].concat(i.options || [], (i.pairs || []).map((x) => x[0]), (i.felder || []).flatMap((f) => [f.label].concat(f.loesungen)))).map((s) => String(s).trim()).filter((s) => s.length > 18));
        const nb = alles(b);
        assert.deepEqual([...alles(a)].filter((s) => nb.has(s) && !/^(Welche|In welche|Setze|Bilde|Aktiv oder|Forme)/.test(s)), [], zug + ": Nachholprobe verwendet Sätze aus Fassung A");
        continue;
      }
      assert.equal(maxPoints(b), maxPoints(a), `${zug}: Gesamtpunkte A ${maxPoints(a)} / B ${maxPoints(b)}`);
      assert.equal(b.minutes, a.minutes, zug + ": Bearbeitungszeit");
      assert.deepEqual(b.items.map((i) => i.type + ":" + i.points), a.items.map((i) => i.type + ":" + i.points), zug + ": dieselbe Folge von Aufgabenarten und Punkten");
      assert.ok(Math.abs(anteile(a).offen - anteile(b).offen) <= 2, zug + ": Anteil offener Punkte");
      // andere Texte: kein gemeinsamer Satz, andere Titel
      const sa = new Set(saetze(a));
      assert.deepEqual(saetze(b).filter((s) => sa.has(s)), [], zug + ": Variante B verwendet Sätze aus Variante A");
      a.texte.forEach((t) => assert.ok(!b.texte.some((x) => x.titel === t.titel), zug + ": gleicher Texttitel in A und B"));
      if (LANGTEXT.has(nr)) assert.ok(Math.abs(woerter(a) - woerter(b)) <= 70, `${zug}: Textlänge A ${woerter(a)} / B ${woerter(b)} Wörter`);
      // andere Aufgaben: Auswahl-Antworten, Lösungen und Beispielsätze kommen nicht doppelt vor
      const stoff = (p) => new Set(p.items.flatMap((i) => [].concat(i.options || [], (i.pairs || []).map((x) => x[0]), i.steps || [], i.saetze || [], (i.felder || []).map((f) => f.label), i.expected || [], i.vorgabe || [], i.material || []))
        .map((s) => String(s).trim()).filter((s) => s.length > 18 && !/^Abschnitt \d/.test(s)));
      const sb = stoff(b);
      assert.deepEqual([...stoff(a)].filter((s) => sb.has(s)), [], zug + ": Variante B verwendet Material aus Variante A");
    }
    // R7 und M7 sind verschiedene Proben (keine gemeinsamen Lesetexte)
    for (const v of ["a", "b"]) { if (!gibtEs(nr, "r", v) || !gibtEs(nr, "m", v) || GLEICH.has(nr)) continue; const sr = new Set(saetze(fassung(nr, "r", v))); assert.deepEqual(saetze(fassung(nr, "m", v)).filter((s) => sr.has(s)), [], "R7 und M7 teilen einen Text"); }
  });
}

// Seit 19.10.2026 Nachholprobe 2 der M7 als Fassung C (Wunsch der Lehrkraft): für alle, ohne 1-Minuten-Regel, R-Schlüssel.
// Aufbau und Punkte wie die erste Nachholprobe, aber kein Satz aus einer anderen Fassung der Probe 6.
test("Probe 6 (M7): Nachholprobe 2 (Fassung C) – wie die erste Nachholprobe aufgebaut, ohne 1-Minuten-Regel, neue Sätze", () => {
  const ids = Object.keys(PROBEN).filter((id) => /-c$/.test(id));
  // seit 17.12.2026 außerdem Probe 10 M7 mit R-Schlüssel (eigener Test unten)
  assert.deepEqual(ids.sort(), ["d7-p10-m-c", "d7-p6-m-c", "d7-p6-r-c"], "Fassung C gibt es nur für die Nachholprobe 2 und Probe 10 M7 (R-Schlüssel)");
  // R7 schreibt dieselbe Probe (Wunsch der Lehrkraft: „m und r“) – nur Zug und Titel sind anders
  const r = PROBEN["d7-p6-r-c"];
  assert.equal(r.zug, "R"); assert.equal(r.title, "Probe 6 (R7): Grammatik I – Nachholprobe 2 (R-Schlüssel)");
  assert.deepEqual([r.notenzug, r.eigen, r.wegSekunden], ["R", true, 0]);
  assert.deepEqual(VORLAGE["d7-p6-r-c"].items, VORLAGE["d7-p6-m-c"].items, "R7 und M7: dieselben Aufgaben");
  const c = PROBEN["d7-p6-m-c"], b = fassung(6, "m", "b");
  assert.equal(c.zug, "M"); assert.equal(c.variante, "C"); assert.equal(c.nr, 6);
  assert.equal(c.title, "Probe 6 (M7): Grammatik I – Nachholprobe 2 (R-Schlüssel)");
  assert.equal(c.notenzug, "R"); assert.equal(c.eigen, true); assert.equal(c.wegSekunden, 0);
  assert.equal(c.minutes, b.minutes); assert.equal(anteile(c).offen, 0, "keine offene Aufgabe");
  assert.equal(maxPoints(c), maxPoints(b), "so viele Punkte wie die erste Nachholprobe");
  assert.deepEqual(c.items.map((i) => i.type + ":" + i.points + (i.teilpunkte ? ":teil" : "")), b.items.map((i) => i.type + ":" + i.points + (i.teilpunkte ? ":teil" : "")), "dieselbe Folge von Aufgabenarten und Punkten");
  c.items.forEach((it, i) => {
    if (it.type === "choice") assert.ok(it.options.length >= 3 && new Set(it.options).size === it.options.length, `Aufgabe ${i + 1}: Antworten`);
    if (it.type === "match") {
      const ziele = it.pairs.map((x) => x[1]);
      assert.notDeepEqual(ziele, ziele.slice().sort((x, y) => x.localeCompare(y, "de")), `Aufgabe ${i + 1}: Lösung „der Reihe nach“`);
      assert.deepEqual([...new Set(ziele)].sort(), [...new Set(b.items[i].pairs.map((x) => x[1]))].sort(), `Aufgabe ${i + 1}: dieselben Begriffe wie in der ersten Nachholprobe`);
    }
    if (it.type === "felder") it.felder.forEach((f) => assert.ok(f.loesungen.length && f.loesungen.every((l) => String(l).trim()), `Aufgabe ${i + 1}: Lösung`));
  });
  const alles = (p) => new Set(p.items.flatMap((i) => [i.prompt].concat(i.options || [], (i.pairs || []).map((x) => x[0]), (i.felder || []).flatMap((f) => [f.label].concat(f.loesungen, f.halb || []))))
    .map((s) => String(s).trim()).filter((s) => s.length > 18 && !/^(Welche|In welche|Setze|Bilde|Aktiv oder|Forme|Nur einer)/.test(s)));
  const nc = alles(c);
  for (const id of ["d7-p6-m-a", "d7-p6-m-b", "d7-p6-r-a", "d7-p6-r-b"]) assert.deepEqual([...alles(PROBEN[id])].filter((s) => nc.has(s)), [], "Nachholprobe 2 verwendet Sätze aus " + id);
});

// Seit 06.11.2026 (Wunsch der Lehrkraft): Probe 9 „Einen Aufruf schreiben“ – wie die Papierprobe, 40 Punkte, zählt doppelt,
// kein Fließtext: jeder Teil des Aufrufs hat ein eigenes Feld, drei Argumente mit Behauptung, Begründung und Beispiel.
test("Probe 9 (M7): Einen Aufruf schreiben – Schritt für Schritt, 40 Punkte, zählt doppelt", () => {
  assert.deepEqual(Object.keys(PROBEN).filter((id) => /^d7-p9-/.test(id)), ["d7-p9-m-a"], "nur M7, nur Fassung A");
  const p = PROBEN["d7-p9-m-a"];
  assert.equal(maxPoints(p), 40);
  assert.equal(p.notenzug, undefined, "M-Schlüssel nach dem Zug des Kindes");
  assert.match(p.title, /zählt doppelt/); assert.match(p.hinweis, /zählt doppelt/);
  assert.deepEqual(p.texte.map((t) => t.typ), ["text", "tabelle", "tabelle"], "Artikel, Infokasten, Worterklärungen");
  // Teile A, B, C wie auf Papier
  assert.deepEqual(p.items.filter((i) => i.teil).map((i) => i.teil), ["Teil A: Planen", "Teil B: Den Aufruf Schritt für Schritt schreiben", "Teil C: Überarbeiten"]);
  // kein großes Textfeld: jede offene Aufgabe hat Felder
  p.items.filter((i) => i.type === "offen" || i.type === "schreiben").forEach((i) => assert.ok(Array.isArray(i.teile) && i.teile.length, i.prompt.slice(0, 30) + ": ohne Felder"));
  const hauptteil = p.items.find((i) => i.type === "schreiben");
  assert.equal(hauptteil.points, 12);
  const gruppen = [...new Set(hauptteil.teile.map((t) => t.gruppe))];
  assert.deepEqual(gruppen, ["Argument 1", "Argument 2", "Argument 3", "Argument 4"]);
  for (const g of gruppen) assert.deepEqual(hauptteil.teile.filter((t) => t.gruppe === g).map((t) => t.label), ["Behauptung", "Begründung", "Beispiel"], g);
  assert.ok(hauptteil.teile.filter((t) => t.gruppe === "Argument 4").every((t) => t.frei), "Argument 4 ist freiwillig");
  assert.ok(hauptteil.teile.filter((t) => t.gruppe !== "Argument 4").every((t) => !t.frei), "Argument 1 bis 3 sind Pflicht");
  assert.deepEqual(hauptteil.raster.map((r) => r.punkte), [3, 3, 3, 1, 2]);
  // Rechtschreibung: genau 2 Punkte (mit Notenschutz 38)
  const rs = p.items.reduce((n, i) => n + (i.raster || i.kriterien || []).filter((k) => k.rs).reduce((m, k) => m + k.punkte, 0), 0);
  assert.equal(rs, 2);
  // Punkte je Schritt wie auf Papier: Planen 12 · Überschrift 2 · Einleitung 3 · Hauptteil 10 + 2 · Schluss 5 · Überarbeiten 6
  assert.deepEqual(p.items.map((i) => i.points), [1, 1, 2, 4, 4, 2, 3, 12, 5, 1, 1, 1, 3]);
});

// Seit 17.12.2026 (Wunsch der Lehrkraft): Probe 10 „Einen informierenden Text schreiben“ – für Kinder der 5. Klasse, Sachtext und
// Grafik, Informationen entnehmen, Mindmap, Überschrift, Einleitung, Hauptteil, Schluss mit eigener Meinung; R7 und M7 dieselbe Probe.
test("Probe 10 (R7 und M7): Einen informierenden Text schreiben – dieselben Aufgaben, 40 Punkte, Schritt für Schritt", () => {
  assert.deepEqual(Object.keys(PROBEN).filter((id) => /^d7-p10-/.test(id)).sort(), ["d7-p10-m-a", "d7-p10-m-c", "d7-p10-r-a"], "R7 und M7 Fassung A, dazu M7 mit R-Schlüssel (C)");
  const r = PROBEN["d7-p10-r-a"], m = PROBEN["d7-p10-m-a"], mr = PROBEN["d7-p10-m-c"];
  assert.deepEqual(VORLAGE["d7-p10-r-a"].items, VORLAGE["d7-p10-m-a"].items, "R7 und M7: dieselben Aufgaben");
  assert.deepEqual(r.texte, m.texte, "R7 und M7: derselbe Sachtext und dieselbe Grafik");
  // Seit 17.12.2026 („kannst du noch r version erstellen … alles gleich nun r-schlüssel“): M7 Fassung C – alles wie A, R-Schlüssel
  assert.deepEqual(VORLAGE["d7-p10-m-c"].items, VORLAGE["d7-p10-m-a"].items, "M7 mit R-Schlüssel: dieselben Aufgaben");
  assert.deepEqual(mr.texte, m.texte, "M7 mit R-Schlüssel: derselbe Sachtext und dieselbe Grafik");
  assert.deepEqual([mr.zug, mr.variante, mr.notenzug, mr.eigen, maxPoints(mr), mr.hinweis, mr.minutes], ["M", "C", "R", undefined, 40, m.hinweis, m.minutes]);
  assert.equal(mr.title, "Probe 10 (M7): Einen informierenden Text schreiben (R-Schlüssel)");
  for (const p of [r, m]) {
    assert.equal(maxPoints(p), 40); assert.equal(p.notenzug, undefined, "Notenschlüssel nach dem Zug des Kindes (M- und R-Schlüssel)");
    assert.equal(p.title, "Probe 10 (" + p.zug + "7): Einen informierenden Text schreiben");
    assert.match(p.hinweis, /5\. Klassen/); assert.match(p.hinweis, /dreiviertel Seite/); assert.match(p.hinweis, /150 bis 200 Wörter/);
  }
  assert.deepEqual(r.texte.map((t) => t.typ), ["text", "diagramm"], "Sachtext und Grafik");
  const grafik = r.texte[1];
  assert.ok(grafik.werte.length >= 6 && grafik.hinweis.length > 80, "die Grafik hat eigene Informationen");
  // Was die Grafik zeigt, steht nicht im Sachtext (Zählung, Gitter, Zahlen)
  const sachtext = r.texte[0].absaetze.join(" ");
  for (const nur of ["Gitter", "Buchenhang", "105", "52"]) assert.ok(!sachtext.includes(nur) && (grafik.hinweis + grafik.titel + JSON.stringify(grafik.werte)).includes(nur), nur + " steht nur in der Grafik");
  assert.deepEqual(r.items.filter((i) => i.teil).map((i) => i.teil), ["Teil A: Informationen entnehmen", "Teil B: Eine Mindmap erstellen", "Teil C: Deinen informierenden Text schreiben"]);
  assert.deepEqual(r.items.map((i) => i.type + ":" + i.points), ["choice:1", "match:3", "felder:3", "offen:3", "offen:8", "offen:2", "offen:3", "schreiben:12", "offen:5"]);
  // Mindmap: vier Äste mit Oberbegriff und Stichworten, der fünfte freiwillig
  const mindmap = r.items[4];
  assert.deepEqual([...new Set(mindmap.teile.map((t) => t.gruppe))], ["Ast 1", "Ast 2", "Ast 3", "Ast 4", "Ast 5"]);
  assert.ok(mindmap.teile.every((t) => (t.gruppe === "Ast 5") === Boolean(t.frei)), "nur Ast 5 ist freiwillig");
  // Teil C: jeder Teil des Textes in eigenen Feldern
  assert.deepEqual(r.items.slice(5).map((i) => i.teile.map((t) => (typeof t === "string" ? t : t.label))), [["Überschrift"], ["Einleitung"],
    ["1. Absatz", "2. Absatz", "3. Absatz", "4. Absatz"], ["Zusammenfassung", "Meine Meinung mit Begründung", "Tipp oder Frage an die Leser"]]);
  assert.equal(r.items[7].minWoerter, 90, "Hauptteil: Wortzähler");
  // Meinung nur im Schluss: Hauptteil-Raster verlangt Tatsachen, der Schluss bewertet Meinung und Begründung
  assert.match(r.items[7].raster.find((k) => /sachlich/.test(k.name)).text, /keine Meinung/);
  assert.deepEqual(r.items[8].kriterien.map((k) => k.punkte), [1, 1, 2, 1]);
  // Erwartungshorizonte mit dem, was in der Grafik steht (die KI bekommt je Aufgabe nur einen Text)
  assert.ok([3, 4].every((i) => JSON.stringify(r.items[i].kriterien).includes("Gitter")), "Grafik-Aufgabe und Mindmap kennen die Grafik");
  assert.ok(JSON.stringify(r.items[7].raster).includes("2026: 105"), "Hauptteil kennt die Grafik");
  // Rechtschreibung: genau 2 Punkte (mit Notenschutz 38)
  assert.equal(r.items.reduce((n, i) => n + (i.raster || i.kriterien || []).filter((k) => k.rs).reduce((s, k) => s + k.punkte, 0), 0), 2);
});

test("Ankreuzaufgaben: die richtige Antwort steht in der Vorlage vorn und wird beim Laden gemischt", () => {
  for (const p of Object.values(VORLAGE)) p.items.forEach((it, i) => { if (it.type === "choice") assert.equal(it.answer, 0, `${p.id} Aufgabe ${i + 1}: richtige Antwort an Stelle 0 schreiben`); });
  const stellen = Object.values(PROBEN).flatMap((p) => p.items.filter((i) => i.type === "choice").map((i) => i.answer));
  if (stellen.length >= 8) assert.ok(new Set(stellen).size >= 3, "gemischt: die richtige Antwort liegt an verschiedenen Stellen");
});

test("Kein Lesetext und keine Schreibaufgabe kommt in zwei Proben vor", () => {
  const titel = new Map();
  // dieselbe Probe für R7 und M7 (GLEICH) darf denselben Text haben
  const gleich = (id, p) => PROBEN[id].nr === p.nr && GLEICH.has(p.nr);
  for (const p of Object.values(PROBEN)) p.texte.forEach((t) => { assert.ok(!titel.has(t.titel) || titel.get(t.titel) === p.id || gleich(titel.get(t.titel), p), `Text „${t.titel}“ steht in ${titel.get(t.titel)} und ${p.id}`); titel.set(t.titel, p.id); });
});
