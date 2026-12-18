---
title: 'Validator'
description: "Cara Hipo meminjamkan GRAM yang di-stake ke validator: lelang biaya kursi tanpa izin, pemilihan penawaran terbaik otomatis, pengaman smart contract, dan jaminan validator."
---

## Meminjamkan token GRAM ke validator

1. **Model validator tanpa izin**: Hipo meminjamkan GRAM yang di-stake kepada validator melalui model terbuka — validator mana pun bisa menawar, tanpa persetujuan dari Hipo.
2. **Model lelang validator**: pada setiap putaran validasi, validator menawar untuk meminjam GRAM yang di-stake dengan mengajukan biaya kursi per GRAM yang dipinjam, yang akan mereka bayarkan kepada Hipo. Kontrak Hipo mengurutkan penawaran menurut biaya kursi per GRAM yang dipinjam dan meminjamkan kepada yang tertinggi lebih dulu. Staker mendapat porsi imbalan yang ditetapkan protokol dari imbalan setiap pinjaman, dan tidak pernah kurang dari batas bawah pool per GRAM yang dipinjamkan, yang ditetapkan governor (570 GRAM per sejuta GRAM yang dipinjamkan sejak 17 Desember 2026). APY mereka tidak naik ketika validator saling mengungguli: APY mengikuti imbalan jaringan, porsi imbalan, dan batas bawah pool. Lelang langsung dan pinjaman yang sedang berjalan ada di [halaman peminjaman](/borrowing/).
3. **Proses yang aman**: Semua proses, termasuk peminjaman GRAM yang di-stake dan pembagian imbalan, dijalankan dengan aman melalui smart contract Hipo. Protokol ini telah menjalani [audit keamanan](https://github.com/HipoFinance/audits) untuk memastikan integritas dan keamanan dana pengguna.
4. **Jaminan validator**: validator yang meminjam harus mengunci GRAM miliknya sendiri yang menutup batas bawah pool, burn biaya peminjam, biaya kursi, dan penalti slashing maksimum untuk putaran tersebut. Penalti diambil dari jaminan itu, bukan dari GRAM yang di-stake.

<figure><img src="/docs/images/introduction-how-does-hipo-work-validators-1.jpg" alt="Diagram: protokol Hipo meminjamkan GRAM ke validator, yang melakukan validasi di TON dan mengembalikan GRAM beserta imbalan staking."></figure>
