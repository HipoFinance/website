---
title: 'Subastas de préstamos'
description: 'Cómo los validadores toman prestado el GRAM en staking de Hipo: las rondas de validación y por qué dos de ellas se solapan, el calendario de la subasta, qué retiene una puja, la tasa de asiento, cómo se eligen los préstamos y qué pasa con una puja que gana o pierde.'
---

Hipo presta el GRAM de sus stakers a los validadores, una ronda de validación de TON cada vez. Quién lo toma prestado y cuánto recibe cada validador lo decide una subasta en el contrato de la tesorería. Cualquier validador puede pujar y nadie en Hipo elige a los ganadores. Puedes seguir la subasta actual y los préstamos en curso en la [página de préstamos](/borrowing/).

Las cifras de esta página son los ajustes del contrato el 23 de diciembre de 2026. Algunas cambian de una ronda a otra, y el gobernador puede cambiar otras; la página de préstamos siempre muestra las actuales.

## Rondas de validación

Los validadores de TON se eligen en una elección antes de cada ronda. Una ronda dura unas 18,2 horas. Cuando termina, la red conserva los stakes unas 9,1 horas más, por si se multa a un validador, y luego los libera.

El GRAM de un préstamo sale de la tesorería unas 2,5 horas antes de que empiece su ronda y vuelve unas 27,3 horas después del inicio, así que está fuera unas 30 horas. Es más que una ronda. Por eso el pool funciona en dos mitades alternas: mientras una mitad está en staking en la ronda actual, la otra vuelve de la ronda anterior o sale hacia la siguiente. Cada GRAM se presta una de cada dos rondas.

La tesorería lleva un registro aparte de cada ronda, que pasa por estas etapas:

1. **Abierta**: se reúnen las pujas de la ronda.
2. **Distribuyendo**: se eligen y se envían los préstamos.
3. **En staking**: los stakes están en el elector de la red y la ronda aún no ha empezado.
4. **Validando**: la ronda está en marcha.
5. **Retenida**: la ronda terminó y la red aún retiene los stakes.
6. **Recuperando**: se recoge el stake de cada préstamo. Cuando han llegado todas las respuestas, los préstamos de la ronda se liquidan juntos.
7. **Quemando**: la ronda está liquidada. La tesorería quema los Bills de la ronda y borra su registro.

Los mensajes que llevan una ronda de una etapa a la siguiente los puede enviar cualquiera, así que la subasta no depende de los servidores de Hipo.

## El calendario de la subasta

Cada ronda tiene una subasta, que se celebra durante la ronda anterior. Los tiempos se cuentan desde el inicio de la ronda:

| Cuándo | Qué ocurre |
|---|---|
| Unas 18,2 horas antes | Empieza la ronda anterior y se abren las pujas para esta ronda. |
| Unas 9,1 horas antes | Se abre la elección de TON para esta ronda. |
| Unas 6,5 horas antes | Se cierran las pujas, 4 horas antes de que se elijan los préstamos. |
| Unas 2,5 horas antes | La tesorería elige los préstamos y envía sus stakes al elector. Se reembolsan las pujas perdedoras. |
| Unas 2,3 horas antes | Termina la elección de TON. |
| Inicio | Empieza la ronda y se abren las pujas para la siguiente. |
| Unas 18,2 horas después | Termina la ronda y la red retiene los stakes. |
| Unas 27,3 horas después | Vuelven los stakes y los préstamos de la ronda se liquidan juntos. |

**Cierre flexible.** Una puja en los últimos 15 minutos antes del cierre lo mueve a 15 minutos después de esa puja, pero nunca más allá del momento en que se eligen los préstamos. Si una ronda aún no tiene pujas, admite una primera hasta ese momento.

**La ventana de decisión.** Cualquiera puede enviar el mensaje que elige los préstamos, durante una ventana de 10 minutos. Si nadie lo envía a tiempo, o si la elección de la red se cierra antes, el siguiente mensaje de ese tipo reembolsa en su lugar todas las pujas de la ronda.

## Qué es una puja

Un validador puja enviando un mensaje a la tesorería. Contiene:

- el **préstamo**: cuánto GRAM quiere tomar prestado el validador;
- la **comisión de asiento**: el total de GRAM que el validador ofrece pagar a Hipo por ese préstamo;
- el **colateral**: el GRAM propio del validador, adjunto al mensaje y puesto en staking junto con el préstamo;
- el mensaje de stake firmado del validador para la elección.

Cada puja paga además una comisión de solicitud de unos 0,73 GRAM, que no se reembolsa. La parte de recompensa del validador, la comisión del prestatario y el mínimo del pool no forman parte de la puja: la tesorería los rellena cuando llega, y una puja conserva los valores con que se hizo.

Cada dirección puede tener una puja por ronda. Enviar una puja nueva sustituye a la anterior, y una puja no se puede retirar. Un cambio sigue estas reglas:

- **El colateral solo puede crecer.** Lo que se adjunta al cambio se suma al colateral, menos el coste del cambio.
- **Un cambio cuesta unos 0,02 GRAM**, no otra comisión de solicitud. Si mueve el cierre, paga además una parte de la comisión de solicitud por el tiempo que añade, hasta una comisión de solicitud completa en total.
- **La tasa de asiento nunca puede bajar.** Puja solo lo que estés dispuesto a pagar.
- **En los últimos 15 minutos antes de que cierren las pujas**, cada cambio debe subir la tasa de asiento al menos 1 GRAM por millón de GRAM prestados. Cada puja tardía mueve el cierre, así que esto puede durar hasta que se elijan los préstamos.
- **El préstamo se puede reducir**, salvo en los últimos 15 minutos antes de que se elijan los préstamos.

La tesorería rechaza un cambio que incumpla estas reglas. El GRAM adjunto vuelve menos un poco de gas, y la puja anterior queda como estaba. Después del cierre, la tesorería no acepta ninguna puja ni ningún cambio.

La tesorería guarda como máximo 100 pujas por ronda. Cuando una puja nueva hace la número 101, la de menor rango se descarta de inmediato, incluso si es la nueva: recupera su colateral y pierde su comisión de solicitud.

La tesorería rechaza una puja cuando:

- no procede de una dirección de basechain;
- el mensaje de stake firmado fija un factor máximo de stake inferior al de la red (ahora 4,5);
- su tasa de asiento está por debajo de la tasa de asiento mínima, ahora 50 GRAM por millón de GRAM prestados;
- su tasa de asiento es de 3.906,25 GRAM por millón o más (la comisión de asiento de un préstamo debe ser inferior a 1/256 del préstamo);
- el préstamo es inferior a 700.000 GRAM;
- el préstamo más el colateral supera el techo de stake o es inferior al stake mínimo de la red (unos 300.001 GRAM). El techo es el menor de 4,5 veces el préstamo mínimo, el stake máximo de la red y un stake máximo que fija el gobernador: ahora 3.000.000 GRAM;
- el colateral no cubre el mínimo del pool, el mínimo de quema de 1 GRAM, la comisión de asiento y la mayor penalización que puede aplicar la red (ahora 101 GRAM);
- la tesorería está detenida.

Por ejemplo, una puja por un préstamo de 900.000 GRAM con una comisión de asiento de 46,8 GRAM necesita al menos 555,4521 + 1 + 46,8 + 101 = 704,2521 GRAM de colateral. Los 555,4521 son el mínimo del pool: 617,169 GRAM por millón sobre 900.000 GRAM, redondeado hacia arriba. El mínimo sigue las tasas que ganaron los préstamos recientes, así que la cifra cambia de una ronda a otra.

## Tasa de asiento

La tasa de asiento es la comisión de asiento de una puja dividida entre su préstamo, expresada en GRAM por millón de GRAM prestados. Una comisión de asiento de 100 GRAM sobre un préstamo de 1.000.000 GRAM es una tasa de asiento de 100 GRAM por millón; la misma comisión sobre 2.000.000 GRAM es de 50 por millón.

