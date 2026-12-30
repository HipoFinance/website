---
title: 'Lelang Peminjaman'
description: "Cara validator meminjam GRAM yang di-stake di Hipo: putaran validasi dan mengapa dua di antaranya tumpang tindih, jadwal lelang, isi sebuah penawaran, tarif kursi, cara pinjaman dipilih, dan apa yang terjadi pada penawaran yang menang atau kalah."
---

Hipo meminjamkan GRAM milik staker-nya kepada validator, satu putaran validasi TON dalam satu waktu. Siapa yang meminjam, dan berapa yang didapat tiap validator, ditentukan oleh lelang di kontrak treasury. Validator mana pun bisa menawar, dan tidak ada orang di Hipo yang memilih pemenangnya. Anda bisa mengikuti lelang saat ini dan pinjaman yang sedang berjalan di [halaman peminjaman](/borrowing/).

Angka di halaman ini adalah pengaturan kontrak per 23 Desember 2026. Sebagian berubah dari putaran ke putaran, dan sebagian lain bisa diubah governor; halaman peminjaman selalu menampilkan angka terkini.

## Putaran validasi

Validator TON dipilih lewat pemilihan sebelum tiap putaran. Satu putaran berlangsung sekitar 18,2 jam. Setelah putaran berakhir, jaringan menahan stake sekitar 9,1 jam lagi, untuk berjaga-jaga jika validator didenda, lalu melepaskannya.

GRAM sebuah pinjaman keluar dari treasury sekitar 2,5 jam sebelum putarannya dimulai dan kembali sekitar 27,3 jam setelah putaran dimulai, jadi GRAM itu pergi sekitar 30 jam. Itu lebih lama dari satu putaran. Karena itu pool berjalan sebagai dua bagian yang bergantian: ketika satu bagian di-stake di putaran saat ini, bagian lainnya sedang kembali dari putaran sebelumnya atau berangkat ke putaran berikutnya. Setiap GRAM dipinjamkan setiap dua putaran sekali.

Treasury menyimpan catatan terpisah untuk setiap putaran, yang melewati tahap-tahap ini:

1. **Open** (terbuka): penawaran untuk putaran dikumpulkan.
2. **Distributing** (distribusi): pinjaman dipilih dan dikirim.
3. **Staked** (di-stake): stake berada di elector jaringan, dan putaran belum dimulai.
4. **Validating** (validasi): putaran berjalan.
5. **Held** (ditahan): putaran sudah selesai, dan jaringan masih menahan stake.
6. **Recovering** (pemulihan): stake setiap pinjaman ditagih. Setelah semua jawaban masuk, pinjaman putaran itu diselesaikan bersama-sama.
7. **Burning** (burn): putaran sudah diselesaikan. Treasury mem-burn sertifikat putaran itu dan menghapus catatannya.

Pesan yang memindahkan putaran dari satu tahap ke tahap berikutnya bisa dikirim siapa saja, sehingga lelang tidak bergantung pada server milik Hipo.

## Jadwal lelang

Setiap putaran punya satu lelang, yang berlangsung selama putaran sebelumnya. Waktu dihitung dari saat putaran dimulai:

| Kapan | Apa yang terjadi |
|---|---|
| Sekitar 18,2 jam sebelum | Putaran sebelumnya dimulai, dan penawaran untuk putaran ini dibuka. |
| Sekitar 9,1 jam sebelum | Pemilihan TON untuk putaran ini dibuka. |
| Sekitar 6,5 jam sebelum | Penawaran ditutup, 4 jam sebelum pinjaman dipilih. |
| Sekitar 2,5 jam sebelum | Treasury memilih pinjaman dan mengirim stake-nya ke elector. Penawaran yang kalah dikembalikan. |
| Sekitar 2,3 jam sebelum | Pemilihan TON berakhir. |
| Mulai | Putaran dimulai, dan penawaran untuk putaran berikutnya dibuka. |
| Sekitar 18,2 jam sesudah | Putaran berakhir, dan jaringan menahan stake. |
| Sekitar 27,3 jam sesudah | Stake kembali, dan pinjaman putaran itu diselesaikan bersama-sama. |

