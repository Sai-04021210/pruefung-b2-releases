// Common B2 words for Teil 1 that are not in the learner's letters. Everything here was written for this app.
// word: [categories as in KATS, meaning, example, practice sentences as in saetze.js]
"use strict";
window.MEHR = {
  /* against it, or instead of it */
  dennoch: [["K-1"], "trotzdem", "Es regnet, dennoch gehe ich spazieren.", "Der Preis ist hoch. {Dennoch} *bestellen* wir das Gerät.|obwohl,trotz,sodass", "Ich habe wenig Berufserfahrung, {dennoch} *bewerbe* ich mich bei Ihnen.|obwohl,trotz,weil"],
  allerdings: [["K-1", "A"], "aber, es gibt ein kleines Problem", "Das Zimmer ist schön, allerdings ist es klein.", "Die Stelle gefällt mir. {Allerdings} *ist* der Weg sehr weit.|obwohl,sondern,trotz", "Wir können liefern, {allerdings} erst ab Mai.|obwohl,sondern,trotz"],
  stattdessen: [["K-1"], "nicht das eine, dafür das andere", "Ich trinke keinen Kaffee. Stattdessen trinke ich Tee.", "Ich nehme nicht den Bus. {Stattdessen} *fahre* ich mit dem Rad.|statt,sondern,obwohl", "Der Kurs fällt aus. {Stattdessen} *gibt* es ein Online-Seminar.|statt,sondern,weil"],
  dagegen: [["D"], "gegen diese Sache; oder: anders als das", "Er findet die Idee gut, ich bin dagegen.", "Im Sommer haben wir viel zu tun. Im Winter ist es {dagegen} ruhig.|sondern,obwohl,trotz", "Wir wehren uns {dagegen}, dass der Preis steigt.|dafür,darüber,daran"],
  sonst: [["K-1", "A"], "wenn nicht, dann gibt es ein Problem", "Zieh eine Jacke an, sonst wirst du krank.", "Ich muss jetzt gehen, {sonst} *verpasse* ich den Zug.|weil,wenn,denn", "Bitte schreiben Sie es auf, {sonst} *vergesse* ich es.|damit,weil,wenn"],
  andernfalls: [["K-1"], "sonst, im anderen Fall", "Kommen Sie pünktlich, andernfalls beginnen wir ohne Sie.", "Bitte bezahlen Sie bis Freitag. {Andernfalls} *müssen* wir Gebühren berechnen.|falls,sofern,obwohl", "Bitte sagen Sie rechtzeitig ab, {andernfalls} *entstehen* Ihnen Kosten.|falls,sofern,damit"],
  /* order and result */
  zunächst: [["A"], "zuerst", "Zunächst lese ich den Text, dann schreibe ich.", "{Zunächst} möchte ich mich vorstellen, dann zeige ich Ihnen meine Arbeit.|nachdem,zuletzt,seitdem", "Wir prüfen {zunächst} Ihre Daten, danach bekommen Sie Bescheid.|zuletzt,nachdem,seitdem"],
  schließlich: [["A"], "am Ende", "Ich habe lange gewartet, schließlich kam der Bus.", "Zuerst kam eine Mahnung, {schließlich} kam ein Brief vom Anwalt.|nachdem,bevor,solange", "Wir haben lange gesucht und {schließlich} die Lösung gefunden.|zunächst,sobald,solange"],
  daraufhin: [["K-1"], "danach und deshalb", "Das Kind weinte, daraufhin kam die Mutter.", "Ich habe mich beschwert. {Daraufhin} *hat* mich der Chef angerufen.|worauf,nachdem,sodass", "Das Gerät war defekt, {daraufhin} *haben* wir es zurückgeschickt.|nachdem,sodass,weil"],
  somit: [["K-1"], "deshalb, das ist das Ergebnis", "Alle sind da, somit fangen wir an.", "Alle Unterlagen sind da. {Somit} *können* wir beginnen.|sodass,weil,obwohl", "Der Kunde hat bezahlt, {somit} *ist* die Sache erledigt.|sodass,weil,obwohl"],
  demnach: [["K-1"], "Das kann man daraus sehen.", "Das Licht ist aus, demnach ist niemand zu Hause.", "Sie haben am 1. März bestellt. {Demnach} *endet* die Frist am 15. März.|nachdem,sodass,obwohl", "Im Vertrag stehen 30 Stunden pro Woche. {Demnach} *arbeite* ich sechs Stunden am Tag.|nachdem,sodass,trotz"],
  /* verb at the end */
  sofern: [["K-NS"], "wenn, nur in diesem Fall", "Ich komme mit, sofern ich Zeit habe.", "{Sofern} Sie einverstanden *sind*, beginnen wir am Montag.|ob,sonst,trotzdem", "Ich kann am Samstag arbeiten, {sofern} es nötig *ist*.|ob,sonst,deshalb"],
  zumal: [["K-NS"], "weil, und das ist ein besonders guter Grund", "Ich bleibe zu Hause, zumal es heute regnet.", "Die Stelle passt gut zu mir, {zumal} ich schon im Hotel gearbeitet *habe*.|denn,deshalb,trotz", "Ich nehme den Auftrag gern an, {zumal} ich gerade Zeit *habe*.|denn,daher,obwohl"],
  ehe: [["K-NS"], "bevor", "Ehe ich schlafe, lese ich ein Buch.", "Bitte prüfen Sie die Ware, {ehe} Sie den Empfang *bestätigen*.|vorher,vor,danach", "{Ehe} ich mich *entscheide*, möchte ich den Vertrag lesen.|vorher,vor,danach"],
  /* genitive */
  bezüglich: [["P"], "zu diesem Thema. Danach Genitiv.", "Bezüglich des Urlaubs habe ich eine Bitte.", "Ich schreibe Ihnen {bezüglich} Ihrer Anzeige vom Montag.|weil,dass,für", "{Bezüglich} des Liefertermins melden wir uns morgen.|weil,für,um"],
  hinsichtlich: [["P"], "zu diesem Thema. Danach Genitiv.", "Hinsichtlich der Kosten gibt es noch Fragen.", "{Hinsichtlich} der Arbeitszeiten habe ich noch eine Frage.|weil,obwohl,damit", "Wir sind uns {hinsichtlich} des Preises noch nicht einig.|um,dass,für"],
  innerhalb: [["P"], "in dieser Zeit oder in diesem Bereich. Danach Genitiv.", "Das Paket kommt innerhalb einer Woche.", "Bitte antworten Sie {innerhalb} einer Woche.|seit,zwischen,obwohl", "Der Betrag ist {innerhalb} von 14 Tagen zu bezahlen.|während,zwischen,seit"],
  außerhalb: [["P"], "nicht in dieser Zeit oder in diesem Bereich. Danach Genitiv.", "Wir wohnen außerhalb der Stadt.", "{Außerhalb} der Öffnungszeiten können Sie uns eine Nachricht schicken.|außer,außerdem,ohne", "Die Firma liegt {außerhalb} des Zentrums.|außer,ohne,zwischen"],
  statt: [["P"], "nicht das eine, das andere. Danach Genitiv.", "Statt eines Autos kaufe ich ein Fahrrad.", "{Statt} eines Rabatts bekommen Sie ein Geschenk.|sondern,stattdessen,obwohl", "Wir haben zehn {statt} zwölf Stühle bekommen.|sondern,stattdessen,ohne"],
  infolge: [["P"], "wegen, als Ergebnis davon. Danach Genitiv.", "Infolge des Regens ist die Straße nass.", "{Infolge} des Sturms ist die Straße gesperrt.|weil,sodass,folglich", "{Infolge} eines Fehlers wurde die Rechnung doppelt verschickt.|weil,sodass,obwohl"],
  /* more prepositions */
  aus: [["P"], "von innen nach außen; oder: der Grund, das Material. Danach Dativ.", "Der Tisch ist aus Holz.", "Ich kann {aus} gesundheitlichen Gründen nicht nachts arbeiten.|von,für,bei", "Unser Team besteht {aus} acht Personen.|von,in,mit"],
  durch: [["P"], "So ist es passiert; oder: auf der einen Seite hinein, auf der anderen hinaus. Danach Akkusativ.", "Durch viel Übung wird man besser.", "Ich habe {durch} einen Freund von der Stelle erfahren.|aus,seit,bei", "Der Schaden ist {durch} den Transport entstanden.|aus,seit,zu"],
  gegen: [["P"], "nicht dafür; oder: etwas tauschen. Danach Akkusativ.", "Viele sind gegen den neuen Plan.", "Wir tauschen das defekte Gerät {gegen} ein neues.|zu,aus,bei", "Ich möchte {gegen} diese Entscheidung Widerspruch einlegen.|für,über,um"],
  unter: [["P"], "tiefer als; oder: mit dieser Nummer; oder: einer von mehreren", "Die Katze liegt unter dem Tisch.", "Sie erreichen mich {unter} der Nummer im Briefkopf.|an,in,zu", "{Unter} den Bewerbern war auch eine Köchin.|seit,aus,für"],
  laut: [["P"], "So steht es dort, so sagt es jemand.", "Laut Wetterbericht scheint morgen die Sonne.", "{Laut} Vertrag beginnt die Arbeit um 7 Uhr.|weil,obwohl,dass", "{Laut} Ihrer Anzeige suchen Sie einen Koch.|weil,dass,als"],
  gemäß: [["P"], "so, wie es dort steht. Danach Dativ.", "Gemäß den Regeln darf man hier nicht rauchen.", "Wir liefern {gemäß} unseren Geschäftsbedingungen.|weil,damit,um", "{Gemäß} Ihrem Wunsch schicken wir Ihnen ein Muster.|weil,damit,obwohl"],
  gegenüber: [["P"], "auf der anderen Seite; oder: zu einer Person oder Sache. Danach Dativ.", "Die Bank ist gegenüber der Post.", "Ich bin neuen Aufgaben {gegenüber} offen.|für,über,an", "Unser Büro liegt {gegenüber} dem Bahnhof.|gegen,zwischen,um"],
  dank: [["P"], "Das ist ein guter Grund: Es hat geholfen.", "Dank des Kurses spreche ich besser.", "{Dank} Ihrer Hilfe sind wir pünktlich fertig geworden.|weil,damit,denn", "{Dank} guter Planung haben wir Kosten gespart.|weil,damit,obwohl"],
  /* words in two parts */
  entweder: [["K-0"], "entweder … oder: nur eins von beiden", "Ich nehme entweder Tee oder Kaffee.", "Sie können {entweder} heute oder morgen kommen.|weder,sowohl,zwar", "Wir liefern {entweder} am Montag oder am Dienstag.|weder,sowohl,zwar"],
  oder: [["K-0"], "das eine, vielleicht das andere", "Möchtest du Reis oder Nudeln?", "Möchten Sie Teilzeit {oder} Vollzeit arbeiten?|sondern,als,sowohl", "Rufen Sie uns an {oder} schreiben Sie uns eine E-Mail.|sondern,weil,dass"],
  weder: [["K-0"], "weder … noch: das eine nicht und das andere auch nicht", "Er isst weder Fleisch noch Fisch.", "Ich habe {weder} einen Führerschein noch ein Auto.|entweder,sowohl,zwar", "Die Ware ist {weder} vollständig noch pünktlich angekommen.|entweder,sowohl,zwar"],
  zwar: [["K-0"], "zwar … aber: Das stimmt, aber es gibt noch etwas anderes.", "Der Weg ist zwar lang, aber schön.", "Das Hotel ist {zwar} klein, aber sehr gemütlich.|weder,entweder,sowohl", "Ich habe {zwar} wenig Erfahrung, aber ich lerne schnell.|weder,sowohl,obwohl"],
  je: [["K-NS"], "je … desto: Das eine wird mehr, das andere auch.", "Je länger ich übe, desto sicherer werde ich.", "{Je} mehr Sie *bestellen*, desto günstiger wird es.|wenn,ob,als", "{Je} früher Sie *buchen*, desto besser ist der Preis.|ob,als,sobald"],
  /* wo-words */
  womit: [["D"], "mit welcher Sache", "Womit schreibst du? Mit einem Stift.", "Können Sie mir sagen, {womit} ich anfangen *soll*?|damit,worum,worauf", "Ich weiß nicht, {womit} der Kunde unzufrieden *ist*.|damit,worauf,worum"],
  wofür: [["D"], "für welche Sache", "Wofür interessierst du dich?", "Bitte schreiben Sie uns, {wofür} Sie das Gerät *brauchen*.|dafür,worum,woran", "Mich interessiert, {wofür} ich verantwortlich *bin*.|dafür,woran,worüber"],
  woran: [["D"], "an welche oder an welcher Sache", "Woran denkst du gerade?", "Wissen Sie, {woran} es *liegt*?|daran,worum,wofür", "Ich möchte wissen, {woran} ich teilnehmen *muss*.|daran,worauf,worum"],
  worum: [["D"], "um welche Sache", "Worum geht es in dem Film?", "Bitte sagen Sie mir, {worum} es *geht*.|darum,woran,worauf", "Ich weiß nicht, {worum} ich mich kümmern *soll*.|darum,worauf,woran"],
  daraus: [["D"], "aus dieser Sache", "Hier sind Äpfel. Daraus mache ich Saft.", "Ich habe einen Fehler gemacht, aber ich habe viel {daraus} gelernt.|darauf,darum,daran", "Hier ist der Vertrag. {Daraus} geht hervor, wie viel Urlaub Sie haben.|darauf,dafür,daran"],
  /* when? */
  inzwischen: [["A"], "in der Zeit bis jetzt", "Der Regen hat inzwischen aufgehört.", "Im Mai war ich Anfänger, {inzwischen} arbeite ich allein.|vorher,zwischen,damals", "Das Problem ist {inzwischen} gelöst.|sobald,zwischen,vorher"],
  bislang: [["A"], "bisher, bis jetzt", "Bislang war das Wetter gut.", "{Bislang} haben wir keine Antwort bekommen.|demnächst,sobald,umgehend", "Ich war {bislang} immer zufrieden.|demnächst,künftig,sofort"],
  demnächst: [["A"], "bald, in den nächsten Tagen oder Wochen", "Demnächst öffnet hier ein neues Café.", "Wir ziehen {demnächst} in ein größeres Büro.|kürzlich,bisher,neulich", "{Demnächst} beginnt ein neuer Kurs.|kürzlich,damals,neulich"],
  künftig: [["A"], "ab jetzt, in der Zukunft", "Künftig stehe ich früher auf.", "Bitte schicken Sie Rechnungen {künftig} per E-Mail.|bisher,kürzlich,neulich", "{Künftig} sind wir auch samstags für Sie da.|damals,kürzlich,neulich"],
  voraussichtlich: [["A"], "wahrscheinlich, so ist es geplant", "Der Zug kommt voraussichtlich um acht Uhr an.", "Die Lieferung kommt {voraussichtlich} am Freitag an.|neulich,damals,kürzlich", "Ich bin {voraussichtlich} bis Juni in diesem Projekt.|neulich,damals,sobald"],
  /* polite and exact */
  gern: [["A"], "mit Freude", "Ich helfe dir gern.", "Ich würde {gern} bei Ihnen arbeiten.|sehr,bisher,herzlich", "Für Fragen stehe ich Ihnen {gern} zur Verfügung.|leider,sehr,viel"],
  selbstverständlich: [["A"], "natürlich, das ist ganz klar", "Selbstverständlich helfe ich dir.", "{Selbstverständlich} bekommen Sie Ihr Geld zurück.|trotz,sodass,obwohl", "Wir übernehmen {selbstverständlich} die Kosten.|sodass,obwohl,ohne"],
  gegebenenfalls: [["A"], "vielleicht, wenn es nötig ist", "Nimm gegebenenfalls einen Schirm mit.", "Bitte bringen Sie {gegebenenfalls} Ihre Zeugnisse mit.|falls,sofern,sodass", "Wir müssen den Termin {gegebenenfalls} verschieben.|falls,sofern,ob"],
  insbesondere: [["A"], "besonders, vor allem", "Ich mag Obst, insbesondere Äpfel.", "Ich koche gern, {insbesondere} italienische Gerichte.|sondern,sodass,obwohl", "Das gilt {insbesondere} für neue Mitarbeiter.|sehr,sodass,viel"],
  /* questions and pronouns */
  warum: [["W"], "Frage nach dem Grund", "Warum lernst du Deutsch?", "Können Sie mir erklären, {warum} die Rechnung so hoch *ist*?|darum,weil,denn", "Ich verstehe nicht, {warum} das Paket zurückgekommen *ist*.|darum,denn,deshalb"],
  was: [["W"], "Frage nach einer Sache", "Was machst du heute Abend?", "Bitte sagen Sie mir, {was} ich mitbringen *soll*.|dass,das,wem", "Ich weiß nicht, {was} Sie *meinen*.|dass,das,wem"],
  sich: [["Pr"], "die gleiche Person noch einmal: Er freut sich.", "Sie freut sich auf den Urlaub.", "Der Kunde hat {sich} gestern beschwert.|ihn,uns,ihm", "Bitte wenden Sie {sich} an unseren Kundendienst.|Ihnen,Sie,uns"],
  mir: [["Pr"], "ich im Dativ", "Das Buch gefällt mir.", "Können Sie {mir} bitte helfen?|mich,ich,sich", "Bitte schicken Sie {mir} das Formular.|mich,ich,mein"],
  den: [["Pr"], "ein der-Wort im Akkusativ, über das man gerade spricht", "Der Film, den ich gesehen habe, war gut.", "Der Vertrag, {den} Sie geschickt *haben*, ist unvollständig.|der,dem,das", "Der Kollege, {den} ich angerufen *habe*, war nett.|der,dem,das"],
  dem: [["Pr"], "ein der- oder das-Wort im Dativ, über das man gerade spricht", "Der Mann, dem ich geholfen habe, heißt Ali.", "Der Kunde, {dem} wir geschrieben *haben*, antwortet nicht.|den,der,denen", "Das Problem, von {dem} ich *spreche*, ist neu.|den,das,der"],
};
for (const [wort, [, , , ...saetze]] of Object.entries(window.MEHR)) window.SAETZE[wort] = saetze;
window.GRUPPEN.push(...[
  ["Gegenteil 2", "dennoch allerdings stattdessen dagegen sonst andernfalls"], ["Reihenfolge und Ergebnis", "zunächst schließlich daraufhin somit demnach"], ["Präpositionen 4", "aus durch gegen unter"], ["Zwei Teile", "entweder oder weder zwar je"], ["sofern, zumal, ehe", "sofern zumal ehe"],
  ["Mit Genitiv", "bezüglich hinsichtlich innerhalb außerhalb statt infolge"], ["wo-Wörter 2", "womit wofür woran worum daraus"], ["Wann? 2", "inzwischen bislang demnächst künftig voraussichtlich"], ["Präpositionen 5", "laut gemäß gegenüber dank"], ["Höflich und genau", "gern selbstverständlich gegebenenfalls insbesondere"], ["Fragen und Pronomen", "warum was sich mir den dem"],
].map(([name, w]) => [name, w.split(" ")]));
