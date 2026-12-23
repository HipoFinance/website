---
title: 'Validatörler'
description: "Hipo stake edilen GRAM'i validatörlere nasıl ödünç verir: izinsiz koltuk ücreti açık artırması, otomatik en iyi teklif seçimi, akıllı sözleşme güvenceleri ve validatör teminatı."
---

## GRAM tokenlerinin validatörlere ödünç verilmesi

1. **İzin gerektirmeyen validatör modeli**: Hipo, stake edilmiş GRAM'ı açık bir model üzerinden validatörlere ödünç verir — her validatör teklif verebilir, Hipo'nun onayı gerekmez.
2. **Validatör açık artırma modeli**: her doğrulama turunda validatörler, Hipo'ya ödeyecekleri, ödünç alınan GRAM başına koltuk ücretini sunarak stake edilmiş GRAM'ı ödünç almak için teklif verir. Hipo'nun sözleşmeleri teklifleri ödünç alınan GRAM başına koltuk ücretine göre sıralar ve önce en yükseğe ödünç verir. Stakerlar, her kredinin ödülünden protokolün belirlediği borç alanın ödül payı çıkarıldıktan sonra kalanı alır ve normalde ödünç verilen GRAM başına havuz tabanından azını almaz. Hazine tabanı yakın zamandaki kredilerin kazandırdığı oranlardan hesaplar (23 Aralık 2026'da ödünç verilen her milyon GRAM için 617 GRAM); ödülü turun en iyi getirisinin bir ceza kadar yakınında olan seçilmiş bir kredi bunun en az onda dokuzunu öder. Validatörler birbirini geçtiğinde stakerların APY'si yükselmez: APY ağ ödülünü, ödül payını ve havuz tabanını izler. Canlı açık artırma ve süren borçlanmalar [borçlanma sayfasındadır](/borrowing/).
3. **Güvenli süreç**: Stake edilmiş GRAM'ın ödünç alınması ve ödüllerin dağıtılması dahil tüm süreçler Hipo'nun akıllı sözleşmeleri aracılığıyla güvenle yürütülür. Protokol, kullanıcı fonlarının bütünlüğünü ve güvenliğini sağlamak için [güvenlik denetimlerinden](https://github.com/HipoFinance/audits) geçmiştir.
4. **Validatör teminatı**: ödünç alan bir validatör, havuz tabanını, borç alanın komisyon yakımını, koltuk ücretini ve o turun azami ceza tutarını karşılayacak kadar kendi GRAM'ını kilitlemek zorundadır. Ağ, cezayı geri verdiği stake'ten alıkoyar; böylece ödül paylaşılmadan önce küçülür. Seçilen bir kredinin ödülü turun en iyi getirisinin küçük bir toleranstan fazla altında kalırsa hazine farkı borç alanın teminatından tahsil eder, en fazla bir ağ cezası kadar; böylece havuzun payı olması gereken gibi kalır. Teminattan büyük bir zarar, dönüşüm oranını düşürmek yerine açık olarak sayılır.

<figure><img src="/docs/images/introduction-how-does-hipo-work-validators-1.jpg" alt="Diyagram: Hipo protokolü bir validatöre GRAM ödünç verir, validatör TON üzerinde doğrulama yapar ve GRAM'ı staking ödülleriyle birlikte geri verir."></figure>
