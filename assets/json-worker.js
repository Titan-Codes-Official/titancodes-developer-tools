/* GPL-2.0-or-later */
importScripts('json-engine.js');
self.onmessage = function (event) {
  try {
    if (event.data.action === 'export') {
      const fields = event.data.fields;
      const matrix = event.data.rows.map(row => fields.map(field => Object.prototype.hasOwnProperty.call(row, field.key) && row[field.key] != null ? row[field.key] : null));
      if (event.data.includeHeaders) matrix.unshift(fields.map(field => field.label));
      if (event.data.format === 'csv') { self.postMessage({ ok: true, csv: self.TCDTEngine.toCSV(matrix) }); }
      else {
        importScripts('vendor/xlsx.full.min.js');
        const sheet = XLSX.utils.aoa_to_sheet(matrix);
        const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, sheet, 'Data');
        const buffer = XLSX.write(book, { type: 'array', bookType: 'xlsx', compression: true });
        self.postMessage({ ok: true, buffer }, [buffer]);
      }
      return;
    }
    self.postMessage({ ok: true, result: self.TCDTEngine.convert(event.data.text) });
  }
  catch (error) { self.postMessage({ ok: false, error: error.message }); }
};
