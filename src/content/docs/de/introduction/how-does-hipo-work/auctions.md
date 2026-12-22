---
title: 'Kreditauktionen'
description: 'Wie Validatoren das gestakte GRAM von Hipo leihen: Validierungsrunden und warum sich zwei von ihnen überlappen, der Zeitplan der Auktion, was ein Gebot bindet, der Seat-Satz, wie Kredite ausgewählt werden und was mit einem gewinnenden oder verlierenden Gebot geschieht.'
---

Hipo verleiht das GRAM seiner Staker an Validatoren, jeweils für eine TON-Validierungsrunde. Wer es leiht und wie viel jeder Validator bekommt, entscheidet eine Auktion im Treasury-Contract. Jeder Validator kann bieten, und niemand bei Hipo wählt die Gewinner aus. Die aktuelle Auktion und die laufenden Kredite finden Sie auf der [Kreditseite](/borrowing/).

Die Zahlen auf dieser Seite sind die Einstellungen des Contracts am 19. Dezember 2026. Der Governor kann die meisten davon ändern; die Kreditseite zeigt immer die aktuellen. Wo die Recovery-Version vom Dezember 2026 eine Regel ändert, sagt die Seite es.

## Validierungsrunden

Die Validatoren von TON werden vor jeder Runde in einer Wahl bestimmt. Eine Runde dauert etwa 18,2 Stunden. Wenn sie endet, behält das Netzwerk die Einsätze noch etwa 9,1 Stunden, falls ein Validator bestraft wird, und gibt sie dann frei.

Das GRAM eines Kredits verlässt die Treasury etwa 2,5 Stunden vor dem Start seiner Runde und kommt etwa 27,3 Stunden nach dem Start zurück. Es ist also etwa 30 Stunden unterwegs, länger als eine Runde. Der Pool läuft deshalb in zwei abwechselnden Hälften: Während die eine Hälfte in der aktuellen Runde gestakt ist, kommt die andere aus der Runde davor zurück oder geht in die nächste. Jedes GRAM wird jede zweite Runde verliehen.

Die Treasury führt für jede Runde einen eigenen Eintrag, der diese Phasen durchläuft:

1. **Offen**: Die Gebote für die Runde werden gesammelt.
2. **Verteilung**: Die Kredite werden ausgewählt und gesendet.
3. **Gestakt**: Die Einsätze liegen beim Elector des Netzwerks, und die Runde hat noch nicht begonnen.
4. **Validierung**: Die Runde läuft.
5. **Gehalten**: Die Runde ist vorbei, und das Netzwerk hält die Einsätze noch.
6. **Rückholung**: Jeder Kredit wird eingezogen und abgerechnet.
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
| Etwa 27,3 Stunden nachher | Die Einsätze kommen zurück, und jeder Kredit wird abgerechnet. |

**Soft Close.** Ein Gebot in den letzten 15 Minuten vor dem Schluss verschiebt den Schluss auf 15 Minuten nach diesem Gebot, aber nie über den Zeitpunkt hinaus, zu dem die Kredite ausgewählt werden. Hat eine Runde noch kein Gebot, nimmt sie ein erstes bis zu diesem Zeitpunkt an.

**Das Entscheidungsfenster.** Jeder kann in einem Fenster von 10 Minuten die Nachricht senden, die die Kredite auswählt. Sendet sie niemand rechtzeitig oder schließt die Wahl des Netzwerks zuerst, erstattet stattdessen die nächste solche Nachricht alle Gebote der Runde.

## Was ein Gebot ist

Ein Validator bietet, indem er eine Nachricht an die Treasury sendet. Sie enthält:

- den **Kredit**: wie viel GRAM der Validator leihen möchte;
- die **Seat-Gebühr**: das gesamte GRAM, das der Validator Hipo für diesen Kredit anbietet;
- die **Sicherheit**: das eigene GRAM des Validators, das der Nachricht beigefügt und zusammen mit dem Kredit gestakt wird;
- die signierte Stake-Nachricht des Validators für die Wahl.

Jedes Gebot zahlt außerdem eine Anfragegebühr von etwa 0,73 GRAM, die nicht erstattet wird. Der Reward-Anteil des Validators, die Kreditnehmer-Gebühr und die Pool-Untergrenze gehören nicht zum Gebot: Die Treasury trägt sie ein, wenn das Gebot eintrifft, und ein Gebot behält die Werte, mit denen es abgegeben wurde.

Jede Adresse kann pro Runde ein Gebot haben. Ein neues Gebot ersetzt das alte, und die neue Sicherheit wird zur alten addiert. Die Sicherheit kann also nur wachsen, und jede Änderung zahlt die Anfragegebühr erneut. Ein Gebot kann nicht zurückgezogen werden. In den letzten 15 Minuten vor der Auswahl der Kredite darf eine Änderung weder den Kredit noch den Seat-Satz senken. Nach dem Schluss nimmt die Treasury weder Gebote noch Änderungen an.

