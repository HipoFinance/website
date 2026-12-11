---
title: 'Hipo Rewards'
description: "Wie Staking von GRAM mit Hipo auszahlt: Basis-Rewards im hGRAM-Wechselkurs, nach Club-Level erhöhte HPO und HPO-Gewinnbeteiligung, jeweils mit Zeitangaben."
---

Unser Ziel ist es, Hipo als ein wirklich von der Community getragenes Protokoll aufzubauen, in dem Wert und Entscheidungen zur Community wandern.

Wenn Sie GRAM mit Hipo staken, werden Sie über drei getrennte Ströme in drei verschiedenen Takten bezahlt:

- **Basis-Rewards**\
  Staking-Rewards auf GRAM, die sich im Wechselkurs von hGRAM gegenüber GRAM abbilden — verrechnet **in jeder Validierungsrunde** (~18 h), ohne dass Sie etwas beanspruchen müssen
- **Zusätzliche Rewards**\
  Extra HPO auf den GRAM-Wert Ihres Stakes, geboostet durch Ihr [Hipo-Club](/docs/giveaways-and-prizes/hipo-club/)-Level — fällt **in jeder Validierungsrunde** an und ist claimbar, sobald Sie das Claim-Minimum erreichen (derzeit 100 HPO; der Club zeigt das jeweils gültige Minimum an), gegen eine Gebühr von 1 GRAM
- **Weitere Rewards**\
  HPO halten → bald gehen 50 % der Seat-Gebühren, die Kreditnehmer an Hipo zahlen, per **Buy-and-Burn** von HPO an HPO-Inhaber