**Penutupan lunak.** Penawaran yang masuk dalam 15 menit terakhir sebelum penutupan memundurkan penutupan menjadi 15 menit setelah penawaran itu, tetapi tidak pernah melewati waktu pinjaman dipilih. Jika sebuah putaran belum punya penawaran, penawaran pertama diterima sampai waktu itu.

**Jendela keputusan.** Siapa pun dapat mengirim pesan yang memilih pinjaman, selama jendela 10 menit. Jika tidak ada yang mengirimnya tepat waktu, atau pemilihan jaringan ditutup lebih dulu, pesan serupa berikutnya mengembalikan semua penawaran putaran itu.

## Apa itu penawaran

Validator menawar dengan mengirim satu pesan ke treasury. Isinya:

- **pinjaman**: berapa GRAM yang ingin dipinjam validator;
- **biaya kursi**: total GRAM yang ditawarkan validator untuk dibayarkan kepada Hipo atas pinjaman itu;
- **jaminan**: GRAM milik validator sendiri, dilampirkan pada pesan dan di-stake bersama pinjaman;
- pesan stake bertanda tangan dari validator untuk pemilihan.

Setiap penawaran juga membayar biaya permintaan sekitar 0,73 GRAM yang tidak dikembalikan. Porsi imbalan validator, biaya peminjam, dan batas bawah pool bukan bagian dari penawaran: treasury mengisinya ketika penawaran tiba, dan penawaran menyimpan nilai saat ia dibuat.

Setiap alamat hanya bisa punya satu penawaran per putaran. Mengirim penawaran baru menggantikan yang lama, dan penawaran tidak bisa ditarik. Perubahan mengikuti aturan ini:

- **Jaminan hanya bisa bertambah.** Yang dilampirkan pada perubahan ditambahkan ke jaminan, dikurangi biaya perubahan itu.
- **Satu perubahan berbiaya sekitar 0,02 GRAM**, bukan biaya permintaan lagi. Jika perubahan itu memundurkan penutupan, ia juga membayar sebagian biaya permintaan untuk waktu yang ditambahkannya, paling banyak satu biaya permintaan penuh secara keseluruhan.
- **Tarif kursi tidak pernah bisa turun.** Tawarkan hanya yang bersedia Anda bayar.
- **Dalam 15 menit terakhir sebelum penawaran ditutup**, setiap perubahan harus menaikkan tarif kursi sedikitnya 1 GRAM per sejuta GRAM yang dipinjamkan. Setiap penawaran yang terlambat memundurkan penutupan, jadi ini bisa berlangsung sampai pinjaman dipilih.
- **Pinjaman boleh diperkecil**, kecuali dalam 15 menit terakhir sebelum pinjaman dipilih.

Treasury menolak perubahan yang melanggar aturan ini. GRAM yang dilampirkan kembali dikurangi sedikit gas, dan penawaran sebelumnya tetap seperti semula. Setelah penutupan, treasury tidak menerima penawaran maupun perubahan apa pun.

Treasury menyimpan paling banyak 100 penawaran per putaran. Ketika penawaran baru membuatnya menjadi 101, penawaran berperingkat terendah langsung dibuang, bahkan jika itu penawaran baru tersebut: penawaran itu mendapat jaminannya kembali, dan biaya permintaannya tetap ditahan.

Treasury menolak penawaran jika:

- penawaran tidak berasal dari alamat basechain;
- pesan stake bertanda tangan menetapkan faktor stake maksimum di bawah faktor jaringan (saat ini 4,5);
- tarif kursinya di bawah tarif kursi minimum, saat ini 50 GRAM per sejuta GRAM yang dipinjamkan;
- tarif kursinya 3.906,25 GRAM per sejuta atau lebih (biaya kursi sebuah pinjaman harus kurang dari 1/256 pinjaman);
- pinjamannya kurang dari 700.000 GRAM;
- pinjaman ditambah jaminan lebih dari batas atas stake, atau kurang dari stake minimum jaringan (sekitar 300.001 GRAM). Batas atasnya adalah yang terkecil dari 4,5 kali pinjaman minimum, stake maksimum jaringan, dan stake maksimum yang ditetapkan governor: saat ini 3.000.000 GRAM;
- jaminannya tidak menutup batas bawah pool, batas bawah burn sebesar 1 GRAM, biaya kursi, dan denda terbesar yang bisa dikenakan jaringan (saat ini 101 GRAM);
- treasury sedang dihentikan.

Misalnya, penawaran untuk pinjaman 900.000 GRAM dengan biaya kursi 46,8 GRAM memerlukan jaminan minimal 555,4521 + 1 + 46,8 + 101 = 704,2521 GRAM. Angka 555,4521 adalah batas bawah pool: 617,169 GRAM per sejuta pada 900.000 GRAM, dibulatkan ke atas. Batas bawah mengikuti tingkat imbalan pinjaman terbaru, sehingga angkanya berubah dari putaran ke putaran.

## Tarif kursi

Tarif kursi adalah biaya kursi sebuah penawaran dibagi pinjamannya, ditulis dalam GRAM per sejuta GRAM yang dipinjamkan. Biaya kursi 100 GRAM pada pinjaman 1.000.000 GRAM berarti tarif kursi 100 GRAM per sejuta; biaya yang sama pada 2.000.000 GRAM berarti 50 per sejuta.

- **Menentukan peringkat penawaran.** Tarif kursi tertinggi dilayani lebih dulu.
- **Punya batas minimum.** Governor menetapkan tarif kursi minimum, saat ini 50 GRAM per sejuta. Penawaran di bawahnya ditolak.
- **Dibayarkan kepada Hipo, setelah pool.** Saat penyelesaian, biaya kursi dibayar setelah bagian pool dan burn, sehingga tidak pernah mengurangi apa yang diterima staker.
- **Hanya menghitung pinjaman.** Top-up, yang dijelaskan di bawah, tidak membayar biaya kursi, jadi pemenang yang mendapat top-up membayar biaya kursinya atas pinjaman yang ia minta.
- **Minimumnya tidak berubah selama penawaran.** Governor hanya bisa mengubah tarif kursi minimum di antara penutupan dan awal sebuah putaran.

Validator hanya menawar pada tarif kursi. Pendapatan pool sendiri dari sebuah pinjaman ditentukan oleh porsi imbalan dan batas bawah pool, yang tidak bisa diubah oleh tawaran mana pun, jadi ketika validator saling mengungguli, APY staker tidak berubah.

## Cara pinjaman dipilih

**Berapa yang bisa dipinjamkan sebuah putaran.** Treasury mulai dari saldonya dan menyisihkan cadangan penyimpanan, seluruh jaminan, biaya permintaan, serta GRAM yang disisihkan untuk unstake yang tertunda. Lalu putaran dibatasi sekitar dua pertiga dari GRAM yang ditahan putaran ini dan putaran sebelumnya bersama-sama, supaya dua bagian pool tetap berukuran hampir sama.

**Urutan.** Penawaran diurutkan menurut tarif kursi, tertinggi dulu. Jika sama, pinjaman yang lebih kecil didahulukan (pinjaman dibandingkan dalam kelipatan sekitar 1.100 GRAM), lalu alamat yang lebih kecil.

**Penelusuran.** Treasury menelusuri daftar dari atas:

