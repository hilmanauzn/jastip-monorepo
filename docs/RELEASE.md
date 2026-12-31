# Rilis manual platform jastip

PR ini bukan migrasi POS. Jangan arahkan aplikasi baru ke database lama. Jangan jalankan `db push`, `seed` atau migrasi saat startup. Seed menghapus data. Setiap migrasi, perubahan konfigurasi layanan dan deploy memerlukan izin Bos tersendiri.

## Sebelum merge

1. Catat SHA, image, alamat layanan, nama database dan bucket lama. Pastikan Render tidak melakukan auto-deploy. Putuskan integrasi Git otomatis kedua proyek Vercel dan periksa hook lain. Konfigurasi repo saja tidak mengubah pengaturan proyek yang sudah berjalan. Jangan merge sebelum pemeriksaan ini selesai.
2. Jalankan workflow `Verify release candidate` secara manual untuk SHA yang sama. Workflow hanya membangun, tidak menerbitkan. Periksa `pnpm harness`, Playwright, transaksi paralel PostgreSQL dan startup image sebagai pengguna non-root. Tunda rilis jika satu langkah gagal.
3. Buat backup konsisten database POS dan file unggahan. Catat waktu, versi, lokasi, checksum dan akses pemulihan. Pulihkan ke database dan bucket terpisah, lalu bandingkan jumlah baris, total order, sampel file dan login. Jangan menimpa sumber. Simpan hasil uji pemulihan dan waktu yang diperlukan.

## Database dan cutover

1. Siapkan database PostgreSQL baru yang kosong dengan kredensial terpisah. Verifikasi host, nama database dan isi katalog bersama operator kedua. Jangan gunakan koneksi POS. Tidak ada pemetaan otomatis data POS. Jika data lama perlu dipindahkan, minta persetujuan untuk pemetaan, rekonsiliasi dan uji terpisah.
2. Setelah izin migrasi, gunakan koneksi langsung khusus migrasi. Tinjau SQL dalam `packages/shared-types/prisma/migrations` sesuai urutan: baseline platform, partial unique index dan CHECK, batas status, lalu `20261230120300_staff_session_version`. Terapkan dengan `prisma migrate deploy` dari `packages/shared-types` sebagai pekerjaan terpisah. Verifikasi riwayat migrasi, delapan indeks parsial, CHECK, JSONB dan hak akses. Jangan lanjut jika ada kegagalan. Akun aplikasi hanya perlu akses data, bukan DDL.
   Setelah migrasi staff, terapkan `20261231120000_customer_session_version`. Pastikan `users.session_version` tetap bertipe integer, wajib diisi, dengan nilai awal 0. Staff dengan token tanpa versi perlu login ulang. Uji penolakan token lama setelah suspend dan aktivasi ulang staff.

   Terapkan `20261231120100_checkout_attempt` setelah migrasi customer. Pastikan kedua kolom hash checkout tersedia dan indeks unik `orders_checkout_attempt_hash_key` aktif. Order lama tetap valid dengan nilai null. Rilis storefront dan backend bersama. Checkout lama tanpa `attemptKey` mendapat `400`. Muat ulang storefront sebelum mencoba lagi.
   Hentikan API lama sebelum menerapkan `20261231120200_customer_login_sequence`. Migrasi mengganti nama `customers.session_version` menjadi `revoked_through` dan menambah `login_sequence`. Pastikan kedua kolom wajib diisi dan `login_sequence > revoked_through` untuk data hasil migrasi. API baru menolak skema tanpa kedua kolom. Customer perlu login ulang karena token lama tidak memuat `loginSequence`. Uji logout dari dua perangkat dan pastikan login yang lebih baru tetap aktif.
   Untuk dekoder bukti, periksa versi Node di image aktual. Pada Node 20, `pdfjs-dist` memerlukan 20.19.0 atau lebih baru. Uji unggah PNG, JPEG, WebP dan PDF dengan pengguna non-root sebelum rilis.
3. Siapkan `DATABASE_URL` baru, `JWT_SECRET`, `CORS_ORIGIN`, domain platform, R2 privat dan URL publik khusus objek publik. Tetapkan `TRUST_PROXY` hanya ke alamat atau CIDR proxy yang dipercaya dan pastikan proxy menambahkan IP klien. Tanpa konfigurasi, Express hanya memakai IP koneksi langsung. Pembatas tracking berlaku per tenant dan IP dalam satu proses. Restart menghapus hitungan. Gunakan penyimpanan bersama sebelum menambah instance.
   Setelah izin bootstrap, periksa kembali target bersama operator kedua. Gunakan build backend yang sama dengan rilis. Dari `apps/backend`, jalankan `node dist/bootstrap-super-admin.js --empty-platform` sekali sebelum membuka trafik. Alirkan JSON dari pengelola rahasia melalui stdin. Isi `email`, `name` dan `password` acak sepanjang 16 karakter atau lebih, maksimal 72 byte. Jangan tulis rahasia di argumen, log, riwayat shell atau repo. Perintah menolak platform yang sudah memiliki user atau tenant. Jangan gunakan seed. Jika gagal, hentikan rilis dan periksa target tanpa menghapus data.

   Login lewat dashboard dan periksa akses daftar tenant sebagai Super Admin. Uji logout dan login ulang sebelum membuka trafik. Logout staff atau pencabutan membership mengakhiri sesi di semua perangkat dan tenant akun tersebut.
4. Matikan pencatatan URL mentah, query, header dan body di proxy, hosting dan analitik. Token order dan tracking ada di URL. Uji API dan dua frontend pada alamat terpisah. Verifikasi kesehatan, login, katalog, akses lintas tenant, unggahan privat, receipt dan tracking. Pastikan `NEXT_PUBLIC_API_URL` menunjuk API baru saat build.
5. Setelah izin deploy, hentikan penulisan saat peralihan, ambil backup terakhir, lalu alihkan trafik ke versi yang telah diuji. Pantau error, order, pembayaran dan unggahan. Jangan jalankan dua versi pada database yang sama.

## Risiko privasi undangan

Admin dapat menambah akun yang sudah ada lewat email tanpa konfirmasi penerima. Setelah membership aktif, admin dapat melihat nomor HP anggota sesuai kontrak. Ini membuka risiko pencarian data lewat undangan sepihak. Jangan ubah alur tanpa keputusan Bos. Pertimbangkan persetujuan penerima sebelum membuka akses HP.

## Rollback

Hentikan penulisan dan simpan snapshot database serta objek baru. Jika belum ada order baru, kembalikan trafik, konfigurasi dan image lama ke database serta bucket POS yang tidak diubah. Jika sudah ada transaksi baru, jangan hilangkan atau salin otomatis ke POS. Rekonsiliasi order, pembayaran dan bukti dengan operator, lalu minta keputusan Bos sebelum membuka kembali penulisan. Jika pemulihan diperlukan, pulihkan backup ke tujuan baru dan verifikasi sebelum mengalihkan trafik. Jangan gunakan migrasi balik destruktif.
