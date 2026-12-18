---
title: 'Validateurs'
description: "Comment Hipo prête les GRAM stakés aux validateurs : l’enchère de frais de seat sans permission, la sélection automatique de la meilleure offre, les garanties du smart contract et la garantie des validateurs."
---

## Prêter des tokens GRAM aux validateurs

1. **Un modèle de validateurs sans permission** : Hipo prête les GRAM en staking à des validateurs selon un modèle ouvert — n’importe quel validateur peut faire une offre, sans accord de Hipo.
2. **Un modèle d’enchère entre validateurs** : à chaque cycle de validation, les validateurs enchérissent pour emprunter des GRAM en staking en indiquant les frais de seat par GRAM prêté qu’ils paieront à Hipo. Les contrats de Hipo classent les offres par frais de seat par GRAM prêté et prêtent d’abord à la plus élevée. Les stakers reçoivent la part de récompense de chaque prêt fixée par le protocole, et jamais moins qu’un plancher du pool par GRAM prêté, que le gouverneur définit (570 GRAM par million de GRAM prêtés depuis le 17 décembre 2026). Leur APY n’augmente pas quand les validateurs surenchérissent : il suit la récompense du réseau, la part de récompense et le plancher du pool. L’enchère en direct et les emprunts en cours sont sur la [page d’emprunt](/borrowing/).
3. **Un processus sécurisé** : tous les processus, y compris l’emprunt des GRAM en staking et la distribution des récompenses, sont exécutés en toute sécurité par les smart contracts de Hipo. Le protocole a fait l’objet d’[audits de sécurité](https://github.com/HipoFinance/audits) pour garantir l’intégrité et la sûreté des fonds des utilisateurs.
4. **La garantie du validateur** : un validateur emprunteur doit immobiliser ses propres GRAM à hauteur du plancher du pool, du burn des frais de l’emprunteur, des frais de seat et de la pénalité de slashing maximale du cycle. Une pénalité est prélevée sur cette garantie, pas sur les GRAM en staking.

<figure><img src="/docs/images/introduction-how-does-hipo-work-validators-1.jpg" alt="Schéma : le protocole Hipo prête des GRAM à un validateur, qui valide sur TON et rend les GRAM plus les récompenses de staking."></figure>
