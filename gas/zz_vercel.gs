/**
 * =====================================================================
 *  PENYESUAIAN VERSI VERCEL + NEON (dimuat paling akhir).
 *  Hanya mengganti pesan bila data belum dipindah dari Google Sheets.
 * =====================================================================
 */
function _sheetPortal_(n) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(n);
  if (!sh) throw new Error('Data portal belum ada di database. Pindahkan dulu data dari Google Sheets (PANDUAN Langkah 5).');
  return sh;
}
