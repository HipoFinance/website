---
title: 'Enchères d’emprunt'
description: 'Comment les validateurs empruntent les GRAM en staking de Hipo : les cycles de validation et pourquoi deux d’entre eux se chevauchent, le calendrier de l’enchère, ce que retient une offre, le taux de seat, comment les prêts sont choisis, et ce qui arrive à une offre gagnante ou perdante.'
---

Hipo prête les GRAM de ses stakers à des validateurs, un cycle de validation TON à la fois. Une enchère dans le contrat de la trésorerie décide qui les emprunte et combien chaque validateur reçoit. N’importe quel validateur peut faire une offre, et personne chez Hipo ne choisit les gagnants. Vous pouvez suivre l’enchère en cours et les prêts actifs sur la [page d’emprunt](/borrowing/).

Les chiffres de cette page sont les réglages du contrat au 23 décembre 2026. Certains changent d’un cycle à l’autre, et le gouverneur peut modifier les autres ; la page d’emprunt affiche toujours les valeurs actuelles.

## Les cycles de validation

Les validateurs de TON sont choisis lors d’une élection avant chaque cycle. Un cycle dure environ 18,2 heures. Quand il se termine, le réseau garde les mises encore environ 9,1 heures, au cas où un validateur serait pénalisé, puis les libère.

Les GRAM d’un prêt quittent la trésorerie environ 2,5 heures avant le début de leur cycle et reviennent environ 27,3 heures après le début, soit environ 30 heures d’absence, plus qu’un cycle. Le pool fonctionne donc en deux moitiés qui alternent : pendant qu’une moitié est en staking dans le cycle en cours, l’autre revient du cycle précédent ou part vers le suivant. Chaque GRAM est prêté un cycle sur deux.

La trésorerie tient un registre distinct pour chaque cycle, qui passe par ces étapes :

1. **Ouvert** : les offres du cycle sont recueillies.
2. **Distribution** : les prêts sont choisis et envoyés.
3. **En staking** : les mises sont chez l’elector du réseau, et le cycle n’a pas commencé.
4. **Validation** : le cycle est en cours.
5. **Retenu** : le cycle est fini, et le réseau détient encore les mises.
6. **Récupération** : la mise de chaque prêt est récupérée. Une fois toutes les réponses arrivées, les prêts du cycle sont réglés ensemble.
7. **Burn** : le cycle est réglé. La trésorerie brûle les Bills du cycle et supprime son registre.

N’importe qui peut envoyer les messages qui font passer un cycle d’une étape à la suivante, donc l’enchère ne dépend pas des serveurs de Hipo.

## Le calendrier de l’enchère

Chaque cycle a une enchère, tenue pendant le cycle précédent. Les durées sont comptées depuis le début du cycle :

| Quand | Ce qui se passe |
|---|---|
| Environ 18,2 heures avant | Le cycle précédent commence, et les offres pour ce cycle s’ouvrent. |
| Environ 9,1 heures avant | L’élection TON pour ce cycle s’ouvre. |
| Environ 6,5 heures avant | Les offres se ferment, 4 heures avant le choix des prêts. |
| Environ 2,5 heures avant | La trésorerie choisit les prêts et envoie leurs mises à l’elector. Les offres perdantes sont remboursées. |
| Environ 2,3 heures avant | L’élection TON se termine. |
| Début | Le cycle commence, et les offres pour le suivant s’ouvrent. |
| Environ 18,2 heures après | Le cycle se termine, et le réseau détient les mises. |
| Environ 27,3 heures après | Les mises reviennent, et les prêts du cycle sont réglés ensemble. |

**Clôture glissante.** Une offre dans les 15 dernières minutes avant la clôture repousse celle-ci à 15 minutes après cette offre, mais jamais au-delà du moment où les prêts sont choisis. Si un cycle n’a pas encore d’offre, il en accepte une première jusqu’à ce moment.

**La fenêtre de décision.** N’importe qui peut envoyer le message qui choisit les prêts, pendant une fenêtre de 10 minutes. Si personne ne l’envoie à temps, ou si l’élection du réseau se ferme avant, le message de ce type suivant rembourse à la place toutes les offres du cycle.

## Ce qu’est une offre

Un validateur fait une offre en envoyant un message à la trésorerie. Il contient :

