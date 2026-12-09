"use strict";
// Probe 2 Radioaktivität – Wunsch der Lehrkraft (09.12.2026): „probe nt 9 radioaktivität r1-5 animationen, ankreuzen einfache
// offene fragen, zuordnen. 50 punkte mit max 1-2 punkten pro aufgabe. schüler können nicht gekickt werden und mit 6 bewertet
// werden. mach das nur für diese proben m und r.“
//
// Eine Aufgabenliste, zwei Kennungen (wie Probe Nervensystem): nt9m-radioaktivitaet2 für 9M mit M-Schlüssel (50 % = Note 4),
// nt9r-radioaktivitaet2 für 9R mit R-Schlüssel (50 % = Note 3) – so schaltet die Lehrkraft jede Klasse getrennt frei.
// Inhalt: Regelhefteinträge, Lernkarten und Übungen der Module R1 bis R5 (9M/NT_9/App14_Materie/ra-1 … ra-5, in 9M und 9R
// gleich), je Modul 9 Punkte, dazu 5 Punkte Transfer: 39 Aufgaben, 50 Punkte, jede Aufgabe 1 oder 2 Punkte (Zuordnen immer
// mit genau zwei Zeilen), 7 einfache offene Fragen, 45 Minuten.
// Testregeln NUR für diese beiden Proben: wegSekunden 0 + kopieren 0 – Verlassen und Kopierversuche werden gewarnt und für
// die Lehrkraft vermerkt, beenden die Probe aber nie und geben nie Note 6; keine Bearbeitungszeit mit automatischer Abgabe.
// 11 animierte Bilder nach den Animationen der Module: assets/probe/ra2-*.svg in 9M und 9R (App12_Organische_Rohstoffe),
// gebaut mit .codex-build/nt9-werkzeug/bau-ra2-bilder.js – ohne Kommentare und ohne Lösungswörter in der Datei.
// Kein Fragetext wortgleich mit der ersten Radioaktivitäts-Probe (nt9-block-radioaktivitaet.js), die unverändert bleibt.
// Bei Ankreuzaufgaben steht die richtige Antwort zuerst (answer: 0), gemischt wird beim Laden (proben-mischen.js).
// Rechtschreibung zählt nie.

const T1 = "Radioaktivität: überall – und wie man sie nachweist";
const T2 = "Alpha, Beta, Gamma – die Strahlungsarten";
const T3 = "Die Halbwertszeit";
const T4 = "Altersbestimmung mit der C-14-Methode";
const T5 = "Was Strahlung im Körper anrichtet";
const TR = "Transfer";
const TITEL = { "ra-nachweis": T1, "ra-strahlungsarten": T2, "ra-halbwertszeit": T3, "ra-c14": T4, "ra-folgen": T5 };

