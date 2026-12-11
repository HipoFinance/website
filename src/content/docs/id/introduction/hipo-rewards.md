---
title: 'Imbalan Hipo'
description: "Cara staking GRAM dengan Hipo membayar: imbalan dasar lewat kurs hGRAM, HPO tambahan menurut level Club, dan bagi hasil HPO, beserta waktu pencairan masing-masing."
---

Tujuan kami adalah membangun Hipo sebagai protokol yang benar-benar digerakkan komunitas, tempat nilai dan pengambilan keputusan berpindah ke komunitas.

Men-stake GRAM di Hipo memberi Anda imbalan lewat tiga aliran terpisah, dengan tiga jadwal yang berbeda:

- **Imbalan dasar**\
  Imbalan staking GRAM, tercermin pada nilai tukar hGRAM terhadap GRAM — diselesaikan **setiap putaran validasi** (~18 jam), tanpa perlu diklaim
- **Imbalan tambahan**\
  HPO ekstra atas nilai GRAM dari stake Anda, di-boost oleh level [Hipo Club](/docs/giveaways-and-prizes/hipo-club/) Anda — terkumpul **setiap putaran validasi**, dapat diklaim setelah Anda mencapai minimal klaim (saat ini 100 HPO; Club menampilkan minimal yang berlaku), dengan biaya 1 GRAM
- **Imbalan ekstra**\
  Pegang HPO → segera, 50% biaya kursi yang dibayar peminjam kepada Hipo akan mengalir ke pemegang HPO lewat **buyback dan burn** HPO