Die Treasury hält höchstens 100 Gebote pro Runde. Macht ein neues Gebot daraus 101, fällt das am niedrigsten gereihte Gebot sofort heraus, auch wenn es das neue ist: Es bekommt seine Sicherheit zurück, und seine Anfragegebühr bleibt einbehalten.

Die Treasury lehnt ein Gebot ab, wenn:

- es nicht von einer Basechain-Adresse kommt;
- die signierte Stake-Nachricht einen maximalen Einsatzfaktor unter dem des Netzwerks setzt (jetzt 4,5);
- sein Seat-Satz unter dem Mindest-Seat-Satz liegt, jetzt 50 GRAM pro Million verliehener GRAM;
- sein Seat-Satz bei 3.906,25 GRAM pro Million oder darüber liegt (die Seat-Gebühr eines Kredits muss unter 1/256 des Kredits liegen);
- der Kredit unter 700.000 GRAM liegt;
- der Kredit plus die Sicherheit mehr als die Einsatzobergrenze beträgt oder weniger als der Mindesteinsatz des Netzwerks (etwa 300.001 GRAM). Die Obergrenze ist das 4,5-Fache des Mindestkredits (jetzt 3.150.000 GRAM). Ab der Recovery-Version ist sie das Kleinste aus diesem Wert, dem Höchsteinsatz des Netzwerks und einem Höchsteinsatz, den der Governor festlegen kann;
- die Sicherheit die Pool-Untergrenze, die Burn-Untergrenze von 1 GRAM, die Seat-Gebühr und die größte Strafe, die das Netzwerk verhängen kann (jetzt 101 GRAM), nicht deckt;
- die Treasury gestoppt ist.

Ein Beispiel: Ein Gebot für einen Kredit von 900.000 GRAM mit einer Seat-Gebühr von 46,8 GRAM braucht mindestens 513 + 1 + 46,8 + 101 = 661,8 GRAM Sicherheit. Die 513 sind in diesem Beispiel die Pool-Untergrenze: 570 GRAM pro Million auf 900.000 GRAM. Ab der Recovery-Version folgt die Untergrenze den Raten, die abgerechnete Kredite erzielt haben, der Wert ändert sich also von Runde zu Runde.

## Seat-Satz

Der Seat-Satz ist die Seat-Gebühr eines Gebots geteilt durch seinen Kredit, angegeben in GRAM pro Million verliehener GRAM. Eine Seat-Gebühr von 100 GRAM auf einen Kredit von 1.000.000 GRAM ergibt einen Seat-Satz von 100 GRAM pro Million; dieselbe Gebühr auf 2.000.000 GRAM ergibt 50 pro Million.

- **Er reiht die Gebote.** Der höchste Seat-Satz wird zuerst bedient.
- **Er hat ein Minimum.** Der Governor legt den Mindest-Seat-Satz fest, jetzt 50 GRAM pro Million. Ein Gebot darunter wird abgelehnt.
- **Er wird an Hipo gezahlt, nach dem Pool.** Bei der Abrechnung kommt die Seat-Gebühr nach dem Anteil des Pools und dem Burn, mindert also nie, was Staker erhalten.
- **Er zählt nur den Kredit.** Eine Aufstockung, siehe unten, zahlt keine Seat-Gebühr; ein Gewinner mit Aufstockung zahlt seine Seat-Gebühr also auf den Kredit, den er verlangt hat.
- **Sein Minimum ändert sich während der Gebotsphase nicht.** Der Governor kann den Mindest-Seat-Satz nur zwischen dem Schluss und dem Start einer Runde ändern.

Validatoren bieten nur über den Seat-Satz. Das eigene Einkommen des Pools aus einem Kredit bestimmen der Reward-Anteil und die Pool-Untergrenze, die für jeden Kreditnehmer in einer Runde gleich sind. Wenn sich Validatoren überbieten, ändert das den APY der Staker also nicht.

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

Der Kreditnehmer betreibt den Validator für die Runde. Wenn der Einsatz zurückkommt, rechnet die Treasury den Kredit ab. Der Reward ist das, was zurückkam, minus Kredit, Aufstockung, Sicherheit und eine kleine Rückholgebühr. Er wird in dieser Reihenfolge ausgezahlt:

1. **Der Anteil des Pools**: der Reward minus den Reward-Anteil des Kreditnehmers (jetzt 2,745 %) oder die Pool-Untergrenze, falls diese höher ist. Er ist auf den Reward plus die Sicherheit begrenzt. Ab der Recovery-Version berechnet die Treasury die Pool-Untergrenze selbst, der Governor legt sie nicht mehr fest: Sie ist der Anteil des Pools an der höheren der letzten beiden gemessenen Raten und ändert sich, wenn eine Runde abgerechnet wird, um höchstens 25 % nach oben oder 10 % nach unten. Von da an zahlen die meisten gewählten Kredite mindestens neun Zehntel der Untergrenze statt der ganzen (siehe unten).
2. **Die Kreditnehmer-Gebühr**: jetzt die Hälfte des Reward-Anteils des Kreditnehmers, mindestens 1 GRAM, gesendet an einen Burner, der HPO kauft und verbrennt.
3. **Die Seat-Gebühr**: an Hipo gezahlt, aus dem, was übrig ist.
4. **Der Rest**: Was übrig bleibt, auch der Rest der Sicherheit, geht an den Kreditnehmer zurück.

