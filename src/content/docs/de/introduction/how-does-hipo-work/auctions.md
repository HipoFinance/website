---
title: 'Kreditauktionen'
description: 'Wie Validatoren das gestakte GRAM von Hipo leihen: Validierungsrunden und warum sich zwei von ihnen überlappen, der Zeitplan der Auktion, was ein Gebot bindet, der Seat-Satz, wie Kredite ausgewählt werden und was mit einem gewinnenden oder verlierenden Gebot geschieht.'
---

Hipo verleiht das GRAM seiner Staker an Validatoren, jeweils für eine TON-Validierungsrunde. Wer es leiht und wie viel jeder Validator bekommt, entscheidet eine Auktion im Treasury-Contract. Jeder Validator kann bieten, und niemand bei Hipo wählt die Gewinner aus. Die aktuelle Auktion und die laufenden Kredite finden Sie auf der [Kreditseite](/borrowing/).

Die Zahlen auf dieser Seite sind die Einstellungen des Contracts am 23. Dezember 2026. Einige ändern sich von Runde zu Runde, andere kann der Governor ändern; die Kreditseite zeigt immer die aktuellen.

## Validierungsrunden

Die Validatoren von TON werden vor jeder Runde in einer Wahl bestimmt. Eine Runde dauert etwa 18,2 Stunden. Wenn sie endet, behält das Netzwerk die Einsätze noch etwa 9,1 Stunden, falls ein Validator bestraft wird, und gibt sie dann frei.

Das GRAM eines Kredits verlässt die Treasury etwa 2,5 Stunden vor dem Start seiner Runde und kommt etwa 27,3 Stunden nach dem Start zurück. Es ist also etwa 30 Stunden unterwegs, länger als eine Runde. Der Pool läuft deshalb in zwei abwechselnden Hälften: Während die eine Hälfte in der aktuellen Runde gestakt ist, kommt die andere aus der Runde davor zurück oder geht in die nächste. Jedes GRAM wird jede zweite Runde verliehen.

Die Treasury führt für jede Runde einen eigenen Eintrag, der diese Phasen durchläuft:

1. **Offen**: Die Gebote für die Runde werden gesammelt.
2. **Verteilung**: Die Kredite werden ausgewählt und gesendet.
3. **Gestakt**: Die Einsätze liegen beim Elector des Netzwerks, und die Runde hat noch nicht begonnen.
4. **Validierung**: Die Runde läuft.
5. **Gehalten**: Die Runde ist vorbei, und das Netzwerk hält die Einsätze noch.
6. **Rückholung**: Der Einsatz jedes Kredits wird eingezogen. Sind alle Antworten da, werden die Kredite der Runde gemeinsam abgerechnet.
7. **Burning**: Die Runde ist abgerechnet. Die Treasury verbrennt die Bills der Runde und löscht ihren Eintrag.

Die Nachrichten, die eine Runde von einer Phase in die nächste bringen, kann jeder senden. Die Auktion hängt also nicht von den eigenen Servern von Hipo ab.

## Der Zeitplan der Auktion

Jede Runde hat eine Auktion, die in der Runde davor stattfindet. Die Zeiten werden ab dem Start der Runde gezählt:

| Wann | Was geschieht |
|---|---|
| Etwa 18,2 Stunden vorher | Die vorherige Runde startet, und die Gebote für diese Runde öffnen. |
| Etwa 9,1 Stunden vorher | Die TON-Wahl für diese Runde öffnet. |
| Etwa 6,5 Stunden vorher | Die Gebote schließen, 4 Stunden bevor die Kredite ausgewählt werden. |
| Etwa 2,5 Stunden vorher | Die Treasury wählt die Kredite aus und sendet ihre Einsätze an den Elector. Verlierende Gebote werden erstattet. |
| Etwa 2,3 Stunden vorher | Die TON-Wahl endet. |
| Start | Die Runde startet, und die Gebote für die nächste Runde öffnen. |
| Etwa 18,2 Stunden nachher | Die Runde endet, und das Netzwerk hält die Einsätze. |
| Etwa 27,3 Stunden nachher | Die Einsätze kommen zurück, und die Kredite der Runde werden gemeinsam abgerechnet. |

