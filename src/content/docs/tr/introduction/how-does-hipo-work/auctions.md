---
title: 'Borçlanma Açık Artırmaları'
description: "Validatörler Hipo'nun stake edilmiş GRAM'ını nasıl ödünç alır: doğrulama turları ve ikisinin neden üst üste bindiği, açık artırma takvimi, bir teklifin içeriği, koltuk oranı, kredilerin nasıl seçildiği ve kazanan ya da kaybeden bir teklife ne olduğu."
---

Hipo, stakerlarının GRAM'ını validatörlere her seferinde bir TON doğrulama turu için ödünç verir. Kimin ödünç alacağına ve her validatöre ne kadar düşeceğine hazine sözleşmesindeki bir açık artırma karar verir. Her validatör teklif verebilir ve kazananları Hipo'da kimse seçmez. Güncel açık artırmayı ve süren kredileri [borçlanma sayfasından](/borrowing/) izleyebilirsiniz.

Bu sayfadaki rakamlar sözleşmenin 23 Aralık 2026'daki ayarlarıdır. Bir kısmı turdan tura değişir, bir kısmını yönetici (governor) değiştirebilir; borçlanma sayfası her zaman güncel olanları gösterir.

## Doğrulama turları

TON'un validatörleri her turdan önce yapılan bir seçimle belirlenir. Bir tur yaklaşık 18,2 saat sürer. Tur bittiğinde ağ, bir validatöre ceza kesilmesi ihtimaline karşı stake'leri yaklaşık 9,1 saat daha tutar, sonra serbest bırakır.

Bir kredinin GRAM'ı, turun başlamasından yaklaşık 2,5 saat önce hazineden çıkar ve başlangıçtan yaklaşık 27,3 saat sonra geri döner; yani yaklaşık 30 saat dışarıda kalır. Bu, bir turdan uzundur. Bu yüzden havuz, sırayla çalışan iki yarım olarak işler: bir yarısı güncel turda stake edilmişken diğer yarısı önceki turdan dönüyor ya da sonraki ture gidiyordur. Her GRAM iki turda bir ödünç verilir.

Hazine her tur için ayrı bir kayıt tutar ve kayıt şu aşamalardan geçer:

1. **Open** (açık): tur için teklifler toplanır.
2. **Distributing** (dağıtım): krediler seçilir ve gönderilir.
3. **Staked** (stake edilmiş): stake'ler ağın elector'ündedir, tur henüz başlamamıştır.
4. **Validating** (doğrulama): tur sürmektedir.
5. **Held** (tutulan): tur bitmiştir, ağ stake'leri hâlâ tutmaktadır.
6. **Recovering** (geri alma): her kredinin stake'i toplanır. Tüm yanıtlar geldiğinde turun kredileri birlikte kapatılır.
7. **Burning** (yakım): tur kapanmıştır. Hazine turun sertifikalarını yakar ve kaydını siler.

Bir turu bir aşamadan diğerine geçiren mesajları herkes gönderebilir; bu yüzden açık artırma Hipo'nun kendi sunucularına bağlı değildir.

## Açık artırma takvimi

Her turun bir açık artırması vardır ve bu açık artırma kendinden önceki tur sırasında yapılır. Zamanlar turun başladığı andan sayılır:

| Ne zaman | Ne olur |
|---|---|
| Yaklaşık 18,2 saat önce | Önceki tur başlar ve bu tur için teklif toplama açılır. |
| Yaklaşık 9,1 saat önce | Bu tur için TON seçimi açılır. |
| Yaklaşık 6,5 saat önce | Teklif toplama kapanır; kredilerin seçilmesine 4 saat vardır. |
| Yaklaşık 2,5 saat önce | Hazine kredileri seçer ve stake'lerini elector'e gönderir. Kaybeden teklifler iade edilir. |
| Yaklaşık 2,3 saat önce | TON seçimi biter. |
| Başlangıç | Tur başlar ve sonraki tur için teklif toplama açılır. |
| Yaklaşık 18,2 saat sonra | Tur biter ve ağ stake'leri tutar. |
| Yaklaşık 27,3 saat sonra | Stake'ler geri gelir ve turun kredileri birlikte kapatılır. |

**Yumuşak kapanış.** Kapanıştan önceki son 15 dakikada gelen bir teklif kapanışı, o teklifi izleyen 15. dakikaya erteler; ancak kapanış hiçbir zaman kredilerin seçildiği andan öteye gitmez. Bir turda henüz teklif yoksa ilk teklif, bu ana kadar kabul edilir.

**Karar penceresi.** Kredileri seçen mesajı 10 dakikalık bir pencere boyunca herkes gönderebilir. Kimse zamanında göndermezse ya da ağın seçimi önce kapanırsa, bundan sonraki benzer mesaj turdaki her teklifi iade eder.