const bild = (name, alt) => ({ image: "assets/probe/ra2-" + name + ".svg", imageAlt: alt });
const BILD = {
  becquerel: bild("becquerel", "Animation in drei Schritten: Links liegt in einer dunklen, geschlossenen Schublade ein dunkler Stein auf einer Fotoplatte, die in schwarzes Papier eingewickelt ist. In der Mitte zählt ein Kalender die Tage von Tag 1 bis Tag 5 hoch. Rechts ist die Fotoplatte ausgepackt und entwickelt: Genau dort, wo der Stein lag, ist sie schwarz geworden, sonst ist sie hell geblieben."),
  nebel: bild("nebel", "Animation mit zwei Nebelkammern nebeneinander, in beiden liegt links unten dieselbe Probe. In der linken Kammer ohne Magnet entstehen weiße Nebelspuren, die alle gerade von der Probe weglaufen. In der rechten Kammer liegt ein starker Magnet mit Nordpol und Südpol an der Kammer. Dort laufen einige dicke, kurze Spuren fast gerade, mehrere dünne, lange Spuren machen einen deutlichen Bogen."),
  zaehler: bild("zaehler", "Animation: Ein Geiger-Müller-Zähler mit Zählrohr, Anzeige und Lautsprecher, daneben eine Uhr. Messung 1 dauert eine Minute ohne Probe vor dem Zählrohr: Nur ab und zu fliegt ein Teilchen hinein, die Anzeige zählt bis 20. Messung 2 dauert ebenfalls eine Minute, jetzt liegt ein Gesteinsbrocken direkt vor dem Zählrohr: Viele Teilchen fliegen hinein, der Lautsprecher klickt oft, die Anzeige zählt bis 140. Unten stehen beide Ergebnisse: Messung 1 ohne Gestein 20, Messung 2 mit Gestein 140."),
  abschirm: bild("abschirm", "Animation: Links liegt eine Strahlenquelle, aus der drei Strahlen 1, 2 und 3 nach rechts laufen. Nacheinander stehen ein Blatt Papier, eine 1 mm dicke Aluminiumplatte und eine dicke Bleiplatte im Weg. Strahl 1 bleibt im Papier stecken. Strahl 2 läuft durch das Papier und bleibt in der Aluminiumplatte stecken. Strahl 3 läuft durch Papier und Aluminium; hinter dem Blei kommt nur noch ein Teil davon an."),
  feld: bild("feld", "Animation: Links liegt eine Strahlenquelle in einem Bleiblock mit einem schmalen Spalt. Drei Strahlen P, Q und R fliegen zwischen zwei Platten hindurch: oben die Plusplatte, unten die Minusplatte. Strahl P biegt nur wenig nach unten zur Minusplatte ab. Strahl Q biegt stark nach oben zur Plusplatte ab. Strahl R läuft ganz gerade weiter."),
  muenzen: bild("muenzen", "Animation zum Münzspiel: Ein Becher schüttet Münzen auf den Tisch, alle Münzen mit der Zahl oben werden aussortiert, mit dem Rest wird wieder geworfen. Ein Säulendiagramm wächst mit: Start 100 Münzen, nach dem 1. Wurf 47, nach dem 2. Wurf 26, nach dem 3. Wurf 11, nach dem 4. Wurf 6. Gestrichelte Striche zeigen bei jeder Säule die Werte 50, 25, 12,5 und 6,25."),
  kurve: bild("kurve", "Diagramm, das sich langsam aufbaut: Waagrecht die Zeit in Tagen von 0 bis 12 mit Strichen bei 3, 6, 9 und 12, senkrecht die Anzahl der Kerne von 0 bis 1 600, beschriftet bei 0, 400, 800, 1 200 und 1 600, mit einer weiteren Hilfslinie genau in der Mitte zwischen je zwei Beschriftungen. Eine rote Kurve beginnt bei 1 600 Kernen, fällt erst steil, dann immer flacher. Ein Punkt läuft die Kurve entlang."),
  c14weg: bild("c14weg", "Animation: Oben trifft ein Strahl aus dem Weltall bei Stelle A auf ein Teilchen in der Luft, es entsteht ein rot markiertes Kohlenstoffatom. Bei Stelle B verbindet es sich mit Sauerstoff zu CO₂ und sinkt nach unten. Bei Stelle C nimmt ein Baum das CO₂ über die Blätter auf. Bei Stelle D frisst ein Reh Blätter des Baumes. Bei Stelle E liegt das Reh tot am Boden, daneben läuft eine Sanduhr; die roten Punkte in seinem Körper verschwinden nach und nach."),
  c14kurve: bild("c14kurve", "Diagramm: Waagrecht die Zeit nach dem Tod in Halbwertszeiten von 0 bis 4, dazu der Hinweis 1 Halbwertszeit = 5 730 Jahre. Senkrecht der Anteil an C-14 mit den Linien 100 %, 50 %, 25 % und 12,5 %. Eine orange Kurve fällt von 100 % erst steil, dann flacher ab. Rechts liegt eine Nähnadel aus Knochen, daneben ein Messgerät: noch 12,5 % C-14. Eine gestrichelte Linie läuft von 12,5 % waagrecht bis zur Kurve."),
  zelle: bild("zelle", "Animation mit zwei Bildern nebeneinander. In beiden ist das Erbgut (DNS) im Zellkern als Leiter vergrößert. Links trifft nur ein Strahlenblitz, die Leiter bricht an einer Stelle; kleine grüne Helfer kommen und flicken die Bruchstelle, am Ende ist die Leiter wieder heil und ein grüner Haken erscheint. Rechts treffen sehr viele Blitze, die Leiter bricht an vielen Stellen; die grünen Helfer flicken nur zwei Stellen, die übrigen Bruchstellen bleiben und werden mit roten Ausrufezeichen markiert."),
  dosis: bild("dosis", "Animation: Ein waagrechter Balken wächst Stück für Stück bis etwa 4 mSv, das ist die Strahlung, die ein Mensch in Deutschland im Durchschnitt in einem Jahr abbekommt. Die Stücke sind beschriftet: Boden, Weltall, Nahrung und Atemluft – zusammen mit der Klammer Natur –, dann ein fast ebenso großes Stück Medizin (Röntgen, CT) und zuletzt ein ganz schmales Stück Technik, zum Beispiel Kraftwerke.")
};