**Soft Close.** Ein Gebot in den letzten 15 Minuten vor dem Schluss verschiebt den Schluss auf 15 Minuten nach diesem Gebot, aber nie über den Zeitpunkt hinaus, zu dem die Kredite ausgewählt werden. Hat eine Runde noch kein Gebot, nimmt sie ein erstes bis zu diesem Zeitpunkt an.

**Das Entscheidungsfenster.** Jeder kann in einem Fenster von 10 Minuten die Nachricht senden, die die Kredite auswählt. Sendet sie niemand rechtzeitig oder schließt die Wahl des Netzwerks zuerst, erstattet stattdessen die nächste solche Nachricht alle Gebote der Runde.

## Was ein Gebot ist

Ein Validator bietet, indem er eine Nachricht an die Treasury sendet. Sie enthält:

- den **Kredit**: wie viel GRAM der Validator leihen möchte;
- die **Seat-Gebühr**: das gesamte GRAM, das der Validator Hipo für diesen Kredit anbietet;
- die **Sicherheit**: das eigene GRAM des Validators, das der Nachricht beigefügt und zusammen mit dem Kredit gestakt wird;
- die signierte Stake-Nachricht des Validators für die Wahl.

Jedes Gebot zahlt außerdem eine Anfragegebühr von etwa 0,73 GRAM, die nicht erstattet wird. Der Reward-Anteil des Validators, die Kreditnehmer-Gebühr und die Pool-Untergrenze gehören nicht zum Gebot: Die Treasury trägt sie ein, wenn das Gebot eintrifft, und ein Gebot behält die Werte, mit denen es abgegeben wurde.

Jede Adresse kann pro Runde ein Gebot haben. Ein neues Gebot ersetzt das alte, und ein Gebot kann nicht zurückgezogen werden. Für eine Änderung gelten diese Regeln:

- **Die Sicherheit kann nur wachsen.** Was der Änderung beigefügt ist, wird zu ihr addiert, abzüglich der Kosten der Änderung.
- **Eine Änderung kostet etwa 0,02 GRAM** und keine weitere Anfragegebühr. Verschiebt sie den Schluss, zahlt sie für die hinzugefügte Zeit außerdem einen Teil der Anfragegebühr, insgesamt höchstens eine volle Anfragegebühr.
- **Der Seat-Satz kann nie sinken.** Bieten Sie nur, was Sie zu zahlen bereit sind.
- **In den letzten 15 Minuten vor dem Schluss der Gebotsphase** muss jede Änderung den Seat-Satz um mindestens 1 GRAM pro Million verliehener GRAM erhöhen. Jedes späte Gebot verschiebt den Schluss, das kann also dauern, bis die Kredite ausgewählt werden.
- **Der Kredit darf verkleinert werden**, außer in den letzten 15 Minuten vor der Auswahl der Kredite.

Die Treasury lehnt eine Änderung ab, die gegen diese Regeln verstößt. Das beigefügte GRAM kommt abzüglich etwas Gas zurück, und das frühere Gebot bleibt, wie es war. Nach dem Schluss nimmt die Treasury weder Gebote noch Änderungen an.

Die Treasury hält höchstens 100 Gebote pro Runde. Macht ein neues Gebot daraus 101, fällt das am niedrigsten gereihte Gebot sofort heraus, auch wenn es das neue ist: Es bekommt seine Sicherheit zurück, und seine Anfragegebühr bleibt einbehalten.

Die Treasury lehnt ein Gebot ab, wenn:

- es nicht von einer Basechain-Adresse kommt;
- die signierte Stake-Nachricht einen maximalen Einsatzfaktor unter dem des Netzwerks setzt (jetzt 4,5);
- sein Seat-Satz unter dem Mindest-Seat-Satz liegt, jetzt 50 GRAM pro Million verliehener GRAM;
- sein Seat-Satz bei 3.906,25 GRAM pro Million oder darüber liegt (die Seat-Gebühr eines Kredits muss unter 1/256 des Kredits liegen);
- der Kredit unter 700.000 GRAM liegt;
- der Kredit plus die Sicherheit mehr als die Einsatzobergrenze beträgt oder weniger als der Mindesteinsatz des Netzwerks (etwa 300.001 GRAM). Die Obergrenze ist das Kleinste aus dem 4,5-Fachen des Mindestkredits, dem Höchsteinsatz des Netzwerks und einem Höchsteinsatz, den der Governor festlegt: jetzt 3.000.000 GRAM;
- die Sicherheit die Pool-Untergrenze, die Burn-Untergrenze von 1 GRAM, die Seat-Gebühr und die größte Strafe, die das Netzwerk verhängen kann (jetzt 101 GRAM), nicht deckt;
- die Treasury gestoppt ist.

Ein Beispiel: Ein Gebot für einen Kredit von 900.000 GRAM mit einer Seat-Gebühr von 46,8 GRAM braucht mindestens 555,4521 + 1 + 46,8 + 101 = 704,2521 GRAM Sicherheit. Die 555,4521 sind die Pool-Untergrenze: 617,169 GRAM pro Million auf 900.000 GRAM, aufgerundet. Die Untergrenze folgt den Raten, die jüngste Kredite erzielt haben, der Wert ändert sich also von Runde zu Runde.

## Seat-Satz

Der Seat-Satz ist die Seat-Gebühr eines Gebots geteilt durch seinen Kredit, angegeben in GRAM pro Million verliehener GRAM. Eine Seat-Gebühr von 100 GRAM auf einen Kredit von 1.000.000 GRAM ergibt einen Seat-Satz von 100 GRAM pro Million; dieselbe Gebühr auf 2.000.000 GRAM ergibt 50 pro Million.

- **Er reiht die Gebote.** Der höchste Seat-Satz wird zuerst bedient.
- **Er hat ein Minimum.** Der Governor legt den Mindest-Seat-Satz fest, jetzt 50 GRAM pro Million. Ein Gebot darunter wird abgelehnt.
- **Er wird an Hipo gezahlt, nach dem Pool.** Bei der Abrechnung kommt die Seat-Gebühr nach dem Anteil des Pools und dem Burn, mindert also nie, was Staker erhalten.
- **Er zählt nur den Kredit.** Eine Aufstockung, siehe unten, zahlt keine Seat-Gebühr; ein Gewinner mit Aufstockung zahlt seine Seat-Gebühr also auf den Kredit, den er verlangt hat.
- **Sein Minimum ändert sich während der Gebotsphase nicht.** Der Governor kann den Mindest-Seat-Satz nur zwischen dem Schluss und dem Start einer Runde ändern.

Validatoren bieten nur über den Seat-Satz. Das eigene Einkommen des Pools aus einem Kredit bestimmen der Reward-Anteil und die Pool-Untergrenze, die kein Gebot ändern kann. Wenn sich Validatoren überbieten, ändert das den APY der Staker also nicht.

## Wie Kredite ausgewählt werden

**Wie viel die Runde verleihen kann.** Die Treasury geht von ihrem Guthaben aus und hält eine Speicherreserve, die gesamte Sicherheit, die Anfragegebühren und das GRAM für ausstehende Unstakes zurück. Dann begrenzt sie eine Runde auf etwa zwei Drittel des GRAM, das diese Runde und die Runde davor zusammen halten, damit die beiden Hälften des Pools ähnlich groß bleiben.

**Die Reihenfolge.** Die Gebote werden nach Seat-Satz gereiht, der höchste zuerst. Bei Gleichstand kommt der kleinere Kredit zuerst (Kredite werden in Schritten von etwa 1.100 GRAM verglichen), dann die niedrigere Adresse.

**Der Durchgang.** Die Treasury geht die Liste durch:

- Ein Gebot, das in den Rest passt, wird voll verliehen.
- Das erste Gebot, das nicht passt, bekommt den Rest, wenn er mindestens dem Mindestkredit von 700.000 GRAM entspricht. Seine Pool-Untergrenze und seine Seat-Gebühr werden auf den Teil verkleinert, den es bekommt, und danach bleibt nichts übrig.
- ist der Rest kleiner als der Mindestkredit, wird dieses Gebot erstattet, und normalerweise ebenso jedes Gebot danach, denn keines davon kann kleiner als der Mindestkredit sein.

