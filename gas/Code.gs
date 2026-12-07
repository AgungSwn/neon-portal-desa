/**
 * =====================================================================
 *  PORTAL DESA CANDI BADUT — satu pintu & satu login untuk:
 *    1. Aplikasi Jamaah     2. Aplikasi Musyawarah     3. Aplikasi Keuangan
 *    4. Dasbor Imam (laporan pimpinan)
 *
 *  LANGKAH PERTAMA: jalankan setupPortal() satu kali dari editor.
 *  Login awal: admin / admin123  (segera ganti di menu Akun).
 *
 *  Sheet "Akun"      : Username | Nama | Hash | Salt | Aktif | Jamaah | Musyawarah | Keuangan | Login Terakhir | Imam
 *     Jamaah     : (kosong) | admin | operator:<username akun operator Aplikasi Jamaah>
 *     Musyawarah : (kosong) | admin | pengguna
 *     Keuangan   : (kosong) | <username di Aplikasi Keuangan>
 *     Imam       : (kosong) | admin | lihat   (Dasbor Imam; kolom ke-10, ditambahkan otomatis)
 *  Sheet "Pengaturan": Kunci | Nilai  (URL ketiga aplikasi, nama desa)
 *     URL boleh alamat Vercel (https://xxx.vercel.app/exec) atau Web App Apps Script (.../exec).
 * =====================================================================
 */
var PORTAL_NAMA_ = 'Portal Desa Candi Badut';
var PORTAL_SESI_DETIK_ = 6 * 3600;
var KOLOM_AKUN_ = ['Username', 'Nama', 'Hash', 'Salt', 'Aktif', 'Jamaah', 'Musyawarah', 'Keuangan', 'Login Terakhir', 'Imam'];
var APLIKASI_ = {
  jamaah:     { judul: 'Data Jamaah', url: 'URL_JAMAAH' },
  musyawarah: { judul: 'Musyawarah',  url: 'URL_MUSYAWARAH' },
  keuangan:   { judul: 'Keuangan',    url: 'URL_KEUANGAN' },
  imam:       { judul: 'Dasbor Imam', url: 'URL_IMAM' }
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle(PORTAL_NAMA_)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// ---------------------------------------------------------------- SETUP
function setupPortal() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Buat proyek ini dari spreadsheet: Ekstensi → Apps Script.');
  var a = ss.getSheetByName('Akun') || ss.insertSheet('Akun');
  if (a.getLastRow() === 0) {
    a.appendRow(KOLOM_AKUN_);
    a.getRange(1, 1, 1, KOLOM_AKUN_.length).setFontWeight('bold').setBackground('#1d3e4f').setFontColor('#fff');
    a.setFrozenRows(1);
    a.getRange('A:D').setNumberFormat('@');
  }
  if (a.getLastRow() < 2) {
    var salt = Utilities.getUuid();
    a.appendRow(['admin', 'Admin Desa', _hashPortal_('admin123', salt), salt, true, 'admin', 'admin', 'admin', '', 'admin']);
  }
  var p = ss.getSheetByName('Pengaturan') || ss.insertSheet('Pengaturan');
  if (p.getLastRow() === 0) {
    p.appendRow(['Kunci', 'Nilai']);
    p.getRange(1, 1, 1, 2).setFontWeight('bold').setBackground('#1d3e4f').setFontColor('#fff');
    [['NAMA_DESA', 'Desa Candi Badut'], ['URL_JAMAAH', ''], ['URL_MUSYAWARAH', ''], ['URL_KEUANGAN', ''], ['URL_IMAM', '']].forEach(function (r) { p.appendRow(r); });
    p.setColumnWidth(1, 180); p.setColumnWidth(2, 520);
  }
  ['Sheet1', 'Lembar1'].forEach(function (n) { var s = ss.getSheetByName(n); if (s && s.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s); });
  return 'Portal siap. Login: admin / admin123. Isi URL ketiga aplikasi di menu Pengaturan portal.';
}

// ---------------------------------------------------------------- LOGIN
function loginPortal(username, password) {
  var a = _akunCariPortal_(username);
  if (!a || !a.aktif || _hashPortal_(String(password || ''), a.salt) !== a.hash) { Utilities.sleep(800); throw new Error('Username atau password salah.'); }
  var token = Utilities.getUuid();
  CacheService.getScriptCache().put('P_' + token, a.username, PORTAL_SESI_DETIK_);
  try { _sheetPortal_('Akun').getRange(a.baris, 9).setValue(new Date()); } catch (e) {}
  return { token: token, akun: _akunPublik_(a), pengaturan: _pengaturanPublik_() };
}
function cekPortal(token) {
  try { var a = _sesiPortal_(token); return { akun: _akunPublik_(a), pengaturan: _pengaturanPublik_() }; } catch (e) { return null; }
}
function keluarPortal(token) { if (token) CacheService.getScriptCache().remove('P_' + token); return true; }
function gantiPasswordPortal(token, lama, baru) {
  var a = _sesiPortal_(token);
  if (_hashPortal_(String(lama || ''), a.salt) !== a.hash) throw new Error('Password lama salah.');
  if (String(baru || '').length < 6) throw new Error('Password baru minimal 6 karakter.');
  var salt = Utilities.getUuid();
  _sheetPortal_('Akun').getRange(a.baris, 3, 1, 2).setValues([[_hashPortal_(baru, salt), salt]]);
  return 'Password berhasil diganti.';
}

