---
title: 'Validatoren'
description: "Wie Hipo gestaktes GRAM an Validatoren verleiht: die erlaubnisfreie Seat-Gebühren-Auktion, die automatische Auswahl des besten Gebots, Schutzmaßnahmen im Smart Contract und die Sicherheit der Validatoren."
---

## GRAM-Token an Validatoren verleihen

1. **Erlaubnisfreies Validator-Modell**: Hipo verleiht gestaktes GRAM über ein offenes Modell an Validatoren — jeder Validator kann bieten, ohne Zustimmung von Hipo.
2. **Auktionsmodell für Validatoren**: In jeder Validierungsrunde bieten Validatoren darauf, gestaktes GRAM zu leihen, indem sie die Seat-Gebühr pro verliehenem GRAM nennen, die sie an Hipo zahlen werden. Die Contracts von Hipo ordnen die Gebote nach Seat-Gebühr pro verliehenem GRAM und verleihen zuerst an das höchste. Staker erhalten den vom Protokoll festgelegten Reward-Anteil jedes Kredits und nie weniger als eine Pool-Untergrenze pro verliehenem GRAM, die der Governor festlegt (seit dem 17. Dezember 2026 570 GRAM pro Million verliehener GRAM). Ihr APY steigt nicht, wenn sich Validatoren überbieten: Er folgt dem Netzwerk-Reward, dem Reward-Anteil und der Pool-Untergrenze. Die laufende Auktion und die aktiven Kredite finden Sie auf der [Kreditseite](/borrowing/).
3. **Sicherer Ablauf**: Alle Abläufe — vom Leihen des gestakten GRAM bis zur Verteilung der Rewards — werden sicher über die Smart Contracts von Hipo ausgeführt. Das Protokoll hat [Sicherheitsaudits](https://github.com/HipoFinance/audits) durchlaufen, um die Integrität und Sicherheit der Nutzergelder zu gewährleisten.
4. **Sicherheiten des Validators**: Ein kreditnehmender Validator muss eigenes GRAM sperren, das die Pool-Untergrenze, den Burn der Kreditnehmer-Gebühr, die Seat-Gebühr und die maximale Slashing-Strafe der Runde abdeckt. Eine Strafe wird aus diesen Sicherheiten genommen, nicht aus dem gestakten GRAM.

<figure><img src="/docs/images/introduction-how-does-hipo-work-validators-1.jpg" alt="Diagramm: Das Hipo-Protokoll verleiht GRAM an einen Validator, der auf TON validiert und das GRAM samt Staking-Rewards zurückgibt."></figure>