- le **prêt** : combien de GRAM le validateur veut emprunter ;
- les **frais de seat** : le total de GRAM que le validateur propose de payer à Hipo pour ce prêt ;
- la **garantie** : les GRAM propres du validateur, joints au message et mis en staking avec le prêt ;
- le message de stake signé du validateur pour l’élection.

Chaque offre paie aussi des frais de demande d’environ 0,73 GRAM, qui ne sont pas remboursés. La part de récompense du validateur, les frais de l’emprunteur et le plancher du pool ne font pas partie de l’offre : la trésorerie les renseigne à l’arrivée de l’offre, et une offre garde les valeurs avec lesquelles elle a été placée.

Chaque adresse peut avoir une offre par cycle. Envoyer une nouvelle offre remplace l’ancienne, et une offre ne peut pas être retirée. Une modification suit ces règles :

- **La garantie ne peut que croître.** Ce que la modification joint s’y ajoute, moins le coût de la modification.
- **Une modification coûte environ 0,02 GRAM**, et non de nouveaux frais de demande. Si elle repousse la clôture, elle paie aussi une partie des frais de demande pour le temps qu’elle ajoute, dans la limite d’une fois les frais de demande complets au total.
- **Le taux de seat ne peut jamais baisser.** N’offrez que ce que vous êtes prêt à payer.
- **Dans les 15 dernières minutes avant la clôture des enchères**, chaque modification doit relever le taux de seat d’au moins 1 GRAM par million de GRAM prêtés. Chaque offre tardive repousse la clôture, donc cela peut durer jusqu’au choix des prêts.
- **Le prêt peut être réduit**, sauf dans les 15 dernières minutes avant le choix des prêts.

La trésorerie refuse une modification qui enfreint ces règles. Les GRAM joints reviennent, moins un peu de gas, et l’offre précédente reste telle qu’elle était. Après la clôture, la trésorerie n’accepte plus aucune offre ni aucune modification.

La trésorerie garde au plus 100 offres par cycle. Quand une nouvelle offre porte le total à 101, l’offre la moins bien classée est écartée aussitôt, même si c’est la nouvelle : elle récupère sa garantie, et ses frais de demande sont conservés.

La trésorerie refuse une offre quand :

- elle ne vient pas d’une adresse de basechain ;
- le message de stake signé fixe un facteur de mise maximal inférieur à celui du réseau (4,5 aujourd’hui) ;
- son taux de seat est inférieur au taux de seat minimal, aujourd’hui 50 GRAM par million de GRAM prêtés ;
- son taux de seat est de 3 906,25 GRAM par million ou plus (les frais de seat d’un prêt doivent être inférieurs à 1/256 du prêt) ;
- le prêt est inférieur à 700 000 GRAM ;
- le prêt plus la garantie dépasse le plafond de mise, ou est inférieur à la mise minimale du réseau (environ 300 001 GRAM). Le plafond est le plus petit de 4,5 fois le prêt minimal, de la mise maximale du réseau et d’une mise maximale que le gouverneur fixe : 3 000 000 GRAM aujourd’hui ;
- la garantie ne couvre pas le plancher du pool, le plancher de burn de 1 GRAM, les frais de seat et la plus grosse pénalité que le réseau peut infliger (aujourd’hui 101 GRAM) ;
- la trésorerie est à l’arrêt.

Par exemple, une offre pour un prêt de 900 000 GRAM avec des frais de seat de 46,8 GRAM exige au moins 555,4521 + 1 + 46,8 + 101 = 704,2521 GRAM de garantie. Les 555,4521 sont le plancher du pool : 617,169 GRAM par million sur 900 000 GRAM, arrondi à l’entier supérieur. Le plancher suit les taux qu’ont rapportés les prêts récents, donc ce chiffre change d’un cycle à l’autre.

## Taux de seat

Le taux de seat est les frais de seat d’une offre divisés par son prêt, exprimés en GRAM par million de GRAM prêtés. Des frais de seat de 100 GRAM sur un prêt de 1 000 000 GRAM font un taux de seat de 100 GRAM par million ; les mêmes frais sur 2 000 000 GRAM font 50 par million.

