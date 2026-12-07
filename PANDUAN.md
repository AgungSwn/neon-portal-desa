# Panduan Pindah Portal Desa ke Neon + Vercel (Gratis)

Panduan ini untuk orang awam. Ikuti berurutan. Perkiraan waktu: 30–45 menit.

**Hasil akhirnya:**

- Data akun portal dan pengaturan pindah dari Google Sheets ke **PostgreSQL di Neon** (gratis).
- Portal berjalan di **Vercel** (gratis), dengan alamat seperti `https://portal-desa.vercel.app`.
- Tampilan dan cara pakai **sama persis**. Username dan password semua akun tetap sama.
- Portal sekarang bisa membuka aplikasi yang sudah di Vercel (mis. Aplikasi Jamaah) **dan** yang masih di Apps Script (mis. Musyawarah).

> Yang perlu disiapkan: akun Neon, GitHub, dan Vercel (sudah ada dari Aplikasi Jamaah), dan berkas `portal-vercel.zip` dari Claude.

---

## Langkah 0 (boleh dikerjakan sekarang). Perbaikan cepat Portal lama

Kalau Portal lama (Apps Script) ingin langsung bisa membuka Aplikasi Jamaah versi Vercel, sebelum pindah:

1. Buka Google Sheets **App Portal Desa**, lalu **Ekstensi → Apps Script**.
2. Buka berkas **Code.gs**. Hapus semua isinya, lalu tempel seluruh isi berkas `gas/Code.gs` dari zip.
3. Buka berkas **Index.html**. Hapus semua isinya, lalu tempel seluruh isi berkas `html/Index.html` dari zip.
4. Klik **Simpan** (ikon disket).
5. Klik **Terapkan → Kelola deployment → ikon pensil → Versi: Versi baru → Terapkan**.
6. Buka Portal, masuk sebagai admin, buka menu **Pengaturan**, isi **Alamat Aplikasi Jamaah** dengan
   `https://aplikasi-jamaah-two.vercel.app/exec`, lalu simpan.

Yang berubah di kode hanya pemeriksaan alamat: sekarang alamat `https://….vercel.app` diterima, selain alamat Apps Script `…/exec`. Kode yang sama ini juga dipakai di versi Vercel.

## Langkah 1. Buat database di Neon

1. Buka **https://console.neon.tech** dan masuk (akun yang sama dengan Aplikasi Jamaah).
2. Klik **New Project**.
   - **Project name:** `portal-desa`
   - **Region:** **AWS Asia Pacific (Singapore)**.
   - Klik **Create project**.
   Proyek terpisah ini punya kuota gratis sendiri, jadi tidak mengurangi jatah Aplikasi Jamaah.
3. Klik tombol **Connect** (kanan atas). Pastikan **Connection pooling** menyala.
4. Salin alamat koneksi (bentuknya `postgresql://neondb_owner:xxxx@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`).
   Simpan sementara di Notepad. **Rahasia, jangan dibagikan.**
   Pastikan ini alamat dari proyek **portal-desa**, bukan dari proyek Aplikasi Jamaah.

Tabel dibuat otomatis oleh aplikasi saat pertama kali dibuka.

## Langkah 2. Taruh kode di GitHub

1. Di **https://github.com**, klik **+ → New repository**.
   - **Repository name:** `portal-desa`
   - Pilih **Private**, lalu **Create repository**.
2. Ekstrak (unzip) `portal-vercel.zip` di komputer.
3. Di halaman repository baru, klik **uploading an existing file**.
4. Pilih **semua isi** folder hasil ekstrak (folder `api`, `lib`, `gas`, `html`, `sql`, `alat`, dan berkas `package.json`, `package-lock.json`, `vercel.json`, `PANDUAN.md`, `README.md`, `.gitignore`), seret ke halaman GitHub, lalu klik **Commit changes**.

> `package.json` dan `vercel.json` harus langsung di halaman utama repository, bukan di dalam folder lain.

## Langkah 3. Siapkan 2 kunci rahasia

| Nama | Isi |
|---|---|
| `KUNCI_PORTAL` | Kunci SSO yang **sama** dengan yang sudah dipasang di Aplikasi Jamaah di Vercel. Cara mengambilnya: Vercel → proyek **aplikasi-jamaah** → **Settings → Environment Variables** → klik ikon mata di `KUNCI_PORTAL` → salin. |
| `IMPOR_KUNCI` | Kata acak minimal 16 karakter, misalnya `impor-portal-8Hn3qT6vXc`. Dipakai sekali saja untuk memindah data. |

> **Hati-hati saat menempel.** Dulu nilai yang ditempel ikut membawa spasi atau baris baru di ujungnya sehingga gagal. Untuk `IMPOR_KUNCI`, **ketik** langsung (jangan tempel). Untuk `KUNCI_PORTAL` dan `DATABASE_URL` yang panjang, setelah menempel tekan tombol **End** lalu pastikan tidak ada spasi di ujung. (Aplikasi ini juga sudah otomatis membuang spasi di ujung, tapi lebih aman dicek.)