- penawaran yang muat dalam sisa dipinjami penuh;
- penawaran pertama yang tidak muat mendapat sisanya, jika sisa itu setidaknya sebesar pinjaman minimum 700.000 GRAM. Batas bawah pool dan biaya kursinya diperkecil sesuai bagian yang didapat, dan tidak ada yang tersisa setelahnya;
- jika sisanya kurang dari pinjaman minimum, penawaran itu dikembalikan, begitu juga, pada umumnya, setiap penawaran di bawahnya, karena tidak ada yang bisa lebih kecil dari pinjaman minimum.

**Top-up.** Jika masih ada GRAM setelah penelusuran, sisa itu dibagikan kepada para pemenang sebanding dengan pinjaman mereka. Top-up sebuah pinjaman paling banyak sebesar pinjaman itu sendiri, dan pinjaman, top-up, dan jaminan bersama-sama tidak melewati batas atas stake. Top-up di-stake dan mendapat imbalan bersama pinjaman, tetapi tidak membayar biaya kursi dan tidak ditutup oleh batas bawah pool.

## Jika penawaran menang

Treasury membuat kontrak pinjaman untuk peminjam di masterchain dan mengirimkan pinjaman, top-up, dan jaminan ke sana. Kontrak itu hanya bisa meneruskan stake ke elector jaringan, memintanya kembali, dan mengembalikan hasilnya ke treasury. Peminjam tidak pernah memegang pinjaman itu, sehingga tidak bisa memindahkannya ke tempat lain.

Peminjam menjalankan validator untuk putaran itu. Ketika stake kembali, treasury menyelesaikan pinjaman putaran itu bersama-sama, sehingga peminjam dibayar beberapa menit setelah stake-nya sendiri kembali. Jika elector belum bisa membayar kembali satu pinjaman dalam putaran itu, setiap pinjaman putaran itu menunggu (lihat di bawah). Imbalannya adalah yang kembali dikurangi pinjaman, top-up, jaminan, dan biaya pemulihan yang kecil. Imbalan dibayarkan dengan urutan ini:

1. **Bagian pool**: imbalan dikurangi porsi imbalan peminjam (saat ini 2,745%), atau batas bawah pool jika lebih besar. Dibatasi sebesar imbalan ditambah jaminan. Batas bawah pool dihitung oleh treasury, tidak ditetapkan governor: yaitu bagian pool dari yang lebih tinggi di antara dua tingkat imbalan terakhir yang diperoleh pinjaman yang sudah diselesaikan, per GRAM yang dipinjamkan. Nilainya bergerak saat putaran diselesaikan, paling banyak naik 25% atau turun 10%, dan governor dapat mengaturnya ulang. Penawaran mempertahankan batas bawah saat penawaran itu dibuat. Pinjaman terpilih yang imbalannya dalam jarak satu denda dari hasil terbaik putaran itu membayar paling sedikit sembilan persepuluh dari batas bawah, bukan seluruhnya (lihat di bawah).
2. **Biaya peminjam**: saat ini setengah dari porsi imbalan peminjam, dan paling sedikit 1 GRAM, dikirim ke burner yang membeli HPO lalu mem-burn-nya.
3. **Biaya kursi**: dibayarkan kepada Hipo, dari sisanya.
4. **Sisanya**: apa pun yang tersisa, termasuk sisa jaminan, kembali kepada peminjam.

**Jika peminjam didenda**, jaringan menahan denda dari yang dikembalikannya, sehingga imbalan menjadi lebih kecil sebelum dibagi. Treasury membandingkan imbalan setiap pinjaman terpilih dengan imbalan terbaik per GRAM yang di-stake di antara pinjaman terpilih putaran itu. Jika imbalan sebuah pinjaman kurang dari itu melebihi toleransi 2 GRAM ditambah 1 GRAM per sejuta yang di-stake, treasury membebankan selisihnya ke jaminan peminjam, paling banyak sebesar satu denda jaringan. Bagian pool dan burn lalu tetap seperti tanpa denda. Batas bawah pool dibebaskan untuk pinjaman terpilih yang kekurangannya tidak lebih dari toleransi atau satu denda, tetapi pinjaman seperti itu tetap membayar paling sedikit sembilan persepuluh dari batas bawah.