Ketiganya dapat dilacak di [Hipo Club](/club/), di situs web atau di [aplikasi Hipo](https://t.me/HipoApp) di Telegram.

## Imbalan dasar: nilai tukar

Anda men-stake GRAM dan menerima hGRAM. Tidak ada masa kunci dan tidak ada yang perlu diklaim: imbalan validasi terkumpul di dalam protokol, sehingga setiap hGRAM menjadi bernilai lebih banyak GRAM seiring waktu. Saldo hGRAM Anda tidak pernah berubah — nilainyalah yang berubah.

Inilah aliran utamanya, dan inilah yang dirujuk oleh APY di [halaman Statistik](/stats/). Karena Hipo tidak mengambil potongan dari stake Anda dan [biaya tata kelola](/docs/fees-and-gas/) saat ini 0%, seluruh imbalan validasi mengalir ke nilai tukar.

## Imbalan tambahan: HPO dari Hipo Club

Di atas nilai tukar, [Hipo Club](/docs/giveaways-and-prizes/hipo-club/) membayar Anda HPO karena memegang hGRAM. Aliran ini terpisah, dibayarkan dalam HPO alih-alih GRAM, dan Anda menariknya di Club.

### Rumusnya

Setiap putaran validasi, tiap anggota memperoleh:

```
HPO reward = GRAM value of your stake × HPOrewardRate × LevelRate
```

- **HPOrewardRate** saat ini **0,0015295**. Nilainya ditetapkan oleh tata kelola dan dapat berubah.
- **LevelRate** adalah koefisien yang melekat pada level Hipo Club Anda.

Satu putaran validasi berlangsung 65.536 detik — sekitar 18,2 jam — sehingga ada sekitar **481 putaran setahun**. Dengan tarif saat ini, setiap GRAM dalam stake Anda menghasilkan sekitar **0,74 HPO setahun** di Level 1.

Dasar perhitungannya adalah **nilai stake Anda dalam GRAM saat ini** — saldo hGRAM Anda pada nilai tukar berjalan — bukan jumlah yang semula Anda setorkan. Karena imbalan dasar menaikkan nilai itu setiap putaran, imbalan HPO Anda ikut tumbuh bersamanya: kedua aliran itu saling menggandakan.

### Koefisien level

Mulai Musim 6 (31 Oktober 2026), koefisiennya adalah nomor level Anda:

| Level     | 1   | 2   | 3   | 4   | 5   | 6   | 7   | 8   | 9   | 10  |
| --------- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Koefisien | 1×  | 2×  | 3×  | 4×  | 5×  | 6×  | 7×  | 8×  | 9×  | 10× |

Setiap level menambah 1× yang sama: Level 2 memperoleh dua kali lipat Level 1, Level 5 lima kali lipat, Level 10 sepuluh kali lipat. Hingga akhir Musim 5, tarifnya naik lebih curam, dari 1,2× di Level 2 hingga 8,2× di Level 9.

### Berapa hasilnya

Imbalan HPO tahunan dengan tarif saat ini:

| Stake (GRAM) | Level 1 (1×) | Level 5 (5×) | Level 10 (10×) |
| ------------ | ------------ | ------------ | -------------- |
| 1.000        | ~736 HPO     | ~3.680 HPO   | ~7.360 HPO     |
| 5.000        | ~3.680 HPO   | ~18.400 HPO  | ~36.800 HPO    |
| 10.000       | ~7.360 HPO   | ~36.800 HPO  | ~73.600 HPO    |
| 50.000       | ~36.800 HPO  | ~184.000 HPO | ~368.000 HPO   |

### Berapa nilainya

Imbalan HPO dibayarkan dalam token yang punya harga pasar, dan harga itu bergerak. Dinilai dengan harga pasar HPO pada 16 Oktober 2026, tambahan ini menyumbang sekitar **0,22 poin persentase** pada imbal hasil tahunan efektif Anda di Level 1, dan sekitar **2,2 poin persentase** di Level 10.

Jadi, staker di Level 10 memperoleh kira-kira APY staking GRAM yang tertera di [halaman Statistik](/stats/), **ditambah sekitar 2,2%** dalam bentuk HPO.

:::note
Kami sengaja menyampaikannya seperti ini. Angka HPO yang besar dengan sendirinya tidak memberi tahu Anda berapa yang sebenarnya Anda peroleh, dan pasar HPO masih kecil — token ini tipis diperdagangkan, sehingga nilai posisi HPO yang besar tidak sama dengan nilai posisi yang kecil. Kami lebih memilih Anda mengetahuinya sejak awal daripada terkejut karenanya.
:::

### Level

Level Anda melipatgandakan semua yang di atas: di Level 10, stake yang sama menghasilkan sepuluh kali lipat dari yang dihasilkannya di Level 1. Anda juga memperoleh 1% dari imbalan HPO yang dihasilkan orang-orang yang Anda undang.

Ada dua cara untuk naik level:

- **Upgrade musiman** — klaim setidaknya sekali selama season dan berada di atas minimal Level Anda saat season berakhir; Anda naik satu level ketika season berikutnya dimulai.
- **Upgrade instan** — bayar biaya upgrade level dalam GRAM dan naik satu level saat itu juga.

Ada dua aturan yang penting:

- **Jaga minimal Level Anda.** Semua yang Anda klaim menambahnya, dan dompet Club Anda harus menyimpan setidaknya sebanyak itu HPO, di dompet atau di pool likuiditas yang didukung. Di bawahnya Anda punya masa tenggang 24 jam dengan boost penuh; setelah itu level Anda ditangguhkan dan menghasilkan 1×, dan setelah 7 hari lagi Anda kembali ke Level 1. Club dirancang untuk memberi imbalan kepada orang yang memegang, dan inilah mekanismenya — lihat [Hipo Club](/docs/giveaways-and-prizes/hipo-club/).
- **Tidak ada jendela klaim.** Imbalan terkumpul setiap putaran dan dapat diklaim kapan saja saat Anda punya setidaknya minimal klaim, dengan biaya 1 GRAM. Minimal saat ini adalah **100 HPO**; Club menampilkan minimal yang berlaku.

## Imbalan ekstra: bagi hasil

HPO adalah token tata kelola milik Hipo. Memegangnya memberi Anda hak suara di [DAO](/docs/dao/) dan bagian dari pendapatan protokol: segera, 50% biaya kursi yang dibayar peminjam kepada Hipo, lewat buyback dan burn HPO — lihat [Bagi Hasil](/docs/profit-sharing/).

:::note
Peminjam membayar Hipo biaya kursi per GRAM yang dipinjamkan. Segera, 50% darinya akan mengalir ke pemegang HPO lewat buyback dan burn: Hipo membeli HPO di pasar lalu mem-burn-nya. [Biaya tata kelola](/docs/fees-and-gas/) atas imbalan staker tetap **0%**, dan itulah yang membuat imbalan dasar setinggi sekarang.
:::

Semakin banyak Anda berpartisipasi, semakin banyak yang Anda peroleh, dan semakin besar peran Anda dalam membentuk masa depan Hipo.

---

_HPOrewardRate, ambang batas level, nilai tukar hGRAM, dan harga pasar HPO semuanya berubah. Angka-angka di halaman ini berlaku per tinjauan terakhir dan bukan jaminan imbalan di masa depan. Angka protokol terkini selalu tersedia di [halaman Statistik](/stats/)._