const ITEMS = [
  /* --- R1 Radioaktivität überall und Nachweis (9 Punkte) --- */
  { teil: T1, modul: "ra-nachweis", ...BILD.becquerel, type: "choice",
    prompt: "Die Animation zeigt den berühmten Versuch von Henri Becquerel aus dem Jahr 1896. Was beweist das Ergebnis?",
    options: ["Das Uranerz sendet von selbst eine unsichtbare Strahlung aus, die durch das Papier dringt.", "Durch einen Spalt in der Schublade ist doch etwas Sonnenlicht auf die Fotoplatte gefallen.", "Der Stein war warm, und seine Wärme hat die Fotoplatte an dieser Stelle schwarz gefärbt.", "Eine Fotoplatte wird nach einigen Tagen im Dunkeln überall von selbst schwarz."], answer: 0, points: 1 },
  { teil: T1, modul: "ra-nachweis", type: "match",
    prompt: "Natürliche Strahlung kommt aus verschiedenen Quellen. Woher kommt die zusätzliche Strahlung in diesen Beispielen vor allem? Ordne zu.",
    options: ["Bodenstrahlung", "Höhenstrahlung", "Eigenstrahlung", "künstliche Strahlung"],
    rows: [{ text: "Familie Huber wohnt im Bayerischen Wald in einem Haus aus Granit.", answer: 0 }, { text: "Eine Pilotin fliegt fast jeden Tag in 11 000 m Höhe.", answer: 1 }] },
  { teil: T1, modul: "ra-nachweis", ...BILD.nebel, type: "choice",
    prompt: "Die Animation zeigt dieselbe Probe in zwei Nebelkammern – links ohne, rechts mit einem starken Magneten. Was kannst du daraus schließen?",
    options: ["Es gibt verschiedene Arten von Strahlung: Mit Magnet bleiben manche Spuren fast gerade, andere werden gekrümmt.", "Der Magnet sendet selbst radioaktive Strahlung aus, deshalb sieht man in der rechten Kammer mehr Spuren.", "Der Magnet hält die Strahlung vollständig auf, deshalb verschwinden in der rechten Kammer alle Spuren.", "Alle Strahlungsteilchen sind gleich, denn der Magnet krümmt jede Spur genau gleich stark."], answer: 0, points: 1 },
  { teil: T1, modul: "ra-nachweis", type: "choice",
    prompt: "Ein Strahlungsteilchen fliegt in das Zählrohr eines Geiger-Müller-Zählers. Was passiert dann?",
    options: ["Im Zählrohr entsteht ein kurzer Stromstoß (Impuls), der Zähler zählt ihn, und der Lautsprecher klickt.", "Das Teilchen bleibt im Zählrohr stecken, und das Gas darin färbt sich langsam schwarz.", "Im Zählrohr entsteht eine weiße Nebelspur, die man durch ein kleines Fenster sehen kann.", "Das Teilchen wird im Zählrohr gewogen, und die Anzeige zeigt sein Gewicht in Gramm."], answer: 0, points: 1 },
  { teil: T1, modul: "ra-nachweis", ...BILD.zaehler, type: "choice",
    prompt: "Die Animation zeigt zwei Messungen mit einem Geiger-Müller-Zähler, jede eine Minute lang: zuerst ohne Probe, dann mit einem Gesteinsbrocken. Wie viele Impulse pro Minute kommen vom Gestein selbst?",
    options: ["120 Impulse pro Minute", "140 Impulse pro Minute", "160 Impulse pro Minute", "20 Impulse pro Minute"], answer: 0, points: 1 },
  { teil: T1, modul: "ra-nachweis", type: "text",
    prompt: "Radioaktive Strahlung gibt es überall um uns herum. Warum merken wir sie trotzdem nicht?",
    expected: "Wir haben keinen Sinn für radioaktive Strahlung: Wir können sie nicht sehen, hören, riechen, schmecken oder fühlen. Man braucht Messgeräte wie den Geiger-Müller-Zähler, um sie nachzuweisen.",
    kriterien: "1 Punkt: Wir können sie mit unseren Sinnen nicht wahrnehmen (nicht sehen, hören, riechen, schmecken oder fühlen) – sie ist unsichtbar, man braucht ein Messgerät. Auch richtig: „Wir haben kein Sinnesorgan dafür.“ Nur „sie ist zu schwach“ oder „es gibt sie nicht überall“: 0 Punkte.",
    keywords: ["sehen", "hören", "riechen", "schmecken", "fühlen", "sinn", "spüren", "unsichtbar", "messgerät", "zähler"], points: 1, lines: 3 },
  { teil: T1, modul: "ra-nachweis", type: "text",
    prompt: "Lukas misst im leeren Klassenzimmer ohne Probe. Der Geiger-Müller-Zähler klickt trotzdem etwa 20-mal in der Minute. Lukas meint: „Der Zähler ist kaputt.“ Erkläre, warum das nicht stimmt, und was man bei einer Messung mit diesem Wert machen muss.",
    expected: "Der Zähler ist nicht kaputt. Er misst die Umgebungsstrahlung, also die natürliche Strahlung aus dem Boden, aus dem Weltall und aus dem eigenen Körper, die es überall gibt. Diesen Wert ohne Probe nennt man Nullrate. Bei einer Messung zieht man die Nullrate von der gemessenen Zählrate ab: Zählrate − Nullrate = Strahlung der Probe.",
    kriterien: "1 Punkt: Es gibt überall Strahlung (Umgebungsstrahlung, natürliche Strahlung aus Boden, Weltall oder Körper) – die misst der Zähler; der Wert ohne Probe heißt Nullrate. 1 Punkt: Bei einer Messung zieht man die Nullrate (etwa 20) von der gemessenen Zählrate ab (Zählrate minus Nullrate).",
    keywords: ["umgebung", "überall", "natürlich", "nullrate", "abziehen", "minus", "boden", "weltall", "zählrate", "probe"], points: 2, lines: 5 },

  /* --- R2 Alpha, Beta, Gamma (9 Punkte) --- */
  { teil: T2, modul: "ra-strahlungsarten", ...BILD.abschirm, type: "match",
    prompt: "In der Animation laufen drei Strahlen auf Papier, eine Aluminiumplatte (1 mm) und eine Bleiplatte zu. Welche Strahlungsart ist Strahl 1, welche Strahl 2? Ordne zu.",
    options: ["α-Strahlung (Alpha)", "β-Strahlung (Beta)", "γ-Strahlung (Gamma)"],
    rows: [{ text: "Strahl 1", answer: 0 }, { text: "Strahl 2", answer: 1 }] },
  { teil: T2, modul: "ra-strahlungsarten", ...BILD.feld, type: "choice",
    prompt: "Die Animation zeigt drei Strahlen P, Q und R zwischen einer Plusplatte (oben) und einer Minusplatte (unten). Was gilt für Strahl Q?",
    options: ["Q ist negativ geladen und sehr leicht: Es sind schnelle Elektronen (β-Strahlung).", "Q ist positiv geladen und schwer: Es sind Heliumkerne (α-Strahlung).", "Q ist ungeladen: Es ist eine elektromagnetische Welle (γ-Strahlung).", "Q ist negativ geladen und schwer: Es sind Heliumkerne (α-Strahlung)."], answer: 0, points: 1 },
  { teil: T2, modul: "ra-strahlungsarten", type: "choice",
    prompt: "Kohlenstoff-12 und Kohlenstoff-14 sind Isotope. Was haben sie gemeinsam, und was unterscheidet sie?",
    options: ["Sie haben gleich viele Protonen (6), aber verschieden viele Neutronen.", "Sie haben gleich viele Neutronen, aber verschieden viele Protonen.", "Sie haben gleich viele Protonen und Neutronen, nur die Farbe ist anders.", "Sie haben nichts gemeinsam, es sind zwei verschiedene Elemente."], answer: 0, points: 1 },
  { teil: T2, modul: "ra-strahlungsarten", type: "choice",
    prompt: "Beim β-Zerfall wird aus Kohlenstoff-14 Stickstoff-14. Was passiert dabei im Atomkern?",
    options: ["Ein Neutron wird zu einem Proton und einem Elektron; das Elektron fliegt heraus.", "Der Kern schleudert einen Heliumkern aus 2 Protonen und 2 Neutronen heraus.", "Ein Proton wird zu einem Neutron; dabei fliegt ein Heliumkern aus dem Kern.", "Der Kern nimmt ein Elektron aus der Luft auf und wird dadurch schwerer."], answer: 0, points: 1 },
  { teil: T2, modul: "ra-strahlungsarten", type: "choice",
    prompt: "Polonium-210 (84 Protonen) ist ein α-Strahler. Welcher Kern entsteht bei seinem α-Zerfall?",
    options: ["Blei-206 mit 82 Protonen", "Blei-210 mit 82 Protonen", "Astat-210 mit 85 Protonen", "Polonium-206 mit 84 Protonen"], answer: 0, points: 1 },
  { teil: T2, modul: "ra-strahlungsarten", type: "choice",
    prompt: "Welche Strahlung ist eine elektromagnetische Welle wie Licht, aber mit viel mehr Energie?",
    options: ["γ-Strahlung", "α-Strahlung", "β-Strahlung", "keine – alle drei Strahlungsarten bestehen aus Teilchen"], answer: 0, points: 1 },
  { teil: T2, modul: "ra-strahlungsarten", type: "text",
    prompt: "Marie arbeitet im Labor mit einem Stoff, der nur γ-Strahlung aussendet. Ihr Kollege meint: „Ein Blatt Papier davor genügt.“ Erkläre, warum das nicht stimmt, und womit man sich vor γ-Strahlung schützt.",
    expected: "Ein Blatt Papier hält nur α-Strahlung auf. γ-Strahlung ist eine elektromagnetische Welle mit sehr viel Energie: Sie geht durch Papier und auch durch Aluminium einfach hindurch. Abschirmen kann man sie nur mit dickem Blei – 13 mm Blei lassen noch die Hälfte durch, ganz abgeschirmt ist sie erst hinter mindestens 20 cm Blei.",
    kriterien: "1 Punkt: Papier hält nur α-Strahlung auf – γ-Strahlung geht durch Papier (und Aluminium) hindurch, weil sie sehr durchdringend ist (elektromagnetische Welle mit viel Energie). 1 Punkt: Schutz durch eine dicke Bleiplatte (dickes Blei; ganz abgeschirmt erst ab etwa 20 cm Blei). Auch „dicke Wand aus Blei oder Beton“ zählt.",
    keywords: ["papier", "alpha", "α", "durch", "welle", "energie", "blei", "dick", "20", "abschirm"], points: 2, lines: 5 },

  /* --- R3 Die Halbwertszeit (9 Punkte) --- */
  { teil: T3, modul: "ra-halbwertszeit", ...BILD.muenzen, type: "choice",
    prompt: "Die Animation zeigt das Münzspiel. Warum bleiben nach den Würfen nicht genau 50, 25, 12,5 und 6,25 Münzen übrig?",
    options: ["Ob eine Münze die Zahl zeigt, ist Zufall – je weniger Münzen, desto größer die Abweichung.", "Die Münzen wurden falsch geworfen – richtig geworfen bleibt immer genau die Hälfte.", "Mit jedem Wurf werden die Münzen schwerer und fallen deshalb öfter auf die Zahl.", "Die Abweichung zeigt, dass jede Münze nach einer festen Zahl von Würfen aussortiert wird."], answer: 0, points: 1 },
  { teil: T3, modul: "ra-halbwertszeit", ...BILD.kurve, type: "choice",
    prompt: "Die Animation zeigt die Zerfallskurve eines radioaktiven Stoffes. Lies ab: Wie groß ist die Halbwertszeit, und wie viele Kerne sind nach 9 Tagen noch da?",
    options: ["Halbwertszeit 3 Tage – nach 9 Tagen sind noch 200 Kerne da.", "Halbwertszeit 3 Tage – nach 9 Tagen sind keine Kerne mehr da.", "Halbwertszeit 6 Tage – nach 9 Tagen sind noch 400 Kerne da.", "Halbwertszeit 9 Tage – nach 9 Tagen sind noch 800 Kerne da."], answer: 0, points: 1 },
  { teil: T3, modul: "ra-halbwertszeit", type: "choice",
    prompt: "Wie viel von einem radioaktiven Isotop ist nach drei Halbwertszeiten noch nicht zerfallen?",
    options: ["ein Achtel (12,5 %)", "ein Drittel (etwa 33 %)", "ein Sechstel (etwa 17 %)", "nichts mehr – alles ist zerfallen"], answer: 0, points: 1 },
  { teil: T3, modul: "ra-halbwertszeit", type: "match",
    prompt: "Jedes Isotop hat seine eigene Halbwertszeit. Welche gehört zu Iod-128, welche zu Uran-238? Ordne zu.",
    options: ["etwa 30 Minuten", "etwa 1 600 Jahre", "4,4 Milliarden Jahre", "5 730 Jahre"],
    rows: [{ text: "Iod-128", answer: 0 }, { text: "Uran-238", answer: 2 }] },
  { teil: T3, modul: "ra-halbwertszeit", type: "choice",
    prompt: "Kann man vorhersagen, wann ein ganz bestimmter, einzelner Atomkern eines radioaktiven Isotops zerfällt?",
    options: ["Nein, das ist Zufall – erst bei sehr vielen Kernen gilt die feste Regel der Halbwertszeit.", "Ja, jeder einzelne Kern zerfällt genau nach einer Halbwertszeit.", "Ja, jeder einzelne Kern zerfällt genau nach zwei Halbwertszeiten.", "Nein, denn einzelne Kerne zerfallen nie, sondern nur große Mengen auf einmal."], answer: 0, points: 1 },
  { teil: T3, modul: "ra-halbwertszeit", type: "choice",
    prompt: "Für eine Untersuchung der Schilddrüse wählt die Ärztin ein radioaktives Isotop mit kurzer Halbwertszeit. Warum?",
    options: ["Es zerfällt schnell: Nach kurzer Zeit ist fast nichts mehr im Körper, die Belastung bleibt gering.", "Es strahlt besonders lange, so kann man die Schilddrüse mehrere Jahre beobachten.", "Isotope mit kurzer Halbwertszeit senden überhaupt keine Strahlung aus.", "Es ist billiger, weil man es nach der Untersuchung noch einmal verwenden kann."], answer: 0, points: 1 },
  { teil: T3, modul: "ra-halbwertszeit", type: "text",
    prompt: "Ein radioaktiver Stoff hat eine Halbwertszeit von 4 Tagen. Heute sind 12 000 Kerne da. Berechne, wie viele Kerne nach 12 Tagen noch nicht zerfallen sind. Schreibe deinen Rechenweg auf.",
    expected: "12 Tage : 4 Tage = 3 Halbwertszeiten, also dreimal halbieren: 12 000 → 6 000 → 3 000 → 1 500. Nach 12 Tagen sind noch 1 500 Kerne da.",
    kriterien: "1 Punkt: Rechenweg mit der Zahl der Halbwertszeiten: 12 : 4 = 3, also dreimal halbieren (es genügen auch die Schritte 12 000 → 6 000 → 3 000). 1 Punkt: richtiges Ergebnis 1 500 Kerne (auch 1500 oder 1.500 geschrieben). Steht nur 1 500 ohne Rechenweg da: 1 Punkt. Folgefehler: Wer richtig dreimal halbiert, sich aber einmal verrechnet, bekommt den Punkt für den Rechenweg.",
    keywords: ["1500", "1 500", "1.500", "3000", "3 000", "6000", "6 000", "drei", "dreimal", "halbier"], points: 2, lines: 4 },

  /* --- R4 Altersbestimmung mit C-14 (9 Punkte) --- */
  { teil: T4, modul: "ra-c14", ...BILD.c14weg, type: "match",
    prompt: "Die Animation zeigt den Weg von C-14 durch die Natur. Was passiert an den Stellen A und C? Ordne zu.",
    options: ["Die Höhenstrahlung verwandelt Stickstoff-14 in Kohlenstoff-14.", "Die Pflanze nimmt Kohlenstoffdioxid mit C-14 bei der Fotosynthese auf.", "Das Tier nimmt C-14 mit der Nahrung auf.", "Nach dem Tod kommt kein neues C-14 dazu, das vorhandene zerfällt."],
    rows: [{ text: "Stelle A", answer: 0 }, { text: "Stelle C", answer: 1 }] },
  { teil: T4, modul: "ra-c14", ...BILD.c14kurve, type: "choice",
    prompt: "Forscher finden eine Nähnadel aus Knochen. Sie enthält noch 12,5 % des C-14 eines frischen Knochens. Wie alt ist die Nadel ungefähr? Nutze das Diagramm in der Animation.",
    options: ["etwa 17 190 Jahre", "etwa 11 460 Jahre", "etwa 5 730 Jahre", "etwa 22 920 Jahre"], answer: 0, points: 1 },
  { teil: T4, modul: "ra-c14", type: "choice",
    prompt: "Ein Zähler misst an einer Probe 1 200 Impulse in einer Minute. Wie groß ist die Aktivität der Probe?",
    options: ["20 Bq", "1 200 Bq", "72 000 Bq", "2 Bq"], answer: 0, points: 1 },
  { teil: T4, modul: "ra-c14", type: "choice",
    prompt: "Warum bleibt der C-14-Anteil in einem lebenden Baum immer gleich?",
    options: ["Er nimmt ständig neues CO₂ mit C-14 aus der Luft auf – zerfallenes C-14 wird so ersetzt.", "Im lebenden Baum zerfällt C-14 überhaupt nicht, erst im toten Holz.", "Der Baum stellt C-14 in seinen Wurzeln selbst aus Wasser her.", "Die Rinde schützt das C-14 im Holz vor dem Zerfall."], answer: 0, points: 1 },
  { teil: T4, modul: "ra-c14", type: "choice",
    prompt: "Bei Ötzi wurden viele Gegenstände gefunden. Welchen davon kann man NICHT mit der C-14-Methode datieren?",
    options: ["sein Beil aus Kupfer", "seinen Bogen aus Eibenholz", "seine Schuhe aus Leder", "seinen Umhang aus Gras"], answer: 0, points: 1 },
  { teil: T4, modul: "ra-c14", type: "choice",
    prompt: "Ein Forscher will mit der C-14-Methode das Alter eines Mammut-Knochens bestimmen, der etwa 200 000 Jahre alt sein soll. Was sagst du ihm?",
    options: ["Das geht nicht: Die Methode reicht nur bis etwa 50 000 Jahre, danach ist zu wenig C-14 übrig.", "Das geht gut: Je älter ein Fund ist, desto genauer wird die C-14-Methode.", "Das geht nicht: Knochen enthalten keinen Kohlenstoff, nur Kalk.", "Das geht nur bei Knochen von Pflanzenfressern, Mammuts fraßen aber Fleisch."], answer: 0, points: 1 },
  { teil: T4, modul: "ra-c14", type: "text",
    prompt: "Ötzi lebte vor rund 5 300 Jahren. Erkläre, warum der C-14-Anteil in seinem Körper seit seinem Tod immer kleiner wird und wie die Forscher daraus sein Alter bestimmen konnten.",
    expected: "Solange Ötzi lebte, nahm er mit der Nahrung ständig neues C-14 auf – der Anteil war so groß wie in der Luft. Nach seinem Tod kam kein neues C-14 mehr dazu. Das vorhandene C-14 zerfällt mit einer Halbwertszeit von 5 730 Jahren. Die Forscher messen, wie viel C-14 noch da ist (bei Ötzi etwa 53 %), und lesen an der Zerfallskurve ab, wie lange er schon tot ist.",
    kriterien: "1 Punkt: Nach dem Tod nimmt er kein neues C-14 mehr auf (keine Nahrung, kein Ersatz), und das vorhandene C-14 zerfällt (Halbwertszeit 5 730 Jahre). 1 Punkt: Man misst, wie viel C-14 noch da ist (bei Ötzi etwa 53 %), und vergleicht mit dem Anteil bei Lebewesen bzw. liest an der Zerfallskurve ab, wie lange der Tod her ist.",
    keywords: ["tod", "nahrung", "kein neues", "zerfällt", "5730", "5 730", "halbwertszeit", "messen", "53", "kurve"], points: 2, lines: 5 },

  /* --- R5 Was Strahlung im Körper anrichtet (9 Punkte) --- */
  { teil: T5, modul: "ra-folgen", ...BILD.zelle, type: "choice",
    prompt: "Die Animation zeigt das Erbgut einer Zelle, die zweimal bestrahlt wird: links wenig, rechts sehr viel. Was zeigt sie?",
    options: ["Wenige Schäden am Erbgut repariert der Körper selbst – bei sehr viel Strahlung ist er überlastet, und Schäden bleiben.", "Wenig Strahlung schadet dem Erbgut mehr als sehr viel Strahlung, weil die Helfer dann nicht kommen.", "Strahlung trifft nur die Zellwand – das Erbgut im Zellkern bleibt immer unverändert.", "Jeder einzelne Treffer führt sofort zu Krebs, eine Reparatur im Körper gibt es nicht."], answer: 0, points: 1 },
  { teil: T5, modul: "ra-folgen", ...BILD.dosis, type: "choice",
    prompt: "Die Animation zeigt, woher die Strahlung kommt, die ein Mensch in Deutschland im Durchschnitt in einem Jahr abbekommt. Welche Aussage stimmt?",
    options: ["Etwa die Hälfte kommt aus der Natur, fast die Hälfte aus der Medizin – Kraftwerke liefern nur winzige Mengen.", "Fast alles kommt aus Kernkraftwerken – die Natur liefert nur winzige Mengen.", "Fast alles kommt aus der Medizin – aus der Natur kommt keine Strahlung.", "Natur, Medizin und Kraftwerke liefern jeweils genau ein Drittel."], answer: 0, points: 1 },
  { teil: T5, modul: "ra-folgen", type: "match",
    prompt: "Strahlenschäden zeigen sich zu verschiedenen Zeiten und bei verschiedenen Menschen. Um welche Art von Schaden geht es? Ordne zu.",
    options: ["Frühschaden", "Spätschaden", "genetischer Schaden"],
    rows: [{ text: "Zehn Jahre nach einem Strahlenunfall erkrankt eine Frau an Leukämie (Blutkrebs).", answer: 1 },
      { text: "Die Keimzellen eines Mannes wurden durch Strahlung geschädigt. Sein Kind kommt mit einer Missbildung zur Welt.", answer: 2 }] },
  { teil: T5, modul: "ra-folgen", type: "choice",
    prompt: "Ein Mensch bekommt in Deutschland im Jahr etwa 4 mSv Strahlung ab. Was bedeutet die Abkürzung mSv?",
    options: ["Millisievert – ein Tausendstel Sievert, eine Einheit der Strahlendosis", "Megasievert – eine Million Sievert, eine Einheit der Aktivität", "Millisekunden-Volt – die Spannung im Zählrohr des Zählers", "Messstellen-Verfahren – ein anderer Name für den Geiger-Müller-Zähler"], answer: 0, points: 1 },
  { teil: T5, modul: "ra-folgen", type: "choice",
    prompt: "Für Menschen, die beruflich mit Strahlung arbeiten, gilt ein Grenzwert. Wie hoch ist er?",
    options: ["höchstens 20 mSv im Jahr", "höchstens 1 mSv im Jahr", "höchstens 3 Sv im Jahr", "Es gibt keinen Grenzwert, nur eine Empfehlung."], answer: 0, points: 1 },
  { teil: T5, modul: "ra-folgen", type: "text",
    prompt: "Nach einem Unfall mit sehr viel Strahlung bekommt ein Arbeiter die Strahlenkrankheit. Nenne zwei Beschwerden, die er nach Stunden oder Tagen haben kann.",
    expected: "Zum Beispiel Übelkeit, Erbrechen, Haarausfall, Fieber, innere Blutungen (zwei davon).",
    kriterien: "1 Punkt: zwei passende Beschwerden der Strahlenkrankheit (Frühschäden), z. B. Übelkeit, Erbrechen (sich übergeben), Haarausfall, Fieber, innere Blutungen. Auch Schwäche oder Durchfall zählen. Nur eine Beschwerde oder nur „Krebs“ (Spätschaden): 0 Punkte.",
    keywords: ["übelkeit", "erbrechen", "übergeben", "haarausfall", "haare", "fieber", "blutung", "bluten"], points: 1, lines: 2 },
  { teil: T5, modul: "ra-folgen", type: "text",
    prompt: "Radon ist ein radioaktives Gas, das α-Strahlung aussendet. Von außen hält schon die Haut α-Strahlung auf. Erkläre, warum Radon trotzdem gefährlich ist, wenn man es einatmet.",
    expected: "Beim Einatmen gelangt der α-Strahler in die Lunge, also in den Körper. Dort wirkt die α-Strahlung direkt auf die Zellen – es gibt keine schützende Haut dazwischen. α-Strahlung schadet 20-mal so stark wie β- oder γ-Strahlung (Faktor 20). Sie kann Moleküle zerbrechen und das Erbgut verändern, es kann Krebs entstehen, zum Beispiel Lungenkrebs.",
    kriterien: "1 Punkt: Eingeatmet gelangt der Strahler in den Körper (in die Lunge) und strahlt dort direkt auf die Zellen – die schützende Haut fehlt. 1 Punkt: α-Strahlung richtet in den Zellen besonders viel Schaden an (Faktor 20, 20-mal so schädlich wie β- und γ-Strahlung) bzw. kann das Erbgut verändern und Krebs auslösen.",
    keywords: ["lunge", "körper", "innen", "zellen", "direkt", "haut", "20", "erbgut", "krebs", "schädlich"], points: 2, lines: 5 },

  /* --- Transfer (5 Punkte) --- */
  { teil: TR, modul: "ra-nachweis", transfer: true, type: "choice",
    prompt: "Eine Flugbegleiterin bekommt im Jahr mehr Strahlung ab als ein Bäcker, der immer am Boden arbeitet. Warum?",
    options: ["In großer Höhe ist weniger Luft darüber, die die Höhenstrahlung aus dem Weltall abschwächt.", "Die Triebwerke des Flugzeugs senden während des Flugs radioaktive Strahlung aus.", "Im Flugzeug wird ständig das Gepäck mit Röntgengeräten durchleuchtet.", "Über den Wolken ist die Bodenstrahlung besonders stark."], answer: 0, points: 1 },
  { teil: TR, modul: "ra-c14", transfer: true, type: "choice",
    prompt: "Ein Museum hat zwei alte Holzbalken. Balken A enthält noch 50 % C-14, Balken B nur noch 25 %. Was stimmt?",
    options: ["Balken B ist etwa 5 730 Jahre älter als Balken A.", "Balken B ist etwa 5 730 Jahre jünger als Balken A.", "Balken A ist etwa 11 460 Jahre älter als Balken B.", "Beide sind gleich alt, denn C-14 zerfällt in Holz nicht."], answer: 0, points: 1 },
  { teil: TR, modul: "ra-strahlungsarten", transfer: true, type: "choice",
    prompt: "Eine unbekannte Strahlenquelle liegt hinter einer 1 mm dicken Aluminiumplatte. Hinter der Platte misst der Zähler deutlich mehr als die Nullrate. Welche Strahlung kommt durch die Platte?",
    options: ["γ-Strahlung", "α-Strahlung", "β-Strahlung", "keine – Aluminium hält jede Strahlung auf"], answer: 0, points: 1 },
  { teil: TR, modul: "ra-halbwertszeit", transfer: true, type: "match",
    prompt: "Welches Isotop passt zu welcher Aufgabe? Ordne zu.",
    options: ["ein Isotop mit kurzer Halbwertszeit (einige Stunden)", "ein Isotop mit langer Halbwertszeit (einige Tausend Jahre)", "ein Isotop mit sehr langer Halbwertszeit (Milliarden Jahre)"],
    rows: [{ text: "Eine Ärztin will die Schilddrüse untersuchen. Danach soll im Körper schnell nichts mehr strahlen.", answer: 0 },
      { text: "Forscher wollen das Alter eines Holzsargs bestimmen, der etwa 3 000 Jahre alt sein könnte.", answer: 1 }] }
];