Jika denda lebih besar dari seluruh imbalan, kerugian diambil dari jaminan lebih dulu, lalu batas bawah pool, batas bawah burn, dan biaya kursi dibayar dari sisa jaminan itu. Bagian kerugian yang tidak bisa ditutup jaminan ditambahkan ke penghitung defisit treasury. Nilai tukar hGRAM tidak turun karenanya, tetapi kerugiannya nyata: saldo treasury tetap kurang sampai governor mengisinya kembali dan mengosongkan penghitung.

**Jika peminjam tidak terpilih**, elector mengembalikan stake bersama stake yang lain, pada waktu yang biasa. Peminjam tetap membayar batas bawah pool, batas bawah burn 1 GRAM, dan biaya kursi dari jaminannya, sehingga menahan pinjaman yang tidak menghasilkan apa pun merugikan peminjam.

**Jika elector belum bisa membayar kembali sebuah stake**, treasury mengembalikan pinjaman ke antrean dan menunggu, alih-alih mencatat kerugian. Selama putaran dalam pemulihan, halter atau governor dapat meminta elector lagi, dan membayar pesan itu. Pinjaman lain dalam putaran itu menunggu pembayarannya sampai yang terakhir menjawab. Hanya governor yang dapat menyerah pada sebuah putaran. Setelah itu, pinjaman yang masih tak dapat dibayar kembali oleh elector diselesaikan sebagai kerugian.

## Jika penawaran kalah

Penawaran yang tidak mendapat pinjaman menerima seluruh jaminannya kembali, dikirim segera setelah pinjaman dipilih, biasanya sekitar 2,5 jam sebelum putaran dimulai. Biaya permintaan ditahan. Penawaran yang ditolak treasury saat tiba akan langsung dipantulkan kembali, dikurangi gas jaringan, jika dikirim sebagai pesan yang bisa dipantulkan.

## Siapa yang menetapkan aturan

Governor dapat mengubah tarif kursi minimum hanya di antara penutupan dan awal sebuah putaran, sehingga perubahan berlaku mulai lelang berikutnya. Alamat yang menerima biaya kursi dapat diubah kapan saja. Governor dapat mengubah porsi imbalan dan biaya peminjam kapan saja, dan perubahan hanya berlaku untuk penawaran yang dibuat sesudahnya. Hanya governor yang menetapkan pinjaman minimum dan stake maksimum, bersama-sama dan kecuali di antara penutupan dan awal sebuah putaran. Batas bawah pool tidak punya pengaturan: nilainya mengikuti tingkat imbalan pinjaman, dan governor dapat mengatur ulang tingkat itu. Halter dapat mengubah batas yang menjaga kedua bagian pool tetap berukuran dekat, dan dapat memulai ulang pemulihan atau penyelesaian yang macet.

## Ikut serta

[Program peminjam](https://github.com/HipoFinance/borrower) open-source Hipo menawar untuk validator di setiap putaran. Program ini tidak mengirim apa pun sampai validator menetapkan jumlah tertinggi yang ia setujui untuk dibayar per sejuta GRAM yang dipinjamkan. README-nya menjelaskan cara penawaran diberi peringkat dan cara menentukan harga sebuah penawaran. Untuk pengaman seputar peminjaman, lihat [Validator & Marketplace](/docs/introduction/how-does-hipo-work/validators/).

Rilis baru, peningkatan treasury, dan perubahan aturan diumumkan di channel Telegram untuk peminjam, [@HipoBorrowers](https://t.me/HipoBorrowers). Ajukan pertanyaan Anda di grup peminjam, [@HipoBorrowersChat](https://t.me/HipoBorrowersChat). Setiap pesan di sana berbiaya 1 Telegram Star untuk mencegah spam.