Alle drei lassen sich im [Hipo Club](/club/) verfolgen, auf der Website oder in der [Hipo-App](https://t.me/HipoApp) auf Telegram.

## Basis-Rewards: der Wechselkurs

Sie staken GRAM und erhalten hGRAM. Es gibt keine Sperrfrist und nichts zu beanspruchen: Validierungs-Rewards sammeln sich im Protokoll an, sodass jedes hGRAM mit der Zeit mehr GRAM wert wird. Ihr hGRAM-Guthaben ändert sich nie — sein Wert schon.

Das ist der Hauptstrom, und auf ihn bezieht sich der APY auf der [Stats-Seite](/stats/). Da Hipo keinen Anteil an Ihrem Stake nimmt und die [Governance-Gebühr](/docs/fees-and-gas/) derzeit 0 % beträgt, fließt der gesamte Validierungs-Reward in den Wechselkurs.

## Zusätzliche Rewards: HPO aus dem Hipo Club

Zusätzlich zum Wechselkurs zahlt Ihnen der [Hipo Club](/docs/giveaways-and-prizes/hipo-club/) HPO dafür, dass Sie hGRAM halten. Dieser Strom läuft getrennt, er wird in HPO statt in GRAM ausgezahlt, und Sie lassen ihn sich im Club auszahlen.

### Die Formel

In jeder Validierungsrunde verdient jedes Mitglied:

```
HPO reward = GRAM value of your stake × HPOrewardRate × LevelRate
```

- **HPOrewardRate** liegt derzeit bei **0,0015295**. Der Wert wird von der Governance festgelegt und kann sich ändern.
- **LevelRate** ist der Koeffizient, der zu Ihrem Hipo-Club-Level gehört.

Eine Validierungsrunde dauert 65.536 Sekunden — etwa 18,2 Stunden —, es gibt also rund **481 Runden pro Jahr**. Beim aktuellen Satz verdient jedes GRAM in Ihrem Stake auf Level 1 etwa **0,74 HPO pro Jahr**.

Grundlage ist, was Ihr Stake **gerade jetzt in GRAM wert ist** — Ihr hGRAM-Guthaben zum aktuellen Wechselkurs — und nicht der Betrag, den Sie ursprünglich eingezahlt haben. Da die Basis-Rewards diesen Wert in jeder Runde nach oben treiben, wachsen Ihre HPO-Rewards mit: Die beiden Ströme verstärken einander.

### Level-Koeffizienten

Ab Saison 6 (31. Oktober 2026) ist der Koeffizient Ihre Levelnummer:

| Level | 1   | 2   | 3   | 4   | 5   | 6   | 7   | 8   | 9   | 10  |
| ----- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Rate  | 1×  | 2×  | 3×  | 4×  | 5×  | 6×  | 7×  | 8×  | 9×  | 10× |

Jedes Level bringt dasselbe 1× dazu: Level 2 verdient doppelt so viel wie Level 1, Level 5 das Fünffache, Level 10 das Zehnfache. Bis zum Ende von Saison 5 stieg der Satz steiler, von 1,2× auf Level 2 bis 8,2× auf Level 9.

### Was dabei herauskommt

Jährliche HPO-Rewards beim aktuellen Satz:

| Stake (GRAM) | Level 1 (1×) | Level 5 (5×) | Level 10 (10×) |
| ------------ | ------------ | ------------ | -------------- |
| 1.000        | ~736 HPO     | ~3.680 HPO   | ~7.360 HPO     |
| 5.000        | ~3.680 HPO   | ~18.400 HPO  | ~36.800 HPO    |
| 10.000       | ~7.360 HPO   | ~36.800 HPO  | ~73.600 HPO    |
| 50.000       | ~36.800 HPO  | ~184.000 HPO | ~368.000 HPO   |

### Was das wert ist

HPO-Rewards werden in einem Token ausgezahlt, der einen Marktpreis hat, und dieser Preis bewegt sich. Bewertet zum HPO-Marktpreis vom 16. Oktober 2026 erhöht der Boost Ihre effektive Jahresrendite auf Level 1 um rund **0,22 Prozentpunkte** und auf Level 10 um rund **2,2 Prozentpunkte**.

Ein Staker auf Level 10 verdient also ungefähr den GRAM-Staking-APY von der [Stats-Seite](/stats/) **plus etwa 2,2 %** in HPO.

:::note
Wir formulieren das bewusst so. Eine große HPO-Zahl allein sagt Ihnen nicht, was Sie verdienen, und der HPO-Markt ist klein — der Token wird dünn gehandelt, deshalb ist der Wert einer großen HPO-Position nicht derselbe wie der einer kleinen. Uns ist lieber, Sie wissen das, als dass es Sie überrascht.
:::

### Level

Ihr Level vervielfacht alles Vorherige: Auf Level 10 verdient derselbe Stake das Zehnfache dessen, was er auf Level 1 verdient. Zusätzlich erhalten Sie 1 % der HPO-Rewards, die von den Personen erwirtschaftet werden, die Sie einladen.

Es gibt zwei Wege, aufzusteigen:

- **Saisonales Upgrade** — Claimen Sie mindestens einmal während der Season und liegen Sie bei deren Ende über Ihrem Level-Minimum; zum Start der nächsten Season steigen Sie ein Level auf.
- **Sofort-Upgrade** — Zahlen Sie die Upgrade-Gebühr in GRAM und steigen Sie sofort ein Level auf.

Zwei Regeln sind wichtig:

- **Halten Sie Ihr Level-Minimum.** Alles, was Sie claimen, kommt dazu, und Ihre Club-Wallet muss mindestens so viel HPO halten, in der Wallet oder in ihren unterstützten Liquiditätspools. Darunter haben Sie 24 Stunden Schonfrist mit vollem Boost; danach wird Ihr Level ausgesetzt und verdient 1×, und nach weiteren 7 Tagen fallen Sie auf Level 1 zurück. Der Club ist darauf ausgelegt, Menschen zu belohnen, die halten, und das ist der Mechanismus dafür — siehe [Hipo Club](/docs/giveaways-and-prizes/hipo-club/).
- **Es gibt kein Claim-Fenster.** Rewards fallen in jeder Runde an und können geclaimt werden, sobald Sie mindestens das Claim-Minimum haben, gegen eine Gebühr von 1 GRAM. Das Minimum beträgt derzeit **100 HPO**; der Club zeigt das jeweils gültige Minimum an.

## Weitere Rewards: Gewinnbeteiligung

HPO ist der Governance-Token von Hipo. Wer ihn hält, hat eine Stimme in der [DAO](/docs/dao/) und einen Anteil an den Einnahmen des Protokolls: bald 50 % der Seat-Gebühren, die Kreditnehmer an Hipo zahlen, per Buy-and-Burn von HPO — siehe [Gewinnbeteiligung](/docs/profit-sharing/).

:::note
Kreditnehmer zahlen Hipo eine Seat-Gebühr pro verliehenem GRAM. Bald gehen 50 % davon per Buy-and-Burn an HPO-Inhaber: Hipo kauft HPO am Markt und verbrennt es. Die [Governance-Gebühr](/docs/fees-and-gas/) auf die Rewards der Staker bleibt bei **0 %**, und das ist der Grund, warum die Basis-Rewards so hoch sind.
:::

Je mehr Sie sich beteiligen, desto mehr verdienen Sie — und desto größer ist Ihre Rolle bei der Gestaltung der Zukunft von Hipo.

---

_Die HPOrewardRate, die Level-Schwellen, der hGRAM-Wechselkurs und der HPO-Marktpreis ändern sich alle. Die Zahlen auf dieser Seite entsprechen dem Stand der letzten Überprüfung und sind keine Garantie für künftige Rewards. Aktuelle Protokollzahlen finden Sie immer auf der [Stats-Seite](/stats/)._
