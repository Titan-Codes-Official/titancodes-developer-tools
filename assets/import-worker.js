/* GPL-2.0-or-later */
importScripts('import-engine.js?ver=1.1.0');
self.onmessage = function (event) {
  try {
    const p = event.data; let data;
    if (p.kind === 'csv') data = TCDTImport.csv(p.text, p.delimiter);
    else {
      if (p.buffer.byteLength > TCDTImport.limits.bytes) throw Error('Input exceeds 10 MiB.');
      TCDTImport.zipGuard(p.buffer); importScripts('vendor/xlsx.full.min.js?ver=0.20.3');
      const book = XLSX.read(p.buffer, { type: 'array', cellNF: true, cellText: true, cellStyles: true, cellFormula: true, cellDates: false, bookVBA: false });
      if (p.action === 'inspect') { self.postMessage({ ok: true, sheets: book.SheetNames }); return; }
      const sheet = book.Sheets[p.sheet]; if (!sheet) throw Error('Select an available worksheet.');
      const warnings = new Set();
      if (sheet['!merges']?.length) warnings.add('Merged cells use only their anchor value; other cells stay empty.');
      if (sheet['!rows']?.some(r => r?.hidden) || sheet['!cols']?.some(c => c?.hidden)) warnings.add('Hidden rows and columns are included.');
      const range = sheet['!ref'] ? XLSX.utils.decode_range(sheet['!ref']) : null;
      const rows = [], width = range ? range.e.c - range.s.c + 1 : 0;
      if (range) {
        TCDTImport.dimensions(range.e.r - range.s.r + 1, width);
        for (let r = range.s.r; r <= range.e.r; r++) {
          const row = [];
          for (let c = range.s.c; c <= range.e.c; c++) {
            const cell = sheet[XLSX.utils.encode_cell({ r, c })];
            if (cell?.f) warnings.add('Formula cells use saved results, which may be stale. Formulas are never recalculated. Missing results become null.');
            if (!cell || cell.v === undefined || cell.v === null) { row.push(null); continue; }
            if (cell.t === 'e') warnings.add('Spreadsheet error cells are exported as their visible error text.');
            row.push({ text: cell.w !== undefined ? String(cell.w) : XLSX.utils.format_cell(cell), value: cell.v, date: !!(cell.z && XLSX.SSF.is_date(cell.z)), error: cell.t === 'e' });
          }
          rows.push(row);
        }
      }
      data = { rows, width, warnings: [...warnings] };
    }
    if (p.action === 'export') self.postMessage({ ok: true, ...TCDTImport.exportJSON(data, p.options), warnings: data.warnings });
    else self.postMessage({ ok: true, width: data.width, headers: TCDTImport.headers(data, p.firstRow), count: Math.max(0, data.rows.length - (p.firstRow ? 1 : 0)), warnings: data.warnings });
  } catch (error) { self.postMessage({ ok: false, error: error.message }); }
};
