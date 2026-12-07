# Portal Desa Candi Badut — versi Vercel + Neon (PostgreSQL)

Kode Apps Script lama (folder `gas/` dan `html/`) dijalankan apa adanya di Vercel.
Layanan Google (SpreadsheetApp, CacheService, LockService, Utilities, HtmlService) digantikan oleh
`lib/emulator.js`, dengan data tersimpan di PostgreSQL (Neon).

**Cara pasang: baca [PANDUAN.md](PANDUAN.md).**

## Struktur

| Folder / berkas | Isi |
|---|---|
| `gas/` | `Code.gs` Portal (dengan pemeriksaan alamat yang menerima Vercel), `SSO_Portal.gs` (kunci dari env), `zz_vercel.gs` |
| `html/Index.html` | Halaman Portal |
| `api/exec.js` | Alamat utama `/` dan `/exec` |
| `api/rpc.js` | Pengganti `google.script.run` |
| `api/impor.js` | Menerima data dari Google Sheets (aktif hanya bila `IMPOR_KUNCI` diisi) |
| `lib/` | Mesin, emulator layanan Google, koneksi database (sama dengan Aplikasi Jamaah) |
| `sql/skema.sql` | Skema tabel (dibuat otomatis) |
| `alat/` | Skrip ekspor dari Sheets, skrip pengalihan alamat lama, server & uji lokal |

## Penyimpanan

Sheet `Akun` dan `Pengaturan` disimpan di tabel `lembar`/`baris` (kolom `nilai` = JSON).
Sesi login (dulu CacheService) disimpan di tabel `cache_kv`. Lihat data:

```sql
SELECT * FROM v_akun;
SELECT * FROM v_pengaturan;
```

## Keamanan penulisan

Fungsi yang hanya membaca dijalankan langsung. Fungsi yang menulis dijalankan ulang di dalam
transaksi PostgreSQL dengan `pg_advisory_xact_lock`, jadi penulisan berjalan satu per satu dan
tidak saling menimpa (lebih aman daripada Sheets).

## Environment Variables

| Nama | Wajib | Keterangan |
|---|---|---|
| `DATABASE_URL` | ya | Alamat koneksi Neon proyek `portal-desa` (pakai yang *pooled*) |
| `KUNCI_PORTAL` | ya | Kunci SSO, sama dengan Aplikasi Jamaah/Musyawarah/Keuangan |
| `IMPOR_KUNCI` | sementara | Menyalakan `/api/impor`; hapus setelah impor |
| `ALAMAT_APLIKASI` | tidak | Paksa alamat dasar (mis. bila memakai domain sendiri) |
| `ZONA_WAKTU` | tidak | Bawaan `Asia/Jakarta` |

## Coba di komputer sendiri

```bash
npm install
DATABASE_URL=postgres://user:pass@localhost:5432/portal KUNCI_PORTAL=uji IMPOR_KUNCI=impor-uji-1234567 npm run dev
# terminal lain (MENGOSONGKAN database uji):
KUNCI_PORTAL=uji IMPOR_KUNCI=impor-uji-1234567 npm run uji
```