**Wird der Kreditnehmer bestraft**, behält das Netzwerk die Strafe von dem ein, was es zurückgibt; der Reward ist also vor der Aufteilung kleiner. Bis zur Recovery-Version schrumpft der Anteil des Pools mit, und die Pool-Untergrenze gilt weiterhin: Liegt der Anteil des Pools am Reward nach der Strafe unter der Untergrenze, kommt die Differenz aus der Sicherheit. Ist die Strafe größer als der ganze Reward, kommt der Verlust zuerst aus der Sicherheit, und Pool-Untergrenze, Burn-Untergrenze und Seat-Gebühr werden dann aus dem gezahlt, was davon übrig ist. Jeder Teil des Verlusts, den die Sicherheit nicht deckt, kommt auf den Fehlbetragszähler der Treasury. Der Wechselkurs von hGRAM sinkt dadurch nicht, aber der Verlust ist real: Das Guthaben der Treasury bleibt zu knapp, bis der Governor es auffüllt und den Zähler löscht.

**Ab der Recovery-Version wird ein Kreditnehmer, dessen Reward zu knapp ausfällt, mit der Differenz belastet.** Liegt der Reward des Electors für einen Kredit um mehr als eine Toleranz von 2 GRAM plus 1 GRAM pro Million Einsatz unter der besten Rendite pro GRAM der Runde, belastet die Treasury die Differenz der Sicherheit des Kreditnehmers, bis zu einer Netzwerkstrafe. Die Pool-Untergrenze entfällt für einen gewählten Kredit, dessen Reward innerhalb dieser Toleranz der besten Rendite liegt oder um höchstens eine Strafe darunter, doch ein solcher Kredit zahlt weiterhin mindestens neun Zehntel der Untergrenze. Der Anteil des Pools und der Burn bleiben, was sie ohne die Strafe gewesen wären. Vor dieser Version trugen Pool und Burn den größten Teil einer Strafe.

**Wird der Kreditnehmer nicht gewählt**, gibt der Elector den Einsatz zur üblichen Zeit zusammen mit allen anderen zurück. Der Kreditnehmer zahlt die Pool-Untergrenze, die Burn-Untergrenze von 1 GRAM und die Seat-Gebühr trotzdem aus seiner Sicherheit. Einen Kredit zu halten, der nichts einbringt, kostet ihn also etwas.

**Hat der Elector noch nicht geantwortet**, nimmt ab der Recovery-Version die Treasury den Kredit zurück und wartet, statt einen Verlust zu verbuchen. Halter oder Governor können den Elector dann erneut fragen und zahlen für diese Nachricht. Nur der Governor kann eine Runde aufgeben. Danach wird ein Kredit, den der Elector weiterhin nicht zurückzahlen kann, als Verlust abgerechnet.

## Wenn ein Gebot verliert

Ein Gebot, das keinen Kredit gewinnt, bekommt seine gesamte Sicherheit zurück, gesendet direkt nach der Auswahl der Kredite, normalerweise etwa 2,5 Stunden vor dem Start der Runde. Die Anfragegebühr bleibt einbehalten. Ein Gebot, das die Treasury bei Eingang ablehnt, geht sofort zurück, abzüglich des Gas des Netzwerks, wenn es als Bounceable-Nachricht gesendet wurde.

## Wer die Regeln festlegt

Der Governor kann den Mindest-Seat-Satz nur zwischen dem Schluss und dem Start einer Runde ändern, eine Änderung gilt also ab der nächsten Auktion. Die Adresse, die die Seat-Gebühren erhält, kann jederzeit geändert werden. Den Reward-Anteil und die Kreditnehmer-Gebühr kann der Governor jederzeit ändern; eine Änderung gilt nur für Gebote, die danach abgegeben werden. Bis zur Recovery-Version legt der Governor den Satz der Pool-Untergrenze fest, und den Mindestkredit kann er jederzeit senken; Governor oder Halter können ihn erhöhen, nur nicht zwischen dem Schluss und dem Start einer Runde. Ab der Version hat die Pool-Untergrenze keine Einstellung mehr, und allein der Governor legt den Mindestkredit und den Höchsteinsatz gemeinsam fest, nur nicht zwischen dem Schluss und dem Start einer Runde. Der Halter kann auch die Obergrenze ändern, die die beiden Hälften des Pools ähnlich groß hält.

## Mitmachen

Das quelloffene [Borrower-Programm](https://github.com/HipoFinance/borrower) von Hipo bietet in jeder Runde für einen Validator. Es sendet nichts, bis der Validator festlegt, wie viel er höchstens pro Million verliehener GRAM zahlt. Seine README erklärt, wie Gebote gereiht werden und wie man eines bepreist. Zu den Schutzmaßnahmen beim Verleihen siehe [Validators & Marktplatz](/docs/introduction/how-does-hipo-work/validators/).
