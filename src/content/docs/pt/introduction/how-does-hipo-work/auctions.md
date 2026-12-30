---
title: 'Leilões de empréstimo'
description: "Como os validadores tomam emprestado o GRAM em staking da Hipo: as rodadas de validação e por que duas delas se sobrepõem, o cronograma do leilão, o que um lance contém, a taxa de assento, como os empréstimos são escolhidos e o que acontece com um lance que vence ou perde."
---

A Hipo empresta o GRAM dos seus stakers aos validadores, uma rodada de validação da TON por vez. Quem toma emprestado, e quanto cada validador recebe, é decidido por um leilão no contrato da tesouraria. Qualquer validador pode dar um lance, e ninguém na Hipo escolhe os vencedores. Você pode acompanhar o leilão atual e os empréstimos em andamento na [página de empréstimos](/borrowing/).

Os números desta página são as configurações do contrato em 23 de dezembro de 2026. Algumas mudam de rodada para rodada, e o governador pode alterar outras; a página de empréstimos sempre mostra as atuais.

## Rodadas de validação

Os validadores da TON são escolhidos em uma eleição antes de cada rodada. Uma rodada dura cerca de 18,2 horas. Quando ela termina, a rede mantém os stakes por mais cerca de 9,1 horas, caso um validador seja multado, e só então os libera.

O GRAM de um empréstimo sai da tesouraria cerca de 2,5 horas antes do início da rodada e volta cerca de 27,3 horas depois do início, ou seja, fica fora por cerca de 30 horas. Isso é mais que uma rodada. Por isso o pool funciona como duas metades que se alternam: enquanto uma metade está em staking na rodada atual, a outra está voltando da rodada anterior ou indo para a próxima. Cada GRAM é emprestado uma rodada sim, outra não.

A tesouraria guarda um registro separado para cada rodada, que passa por estas etapas:

1. **Open** (aberta): os lances da rodada são recebidos.
2. **Distributing** (distribuição): os empréstimos são escolhidos e enviados.
3. **Staked** (em staking): os stakes estão no elector da rede, e a rodada ainda não começou.
4. **Validating** (validação): a rodada está em andamento.
5. **Held** (retida): a rodada terminou, e a rede ainda mantém os stakes.
6. **Recovering** (recuperação): o stake de cada empréstimo é recolhido. Quando todas as respostas chegam, os empréstimos da rodada são liquidados juntos.
7. **Burning** (queima): a rodada está liquidada. A tesouraria queima os certificados da rodada e apaga o seu registro.

As mensagens que levam uma rodada de uma etapa à seguinte podem ser enviadas por qualquer pessoa, então o leilão não depende dos servidores da própria Hipo.

## Cronograma do leilão

Cada rodada tem um leilão, realizado durante a rodada anterior. Os horários são contados a partir do início da rodada:

| Quando | O que acontece |
|---|---|
| Cerca de 18,2 horas antes | A rodada anterior começa, e os lances para esta rodada são abertos. |
| Cerca de 9,1 horas antes | A eleição da TON para esta rodada é aberta. |
| Cerca de 6,5 horas antes | Os lances se encerram, 4 horas antes de os empréstimos serem escolhidos. |
| Cerca de 2,5 horas antes | A tesouraria escolhe os empréstimos e envia seus stakes ao elector. Os lances perdedores são devolvidos. |
| Cerca de 2,3 horas antes | A eleição da TON termina. |
| Início | A rodada começa, e os lances para a próxima são abertos. |
| Cerca de 18,2 horas depois | A rodada termina, e a rede retém os stakes. |
| Cerca de 27,3 horas depois | Os stakes voltam, e os empréstimos da rodada são liquidados juntos. |

**Encerramento suave.** Um lance feito nos últimos 15 minutos antes do encerramento adia o encerramento para 15 minutos depois desse lance, mas nunca além do momento em que os empréstimos são escolhidos. Se uma rodada ainda não tem lances, ela aceita o primeiro até esse momento.

**A janela de decisão.** Qualquer pessoa pode enviar a mensagem que escolhe os empréstimos, durante uma janela de 10 minutos. Se ninguém a enviar a tempo, ou se a eleição da rede se encerrar antes, a próxima mensagem desse tipo devolve todos os lances da rodada.

