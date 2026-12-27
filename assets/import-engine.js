/* Titan Codes spreadsheet import engine. GPL-2.0-or-later. */
(function (scope) {
  'use strict';
  const limits = { bytes: 10 * 1024 * 1024, rows: 10000, columns: 1000, cells: 1000000, output: 25 * 1024 * 1024 };
  function dimensions(rows, cols) { if (rows > limits.rows + 1 || cols > limits.columns || rows * cols > limits.cells) throw Error('Sheet exceeds 10,000 data rows, 1,000 columns or one million cells. Split it into smaller files.'); }
  function csv(text, delimiter) {
    if (new TextEncoder().encode(text).length > limits.bytes) throw Error('Input exceeds 10 MiB.');
    text = text.replace(/^\uFEFF/, '');
    if (!delimiter) {
      const counts = { ',': 0, ';': 0, '\t': 0 }; let quoted = false;
      for (let i = 0; i < text.length; i++) { const c = text[i]; if (c === '"') { if (quoted && text[i + 1] === '"') i++; else quoted = !quoted; } else if (!quoted && (c === '\n' || c === '\r')) break; else if (!quoted && c in counts) counts[c]++; }
      delimiter = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    }
    const rows = []; let row = [], value = '', quoted = false, closed = false, started = false;
    function cell() { row.push(value === '' ? null : { text: value, value, date: false }); value = ''; closed = false; started = false; if (row.length > limits.columns) dimensions(1, row.length); }
    function line() { cell(); rows.push(row); dimensions(rows.length, Math.max(...rows.slice(-1).map(r => r.length))); row = []; }
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) { if (c === '"') { if (text[i + 1] === '"') { value += '"'; i++; } else { quoted = false; closed = true; } } else value += c; continue; }
      if (closed && c !== delimiter && c !== '\r' && c !== '\n') throw Error('Unexpected text after closing quote near character ' + (i + 1) + '.');
      if (c === '"') { if (started || value) throw Error('Unexpected quote near character ' + (i + 1) + '.'); quoted = true; started = true; }
      else if (c === delimiter) cell();
      else if (c === '\r' || c === '\n') { if (c === '\r' && text[i + 1] === '\n') i++; line(); }
      else { value += c; started = true; }
    }
    if (quoted) throw Error('Unclosed quoted CSV field.');
    if (started || closed || value || row.length) line();
    const width = rows.reduce((n, r) => Math.max(n, r.length), 0); dimensions(rows.length, width);
    return { rows, width, warnings: [], delimiter };
  }
  function typed(cell) {
    if (!cell) return null;
    const s = cell.text;
    if (cell.date || cell.error) return s;
    if (typeof cell.value === 'boolean') return cell.value;
    if (/^(true|false)$/i.test(s)) return s.toLowerCase() === 'true';
    if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(s)) {
      const significant = s.split(/[eE]/)[0].replace(/[^\d]/g, '').replace(/^0+/, '').length;
      const n = Number(s);
      if (Number.isFinite(n) && significant <= 15 && (!Number.isInteger(n) || Number.isSafeInteger(n)) && !(n === 0 && /[1-9]/.test(s.split(/[eE]/)[0]))) return n;
    }
    return s;
  }
  function headers(data, firstRow) { return Array.from({ length: data.width }, (_, i) => firstRow ? (data.rows[0]?.[i]?.text || '') : 'column_' + (i + 1)); }
  function exportJSON(data, options) {
    const names = options.headers;
    if (names.length !== data.width || names.some(n => !n.trim()) || new Set(names).size !== names.length) throw Error('Field names must be nonempty and unique. Edit the highlighted names.');
    const rows = data.rows.slice(options.firstRow ? 1 : 0).filter(r => r.some(c => c !== null && c !== undefined));
    if (rows.length > limits.rows) throw Error('More than 10,000 data rows.');
    const result = rows.map(row => { const obj = Object.create(null); names.forEach((key, i) => { const c = row[i]; obj[key] = !c ? null : options.typed ? typed(c) : c.text; }); return obj; });
    const json = JSON.stringify(result, null, 2);
    if (new TextEncoder().encode(json).length > limits.output) throw Error('JSON output exceeds 25 MiB. Split the source file.');
    return { json, count: rows.length, preview: result.slice(0, 100), keys: names.slice(0, 50) };
  }
  function zipGuard(buffer) {
    const d = new DataView(buffer); let eocd = -1;
    for (let i = d.byteLength - 22; i >= Math.max(0, d.byteLength - 65557); i--) if (d.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw Error('Not a supported XLSX ZIP file. Encrypted workbooks are unsupported.');
    const entries = d.getUint16(eocd + 10, true), offset = d.getUint32(eocd + 16, true); let at = offset, expanded = 0;
    if (entries > 20000 || entries === 65535 || offset === 0xffffffff) throw Error('Workbook archive is too complex or uses unsupported ZIP64.');
    for (let i = 0; i < entries; i++) {
      if (at + 46 > d.byteLength || d.getUint32(at, true) !== 0x02014b50) throw Error('Invalid XLSX archive directory.');
      if (d.getUint16(at + 8, true) & 1) throw Error('Encrypted workbooks are unsupported.');
      expanded += d.getUint32(at + 24, true); if (expanded > 64 * 1024 * 1024) throw Error('Expanded workbook exceeds 64 MiB. Split it into smaller files.');
      at += 46 + d.getUint16(at + 28, true) + d.getUint16(at + 30, true) + d.getUint16(at + 32, true);
    }
  }
  scope.TCDTImport = { limits, dimensions, csv, typed, headers, exportJSON, zipGuard };
})(typeof self !== 'undefined' ? self : globalThis);
