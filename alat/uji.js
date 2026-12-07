// Uji cepat Portal di komputer sendiri (server lokal harus jalan: npm run dev).
//   ALAMAT=http://localhost:3000 KUNCI_PORTAL=... IMPOR_KUNCI=... node alat/uji.js
// PERINGATAN: uji ini MENGOSONGKAN database lalu mengisi data contoh. Jangan arahkan ke database asli.
const crypto = require('crypto');
const ALAMAT = (process.env.ALAMAT || 'http://localhost:3000').replace(/\/+$/, '');
const KUNCI = process.env.KUNCI_PORTAL || '';
const IMPOR = process.env.IMPOR_KUNCI || '';
let gagal = 0;
const cek = (nama, benar, info) => { console.log((benar ? 'OK   ' : 'GAGAL') + ' ' + nama + (benar ? '' : '  ' + JSON.stringify(info))); if (!benar) gagal++; };
const hash = (pw, salt) => 'h$' + crypto.createHash('sha256').update(salt + '|' + pw).digest('hex');

async function impor(obj) {
  const r = await fetch(ALAMAT + '/api/impor', { method: 'POST', headers: { 'content-type': 'application/json', 'x-kunci-impor': IMPOR }, body: JSON.stringify(obj) });
  return r.json();
}
async function rpc(f, ...a) {
  const r = await fetch(ALAMAT + '/api/rpc', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ f, a }) });
  return r.json();
}
function periksaTiket(t, app) {
  const [badan, ttd] = t.split('.');
  const harus = crypto.createHmac('sha256', KUNCI).update(badan).digest('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  if (harus !== ttd) return null;
  const d = JSON.parse(Buffer.from(badan.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  return d.a === app ? d : null;
}

(async () => {
  const salt = 'salt-uji-1';
  cek('impor mulai', (await impor({ aksi: 'mulai', kosongkan: true })).ok);
  cek('impor Akun', (await impor({ aksi: 'lembar', nama: 'Akun', urutan: 0, meta: { teks: [1, 2, 3, 4] }, mulai: 1, baris: [
    ['Username', 'Nama', 'Hash', 'Salt', 'Aktif', 'Jamaah', 'Musyawarah', 'Keuangan', 'Login Terakhir'],
    ['admin', 'Admin Desa', hash('rahasia123', salt), salt, true, 'admin', 'admin', 'bendahara', { d: '2026-12-01T03:00:00.000Z', f: '01/12/2026 10:00:00' }],
    ['opr', 'Operator', hash('opr12345', salt), salt, true, 'operator:opr.gasek', 'pengguna', '', ''],
  ] })).ok);
  cek('impor Pengaturan', (await impor({ aksi: 'lembar', nama: 'Pengaturan', urutan: 1, meta: { teks: [] }, mulai: 1, baris: [
    ['Kunci', 'Nilai'], ['NAMA_DESA', 'Desa Candi Badut'], ['URL_JAMAAH', 'https://script.google.com/macros/s/ABC/exec'], ['URL_MUSYAWARAH', ''], ['URL_KEUANGAN', ''],
  ] })).ok);
  cek('impor selesai', (await impor({ aksi: 'selesai' })).ok);

  const hal = await (await fetch(ALAMAT + '/')).text();
  cek('halaman utama tampil', /Portal/.test(hal) && /google\.script/.test(hal), hal.slice(0, 200));

  cek('password salah ditolak', !(await rpc('loginPortal', 'admin', 'salah')).ok);
  const masuk = await rpc('loginPortal', 'admin', 'rahasia123');
  cek('login admin', masuk.ok && masuk.v.akun.admin === true, masuk);
  const tok = masuk.v.token;
  cek('cek sesi', (await rpc('cekPortal', tok)).v.akun.username === 'admin');

  const s1 = await rpc('simpanPengaturanPortal', tok, { URL_JAMAAH: 'https://aplikasi-jamaah-two.vercel.app/exec', URL_KEUANGAN: 'https://app-ku-desa.vercel.app/' });
  cek('simpan URL Vercel diterima', s1.ok, s1);
  const s2 = await rpc('simpanPengaturanPortal', tok, { URL_MUSYAWARAH: 'https://script.google.com/macros/s/XYZ/exec' });
  cek('simpan URL Apps Script diterima', s2.ok, s2);
  for (const u of ['http://aplikasi.vercel.app/exec', 'https://evil.com/exec', 'https://vercel.app.evil.com/', 'https://x.vercel.app.evil.com/exec']) {
    const s = await rpc('simpanPengaturanPortal', tok, { URL_JAMAAH: u });
    cek('URL asing ditolak: ' + u, !s.ok, s);
  }
  const pg = await rpc('getPengaturanPortal', tok);
  cek('pengaturan tersimpan', pg.v.URL_JAMAAH === 'https://aplikasi-jamaah-two.vercel.app/exec' && pg.v.URL_MUSYAWARAH.indexOf('script.google.com') > 0, pg);

  const b1 = await rpc('bukaAplikasi', tok, 'jamaah', 'hp');
  cek('buka Jamaah (Vercel)', b1.ok && b1.v.indexOf('https://aplikasi-jamaah-two.vercel.app/exec?sso=') === 0 && /&versi=hp$/.test(b1.v), b1);
  const t1 = b1.ok && periksaTiket(decodeURIComponent(b1.v.split('sso=')[1].split('&')[0]), 'jamaah');
  cek('tiket SSO sah dengan KUNCI_PORTAL', t1 && t1.u === 'admin' && t1.r === 'admin', t1);
  const b2 = await rpc('bukaAplikasi', tok, 'keuangan', 'laptop');
  const t2 = b2.ok && periksaTiket(decodeURIComponent(b2.v.split('sso=')[1].split('&')[0]), 'keuangan');
  cek('buka Keuangan (Vercel, tanpa /exec)', t2 && t2.r === 'akun' && t2.x === 'bendahara', b2);
  const b3 = await rpc('bukaAplikasi', tok, 'musyawarah', 'laptop');
  cek('buka Musyawarah (Apps Script)', b3.ok && b3.v.indexOf('https://script.google.com/macros/s/XYZ/exec?sso=') === 0, b3);

  cek('daftar akun', (await rpc('listAkunPortal', tok)).v.length === 2);
  cek('tambah akun', (await rpc('simpanAkunPortal', tok, { username: 'baru', nama: 'Akun Baru', password: 'baru1234', jamaah: '', musyawarah: 'pengguna', keuangan: '', aktif: true })).ok);
  const mb = await rpc('loginPortal', 'baru', 'baru1234');
  cek('login akun baru', mb.ok && mb.v.akun.admin === false, mb);
  cek('akun biasa tidak boleh buka pengaturan', !(await rpc('getPengaturanPortal', mb.v.token)).ok);
  cek('akun tanpa akses Jamaah ditolak', !(await rpc('bukaAplikasi', mb.v.token, 'jamaah', 'hp')).ok);
  cek('ganti password', (await rpc('gantiPasswordPortal', mb.v.token, 'baru1234', 'lebihbaru9')).ok);
  cek('login dgn password baru', (await rpc('loginPortal', 'baru', 'lebihbaru9')).ok);
  cek('hapus akun', (await rpc('hapusAkunPortal', tok, 'baru')).ok);
  cek('keluar', (await rpc('keluarPortal', tok)).ok);
  cek('sesi habis setelah keluar', (await rpc('cekPortal', tok)).v === null);

  console.log(gagal ? '\n' + gagal + ' uji GAGAL' : '\nSemua uji lolos');
  process.exit(gagal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