## O que é um lance

Um validador dá um lance enviando uma mensagem à tesouraria. Ela contém:

- o **empréstimo**: quanto GRAM o validador quer tomar emprestado;
- a **taxa de assento**: o total de GRAM que o validador oferece pagar à Hipo por esse empréstimo;
- a **garantia**: o GRAM próprio do validador, anexado à mensagem e colocado em staking junto com o empréstimo;
- a mensagem de stake assinada do validador para a eleição.

Cada lance também paga uma taxa de requisição de cerca de 0,73 GRAM, que não é devolvida. A parcela da recompensa do validador, a taxa do tomador e o piso do pool não fazem parte do lance: a tesouraria os preenche quando o lance chega, e o lance mantém os valores com que foi feito.

Cada endereço pode ter um lance por rodada. Enviar um novo lance substitui o antigo, e um lance não pode ser retirado. Uma alteração segue estas regras:

- **A garantia só pode crescer.** O que a alteração anexa é somado a ela, menos o custo da alteração.
- **Uma alteração custa cerca de 0,02 GRAM**, e não outra taxa de requisição. Se ela adiar o encerramento, paga também uma parte da taxa de requisição pelo tempo que acrescenta, até uma taxa de requisição inteira no total.
- **O valor da taxa de assento por milhão nunca pode baixar.** Ofereça apenas o que você está disposto a pagar.
- **Nos últimos 15 minutos antes do encerramento dos lances**, cada alteração deve aumentar a taxa de assento em pelo menos 1 GRAM por milhão de GRAM emprestado. Cada lance tardio adia o encerramento, então isso pode durar até os empréstimos serem escolhidos.
- **O empréstimo pode ser reduzido**, exceto nos últimos 15 minutos antes de os empréstimos serem escolhidos.

A tesouraria recusa uma alteração que viole essas regras. O GRAM anexado volta, menos um pouco de gás, e o lance anterior fica como estava. Depois do encerramento, a tesouraria não aceita nenhum lance nem alteração.

A tesouraria guarda no máximo 100 lances por rodada. Quando um novo lance faz o total chegar a 101, o lance de menor posição é descartado na hora, mesmo que seja o novo: ele recebe a garantia de volta, e a taxa de requisição fica retida.

A tesouraria recusa um lance quando:

- ele não vem de um endereço da basechain;
- a mensagem de stake assinada define um fator máximo de stake abaixo do da rede (hoje 4,5);
- a taxa de assento está abaixo da taxa de assento mínima, hoje 50 GRAM por milhão de GRAM emprestado;
- a taxa de assento é de 3.906,25 GRAM por milhão ou mais (a taxa de assento de um empréstimo deve ser menor que 1/256 do empréstimo);
- o empréstimo é menor que 700.000 GRAM;
- o empréstimo mais a garantia passa do teto de stake ou fica abaixo do stake mínimo da rede (cerca de 300.001 GRAM). O teto é o menor entre 4,5 vezes o empréstimo mínimo, o stake máximo da rede e um stake máximo que o governador define: hoje 3.000.000 GRAM;
- a garantia não cobre o piso do pool, o piso de queima de 1 GRAM, a taxa de assento e a maior multa que a rede pode aplicar (hoje 101 GRAM);
- a tesouraria está parada.

Por exemplo, um lance por um empréstimo de 900.000 GRAM com taxa de assento de 46,8 GRAM precisa de pelo menos 555,4521 + 1 + 46,8 + 101 = 704,2521 GRAM de garantia. O 555,4521 é o piso do pool: 617,169 GRAM por milhão sobre 900.000 GRAM, arredondado para cima. O piso segue as taxas que os empréstimos recentes renderam, então o valor muda de rodada para rodada.

## Taxa de assento

A taxa de assento é a taxa de assento de um lance dividida pelo seu empréstimo, escrita em GRAM por milhão de GRAM emprestado. Uma taxa de assento de 100 GRAM em um empréstimo de 1.000.000 GRAM é uma taxa de assento de 100 GRAM por milhão; a mesma taxa em 2.000.000 GRAM é 50 por milhão.