// Probe für einen Zug: gleiche Aufgaben, fester Notenschlüssel des Zugs (notenzug).
// Nur diese Probe: ohne Note 6 und ohne Beenden (wegSekunden 0, kopieren 0), ohne automatische Abgabe.
function radioaktivitaetProbe2(zug) {
  return {
    id: "nt9" + zug.toLowerCase() + "-radioaktivitaet2",
    title: `Probe 2 Radioaktivität (9${zug})`,
    unit: `NT 9${zug} · Radioaktivität R1–R5: Nachweis, Strahlungsarten, Halbwertszeit, C-14-Methode, Folgen für den Körper`,
    classLevel: "9" + zug, thema: "radioaktivitaet", minutes: 45, notenzug: zug, wegSekunden: 0, kopieren: 0,
    items: ITEMS.map((it) => ({
      ...JSON.parse(JSON.stringify(it)),
      ...(it.type === "match" ? { points: it.rows.length } : {}),
      // Notfall ohne KI: zwei passende Stichwörter reichen für volle Punkte (die Abgabe wird zur Prüfung markiert)
      ...(it.type === "text" ? { keywordsVoll: 2 } : {}),
      modulTitel: TITEL[it.modul]
    }))
  };
}

module.exports = { ITEMS, radioaktivitaetProbe2 };
