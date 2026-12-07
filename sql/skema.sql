-- Skema database Portal Desa (PostgreSQL / Neon).
SELECT pg_advisory_xact_lock(7170);
-- Tidak perlu dijalankan manual: aplikasi membuatnya otomatis saat pertama kali dipakai.
-- Setiap "lembar" (sheet) lama disimpan sebagai baris-baris JSON, sehingga kode lama tetap berjalan.

CREATE SEQUENCE IF NOT EXISTS seq_ubah;

CREATE TABLE IF NOT EXISTS lembar (
  nama            text PRIMARY KEY,               -- nama sheet, mis. 'Jamaah', 'Presensi'
  urutan          int    NOT NULL DEFAULT 0,      -- urutan tab
  meta            jsonb  NOT NULL DEFAULT '{}',   -- kolom berformat teks, dll.
  versi           bigint NOT NULL DEFAULT 0,      -- naik setiap ada perubahan
  versi_struktur  bigint NOT NULL DEFAULT 0       -- naik bila baris dihapus/disisipkan
);

CREATE TABLE IF NOT EXISTS baris (
  lembar  text   NOT NULL REFERENCES lembar(nama) ON DELETE CASCADE ON UPDATE CASCADE,
  nomor   int    NOT NULL,                       -- nomor baris seperti di Sheets (1 = judul kolom)
  nilai   jsonb  NOT NULL,                       -- isi sel: ["Nama", "Kelompok", {"d":"2026-01-01T..."} ...]
  seq     bigint NOT NULL,
  PRIMARY KEY (lembar, nomor)
);
CREATE INDEX IF NOT EXISTS baris_seq ON baris (lembar, seq);

CREATE TABLE IF NOT EXISTS properti (           -- pengganti Script Properties
  kunci  text PRIMARY KEY,
  nilai  text NOT NULL
);

CREATE TABLE IF NOT EXISTS cache_kv (           -- pengganti CacheService
  kunci        text PRIMARY KEY,
  nilai        text NOT NULL,
  kedaluwarsa  timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS berkas (             -- pengganti Google Drive (foto, rapor, cetak)
  id      text PRIMARY KEY,
  folder  text NOT NULL,
  nama    text NOT NULL,
  tipe    text NOT NULL,
  isi     bytea NOT NULL,
  dibuat  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS berkas_folder_nama ON berkas (folder, nama);

-- Tampilan bantu untuk dilihat di Neon SQL Editor, mis.:
--   SELECT * FROM v_akun;
CREATE OR REPLACE VIEW v_akun AS
  SELECT nomor AS baris, nilai->>0 AS username, nilai->>1 AS nama, nilai->>4 AS aktif,
         nilai->>5 AS jamaah, nilai->>6 AS musyawarah, nilai->>7 AS keuangan, nilai->8 AS login_terakhir
  FROM baris WHERE lembar = 'Akun' AND nomor > 1;
CREATE OR REPLACE VIEW v_pengaturan AS
  SELECT nilai->>0 AS kunci, nilai->>1 AS nilai FROM baris WHERE lembar = 'Pengaturan' AND nomor > 1;