- **Ordena las pujas.** Se atiende primero la tasa de asiento más alta.
- **Tiene un mínimo.** El gobernador fija la tasa de asiento mínima, ahora 50 GRAM por millón. Una puja por debajo se rechaza.
- **Se paga a Hipo, después del pool.** En la liquidación, la comisión de asiento viene después de la parte del pool y de la quema, así que nunca reduce lo que reciben los stakers.
- **Cuenta solo el préstamo.** Un complemento, descrito más abajo, no paga comisión de asiento, así que un ganador con complemento paga su comisión de asiento sobre el préstamo que pidió.
- **Su mínimo no cambia durante las pujas.** El gobernador solo puede cambiar la tasa de asiento mínima entre el cierre y el inicio de una ronda.

Los validadores pujan solo por la tasa de asiento. Los ingresos propios del pool por un préstamo los fijan la parte de recompensa y el mínimo del pool, que ninguna puja puede cambiar, así que la competencia entre validadores no cambia el APY de los stakers.

## Cómo se eligen los préstamos

**Cuánto puede prestar la ronda.** La tesorería parte de su saldo y aparta una reserva de almacenamiento, todo el colateral, las comisiones de solicitud y el GRAM reservado para unstakes pendientes. Después limita una ronda a unos dos tercios del GRAM que mantienen juntas esta ronda y la anterior, para que las dos mitades del pool tengan un tamaño parecido.

**El orden.** Las pujas se ordenan por tasa de asiento, de mayor a menor. En caso de empate va primero el préstamo más pequeño (los préstamos se comparan en pasos de unos 1.100 GRAM) y después la dirección más baja.

**El recorrido.** La tesorería recorre la lista:

- una puja que cabe en lo que queda se presta completa;
- la primera puja que no cabe recibe lo que queda, si es al menos el préstamo mínimo de 700.000 GRAM. Su mínimo del pool y su comisión de asiento se reducen a la parte que recibe, y después no queda nada;
- si lo que queda es inferior al préstamo mínimo, esa puja se reembolsa, y normalmente también todas las que van por debajo, ya que ninguna puede ser menor que el préstamo mínimo.

**El complemento.** Si queda GRAM después del recorrido, se reparte entre los ganadores en proporción a sus préstamos. El complemento de un préstamo es como máximo el propio préstamo, y el préstamo, el complemento y el colateral juntos se mantienen dentro del límite de stake. El complemento se pone en staking y gana recompensas junto con el préstamo, pero no paga comisión de asiento y no lo cubre el mínimo del pool.

## Si una puja gana

La tesorería crea un contrato de préstamo para el prestatario en la masterchain y le envía el préstamo, el complemento y el colateral. Ese contrato solo puede pasar el stake al elector de la red, pedirlo de vuelta y devolver el resultado a la tesorería. El prestatario nunca tiene el préstamo en su poder, así que no puede moverlo a ningún otro sitio.

El prestatario opera el validador durante la ronda. Cuando vuelven los stakes, la tesorería liquida juntos los préstamos de la ronda, así que un prestatario cobra unos minutos después de que vuelva su propio stake. Si el elector aún no puede devolver un préstamo de la ronda, todos los préstamos de esa ronda esperan (véase más abajo). La recompensa es lo que volvió menos el préstamo, el complemento, el colateral y una pequeña comisión de recuperación. Se paga en este orden:

1. **La parte del pool**: la recompensa menos la parte de recompensa del prestatario (ahora 2,745 %), o el mínimo del pool si es mayor. Está limitada a la recompensa más el colateral. El mínimo del pool lo calcula la tesorería, no lo fija el gobernador: es la parte del pool de la mayor de las dos últimas tasas por GRAM prestado que ganaron los préstamos liquidados. Cambia cuando se liquida una ronda, como máximo un 25 % al alza o un 10 % a la baja, y el gobernador puede reiniciarlo. Una puja conserva el mínimo con el que se hizo. Un préstamo elegido cuya recompensa está a menos de una multa del mejor rendimiento de la ronda paga al menos nueve décimas del mínimo en lugar de todo (véase más abajo).
2. **La comisión del prestatario**: ahora la mitad de la parte de recompensa del prestatario, y al menos 1 GRAM, enviada a un burner que compra HPO y lo quema.
3. **La comisión de asiento**: se paga a Hipo, de lo que queda.
4. **El resto**: lo que quede, incluido lo que sobre del colateral, vuelve al prestatario.

