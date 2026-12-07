/**
 * =====================================================================
 *  PENGALIHAN PORTAL LAMA (Apps Script) KE ALAMAT BARU (Vercel)
 *  Pasang di proyek Apps Script Portal LAMA setelah data dipindah, supaya
 *  link lama (bookmark, ikon di layar HP, link di WhatsApp) membuka Portal baru.
 *
 *  Langkah:
 *   1. Di Code.gs lama, ganti nama  function doGet()  menjadi  function doGetLama()
 *   2. Tambahkan berkas ini, isi ALAMAT_BARU.
 *   3. Terapkan > Kelola deployment > ikon pensil > Versi: Versi baru > Terapkan.
 * =====================================================================
 */
var ALAMAT_BARU = 'https://GANTI-DENGAN-ALAMAT-PORTAL.vercel.app/';

function doGet() {
  var url = ALAMAT_BARU;
  var aman = url.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return HtmlService.createHtmlOutput(
    '<div style="font-family:system-ui,sans-serif;text-align:center;padding:40px 16px">' +
    '<h2 style="color:#1d3e4f">Portal Desa sudah pindah alamat</h2>' +
    '<p>Silakan buka alamat baru dan simpan sebagai bookmark.</p>' +
    '<p><a href="' + aman + '" target="_top" style="display:inline-block;padding:14px 22px;background:#1d3e4f;color:#fff;border-radius:12px;text-decoration:none;font-weight:700">Buka Portal Desa</a></p>' +
    '</div><script>try{window.top.location.replace(' + JSON.stringify(url) + ');}catch(e){}</script>'
  ).setTitle('Portal Desa pindah alamat')
   .addMetaTag('viewport', 'width=device-width, initial-scale=1')
   .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