## Teklif nedir

Bir validatör, hazineye tek bir mesaj göndererek teklif verir. Mesajda şunlar bulunur:

- **kredi**: validatörün ödünç almak istediği GRAM miktarı;
- **koltuk ücreti**: validatörün bu kredi için Hipo'ya ödemeyi önerdiği toplam GRAM;
- **teminat**: validatörün kendi GRAM'ı; mesaja eklenir ve kredi ile birlikte stake edilir;
- validatörün seçim için imzalı stake mesajı.

Her teklif ayrıca yaklaşık 0,73 GRAM'lık, iade edilmeyen bir istek ücreti öder. Validatörün ödül payı, borç alan komisyonu ve havuz tabanı teklifin parçası değildir: hazine bunları teklif geldiğinde doldurur ve teklif, verildiği değerleri korur.

Her adres, tur başına bir teklif verebilir. Yeni bir teklif eskisinin yerine geçer ve bir teklif geri çekilemez. Değişiklikler şu kurallara uyar:

- **Teminat yalnızca artabilir.** Değişikliğe eklenen tutar, değişikliğin maliyeti düşüldükten sonra teminata eklenir.
- **Bir değişiklik yaklaşık 0,02 GRAM tutar**, yeniden istek ücreti ödenmez. Kapanışı ertelerse, eklediği süre için istek ücretinin bir kısmını da öder; toplamı en çok bir tam istek ücreti kadardır.
- **Koltuk oranı hiçbir zaman düşemez.** Yalnızca ödemeye razı olduğunuz kadar teklif verin.
- **Tekliflerin kapanışından önceki son 15 dakikada** her değişiklik koltuk oranını, ödünç verilen her milyon GRAM için en az 1 GRAM artırmalıdır. Her geç teklif kapanışı erteler; bu yüzden bu durum krediler seçilene kadar sürebilir.
- **Kredi küçültülebilir**, ancak kredilerin seçilmesinden önceki son 15 dakikada küçültülemez.

Hazine bu kurallara uymayan bir değişikliği reddeder. Eklenen GRAM, biraz gas düşülerek geri gelir ve önceki teklif olduğu gibi kalır. Kapanıştan sonra hazine hiçbir teklifi ve hiçbir değişikliği kabul etmez.

Hazine tur başına en çok 100 teklif tutar. Yeni bir teklif sayıyı 101'e çıkardığında, en düşük sıradaki teklif hemen düşürülür, yeni teklif bile olsa: o teklif teminatını geri alır, istek ücreti ise alıkonur.

Hazine bir teklifi şu durumlarda reddeder:

