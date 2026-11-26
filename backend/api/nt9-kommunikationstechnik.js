"use strict";
// Probe Kommunikationstechnik – Wunsch der Lehrkraft (25.11.2026): Probe zum Themenbereich „Kommunikations- und
// Informationstechnik“ für NT 9 mit den Modulen T1 bis T4, Animationen aus den Modulen, gleiche Aufgaben für 9M und 9R.
//
// Eine Aufgabenliste, zwei Kennungen (wie Probe 2 Kunststoffe): nt9m-kommunikationstechnik für 9M mit M-Schlüssel
// (50 % = Note 4), nt9r-kommunikationstechnik für 9R mit R-Schlüssel (50 % = Note 3) – so schaltet die Lehrkraft jede
// Klasse getrennt frei.
// Inhalt: Regelhefteinträge und Übungen der Module T1 bis T4 (9M/NT_9/App14_Materie/kt-1 … kt-4), je Modul 10 bis 11 Punkte
// und genau eine offene Frage, dazu 5 Punkte Transfer: 24 Aufgaben, 48 Punkte, 5 offene Fragen, 45 Minuten, übliche
// Testregeln (Note 6 bei Verlassen über 1 Minute bzw. 2. Kopierversuch, Note erst nach der Rückgabe).
// 10 animierte Bilder nach den Animationen der Module: assets/probe/kt-*.svg in 9M und 9R (App12_Organische_Rohstoffe),
// gebaut mit .codex-build/nt9-werkzeug/bau-kt-bilder.js (ohne Kommentar und ohne Lösung in der Bilddatei).
// Bei Ankreuzaufgaben steht die richtige Antwort zuerst (answer: 0), gemischt wird beim Laden (proben-mischen.js).
// Rechtschreibung zählt nie. Fakten und Werte wie in den Modulen (Heißleiter 1,25 → 0,25 kΩ, Kaltleiter 1,00 → 2,23 kΩ
// zwischen 20 °C und 60 °C; Transistor schaltet ab 0,6 V zwischen Basis und Emitter; je Stufe etwa 100-mal so viel Strom).

const T1 = "Mikrofon und Lautsprecher";
const T2 = "Sensoren – elektronische Umweltfühler";
const T3 = "Diode und Leuchtdiode";
const T4 = "Transistoren – Schalter und Verstärker";
const TR = "Transfer";
const TITEL = { "kt-mikrofon": T1, "kt-sensoren": T2, "kt-diode": T3, "kt-transistor": T4 };

