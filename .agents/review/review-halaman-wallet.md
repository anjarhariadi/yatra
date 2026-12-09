# Review Halaman List Wallet

1. Absennya Indikator Pembaruan Terakhir dan Aksi Cepat (Core Workflow Friction)

Masalah: Yatra dirancang untuk pembaruan saldo secara periodik (mingguan atau bulanan), tetapi setiap baris wallet hanya menampilkan nama, kategori, dan nominal saldo terakhir. Pengguna tidak dapat melihat wallet mana yang saldonya sudah kedaluwarsa (stale) tanpa membuka halaman detail satu per satu. Jika pengguna memiliki 14 wallet, proses pembaruan rutin membutuhkan minimal 28 kali perpindahan halaman atau klik.

Solusi: Tambahkan metadata waktu pembaruan terakhir di bawah nama wallet atau di bawah nominal saldo dengan format relatif yang ringkas (misalnya, diperbarui 3 hari lalu). Berikan warna penanda amber apabila saldo belum diperbarui lebih dari 14 atau 30 hari. Tambahkan juga tombol aksi cepat (ikon edit saldo) di sisi kanan baris saat kursor diarahkan (hover) pada desktop atau melalui tombol sekunder pada mobile agar pengguna dapat memperbarui saldo lewat modal ringkas tanpa meninggalkan halaman daftar.

2. Inkonsistensi Wadah Ikon dan Keseimbangan Visual Kiri

Masalah: Ikon pada tiap wallet memiliki perlakuan visual yang tidak seragam. Logo Ajaib, GoPay, ShopeePay, dan DANA berada di dalam kotak berwarna penuh, sedangkan logo Bank BSI, Cash, Emas, dan Bank BCA berupa gambar transparan tanpa wadah yang melayang langsung di atas latar kartu. Pada tiga entri Hutang, hanya terdapat huruf inisial H berukuran kecil tanpa latar belakang sehingga menyisakan ruang kosong yang tidak seimbang di sisi kiri.

Solusi: Terapkan wadah ikon standar berukuran 40x40 piksel dengan sudut membulat (border-radius: 8px) untuk seluruh item. Tempatkan logo berlatar transparan di dalam kotak putih atau krem terang dengan garis tepi tipis (1px solid) dan padding internal yang seragam. Untuk wallet tanpa logo seperti kategori Hutang, gunakan latar belakang lingkaran atau persegi tumpul berwarna lembut dengan inisial huruf yang terpusat secara optik.

3. Lemahnya Penanda Interaksi (Click Affordance) pada Kartu Daftar

Masalah: Setiap baris wallet menggunakan warna latar yang sangat dekat dengan warna kanvas utama tanpa garis tepi (border), bayangan (shadow), maupun ikon panah arah (chevron) di sisi kanan. Hal ini membuat baris daftar terlihat seperti spanduk informasi statis alih-alih elemen yang dapat diklik menuju halaman detail.

Solusi: Tambahkan garis tepi tipis 1 piksel dengan kontras yang lembut di sekeliling setiap kartu. Pada tampilan desktop, terapkan efek transisi saat kursor diarahkan (hover) berupa perubahan warna latar kartu menjadi sedikit lebih terang, penggelapan garis tepi, dan munculnya ikon panah kanan (chevron) di ujung kanan nominal saldo. Pada tampilan mobile, pertahankan ikon panah kanan berukuran kecil dengan opasitas rendah sebagai petunjuk navigasi.

4. Posisi Ringkasan Total Saldo di Bagian Paling Bawah

Masalah: Informasi Total (14) sebesar Rp 49.020.953 diletakkan di bagian paling bawah daftar. Pada layar desktop maupun mobile, pengguna harus menggulir (scroll) hingga akhir halaman hanya untuk mengetahui total aset keseluruhan, sementara teks penghitung 14/14 shown terpisah jauh di sudut kiri atas.

Solusi: Pindahkan ringkasan total saldo ke bagian atas daftar dalam bentuk kartu ringkasan utama (summary header) yang menampilkan Total Saldo Terfilter, jumlah wallet aktif, serta ringkasan distribusi cepat (misalnya porsi Uang Dingin dibandingkan Dana Darurat). Dengan demikian, informasi finansial paling krusial langsung terbaca begitu halaman dibuka tanpa perlu menggulir layar.

5. Ketidaksinkronan Metadata Filter dan Perhitungan Kategori Hutang

Masalah: Panel filter di sisi kanan desktop menyediakan penyaringan berdasarkan Category dan Type (Uang Dingin, Uang Panas, Dana Darurat). Namun, label Type tersebut tidak pernah ditampilkan pada kartu wallet sehingga pengguna tidak dapat memverifikasi tipe tiap wallet secara visual. Selain itu, tiga entri Hutang (Hutang Kang Agus, Hutang Kang Ito, dan Hutang Uyun) dijumlahkan secara positif ke dalam total aset Rp 49.020.953 tanpa pembeda tanda atau warna.

Solusi: Tampilkan label Type sebagai teks metadata sekunder di samping badge kategori (misalnya, Digital Assets . Uang Dingin) agar konsisten dengan opsi filter yang tersedia. Untuk kategori Hutang, perjelas semantik pencatatannya. Jika entri tersebut merupakan piutang (uang pengguna yang dipinjam orang lain), pisahkan perhitungannya dari kas likuid pada ringkasan atas. Jika merupakan kewajiban (utang pengguna), tampilkan nominal dengan tanda minus dan warna merah kecokelatan serta kurangkan dari total kekayaan bersih.

6. Ergonomi Filter, Pencarian, dan Navigasi pada Desktop dan Mobile

Masalah: Pada tampilan desktop, panel filter di sisi kanan akan ikut tergulir atau posisinya berjauhan dari daftar utama saat layar lebar, dan belum tersedia kolom pencarian nama wallet. Pada tampilan mobile, tombol filter hanya berupa ikon corong kecil tanpa keterangan teks, sementara kontrol pengurutan (Sort) tersembunyi sepenuhnya di balik tombol tersebut.

Solusi: Tambahkan kolom pencarian ringkas (Cari wallet...) sejajar dengan bar kontrol atas pada desktop maupun mobile agar pencarian di atas 10 akun menjadi instan. Pada desktop, terapkan CSS position: sticky pada panel filter kanan dan tambahkan tombol Reset Filter apabila ada chip yang aktif. Pada mobile, ubah tombol ikon corong menjadi tombol pill berlabel Filter & Urutkan yang menampilkan indikator jumlah filter aktif, serta buka opsi penyaringan menggunakan laci bawah (bottom sheet) yang mudah dijangkau ibu jari.

7. Kontras Warna Teks Sekunder dan Keterbacaan Angka Total

Masalah: Palet warna krem hangat sudah memberikan karakter visual yang khas, tetapi teks sekunder seperti subjudul Manage your wallets, label 14/14 shown, dan judul bagian filter memiliki rasio kontras yang rendah terhadap latar belakang krem. Warna hijau terang pada angka Rp 49.020.953 juga tampak agak menyilaukan di atas latar beige.

Solusi: Pertahankan palet krem hangat sebagai identitas utama, tetapi gelapkan nilai warna teks sekunder hingga mencapai rasio kontras minimal 4.5:1 sesuai standar aksesibilitas WCAG AA. Ubah warna hijau pada angka total menjadi hijau hutan yang lebih pekat (misalnya kode warna #15803D) agar tetap membedakan angka total secara jelas tanpa mengurangi kenyamanan mata.