**Die Aufstockung.** Bleibt nach dem Durchgang GRAM übrig, wird es im Verhältnis zu ihren Krediten auf die Gewinner verteilt. Die Aufstockung eines Kredits beträgt höchstens den Kredit selbst, und Kredit, Aufstockung und Sicherheit zusammen bleiben unter der Einsatzobergrenze. Die Aufstockung wird gestakt und verdient Rewards zusammen mit dem Kredit, zahlt aber keine Seat-Gebühr und wird nicht von der Pool-Untergrenze gedeckt.

## Wenn ein Gebot gewinnt

Die Treasury erstellt für den Kreditnehmer einen Kredit-Contract auf der Masterchain und sendet ihm den Kredit, die Aufstockung und die Sicherheit. Dieser Contract kann den Einsatz nur an den Elector des Netzwerks weitergeben, ihn zurückfordern und das Ergebnis an die Treasury zurückgeben. Der Kreditnehmer hält den Kredit nie selbst und kann ihn deshalb nirgendwohin sonst verschieben.

Der Kreditnehmer betreibt den Validator für die Runde. Wenn die Einsätze zurückkommen, rechnet die Treasury die Kredite der Runde gemeinsam ab, ein Kreditnehmer wird also Minuten nach der Rückkehr seines eigenen Einsatzes bezahlt. Kann der Elector einen Kredit der Runde noch nicht zurückzahlen, warten alle Kredite dieser Runde (siehe unten). Der Reward ist das, was zurückkam, minus Kredit, Aufstockung, Sicherheit und eine kleine Rückholgebühr. Er wird in dieser Reihenfolge ausgezahlt:

1. **Der Anteil des Pools**: der Reward minus den Reward-Anteil des Kreditnehmers (jetzt 2,745 %) oder die Pool-Untergrenze, falls diese höher ist. Er ist auf den Reward plus die Sicherheit begrenzt. Die Treasury berechnet die Pool-Untergrenze selbst, der Governor legt sie nicht fest: Sie ist der Anteil des Pools an der höheren der letzten beiden Raten, die abgerechnete Kredite pro verliehenem GRAM erzielt haben. Sie ändert sich, wenn eine Runde abgerechnet wird, um höchstens 25 % nach oben oder 10 % nach unten, und der Governor kann sie zurücksetzen. Ein Gebot behält die Untergrenze, mit der es abgegeben wurde. Ein gewählter Kredit, dessen Reward höchstens eine Strafe unter der besten Rendite der Runde liegt, zahlt mindestens neun Zehntel der Untergrenze statt der ganzen (siehe unten).
2. **Die Kreditnehmer-Gebühr**: jetzt die Hälfte des Reward-Anteils des Kreditnehmers, mindestens 1 GRAM, gesendet an einen Burner, der HPO kauft und verbrennt.
3. **Die Seat-Gebühr**: an Hipo gezahlt, aus dem, was übrig ist.
4. **Der Rest**: Was übrig bleibt, auch der Rest der Sicherheit, geht an den Kreditnehmer zurück.

**Wird der Kreditnehmer bestraft**, behält das Netzwerk die Strafe von dem ein, was es zurückgibt; der Reward ist also vor der Aufteilung kleiner. Die Treasury vergleicht den Reward jedes gewählten Kredits mit dem besten Reward pro gestaktem GRAM unter den gewählten Krediten der Runde. Liegt der Reward eines Kredits um mehr als eine Toleranz von 2 GRAM plus 1 GRAM pro Million Einsatz darunter, belastet die Treasury die Differenz der Sicherheit des Kreditnehmers, bis zu einer Netzwerkstrafe. Der Anteil des Pools und der Burn bleiben dann, was sie ohne die Strafe gewesen wären. Die Pool-Untergrenze entfällt für einen gewählten Kredit, der um höchstens die Toleranz oder eine Strafe darunter liegt, doch ein solcher Kredit zahlt weiterhin mindestens neun Zehntel der Untergrenze.