- **Ela ordena os lances.** A taxa de assento mais alta é atendida primeiro.
- **Ela tem um mínimo.** O governador define a taxa de assento mínima, hoje 50 GRAM por milhão. Um lance abaixo dela é recusado.
- **Ela é paga à Hipo, depois do pool.** Na liquidação, a taxa de assento vem depois da parte do pool e da queima, então nunca reduz o que os stakers recebem.
- **Ela conta só o empréstimo.** Um complemento, descrito abaixo, não paga taxa de assento, então um vencedor com complemento paga a taxa de assento sobre o empréstimo que pediu.
- **O mínimo não muda durante os lances.** O governador só pode mudar a taxa de assento mínima entre o encerramento e o início de uma rodada.

Os validadores dão lances só pela taxa de assento. A receita do próprio pool com um empréstimo é definida pela parcela da recompensa e pelo piso do pool, que nenhum lance pode mudar; por isso, quando os validadores cobrem os lances uns dos outros, o APY dos stakers não muda.

## Como os empréstimos são escolhidos

**Quanto a rodada pode emprestar.** A tesouraria parte do seu saldo e reserva uma reserva de armazenamento, toda a garantia, as taxas de requisição e o GRAM separado para unstakes pendentes. Depois limita a rodada a cerca de dois terços do GRAM que esta rodada e a anterior mantêm juntas, para que as duas metades do pool fiquem com tamanhos próximos.

**A ordem.** Os lances são ordenados pela taxa de assento, da mais alta para a mais baixa. Em caso de empate, o empréstimo menor vem primeiro (os empréstimos são comparados em passos de cerca de 1.100 GRAM), depois o endereço menor.

**A varredura.** A tesouraria percorre a lista de cima para baixo:

- um lance que cabe no que sobrou recebe o empréstimo inteiro;
- o primeiro lance que não cabe recebe o que sobrou, se isso for pelo menos o empréstimo mínimo de 700.000 GRAM. Seu piso do pool e sua taxa de assento são reduzidos proporcionalmente à parte recebida, e nada sobra depois dele;
- se o que sobrou for menor que o empréstimo mínimo, esse lance é devolvido, e normalmente também todos os lances abaixo dele, já que nenhum pode ser menor que o empréstimo mínimo.

**O complemento.** Se sobrar GRAM depois da varredura, ele é repartido entre os vencedores na proporção dos seus empréstimos. O complemento de um empréstimo é no máximo o próprio empréstimo, e o empréstimo, o complemento e a garantia juntos ficam dentro do teto de stake. O complemento é colocado em staking e rende recompensas junto com o empréstimo, mas não paga taxa de assento e não é coberto pelo piso do pool.

## Se um lance vence

A tesouraria cria um contrato de empréstimo para o tomador na masterchain e envia a ele o empréstimo, o complemento e a garantia. Esse contrato só pode passar o stake ao elector da rede, pedi-lo de volta e devolver o resultado à tesouraria. O tomador nunca tem o empréstimo em mãos, então não pode movê-lo para outro lugar.

O tomador opera o validador durante a rodada. Quando os stakes voltam, a tesouraria liquida os empréstimos da rodada juntos, então um tomador é pago minutos depois que o próprio stake volta. Se o elector ainda não puder devolver um empréstimo da rodada, todos os empréstimos dessa rodada esperam (veja abaixo). A recompensa é o que voltou menos o empréstimo, o complemento, a garantia e uma pequena taxa de recuperação. Ela é paga nesta ordem:

1. **A parte do pool**: a recompensa menos a parcela da recompensa do tomador (hoje 2,745 %), ou o piso do pool, se este for maior. É limitada à recompensa mais a garantia. O piso do pool é calculado pela tesouraria, não definido pelo governador: é a parte do pool na maior das duas últimas taxas que os empréstimos liquidados renderam, por GRAM emprestado. Ele muda quando uma rodada é liquidada, no máximo 25% para cima ou 10% para baixo, e o governador pode redefini-lo. Um lance mantém o piso com que foi feito. Um empréstimo eleito cuja recompensa fica a uma multa do melhor rendimento da rodada paga pelo menos nove décimos do piso, e não todo ele (veja abaixo).
2. **A taxa do tomador**: hoje metade da parcela da recompensa do tomador, e no mínimo 1 GRAM, enviada a um burner que compra HPO e o queima.
3. **A taxa de assento**: paga à Hipo, com o que sobrou.
4. **O restante**: tudo o que sobrar, inclusive o que resta da garantia, volta ao tomador.

