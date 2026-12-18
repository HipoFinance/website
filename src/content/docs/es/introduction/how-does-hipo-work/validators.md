---
title: 'Validadores'
description: "Cómo presta Hipo los GRAM en staking a los validadores: la subasta de comisión de asiento sin permisos, la selección automática de la mejor oferta, las salvaguardas de los contratos inteligentes y la garantía de los validadores."
---

## Prestar tokens GRAM a los validadores

1. **Modelo de validadores sin permisos**: Hipo presta el GRAM en staking a los validadores mediante un modelo abierto: cualquier validador puede pujar, sin necesidad de aprobación por parte de Hipo.
2. **Modelo de subasta entre validadores**: en cada ronda de validación los validadores pujan para tomar prestado GRAM en staking indicando la comisión de asiento por GRAM prestado que pagarán a Hipo. Los contratos de Hipo ordenan las pujas por comisión de asiento por GRAM prestado y prestan primero a la más alta. Los stakers reciben la parte de recompensa de cada préstamo que fija el protocolo y nunca menos de un mínimo del pool por GRAM prestado, que fija el gobernador (570 GRAM por millón de GRAM prestado desde el 17 de diciembre de 2026). Su APY no sube cuando los validadores pujan más alto: sigue la recompensa de la red, la parte de recompensa y el mínimo del pool. La subasta en vivo y los préstamos activos están en la [página de préstamos](/borrowing/).
3. **Proceso seguro**: todos los procesos, incluidos el préstamo del GRAM en staking y la distribución de las recompensas, se ejecutan de forma segura a través de los contratos inteligentes de Hipo. El protocolo ha pasado [auditorías de seguridad](https://github.com/HipoFinance/audits) que garantizan la integridad y la seguridad de los fondos de los usuarios.
4. **Colateral del validador**: un validador prestatario debe bloquear GRAM propio que cubra el mínimo del pool, la quema de comisión del prestatario, la comisión de asiento y la penalización máxima por slashing de la ronda. Una penalización se toma de ese colateral, no del GRAM en staking.

<figure><img src="/docs/images/introduction-how-does-hipo-work-validators-1.jpg" alt="Diagrama: el protocolo Hipo presta GRAM a un validador, que valida en TON y devuelve el GRAM más las recompensas de staking."></figure>