## Langkah 4. Pasang Portal di Vercel

1. Buka **https://vercel.com** → **Add New… → Project**.
2. Klik **Import** di sebelah `portal-desa`. Bila tidak muncul, klik **Adjust GitHub App Permissions** dan izinkan repository tersebut.
3. **Framework Preset:** **Other**.
4. Buka **Environment Variables** dan tambahkan 3 baris (Name lalu Value):
   - `DATABASE_URL` = alamat koneksi Neon dari Langkah 1
   - `KUNCI_PORTAL` = dari Langkah 3
   - `IMPOR_KUNCI` = dari Langkah 3
5. Klik **Deploy**, tunggu sekitar 1 menit.
6. **Continue to Dashboard**. Alamat Portal tertulis di **Domains**, misalnya `https://portal-desa.vercel.app`.
7. Buka alamat itu. Bila muncul layar login Portal, aplikasi sudah jalan. Login belum bisa karena data belum dipindah. Lanjut ke Langkah 5.

## Langkah 5. Pindahkan data dari Google Sheets

1. Buka Google Sheets **App Portal Desa** → **Ekstensi → Apps Script** (proyek Portal lama).
2. Di kiri, klik **+** di samping **File → Skrip**. Beri nama `Ekspor_ke_Neon`.
3. Hapus isi bawaannya, tempel seluruh isi berkas `alat/Ekspor_ke_Neon.gs` dari zip.
4. Ubah dua baris di atas:
   - `NEON_ALAMAT` = alamat **Vercel Portal** Anda, misalnya `'https://portal-desa.vercel.app'` (**bukan** alamat database Neon).
   - `NEON_KUNCI` = isi `IMPOR_KUNCI` dari Langkah 3.
5. Klik **Simpan**.
6. Di bagian atas pilih fungsi **eksporKeNeon**, klik **Jalankan**. Bila diminta izin, klik **Tinjau izin → pilih akun → Lanjutan → Buka (tidak aman) → Izinkan**.
7. Tunggu sampai log menulis **SELESAI**, lalu cocokkan jumlah baris "Di Google Sheets" dengan "Tersimpan di Neon".

Aman dijalankan ulang: data di Neon dikosongkan dulu lalu diisi lagi.

## Langkah 6. Coba Portal baru

1. Buka alamat Portal Vercel, login dengan username dan password **yang biasa**.
2. Buka **Pengaturan**, pastikan alamat ketiga aplikasi benar:
   - Jamaah: `https://aplikasi-jamaah-two.vercel.app/exec`
   - Musyawarah: alamat Apps Script `…/exec` (sampai nanti dipindah ke Vercel)
   - Keuangan: alamat Vercel atau Apps Script yang dipakai sekarang
   Klik **Simpan**.
3. Klik kartu **Data Jamaah**. Aplikasi Jamaah harus terbuka dan langsung masuk sesuai peran.
   Bila muncul "Tiket masuk tidak sah", berarti `KUNCI_PORTAL` di proyek Vercel Portal dan Jamaah berbeda. Samakan, lalu **Redeploy**.

## Langkah 7. Matikan fitur impor

1. Vercel → proyek **portal-desa** → **Settings → Environment Variables** → hapus `IMPOR_KUNCI`.
2. **Deployments** → titik tiga di deployment teratas → **Redeploy**.

## Langkah 8. Alihkan alamat Portal lama

Supaya bookmark dan link lama otomatis membuka Portal baru:

1. Di proyek Apps Script Portal lama, buka **Code.gs**, cari `function doGet()` dan ubah menjadi `function doGetLama()`.
2. Tambah berkas skrip baru `Pengalihan_Lama`, tempel isi `alat/Pengalihan_Lama.gs`, isi `ALAMAT_BARU` dengan alamat Portal Vercel.
3. **Terapkan → Kelola deployment → ikon pensil → Versi baru → Terapkan**.

---

## Catatan

- Setelah pindah, **ubah akun dan pengaturan lewat Portal baru**. Google Sheets tidak ikut berubah lagi.
- Semua pengguna perlu login ulang satu kali (sesi login lama tidak ikut dipindah).
- Melihat data di Neon: **SQL Editor** → `SELECT * FROM v_akun;` atau `SELECT * FROM v_pengaturan;`
- Lupa password admin: jalankan perintah berikut di Neon SQL Editor untuk mengembalikan password `admin` menjadi `admin123`, lalu segera ganti lewat menu Akun:
  ```sql
  UPDATE baris SET nilai = jsonb_set(jsonb_set(jsonb_set(nilai, '{2}', '"h$b4b48136df6248f38b12930410c0bf536c4db5fe686f517a3694cac50bcd5608"'), '{3}', '"x"'), '{4}', 'true'), seq = nextval('seq_ubah')
  WHERE lembar = 'Akun' AND nilai->>0 = 'admin';
  UPDATE lembar SET versi = currval('seq_ubah') WHERE nama = 'Akun';
  ```