**Se o tomador for multado**, a rede retém a multa do que devolve, então a recompensa fica menor antes de ser repartida. A tesouraria compara a recompensa de cada empréstimo eleito com a melhor recompensa por GRAM em stake entre os empréstimos eleitos da rodada. Se a recompensa de um empréstimo fica abaixo disso por mais que uma tolerância de 2 GRAM mais 1 GRAM por milhão em stake, a tesouraria cobra a diferença da garantia do tomador, até uma multa da rede. A parte do pool e a queima ficam como seriam sem a multa. O piso do pool é dispensado para um empréstimo eleito que fica abaixo por no máximo a tolerância ou uma multa, mas um empréstimo assim ainda paga pelo menos nove décimos do piso.

Se a multa for maior que toda a recompensa, a perda sai primeiro da garantia, e o piso do pool, o piso de queima e a taxa de assento são então pagos com o que sobrou dela. A parte da perda que a garantia não cobre é somada ao contador de déficit da tesouraria. A taxa de câmbio do hGRAM não cai por isso, mas a perda é real: o saldo da tesouraria continua curto até o governador recompô-lo e zerar o contador.

**Se o tomador não for eleito**, o elector devolve o stake junto com o de todos os outros, no horário habitual. O tomador ainda paga o piso do pool, o piso de queima de 1 GRAM e a taxa de assento com a sua garantia, então manter um empréstimo que não rende nada custa ao tomador.

**Se o elector ainda não puder devolver um stake**, a tesouraria devolve o empréstimo à fila e espera, em vez de registrar uma perda. Enquanto a rodada está em recuperação, o halter ou o governador pode perguntar de novo ao elector, e paga por essa mensagem. Os outros empréstimos da rodada esperam seus pagamentos até o último responder. Só o governador pode desistir de uma rodada. Depois disso, um empréstimo que o elector ainda não consegue devolver é liquidado como perda.

## Se um lance perde

Um lance que não ganha empréstimo recebe de volta toda a sua garantia, enviada logo depois de os empréstimos serem escolhidos, normalmente cerca de 2,5 horas antes do início da rodada. A taxa de requisição fica retida. Um lance que a tesouraria recusa ao chegar volta na hora, descontado o gas da rede, se foi enviado como mensagem com bounce.

## Quem define as regras

O governador pode mudar a taxa de assento mínima apenas entre o encerramento e o início de uma rodada, então a mudança vale a partir do próximo leilão. O endereço que recebe as taxas de assento pode ser mudado a qualquer momento. O governador pode mudar a parcela da recompensa e a taxa do tomador a qualquer momento, e a mudança vale apenas para os lances feitos depois dela. Só o governador define o empréstimo mínimo e o stake máximo, juntos e exceto entre o encerramento e o início de uma rodada. O piso do pool não tem configuração: ele segue as taxas que os empréstimos renderam, e o governador pode redefinir essas taxas. O halter pode mudar o limite que mantém as duas metades do pool próximas em tamanho, e pode reiniciar uma recuperação ou liquidação travada.

## Como participar

O [programa de tomadores](https://github.com/HipoFinance/borrower) de código aberto da Hipo dá lances por um validador a cada rodada. Ele não envia nada até o validador definir o máximo que aceita pagar por milhão de GRAM emprestado. O README explica como os lances são ordenados e como precificar um. Para as salvaguardas em torno dos empréstimos, veja [Validadores e o Marketplace](/docs/introduction/how-does-hipo-work/validators/).

Novas versões, atualizações da tesouraria e mudanças de regras são publicadas no canal do Telegram para tomadores, [@HipoBorrowers](https://t.me/HipoBorrowers). Tire suas dúvidas no grupo de tomadores, [@HipoBorrowersChat](https://t.me/HipoBorrowersChat), onde cada mensagem custa 1 estrela do Telegram para evitar spam.