const bild = (name, alt) => ({ image: "assets/probe/kt-" + name + ".svg", imageAlt: alt });
const BILD = {
  mikro: bild("mikro", "Animation: Eine Sängerin singt, Schallwellen laufen zu einem aufgeschnittenen Mikrofon. Darin sind drei Bauteile mit A, B und C beschriftet: A ist ein dünnes, gebogenes Plättchen vorne, B ist eine Wicklung aus Kupferdraht, die fest mit A verbunden ist, C ist ein rot-grüner Block mit den Buchstaben N und S. A und B schwingen hin und her. Zwei Drähte führen zu einem Messgerät, das eine Kurve zeigt."),
  lautsprecher: bild("lautsprecher", "Animation mit drei Versuchen an einem aufgeschnittenen Lautsprecher: rechts ein rot-grüner Block mit S und N, davor eine Wicklung aus Kupferdraht, die fest mit einer trichterförmigen Membran verbunden ist; links die Spannungsquelle. Versuch 1: Batterie kurz angeschlossen – Wicklung und Membran springen einmal nach vorn, es knackt. Versuch 2: Pole der Batterie vertauscht – sie springen einmal nach hinten, es knackt. Versuch 3: Wechselspannung mit 50 Hz, in Zeitlupe – sie schwingen ständig hin und her, Schallwellen gehen nach rechts."),
  kurven: bild("kurven", "Animation: drei Bildschirme eines Messgeräts mit den Kurven von drei Tönen, beschriftet mit Kurve A, B und C. Alle Bildschirme zeigen gleich viel Zeit. A: Die Kurve schlägt weit nach oben und unten aus, man sieht zwei Schwingungen. B: kleiner Ausschlag, sechs dicht liegende Schwingungen. C: großer Ausschlag, sechs dicht liegende Schwingungen."),
  fuehler: bild("fuehler", "Animation: Zwei gleich aussehende Temperaturfühler A und B sitzen auf einem Brett. Jeder ist mit einem eigenen Messgerät für den Widerstand verbunden. Bei 20 °C zeigt das Messgerät an Fühler A 1,25 kΩ und an Fühler B 1,00 kΩ. Dann bläst ein Fön warme Luft auf beide Fühler, bis sie 60 °C warm sind. Jetzt zeigt das Messgerät an Fühler A 0,25 kΩ und an Fühler B 2,23 kΩ."),
  fenster: bild("fenster", "Animation: ein geschlossenes Fenster. Am rechten Fensterrahmen sitzt ein kleiner Reed-Kontakt, direkt daneben am Fensterflügel ein kleiner rot-grüner Magnet. Ein Kabel führt vom Reed-Kontakt zu einer Alarmanlage. Dann wird der Fensterflügel geöffnet, der Magnet bewegt sich mit dem Flügel vom Reed-Kontakt weg. Die Lampe der Alarmanlage blinkt rot, darunter steht „Alarm!“."),
  led: bild("led", "Animation mit drei Schaltungen A, B und C. Jede hat eine 4,5-V-Batterie. Eine rote LED mit einem langen und einem kurzen Draht wird in jede Schaltung gesteckt. Der linke Draht der LED ist immer mit dem oberen Pol der Batterie verbunden, der rechte mit dem unteren. A: Pluspol oben, oben ein Widerstand, der lange Draht der LED ist rechts. B: Pluspol oben, kein Widerstand, der lange Draht ist links. C: Die Batterie steht auf dem Kopf, der Pluspol ist unten, oben ein Widerstand, der lange Draht ist rechts."),
  diode: bild("diode", "Animation mit drei Schaltplänen 1, 2 und 3. Jeder hat eine Batterie mit Plus und Minus, eine Diode, ein Lämpchen und einen Schalter. Die obere Leitung führt vom oberen Pol der Batterie durch die Diode und über das Lämpchen und den Schalter zurück zum unteren Pol. 1: Pluspol oben, das Dreieck der Diode zeigt nach rechts zum Lämpchen, der Strich ist rechts. 2: Pluspol oben, das Dreieck zeigt nach links zur Batterie, der Strich ist links. 3: wie 2, aber die Batterie wird umgedreht, der Pluspol ist jetzt unten. Zum Schluss werden alle drei Schalter geschlossen."),
  oszi: bild("oszi", "Animation: zwei Bildschirme eines Oszilloskops, dazwischen das Schaltzeichen einer Diode. Links, vor der Diode: Eine Welle mit Bergen über der Mittellinie und Tälern unter der Mittellinie wird gezeichnet. Rechts, hinter der Diode: Es bleiben nur die Berge über der Mittellinie; wo vorher die Täler waren, verläuft eine gerade Linie auf der Mittellinie."),
  wasser: bild("wasser", "Animation: Wassermodell mit Behälter B links, Behälter C oben und Becken E unten. Von B führt ein schmaler Kanal mit einem Hahn und einer kleinen Klappe zum breiten Kanal von C nach E, in dem eine große Klappe sitzt. Eine Stange verbindet die beiden Klappen fest. Der Hahn bei B wird geöffnet: Ein kleiner Wasserstrom (1 Liter pro Minute) öffnet die kleine Klappe, die große dreht sich mit, und viel Wasser fließt von C nach E (100 Liter pro Minute). Dann wird der Hahn geschlossen, beide Klappen gehen zu, kein Wasser fließt mehr."),
  alarm: bild("alarm", "Animation: Schaltplan einer Alarmanlage mit einer Batterie, Pluspol oben. Von der oberen Leitung führt ein Widerstand nach unten zu einem Verbindungspunkt, darunter ein Fotowiderstand (LDR) zur unteren Leitung. Ein Lichtsender leuchtet auf den LDR. Vom Verbindungspunkt führt eine Leitung zu einem Transistor mit den Anschlüssen 1 (oben), 2 (links) und 3 (unten, mit kleinem Pfeil). Anschluss 1 ist über einen Summer mit der oberen Leitung verbunden, Anschluss 3 mit der unteren Leitung. Eine Person tritt in den Lichtstrahl, am LDR wird es dunkel, und der Summer piept. Geht die Person weiter, ist der Summer wieder still.")
};