- teklif bir basechain adresinden gelmiyorsa;
- imzalı stake mesajı, ağınkinin altında bir azami stake çarpanı belirliyorsa (şu an 4,5);
- koltuk oranı asgari koltuk oranının altındaysa, şu an ödünç verilen her milyon GRAM için 50 GRAM;
- koltuk oranı milyon başına 3.906,25 GRAM ya da daha fazlaysa (bir kredinin koltuk ücreti kredinin 1/256'sından az olmalıdır);
- kredi 700.000 GRAM'dan azsa;
- kredi artı teminat stake tavanından fazlaysa ya da ağın asgari stake'inden (yaklaşık 300.001 GRAM) azsa. Tavan, asgari kredinin 4,5 katının, ağın azami stake'inin ve yöneticinin belirlediği azami stake'in en küçüğüdür: şu an 3.000.000 GRAM;
- teminat havuz tabanını, 1 GRAM'lık yakım tabanını, koltuk ücretini ve ağın kesebileceği en büyük cezayı (şu an 101 GRAM) karşılamıyorsa;
- hazine durdurulmuşsa.

Örneğin 46,8 GRAM koltuk ücretli, 900.000 GRAM'lık bir kredi teklifi için en az 555,4521 + 1 + 46,8 + 101 = 704,2521 GRAM teminat gerekir. 555,4521 havuz tabanıdır: 900.000 GRAM için milyon başına 617,169 GRAM, yukarı yuvarlanmış. Taban, yakın zamandaki kredilerin kazandığı oranları izler; bu yüzden turdan tura değişir.

## Koltuk oranı

Koltuk oranı, bir teklifin koltuk ücretinin kredisine bölünmesiyle bulunur ve ödünç verilen her milyon GRAM için GRAM olarak yazılır. 1.000.000 GRAM'lık bir kredide 100 GRAM koltuk ücreti, milyon başına 100 GRAM koltuk oranıdır; aynı ücret 2.000.000 GRAM'da milyon başına 50'dir.

- **Teklifleri sıralar.** En yüksek koltuk oranı ilk karşılanır.
- **Bir asgarisi vardır.** Asgari koltuk oranını yönetici (governor) belirler, şu an milyon başına 50 GRAM. Bunun altındaki teklif reddedilir.
- **Havuzdan sonra Hipo'ya ödenir.** Kapanışta koltuk ücreti havuzun payından ve yakımdan sonra gelir, bu yüzden stakerların aldığını asla azaltmaz.
- **Yalnızca krediyi sayar.** Aşağıda anlatılan ek tutar koltuk ücreti ödemez; ek tutar alan bir kazanan, koltuk ücretini istediği kredi üzerinden öder.
- **Asgarisi teklif sırasında değişmez.** Yönetici asgari koltuk oranını yalnızca bir turun kapanışı ile başlangıcı arasında değiştirebilir.

Validatörler yalnızca koltuk oranı üzerinden teklif verir. Havuzun bir krediden kendi geliri, hiçbir teklifin değiştiremeyeceği ödül payı ve havuz tabanı tarafından belirlenir; dolayısıyla validatörlerin birbirini geçmesi stakerların APY'sini değiştirmez.

## Kredilerin seçilmesi

**Turun ne kadar ödünç verebileceği.** Hazine bakiyesinden başlar ve bir saklama rezervini, tüm teminatı, istek ücretlerini ve bekleyen unstake'ler için ayrılan GRAM'ı çıkarır. Sonra turu, bu turun ve önceki turun birlikte tuttuğu GRAM'ın yaklaşık üçte ikisiyle sınırlar; böylece havuzun iki yarısı boyut olarak birbirine yakın kalır.

**Sıra.** Teklifler koltuk oranına göre, en yüksekten başlayarak sıralanır. Eşitlikte önce küçük kredi gelir (krediler yaklaşık 1.100 GRAM'lık adımlarla karşılaştırılır), sonra küçük adres.

**Tarama.** Hazine listeyi aşağı doğru izler:

- kalana sığan bir teklife kredi tam olarak verilir;
- sığmayan ilk teklif, kalan miktar asgari kredi olan 700.000 GRAM'a eşit ya da ondan fazlaysa kalanı alır. Havuz tabanı ve koltuk ücreti aldığı kısma göre küçültülür ve ondan sonra bir şey kalmaz;
- geriye kalan asgari krediden azsa o teklif iade edilir, altındaki her teklif de normalde öyle, çünkü hiçbiri asgari krediden küçük olamaz.

**Ek tutar.** Tarama sonunda GRAM kalırsa, kazananlara kredileriyle orantılı olarak dağıtılır. Bir kredinin ek tutarı en fazla kredinin kendisi kadardır; kredi, ek tutar ve teminat birlikte stake tavanını aşmaz. Ek tutar stake edilir ve krediyle birlikte ödül kazanır, ancak koltuk ücreti ödemez ve havuz tabanı kapsamında değildir.

## Teklif kazanırsa

Hazine, borç alan için masterchain üzerinde bir kredi sözleşmesi oluşturur ve ona krediyi, ek tutarı ve teminatı gönderir. Bu sözleşme yalnızca stake'i ağın elector'üne iletebilir, geri isteyebilir ve sonucu hazineye döndürebilir. Borç alan krediyi hiç elinde tutmaz, bu yüzden onu başka bir yere taşıyamaz.

Borç alan, tur için validatörü çalıştırır. Stake'ler geri geldiğinde hazine turun kredilerini birlikte kapatır; böylece borç alan, kendi stake'i döndükten dakikalar sonra ödenir. Elector turun bir kredisini henüz geri ödeyemiyorsa o turun tüm kredileri bekler (aşağıya bakın). Ödül, geri gelenden kredi, ek tutar, teminat ve küçük bir geri alma ücretinin çıkarılmasıyla kalandır. Şu sırayla dağıtılır:

1. **Havuzun payı**: ödülden borç alanın ödül payının (şu an %2,745) çıkarılmasıyla kalan miktar ya da havuz tabanı, hangisi büyükse. Ödül artı teminatı aşamaz. Havuz tabanını yönetici belirlemez, hazine hesaplar: tasfiye edilen kredilerin kazandığı son iki oranın yüksek olanındaki havuz payıdır, ödünç verilen GRAM başınadır. Bir tur tasfiye edildiğinde, en çok %25 yukarı ya da %10 aşağı olmak üzere değişir ve yönetici onu sıfırlayabilir. Bir teklif, verildiği andaki tabanı korur. Ödülü turun en iyi getirisinin bir ceza kadar yakınında olan seçilmiş bir kredi tabanın tamamını değil, en az onda dokuzunu öder (aşağıya bakın).
2. **Borç alan komisyonu**: şu an borç alanın ödül payının yarısı ve en az 1 GRAM; HPO alıp yakan bir burner'a gönderilir.
3. **Koltuk ücreti**: kalandan Hipo'ya ödenir.
4. **Kalan**: geriye ne kaldıysa, teminattan arta kalan dahil, borç alana geri gider.

**Borç alana ceza kesilirse**, ağ cezayı geri verdiğinden keser; böylece ödül paylaşılmadan önce küçülür. Hazine, seçilen her kredinin ödülünü turdaki seçilmiş kredilerin stake edilen GRAM başına en iyi ödülüyle karşılaştırır. Bir kredinin ödülü bunun 2 GRAM artı stake edilen milyon başına 1 GRAM toleransından fazla altında kalırsa hazine farkı borç alanın teminatından tahsil eder, en çok bir ağ cezası kadar. Havuzun payı ve yakım, ceza olmasaydı ne olacaksa o kalır. Seçilmiş bir kredi en iyi ödülün tolerans kadar ya da bir ceza kadar altındaysa havuz tabanı kaldırılır, ancak böyle bir kredi yine de tabanın en az onda dokuzunu öder.

Ceza ödülün tamamından büyükse zarar önce teminattan karşılanır, havuz tabanı, yakım tabanı ve koltuk ücreti sonra teminattan kalandan ödenir. Zararın teminatın karşılayamadığı kısmı hazinenin açık sayacına eklenir. hGRAM'ın döviz kuru bunun yüzünden düşmez, ama zarar gerçektir: hazinenin bakiyesi, yönetici onu tamamlayıp sayacı sıfırlayana kadar eksik kalır.

**Borç alan seçilmezse**, elector stake'i herkesinkiyle birlikte olağan zamanda iade eder. Borç alan yine de havuz tabanını, 1 GRAM'lık yakım tabanını ve koltuk ücretini teminatından öder; bu yüzden hiçbir şey kazandırmayan bir kredi tutmak borç alana maliyet çıkarır.

**Elector bir stake'i henüz geri ödeyemiyorsa**, hazine zarar kaydetmek yerine krediyi geri koyar ve bekler. Tur geri alınırken halter ya da yönetici elector'a yeniden sorabilir ve bu mesajın ücretini öder. Turun diğer kredileri, sonuncusu yanıt verene kadar ödemelerini bekler. Yalnızca yönetici bir turdan vazgeçebilir. Bundan sonra, elector'ın hâlâ geri ödeyemediği kredi zarar olarak kapatılır.

## Teklif kaybederse

Hiç kredi kazanmayan bir teklif, teminatının tamamını geri alır; teminat, krediler seçildikten hemen sonra, turun başlamasından normalde yaklaşık 2,5 saat önce gönderilir. İstek ücreti alıkonur. Hazinenin geldiği anda reddettiği bir teklif, ağın gas'i düşülerek hemen geri döner; teklif geri sekebilen bir mesaj olarak gönderilmişse.

## Kuralları kim belirler

Yönetici (governor), asgari koltuk oranını yalnızca bir turun kapanışı ile başlangıcı arasında değiştirebilir; böylece değişiklik bir sonraki müzayededen itibaren geçerli olur. Koltuk ücretlerini alan adres her zaman değiştirilebilir. Ödül payını ve borç alan komisyonunu her zaman değiştirebilir, değişiklik yalnızca sonrasında verilen tekliflere uygulanır. Asgari krediyi ve azami stake'i birlikte yalnızca yönetici belirler, bir turun kapanışı ile başlangıcı arasında dışında. Havuz tabanının ayarı yoktur: krediler için kazanılan oranları izler ve yönetici bu oranları sıfırlayabilir. Halter havuzun iki yarısını boyut olarak birbirine yakın tutan sınırı değiştirebilir ve takılan bir geri almayı ya da kapatmayı yeniden başlatabilir.

## Katılım

Hipo'nun açık kaynaklı [borç alan programı](https://github.com/HipoFinance/borrower) her turda bir validatör adına teklif verir. Validatör, ödünç alınan her milyon GRAM için ödemeyi kabul ettiği üst tutarı belirleyene kadar hiçbir şey göndermez. README dosyası tekliflerin nasıl sıralandığını ve bir teklifin nasıl fiyatlandırılacağını anlatır. Borç verme etrafındaki güvenceler için [Validatörler ve Pazar Yeri](/docs/introduction/how-does-hipo-work/validators/) sayfasına bakın.

Yeni sürümler, hazine yükseltmeleri ve kural değişiklikleri borç alanların Telegram kanalında, [@HipoBorrowers](https://t.me/HipoBorrowers), duyurulur. Sorularınızı borç alanlar grubunda, [@HipoBorrowersChat](https://t.me/HipoBorrowersChat), sorun. Spam'i önlemek için orada her mesaj 1 Telegram Yıldızı tutar.