Ist die Strafe größer als der ganze Reward, kommt der Verlust zuerst aus der Sicherheit, und Pool-Untergrenze, Burn-Untergrenze und Seat-Gebühr werden dann aus dem gezahlt, was davon übrig ist. Jeder Teil des Verlusts, den die Sicherheit nicht deckt, kommt auf den Fehlbetragszähler der Treasury. Der Wechselkurs von hGRAM sinkt dadurch nicht, aber der Verlust ist real: Das Guthaben der Treasury bleibt zu knapp, bis der Governor es auffüllt und den Zähler löscht.

**Wird der Kreditnehmer nicht gewählt**, gibt der Elector den Einsatz zur üblichen Zeit zusammen mit allen anderen zurück. Der Kreditnehmer zahlt die Pool-Untergrenze, die Burn-Untergrenze von 1 GRAM und die Seat-Gebühr trotzdem aus seiner Sicherheit. Einen Kredit zu halten, der nichts einbringt, kostet ihn also etwas.

**Kann der Elector einen Einsatz noch nicht zurückzahlen**, nimmt die Treasury den Kredit zurück und wartet, statt einen Verlust zu verbuchen. Solange die Runde in der Rückholung ist, können Halter oder Governor den Elector erneut fragen und zahlen für diese Nachricht. Die anderen Kredite der Runde warten auf ihre Auszahlung, bis der letzte geantwortet hat. Nur der Governor kann eine Runde aufgeben. Danach wird ein Kredit, den der Elector weiterhin nicht zurückzahlen kann, als Verlust abgerechnet.

## Wenn ein Gebot verliert

Ein Gebot, das keinen Kredit gewinnt, bekommt seine gesamte Sicherheit zurück, gesendet direkt nach der Auswahl der Kredite, normalerweise etwa 2,5 Stunden vor dem Start der Runde. Die Anfragegebühr bleibt einbehalten. Ein Gebot, das die Treasury bei Eingang ablehnt, geht sofort zurück, abzüglich des Gas des Netzwerks, wenn es als Bounceable-Nachricht gesendet wurde.

## Wer die Regeln festlegt

Der Governor kann den Mindest-Seat-Satz nur zwischen dem Schluss und dem Start einer Runde ändern, eine Änderung gilt also ab der nächsten Auktion. Die Adresse, die die Seat-Gebühren erhält, kann jederzeit geändert werden. Den Reward-Anteil und die Kreditnehmer-Gebühr kann der Governor jederzeit ändern; eine Änderung gilt nur für Gebote, die danach abgegeben werden. Allein der Governor legt den Mindestkredit und den Höchsteinsatz gemeinsam fest, nur nicht zwischen dem Schluss und dem Start einer Runde. Die Pool-Untergrenze hat keine Einstellung: Sie folgt den Raten, die Kredite erzielt haben, und der Governor kann diese Raten zurücksetzen. Der Halter kann die Obergrenze ändern, die die beiden Hälften des Pools ähnlich groß hält, und eine festgefahrene Rückholung oder Abrechnung neu starten.

## Mitmachen

Das quelloffene [Borrower-Programm](https://github.com/HipoFinance/borrower) von Hipo bietet in jeder Runde für einen Validator. Es sendet nichts, bis der Validator festlegt, wie viel er höchstens pro Million verliehener GRAM zahlt. Seine README erklärt, wie Gebote gereiht werden und wie man eines bepreist. Zu den Schutzmaßnahmen beim Verleihen siehe [Validators & Marktplatz](/docs/introduction/how-does-hipo-work/validators/).

Neue Releases, Treasury-Upgrades und Regeländerungen stehen im Telegram-Kanal für Kreditnehmer, [@HipoBorrowers](https://t.me/HipoBorrowers). Stellen Sie Ihre Fragen in der Kreditnehmer-Gruppe [@HipoBorrowersChat](https://t.me/HipoBorrowersChat). Jede Nachricht kostet dort 1 Telegram-Stern, um Spam fernzuhalten.