- **Il classe les offres.** Le taux de seat le plus élevé est servi en premier.
- **Il a un minimum.** Le gouverneur fixe le taux de seat minimal, aujourd’hui 50 GRAM par million. Une offre en dessous est refusée.
- **Il est payé à Hipo, après le pool.** Au règlement, les frais de seat passent après la part du pool et le burn, donc ils ne réduisent jamais ce que reçoivent les stakers.
- **Il ne compte que le prêt.** Un complément, décrit plus bas, ne paie pas de frais de seat : un gagnant avec complément paie ses frais de seat sur le prêt qu’il a demandé.
- **Son minimum ne bouge pas pendant les enchères.** Le gouverneur ne peut changer le taux de seat minimal qu’entre la clôture et le début d’un cycle.

Les validateurs n’enchérissent que sur le taux de seat. Le revenu propre du pool sur un prêt est fixé par la part de récompense et le plancher du pool, qu’aucune offre ne peut changer : la surenchère entre validateurs ne change donc pas l’APY des stakers.

## Comment les prêts sont choisis

**Combien le cycle peut prêter.** La trésorerie part de son solde et met de côté une réserve de stockage, toutes les garanties, les frais de demande et les GRAM réservés aux unstakes en attente. Elle plafonne ensuite un cycle à environ deux tiers des GRAM que ce cycle et le précédent détiennent ensemble, pour que les deux moitiés du pool restent de taille proche.

**L’ordre.** Les offres sont classées par taux de seat, du plus élevé au plus bas. À égalité, le plus petit prêt passe d’abord (les prêts sont comparés par paliers d’environ 1 100 GRAM), puis l’adresse la plus basse.

**Le parcours.** La trésorerie descend la liste :

- une offre qui tient dans ce qui reste est prêtée en entier ;
- la première offre qui ne tient pas reçoit ce qui reste, si cela atteint au moins le prêt minimal de 700 000 GRAM. Son plancher du pool et ses frais de seat sont réduits à la part qu’elle reçoit, et il ne reste rien après elle ;
- si ce qui reste est inférieur au prêt minimal, cette offre est remboursée, ainsi que, normalement, toutes celles qui la suivent, puisqu’aucune ne peut être inférieure au prêt minimal.

**Le complément.** S’il reste des GRAM après le parcours, ils sont répartis entre les gagnants au prorata de leurs prêts. Le complément d’un prêt vaut au plus le prêt lui-même, et le prêt, le complément et la garantie ensemble restent sous le plafond de mise. Le complément est mis en staking et gagne des récompenses avec le prêt, mais il ne paie pas de frais de seat et n’est pas couvert par le plancher du pool.

## Si une offre gagne

La trésorerie crée un contrat de prêt pour l’emprunteur sur la masterchain et lui envoie le prêt, le complément et la garantie. Ce contrat ne peut que transmettre la mise à l’elector du réseau, la redemander et renvoyer le résultat à la trésorerie. L’emprunteur ne détient jamais le prêt : il ne peut donc pas le déplacer ailleurs.

L’emprunteur fait tourner le validateur pendant le cycle. Quand les mises reviennent, la trésorerie règle ensemble les prêts du cycle, si bien qu’un emprunteur est payé quelques minutes après le retour de sa propre mise. Si l’elector ne peut pas encore rembourser un prêt du cycle, tous les prêts de ce cycle attendent (voir plus bas). La récompense est ce qui est revenu moins le prêt, le complément, la garantie et de petits frais de récupération. Elle est versée dans cet ordre :

1. **La part du pool** : la récompense moins la part de récompense de l’emprunteur (2,745 % aujourd’hui), ou le plancher du pool s’il est plus élevé. Elle est plafonnée à la récompense plus la garantie. Le plancher du pool est calculé par la trésorerie et non fixé par le gouverneur : c’est la part du pool sur le plus élevé des deux derniers taux qu’ont rapportés les prêts réglés, par GRAM prêté. Il change au règlement d’un cycle, d’au plus 25 % à la hausse ou 10 % à la baisse, et le gouverneur peut le réinitialiser. Une offre garde le plancher avec lequel elle a été faite. Un prêt élu dont la récompense est à moins d’une pénalité du meilleur rendement du cycle paie au moins neuf dixièmes du plancher plutôt que sa totalité (voir plus bas).
2. **Les frais de l’emprunteur** : aujourd’hui la moitié de la part de récompense de l’emprunteur, et au moins 1 GRAM, envoyée à un burner qui achète du HPO et le brûle.
3. **Les frais de seat** : payés à Hipo, sur ce qui reste.
4. **Le reste** : ce qui reste, y compris ce qui subsiste de la garantie, retourne à l’emprunteur.