/** Membuka satu aplikasi: kembalikan URL aplikasi + tiket masuk sekali pakai. */
function bukaAplikasi(token, app, versi) {
  var a = _sesiPortal_(token);
  if (!APLIKASI_[app]) throw new Error('Aplikasi tidak dikenal.');
  var peran = String(a[app] || '').trim();
  if (!peran) throw new Error('Akun Anda tidak punya akses ke ' + APLIKASI_[app].judul + '.');
  var url = _pengaturanPortal_()[APLIKASI_[app].url];
  if (!url) throw new Error('URL ' + APLIKASI_[app].judul + ' belum diisi di Pengaturan portal.');
  if (!_urlAplikasiSah_(url)) throw new Error('URL ' + APLIKASI_[app].judul + ' di Pengaturan portal tidak dikenali. Pakai alamat Vercel (https://....vercel.app) atau Web App Apps Script (.../exec).');
  var r = peran, x = '';
  if (app === 'jamaah' && /^operator:/i.test(peran)) { r = 'operator'; x = peran.replace(/^operator:/i, '').trim(); }
  if (app === 'keuangan') { r = 'akun'; x = peran; }
  if (app === 'imam') r = peran === 'admin' ? 'admin' : 'lihat';
  var tiket = _ssoBuat_(app, { u: a.username, n: a.nama, r: r, x: x });
  var q = 'sso=' + encodeURIComponent(tiket);
  if (versi === 'hp' || versi === 'laptop') q += '&versi=' + versi;
  return url + (url.indexOf('?') < 0 ? '?' : '&') + q;
}

// ---------------------------------------------------------------- ADMIN
function listAkunPortal(token) {
  _sesiPortal_(token, true);
  return _akunBacaPortal_().map(_akunPublik_);
}
function simpanAkunPortal(token, d) {
  var admin = _sesiPortal_(token, true);
  d = d || {};
  var username = String(d.username || '').trim().toLowerCase();
  if (!/^[a-z0-9._]{3,30}$/.test(username)) throw new Error('Username 3–30 karakter: huruf kecil, angka, titik, garis bawah.');
  var nama = String(d.nama || '').trim().slice(0, 80);
  if (!nama) throw new Error('Nama wajib diisi.');
  var jm = String(d.jamaah || '').trim(), mu = String(d.musyawarah || '').trim(), ku = String(d.keuangan || '').trim().toLowerCase();
  var im = String(d.imam || '').trim();
  if (im && ['admin', 'lihat'].indexOf(im) < 0) throw new Error('Akses Dasbor Imam harus "admin" atau "lihat".');
  if (jm && jm !== 'admin' && !/^operator:[a-z0-9._-]+$/i.test(jm)) throw new Error('Akses Jamaah harus "admin" atau "operator:<username operator>".');
  if (mu && ['admin', 'pengguna'].indexOf(mu) < 0) throw new Error('Akses Musyawarah harus "admin" atau "pengguna".');
  var aktif = d.aktif !== false, pw = String(d.password || '');
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = _sheetPortal_('Akun'), ada = _akunCariPortal_(username);
    if (String(sh.getRange(1, 10).getValue() || '') !== 'Imam') sh.getRange(1, 10).setValue('Imam');
    if (ada) {
      if (username === admin.username && !aktif) throw new Error('Tidak bisa menonaktifkan akun sendiri.');
      sh.getRange(ada.baris, 2).setValue(nama);
      sh.getRange(ada.baris, 5, 1, 4).setValues([[aktif, jm, mu, ku]]);
      sh.getRange(ada.baris, 10).setValue(im);
      if (pw) { if (pw.length < 6) throw new Error('Password minimal 6 karakter.'); var s1 = Utilities.getUuid(); sh.getRange(ada.baris, 3, 1, 2).setValues([[_hashPortal_(pw, s1), s1]]); }
      return 'Akun ' + username + ' diperbarui.';
    }
    if (pw.length < 6) throw new Error('Password minimal 6 karakter untuk akun baru.');
    var s2 = Utilities.getUuid();
    sh.appendRow([username, nama, _hashPortal_(pw, s2), s2, aktif, jm, mu, ku, '', im]);
    return 'Akun ' + username + ' ditambahkan.';
  } finally { lock.releaseLock(); }
}
function hapusAkunPortal(token, username) {
  var admin = _sesiPortal_(token, true);
  if (String(username).toLowerCase() === admin.username) throw new Error('Tidak bisa menghapus akun sendiri.');
  var a = _akunCariPortal_(username);
  if (!a) throw new Error('Akun tidak ditemukan.');
  _sheetPortal_('Akun').deleteRow(a.baris);
  return 'Akun ' + a.username + ' dihapus.';
}
function simpanPengaturanPortal(token, d) {
  _sesiPortal_(token, true);
  d = d || {};
  var sh = _sheetPortal_('Pengaturan'), v = sh.getDataRange().getValues(), baris = {};
  for (var i = 1; i < v.length; i++) baris[String(v[i][0])] = i + 1;
  ['NAMA_DESA', 'URL_JAMAAH', 'URL_MUSYAWARAH', 'URL_KEUANGAN', 'URL_IMAM'].forEach(function (k) {
    if (!(k in d)) return;
    var nilai = String(d[k] || '').trim();
    if (/^URL_/.test(k) && nilai && !_urlAplikasiSah_(nilai)) throw new Error('URL harus alamat Vercel (https://....vercel.app/...) atau link Web App Apps Script yang berakhiran /exec (' + k + ').');
    if (baris[k]) sh.getRange(baris[k], 2).setValue(nilai); else sh.appendRow([k, nilai]);
  });
  return 'Pengaturan disimpan.';
}
function getPengaturanPortal(token) { _sesiPortal_(token, true); return _pengaturanPortal_(); }