const ITEMS = [
  /* --- T1 Mikrofon und Lautsprecher (11 Punkte) --- */
  { teil: T1, modul: "kt-mikrofon", ...BILD.mikro, type: "match",
    prompt: "Die Animation zeigt ein aufgeschnittenes Mikrofon. Wie heißen die Bauteile A, B und C? Ordne zu.",
    options: ["Membran", "Spule", "Dauermagnet", "Verstärker"],
    rows: [{ text: "A", answer: 0 }, { text: "B", answer: 1 }, { text: "C", answer: 2 }] },
  { teil: T1, modul: "kt-mikrofon", ...BILD.lautsprecher, type: "text",
    prompt: "Die Animation zeigt drei Versuche mit einem Lautsprecher. Beim dritten Versuch liegt eine Wechselspannung mit 50 Hz an: Die Membran schwingt ständig hin und her, man hört einen Brummton. Erkläre, warum sie schwingt. Gehe dabei auf die Spule, den Dauermagneten und die Membran ein.",
    expected: "Fließt Strom durch die Spule, wird sie zum Elektromagneten mit Nord- und Südpol. Bei Wechselspannung wechselt der Strom ständig seine Richtung, deshalb tauschen die Pole der Spule immer wieder. Der Dauermagnet zieht die Spule darum abwechselnd an und stößt sie ab. Die Membran ist fest mit der Spule verbunden und schwingt mit – 50-mal pro Sekunde. Sie bringt die Luft zum Schwingen, man hört einen Brummton.",
    kriterien: "1 Punkt: Der Strom macht die Spule zum Elektromagneten (sie wird magnetisch, bekommt einen Nord- und einen Südpol). 1 Punkt: Bei Wechselspannung wechselt der Strom ständig seine Richtung – deshalb tauschen die Pole der Spule immer wieder. 1 Punkt: Der Dauermagnet zieht die Spule abwechselnd an und stößt sie ab; die Membran ist fest mit der Spule verbunden und schwingt mit. Nur „die Wechselspannung bringt die Membran zum Schwingen“ ohne Elektromagnet und Dauermagnet: höchstens 1 Punkt.",
    keywords: ["elektromagnet", "spule", "magnet", "pol", "richtung", "wechsel", "anzieh", "abstoß", "membran", "verbunden"], points: 3, lines: 5 },
  { teil: T1, modul: "kt-mikrofon", ...BILD.kurven, type: "match",
    prompt: "Die Animation zeigt auf einem Messgerät die Kurven von drei Tönen. Welcher Ton gehört zu welcher Kurve? Ordne zu.",
    options: ["ein lauter, tiefer Ton", "ein leiser, hoher Ton", "ein lauter, hoher Ton", "ein leiser, tiefer Ton"],
    rows: [{ text: "Kurve A", answer: 0 }, { text: "Kurve B", answer: 1 }, { text: "Kurve C", answer: 2 }] },
  { teil: T1, modul: "kt-mikrofon", type: "choice",
    prompt: "Mira ruft ihren Onkel an. Was passiert in den beiden Telefonen mit ihrer Stimme?",
    options: ["Die Sprechkapsel macht aus der Stimme Stromschwankungen, die Hörkapsel macht daraus wieder Schall.",
      "Die Hörkapsel macht aus der Stimme Stromschwankungen, die Sprechkapsel macht daraus wieder Schall.",
      "Die Sprechkapsel verstärkt nur die Stimme, und der Schall läuft durch das Kabel bis zum Onkel.",
      "Die Sprechkapsel speichert die Stimme, und die Hörkapsel spielt sie am nächsten Tag wieder ab."], answer: 0, points: 1 },
  { teil: T1, modul: "kt-mikrofon", type: "choice",
    prompt: "Beim Sportfest spricht Herr Yilmaz in ein Megafon. In welcher Reihenfolge durchläuft das Signal seiner Stimme die Teile des Megafons?",
    options: ["Mikrofon → Verstärker → Lautsprecher", "Verstärker → Mikrofon → Lautsprecher", "Mikrofon → Lautsprecher → Verstärker", "Lautsprecher → Verstärker → Mikrofon"], answer: 0, points: 1 },

  /* --- T2 Sensoren – elektronische Umweltfühler (11 Punkte) --- */
  { teil: T2, modul: "kt-sensoren", ...BILD.fuehler, type: "match",
    prompt: "Zwei Temperaturfühler A und B werden mit einem Fön von 20 °C auf 60 °C erwärmt. Die Messgeräte zeigen ihren Widerstand. Um welche Fühler handelt es sich? Ordne zu.",
    options: ["Heißleiter (NTC)", "Kaltleiter (PTC)", "Fotowiderstand (LDR)", "Reed-Kontakt"],
    rows: [{ text: "Fühler A", answer: 0 }, { text: "Fühler B", answer: 1 }] },
  { teil: T2, modul: "kt-sensoren", type: "match",
    prompt: "In welchem Gerät arbeitet welcher Sensor? Ordne zu.",
    options: ["Heißleiter (NTC)", "Fotowiderstand (LDR)", "Reed-Kontakt mit Magnet", "Bimetall-Schalter", "Bewegungsmelder"],
    rows: [{ text: "Grillthermometer", answer: 0 }, { text: "Lichtschranke an der Aufzugtür", answer: 1 }, { text: "Fahrradtacho", answer: 2 }, { text: "Bügeleisen, das nicht zu heiß wird", answer: 3 }] },
  { teil: T2, modul: "kt-sensoren", ...BILD.fenster, type: "text",
    prompt: "Die Animation zeigt ein Fenster mit Alarmanlage. Am Fensterrahmen sitzt ein Reed-Kontakt, am Fensterflügel ein Magnet. Erkläre, wie die Alarmanlage bemerkt, dass jemand das Fenster öffnet.",
    expected: "Ist das Fenster zu, ist der Magnet ganz nah am Reed-Kontakt. Die beiden Kontaktzungen im Glasröhrchen werden magnetisch, ziehen sich an und berühren sich: Der Kontakt ist geschlossen, es fließt Strom. Öffnet jemand das Fenster, entfernt sich der Magnet. Die Zungen federn zurück, der Kontakt ist offen und es fließt kein Strom mehr. Das bemerkt die Alarmanlage und schlägt Alarm.",
    kriterien: "1 Punkt: Fenster zu – der Magnet ist nah am Reed-Kontakt, die Kontaktzungen ziehen sich an und berühren sich, der Kontakt ist geschlossen (Strom fließt). 1 Punkt: Fenster auf – der Magnet entfernt sich, die Zungen federn zurück, der Kontakt öffnet sich (kein Strom mehr); das merkt die Alarmanlage und schlägt Alarm. Nur „der Magnet ist weg, dann kommt Alarm“ ohne den Kontakt: höchstens 1 Punkt.",
    keywords: ["magnet", "zunge", "kontakt", "geschlossen", "berühr", "entfernt", "weg", "offen", "öffnet", "feder", "strom", "alarm"], points: 2, lines: 4 },
  { teil: T2, modul: "kt-sensoren", type: "choice",
    prompt: "Ein Rauchmelder schlägt Alarm, bevor man den Rauch riecht. Was passiert in seiner dunklen Messkammer?",
    options: ["Rauchteilchen streuen das Licht einer Leuchtdiode auf einen Lichtsensor.",
      "Der heiße Rauch biegt einen Bimetall-Streifen, der einen Kontakt schließt.",
      "Der Rauch schließt einen Reed-Kontakt, und der Stromkreis für den Alarm ist zu.",
      "Ein Mikrofon hört das Knistern des Feuers und gibt die Meldung weiter."], answer: 0, points: 1 },
  { teil: T2, modul: "kt-sensoren", type: "choice",
    prompt: "Jonas deckt einen Fotowiderstand (LDR) mit der Hand ab. Was zeigt das Messgerät für den Widerstand?",
    options: ["Der Widerstand wird viel größer.", "Der Widerstand wird viel kleiner.", "Der Widerstand bleibt genau gleich.", "Der Widerstand sinkt auf null."], answer: 0, points: 1 },
  { teil: T2, modul: "kt-sensoren", type: "choice",
    prompt: "Für Tom ist das Badewasser zu heiß, für seine Schwester ist es genau richtig. Warum misst man die Temperatur besser mit einem Sensor?",
    options: ["Ein Sensor misst objektiv: Er zeigt für alle denselben Wert.",
      "Ein Sensor misst subjektiv: Er zeigt jedem den Wert, den er fühlt.",
      "Die Haut kann Wärme überhaupt nicht wahrnehmen.",
      "Sinnesorgane nehmen Wärme nur bei Tageslicht wahr, Sensoren immer."], answer: 0, points: 1 },

  /* --- T3 Diode und Leuchtdiode (11 Punkte) --- */
  { teil: T3, modul: "kt-diode", ...BILD.led, type: "match",
    prompt: "Die Animation zeigt drei Schaltungen mit einer LED. Achte auf den langen und den kurzen Draht der LED, auf die Pole der Batterie und auf den Widerstand. Was passiert mit der LED? Ordne zu.",
    options: ["Die LED leuchtet.", "Die LED bleibt dunkel.", "Die LED geht kaputt."],
    rows: [{ text: "Schaltung A", answer: 1 }, { text: "Schaltung B", answer: 2 }, { text: "Schaltung C", answer: 0 }] },
  { teil: T3, modul: "kt-diode", ...BILD.diode, type: "match",
    prompt: "Die Animation zeigt drei Schaltpläne mit einer Diode. Zum Schluss wird jeweils der Schalter geschlossen. Leuchtet dann das Lämpchen? Ordne zu.",
    options: ["Das Lämpchen leuchtet – die Diode steht in Durchlassrichtung.", "Das Lämpchen bleibt aus – die Diode steht in Sperrrichtung."],
    rows: [{ text: "Schaltung 1", answer: 0 }, { text: "Schaltung 2", answer: 1 }, { text: "Schaltung 3", answer: 0 }] },
  { teil: T3, modul: "kt-diode", ...BILD.oszi, type: "text",
    prompt: "Die Animation zeigt, was ein Oszilloskop vor und hinter einer Diode anzeigt. Auch im Ladegerät eines Smartphones stecken Dioden. Erkläre mit der Animation, wozu sie dort gebraucht werden.",
    expected: "Aus der Steckdose kommt Wechselstrom: Er ändert ständig seine Richtung, auf dem Oszilloskop sieht man Berge und Täler. Das Smartphone braucht aber Gleichstrom. Die Diode lässt den Strom nur in einer Richtung durch: Den Teil in Durchlassrichtung lässt sie durch, die andere Richtung sperrt sie. Hinter der Diode bleiben deshalb nur die Berge (die positiven Halbwellen) übrig. Der Strom fließt nur noch in eine Richtung – aus Wechselstrom wird Gleichstrom.",
    kriterien: "1 Punkt: Die Steckdose liefert Wechselstrom (die Richtung wechselt ständig), das Smartphone braucht Gleichstrom. 1 Punkt: Die Diode lässt den Strom nur in einer Richtung durch (Durchlassrichtung), die andere Richtung sperrt sie (Einbahnstraße). 1 Punkt: Deutung der Animation: Hinter der Diode bleiben nur die Berge (positiven Halbwellen), die Täler fehlen – der Strom fließt nur noch in eine Richtung, aus Wechselstrom wird Gleichstrom.",
    keywords: ["wechselstrom", "gleichstrom", "steckdose", "richtung", "durchlass", "sperr", "berg", "halbwelle", "tal", "täler", "einbahn"], points: 3, lines: 5 },
  { teil: T3, modul: "kt-diode", type: "choice",
    prompt: "Vor eine LED baut man immer einen Schutzwiderstand (Vorwiderstand). Wozu dient er?",
    options: ["Er begrenzt die Stromstärke, damit die LED nicht zu heiß wird und kaputtgeht.",
      "Er sorgt dafür, dass die LED auch falsch herum gepolt hell leuchtet.",
      "Er macht aus dem Gleichstrom der Batterie einen Wechselstrom.",
      "Er speichert Energie, damit die LED nach dem Ausschalten nachleuchtet."], answer: 0, points: 1 },
  { teil: T3, modul: "kt-diode", type: "choice",
    prompt: "Eine Universaldiode hat auf einer Seite einen hellen Ring. Wann steht sie in Durchlassrichtung?",
    options: ["wenn die Seite mit dem Ring mit dem Minuspol der Batterie verbunden ist",
      "wenn die Seite mit dem Ring mit dem Pluspol der Batterie verbunden ist",
      "nur wenn man sie an die Wechselspannung aus der Steckdose anschließt",
      "immer – eine Diode lässt den Strom in beide Richtungen gleich gut durch"], answer: 0, points: 1 },

  /* --- T4 Transistoren – Schalter und Verstärker (10 Punkte) --- */
  { teil: T4, modul: "kt-transistor", ...BILD.wasser, type: "match",
    prompt: "Die Animation zeigt das Wassermodell eines Transistors. Was entspricht beim Transistor den Vorgängen im Modell? Ordne zu.",
    options: ["der Steuerstrom über Basis und Emitter", "der Arbeitsstrom über Kollektor und Emitter", "Ein kleiner Strom gibt einen großen Strom frei.", "der Strom über Kollektor und Basis"],
    rows: [{ text: "der kleine Wasserstrom durch den schmalen Kanal", answer: 0 }, { text: "der große Wasserstrom durch den breiten Kanal", answer: 1 }, { text: "Öffnet sich die kleine Klappe, öffnet sich auch die große.", answer: 2 }] },
  { teil: T4, modul: "kt-transistor", ...BILD.alarm, type: "match",
    prompt: "Die Animation zeigt den Schaltplan einer Alarmanlage mit Lichtschranke. Wie heißen die Anschlüsse 1, 2 und 3 des Transistors? Ordne zu.",
    options: ["Kollektor", "Basis", "Emitter", "Kathode"],
    rows: [{ text: "Anschluss 1", answer: 0 }, { text: "Anschluss 2", answer: 1 }, { text: "Anschluss 3", answer: 2 }] },
  { teil: T4, modul: "kt-transistor", ...BILD.alarm, type: "text",
    prompt: "Schau dir die Alarmanlage aus der Animation noch einmal an. Erkläre, warum der Summer piept, sobald jemand durch den Lichtstrahl läuft. Gehe dabei auf den Fotowiderstand (LDR), die Spannung zwischen Basis und Emitter und den Transistor ein.",
    expected: "Läuft jemand durch den Lichtstrahl, wird es am LDR dunkel. Dann wird sein Widerstand groß. Dadurch steigt die Spannung zwischen Basis und Emitter. Sobald sie mehr als 0,6 V beträgt, fließt genug Strom durch die Basis, und der Transistor schaltet den Arbeitsstromkreis über Kollektor und Emitter ein. Jetzt fließt Strom durch den Summer – er piept.",
    kriterien: "1 Punkt: Läuft jemand durch den Lichtstrahl, wird es am LDR dunkel – sein Widerstand wird groß. 1 Punkt: Dadurch steigt die Spannung zwischen Basis und Emitter (an der Basis) über 0,6 V, im Steuerstromkreis fließt Strom über die Basis. Auch richtig ohne die Zahl: Die Spannung an der Basis steigt so weit, dass der Transistor einschaltet. 1 Punkt: Der Transistor schaltet den Arbeitsstromkreis (über Kollektor und Emitter) ein, durch den Summer fließt Strom und er piept.",
    keywords: ["dunkel", "ldr", "fotowiderstand", "widerstand", "groß", "spannung", "basis", "0,6", "transistor", "schaltet", "arbeitsstromkreis", "summer"], points: 3, lines: 5 },
  { teil: T4, modul: "kt-transistor", type: "choice",
    prompt: "Ein Mikrofon liegt im Steuerstromkreis eines Transistors und liefert einen Strom von 0,02 mA. Wie groß ist der Strom im Arbeitsstromkreis bei einer Transistorstufe ungefähr?",
    options: ["etwa 2 mA", "etwa 0,02 mA", "etwa 0,2 mA", "etwa 200 mA"], answer: 0, points: 1 },

  /* --- Transfer (5 Punkte) --- */
  { teil: TR, modul: "kt-transistor", transfer: true, type: "text",
    prompt: "In einem Gewächshaus soll eine Warnlampe angehen, wenn es nachts zu kalt wird. Lea baut dafür die Lichtschranke mit Transistor um: An die Stelle des Fotowiderstands (LDR) setzt sie einen Heißleiter (NTC). Erkläre, warum die Lampe jetzt angeht, wenn es kalt wird.",
    expected: "Ein Heißleiter leitet umso besser, je wärmer er ist. Wird es kalt, wird sein Widerstand groß – so wie beim LDR im Dunkeln. Dadurch steigt die Spannung zwischen Basis und Emitter über 0,6 V. Der Transistor schaltet den Arbeitsstromkreis ein, und die Lampe leuchtet.",
    kriterien: "1 Punkt: Wird es kalt, wird der Widerstand des Heißleiters groß (er leitet schlechter). 1 Punkt: Dadurch steigt die Spannung zwischen Basis und Emitter über 0,6 V, der Transistor schaltet den Arbeitsstromkreis mit der Lampe ein. Auch richtig: „wie beim LDR im Dunkeln – der Transistor schaltet ein“, wenn klar ist, dass der große Widerstand den Transistor einschaltet.",
    keywords: ["kalt", "heißleiter", "widerstand", "groß", "spannung", "basis", "0,6", "transistor", "schaltet", "lampe"], points: 2, lines: 4 },
  { teil: TR, modul: "kt-sensoren", transfer: true, type: "choice",
    prompt: "Viele Autos schalten in einem Tunnel das Licht von selbst ein. Welcher Sensor passt dafür am besten?",
    options: ["ein Lichtsensor wie der Fotowiderstand (LDR)", "ein Heißleiter (NTC) im Motorraum", "ein Reed-Kontakt mit Magnet am Rad", "ein Bimetall-Schalter am Lenkrad"], answer: 0, points: 1 },
  { teil: TR, modul: "kt-mikrofon", transfer: true, type: "choice",
    prompt: "An manchen Gegensprechanlagen gibt es nur einen kleinen Lautsprecher. Drückt man die Sprechtaste, arbeitet derselbe Lautsprecher als Mikrofon. Warum ist das möglich?",
    options: ["Er hat Membran, Spule und Dauermagnet: Schall bewegt die Spule im Magnetfeld, eine Spannung wird induziert.",
      "Er hat einen eingebauten Verstärker, der die Schallwellen ohne Umwandlung durch das Kabel schickt.",
      "Er wandelt den Schall erst in Licht um, und ein Lichtsensor macht daraus ein elektrisches Signal.",
      "Beim Drücken der Taste wird sein Dauermagnet zu einer kleinen Batterie, die Strom für die Stimme liefert."], answer: 0, points: 1 },
  { teil: TR, modul: "kt-diode", transfer: true, type: "choice",
    prompt: "Beim Batteriewechsel legt Ben die Batterien seiner LED-Lichterkette falsch herum ein. Was passiert?",
    options: ["Die LEDs bleiben dunkel, weil sie den Strom nur in einer Richtung durchlassen.",
      "Die LEDs leuchten genauso hell, weil der Strom in beide Richtungen fließt.",
      "Die LEDs leuchten in einer anderen Farbe, weil der Strom andersherum fließt.",
      "Die LEDs leuchten kurz grell auf und gehen dann alle sofort kaputt."], answer: 0, points: 1 }
];

// Probe für einen Zug: gleiche Aufgaben, fester Notenschlüssel des Zugs (notenzug), übliche Testregeln
function kommunikationstechnikProbe(zug) {
  return {
    id: "nt9" + zug.toLowerCase() + "-kommunikationstechnik",
    title: `Probe Kommunikationstechnik (9${zug})`,
    unit: `NT 9${zug} · Kommunikations- und Informationstechnik: Mikrofon und Lautsprecher, Sensoren, Diode und Leuchtdiode, Transistor als Schalter und Verstärker`,
    classLevel: "9" + zug, thema: "kommunikationstechnik", minutes: 45, notenzug: zug,
    items: ITEMS.map((it) => ({
      ...JSON.parse(JSON.stringify(it)),
      ...(it.type === "match" ? { points: it.rows.length } : {}),
      // Notfall ohne KI: zwei passende Stichwörter reichen für volle Punkte (die Abgabe wird zur Prüfung markiert)
      ...(it.type === "text" ? { keywordsVoll: 2 } : {}),
      modulTitel: TITEL[it.modul]
    }))
  };
}

module.exports = { ITEMS, kommunikationstechnikProbe };