**Si l’emprunteur est pénalisé**, le réseau retient la pénalité sur ce qu’il rend : la récompense est donc plus petite avant le partage. La trésorerie compare la récompense de chaque prêt élu au meilleur rendement par GRAM misé parmi les prêts élus du cycle. Si la récompense d’un prêt reste en dessous de plus qu’une tolérance de 2 GRAM plus 1 GRAM par million misé, la trésorerie impute l’écart à la garantie de l’emprunteur, jusqu’à une pénalité du réseau. La part du pool et le burn restent alors ce qu’ils auraient été sans la pénalité. Le plancher du pool est annulé pour un prêt élu qui est en dessous d’au plus la tolérance ou une pénalité, mais un tel prêt paie au moins neuf dixièmes du plancher.

Si la pénalité dépasse toute la récompense, la perte est prélevée d’abord sur la garantie, puis le plancher du pool, le plancher de burn et les frais de seat sont payés sur ce qu’il en reste. La part de la perte que la garantie ne peut pas couvrir est ajoutée au compteur de déficit de la trésorerie. Le taux de conversion de l’hGRAM ne baisse pas pour autant, mais la perte est réelle : le solde de la trésorerie reste insuffisant tant que le gouverneur ne l’a pas renfloué et remis le compteur à zéro.

**Si l’emprunteur n’est pas élu**, l’elector rend la mise avec celle de tous les autres, à l’heure habituelle. L’emprunteur paie quand même, sur sa garantie, le plancher du pool, le plancher de burn de 1 GRAM et les frais de seat : détenir un prêt qui ne rapporte rien lui coûte donc de l’argent.

**Si l’elector ne peut pas encore rembourser une mise**, la trésorerie remet le prêt en attente et patiente, au lieu d’enregistrer une perte. Tant que le cycle est en récupération, le halter ou le gouverneur peut interroger de nouveau l’elector, et paie ce message. Les autres prêts du cycle attendent leur versement jusqu’à ce que le dernier ait répondu. Seul le gouverneur peut abandonner un cycle. Ensuite, un prêt que l’elector ne peut toujours pas rembourser est réglé comme une perte.

## Si une offre perd

Une offre qui ne gagne aucun prêt récupère toute sa garantie, envoyée juste après le choix des prêts, normalement environ 2,5 heures avant le début du cycle. Les frais de demande sont conservés. Une offre que la trésorerie refuse à son arrivée est renvoyée aussitôt, moins le gas du réseau, si elle a été envoyée comme message rebondissable.

## Qui fixe les règles

Le gouverneur ne peut modifier le taux de seat minimal qu’entre la clôture et le début d’un cycle ; un changement s’applique donc dès la prochaine enchère. L’adresse qui reçoit les frais de seat peut être changée à tout moment. Le gouverneur peut modifier la part de récompense et les frais de l’emprunteur à tout moment, et un changement ne s’applique qu’aux offres faites après lui. Le gouverneur seul fixe ensemble le prêt minimal et la mise maximale, sauf entre la clôture et le début d’un cycle. Le plancher du pool n’a pas de réglage : il suit les taux qu’ont rapportés les prêts, et le gouverneur peut réinitialiser ces taux. Le halter peut modifier le plafond qui garde les deux moitiés du pool de taille proche, et peut relancer une récupération ou un règlement bloqué.

## Participer

Le [programme borrower](https://github.com/HipoFinance/borrower) open source de Hipo fait une offre pour un validateur à chaque cycle. Il n’envoie rien tant que le validateur n’a pas fixé le maximum qu’il accepte de payer par million de GRAM prêtés. Son README explique comment les offres sont classées et comment en fixer le prix. Pour les garde-fous du prêt, voir [Validateurs et place de marché](/docs/introduction/how-does-hipo-work/validators/).

Les nouvelles versions, les mises à niveau de la trésorerie et les changements de règles sont publiés sur le canal Telegram des emprunteurs, [@HipoBorrowers](https://t.me/HipoBorrowers). Pose tes questions dans le groupe des emprunteurs, [@HipoBorrowersChat](https://t.me/HipoBorrowersChat), où chaque message coûte 1 étoile Telegram pour éviter le spam.