**Si multan al prestatario**, la red se queda con la multa de lo que devuelve, de modo que la recompensa es menor antes de repartirla. La tesorería compara la recompensa de cada préstamo elegido con la mejor recompensa por GRAM en stake entre los préstamos elegidos de la ronda. Si la recompensa de un préstamo queda por debajo de esa en más de una tolerancia de 2 GRAM más 1 GRAM por millón en stake, la tesorería carga la diferencia al colateral del prestatario, hasta una multa de la red. La parte del pool y la quema siguen siendo entonces lo que habrían sido sin la multa. El mínimo del pool se anula para un préstamo elegido que se queda corto en no más que la tolerancia o una multa, pero un préstamo así sigue pagando al menos nueve décimas del mínimo.

Si la multa es mayor que toda la recompensa, la pérdida sale primero del colateral, y el mínimo del pool, el mínimo de quema y la comisión de asiento se pagan entonces con lo que quede de él. La parte de la pérdida que el colateral no pueda cubrir se suma al contador de déficit de la tesorería. La tasa de cambio de hGRAM no baja por ello, pero la pérdida es real: el saldo de la tesorería sigue corto hasta que el gobernador lo repone y borra el contador.

**Si el prestatario no resulta elegido**, el elector devuelve el stake junto con el de todos los demás, en el momento habitual. El prestatario paga igualmente de su colateral el mínimo del pool, el mínimo de quema de 1 GRAM y la comisión de asiento, así que mantener un préstamo que no gana nada le cuesta dinero.

**Si el elector aún no puede devolver un stake**, la tesorería devuelve el préstamo a su estado y espera, en lugar de registrar una pérdida. Mientras la ronda se está recuperando, el halter o el gobernador pueden preguntar de nuevo al elector, y pagan ese mensaje. Los demás préstamos de la ronda esperan su pago hasta que responda el último. Solo el gobernador puede dar una ronda por perdida. Después, un préstamo que el elector aún no puede devolver se liquida como pérdida.

## Si una puja pierde

Una puja que no gana ningún préstamo recupera todo su colateral, que se envía justo después de elegir los préstamos, normalmente unas 2,5 horas antes de que empiece la ronda. La comisión de solicitud no se devuelve. Una puja que la tesorería rechaza al llegar rebota de inmediato, menos el gas de la red, si se envió como mensaje rebotable.

## Quién fija las reglas

El gobernador puede cambiar la tasa de asiento mínima solo entre el cierre y el inicio de una ronda, así que un cambio se aplica desde la siguiente subasta. La dirección que recibe las comisiones de asiento se puede cambiar en cualquier momento. El gobernador puede cambiar la parte de recompensa y la comisión del prestatario en cualquier momento, y un cambio solo se aplica a las pujas hechas después. Solo el gobernador fija juntos el préstamo mínimo y el stake máximo, salvo entre el cierre y el inicio de una ronda. El mínimo del pool no tiene ajuste: sigue las tasas que ganaron los préstamos, y el gobernador puede reiniciar esas tasas. El halter puede cambiar el tope que mantiene parecido el tamaño de las dos mitades del pool, y puede reiniciar una recuperación o una liquidación atascada.

## Cómo participar

El [programa borrower](https://github.com/HipoFinance/borrower) de código abierto de Hipo puja por un validador en cada ronda. No envía nada hasta que el validador fija lo máximo que acepta pagar por millón de GRAM prestados. Su README explica cómo se ordenan las pujas y cómo fijar el precio de una. Para las salvaguardas del préstamo, consulta [Validadores y Marketplace](/docs/introduction/how-does-hipo-work/validators/).

Las versiones nuevas, las actualizaciones de la tesorería y los cambios de reglas se publican en el canal de Telegram para prestatarios, [@HipoBorrowers](https://t.me/HipoBorrowers). Haz tus preguntas en el grupo de prestatarios, [@HipoBorrowersChat](https://t.me/HipoBorrowersChat), donde cada mensaje cuesta 1 estrella de Telegram para evitar el spam.