// ---------------------------------------------------------------- HELPER
/** URL aplikasi yang diterima: Web App Apps Script (.../exec) atau aplikasi di Vercel (https://xxx.vercel.app/...). */
function _urlAplikasiSah_(u) {
  u = String(u || '').trim();
  return /^https:\/\/script\.google\.com\/[^\s?#]+\/exec(\?[^\s#]*)?$/.test(u) ||
    /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.vercel\.app(\/[^\s?#]*)?(\?[^\s#]*)?$/i.test(u);
}
function _sheetPortal_(n) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(n);
  if (!sh) throw new Error('Sheet "' + n + '" belum ada. Jalankan setupPortal() dulu.');
  return sh;
}
function _hashPortal_(pw, salt) {
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + pw, Utilities.Charset.UTF_8);
  return 'h$' + b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('');
}
function _aktifPortal_(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }
function _akunBacaPortal_() {
  var v = _sheetPortal_('Akun').getDataRange().getValues(), out = [];
  for (var i = 1; i < v.length; i++) {
    if (!v[i][0]) continue;
    out.push({ baris: i + 1, username: String(v[i][0]).trim().toLowerCase(), nama: String(v[i][1] || ''), hash: String(v[i][2] || ''), salt: String(v[i][3] || ''),
      aktif: _aktifPortal_(v[i][4]), jamaah: String(v[i][5] || '').trim(), musyawarah: String(v[i][6] || '').trim(), keuangan: String(v[i][7] || '').trim(), imam: String(v[i][9] || '').trim(),
      terakhir: v[i][8] instanceof Date ? Utilities.formatDate(v[i][8], Session.getScriptTimeZone() || 'Asia/Jakarta', 'yyyy-MM-dd HH:mm') : String(v[i][8] || '') });
  }
  return out;
}
function _akunCariPortal_(u) { u = String(u || '').trim().toLowerCase(); return _akunBacaPortal_().filter(function (a) { return a.username === u; })[0] || null; }
function _akunPublik_(a) { return { username: a.username, nama: a.nama, aktif: a.aktif, jamaah: a.jamaah, musyawarah: a.musyawarah, keuangan: a.keuangan, imam: a.imam, terakhir: a.terakhir, admin: _adminPortal_(a) }; }
function _adminPortal_(a) { return a.jamaah === 'admin' && a.musyawarah === 'admin'; }
function _sesiPortal_(token, harusAdmin) {
  if (!token) throw new Error('SESI_HABIS');
  var cache = CacheService.getScriptCache(), u = cache.get('P_' + token);
  if (!u) throw new Error('SESI_HABIS');
  var a = _akunCariPortal_(u);
  if (!a || !a.aktif) { cache.remove('P_' + token); throw new Error('SESI_HABIS'); }
  cache.put('P_' + token, u, PORTAL_SESI_DETIK_);
  if (harusAdmin && !_adminPortal_(a)) throw new Error('Hanya admin portal.');
  return a;
}
function _pengaturanPortal_() {
  var v = _sheetPortal_('Pengaturan').getDataRange().getValues(), o = {};
  for (var i = 1; i < v.length; i++) if (v[i][0]) o[String(v[i][0])] = String(v[i][1] || '').trim();
  return o;
}
function _pengaturanPublik_() { var p = _pengaturanPortal_(); return { namaDesa: p.NAMA_DESA || 'Desa Candi Badut' }; }

/** Darurat: reset password admin portal ke admin123 (jalankan dari editor). */
function resetAdminPortal() {
  var a = _akunCariPortal_('admin'); if (!a) throw new Error('Akun admin tidak ada.');
  var s = Utilities.getUuid();
  _sheetPortal_('Akun').getRange(a.baris, 3, 1, 3).setValues([[_hashPortal_('admin123', s), s, true]]);
  return 'Password admin portal direset ke admin123.';
}
