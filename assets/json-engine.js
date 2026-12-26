/* Titan Codes JSON engine. GPL-2.0-or-later. Browser and Node test compatible. */
(function (scope) {
  'use strict';
  const LIMITS = Object.freeze({ bytes: 10 * 1024 * 1024, rows: 10000, columns: 1000, depth: 30 });
  class RawNumber { constructor(raw) { this.raw = raw; } }
  function parseLossless(text) {
    let i = 0;
    function fail(message) { throw new Error(message + ' at character ' + (i + 1) + '.'); }
    function ws() { while (i < text.length && /[\x20\t\r\n]/.test(text[i])) i++; }
    function string() {
      const start = i++;
      while (i < text.length) {
        if (text[i] === '\\') { i += 2; continue; }
        if (text[i++] === '"') { try { return JSON.parse(text.slice(start, i)); } catch (_) { fail('Invalid JSON string'); } }
      }
      fail('Unterminated JSON string');
    }
    function value(depth) {
      if (depth > LIMITS.depth) fail('Nesting exceeds ' + LIMITS.depth + ' levels');
      ws(); const c = text[i];
      if (c === '"') return string();
      if (c === '{') {
        const out = Object.create(null); i++; ws(); if (text[i] === '}') { i++; return out; }
        while (true) {
          ws(); if (text[i] !== '"') fail('Expected an object key');
          const key = string(); if (Object.prototype.hasOwnProperty.call(out, key)) fail('Duplicate object key ' + key);
          ws(); if (text[i++] !== ':') fail('Expected a colon');
          out[key] = value(depth + 1); ws(); const sep = text[i++]; if (sep === '}') break; if (sep !== ',') fail('Expected a comma or closing brace');
        }
        return out;
      }
      if (c === '[') {
        const out = []; i++; ws(); if (text[i] === ']') { i++; return out; }
        while (true) { out.push(value(depth + 1)); ws(); const sep = text[i++]; if (sep === ']') break; if (sep !== ',') fail('Expected a comma or closing bracket'); }
        return out;
      }
      for (const [token, val] of [['true', true], ['false', false], ['null', null]]) { if (text.slice(i, i + token.length) === token) { i += token.length; return val; } }
      const match = text.slice(i).match(/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/);
      if (match) { i += match[0].length; return new RawNumber(match[0]); }
      fail('Expected a JSON value');
    }
    const result = value(0); ws(); if (i !== text.length) fail('Unexpected trailing content'); return result;
  }
  function scalar(value) {
    if (!(value instanceof RawNumber)) return value;
    const raw = value.raw, numeric = Number(raw);
    const significant = raw.split(/[eE]/)[0].replace(/[-.]/g, '').replace(/^0+/, '').length;
    if (!Number.isFinite(numeric) || significant > 15 || (numeric === 0 && /[1-9]/.test(raw.split(/[eE]/)[0])) || (Number.isInteger(numeric) && !Number.isSafeInteger(numeric))) return raw;
    return numeric;
  }
  function escapeKey(key) { return key === '' ? '\\e' : key.replace(/[\\.\[\]]/g, '\\$&'); }
  function convert(text) {
    if (new TextEncoder().encode(text).length > LIMITS.bytes) throw new Error('Input exceeds the 10 MB limit.');
    const data = parseLossless(text);
    let records;
    if (Array.isArray(data)) records = data;
    else if (data && typeof data === 'object' && !(data instanceof RawNumber)) records = [data];
    else throw new Error('Use one JSON object or an array of JSON objects.');
    if (!records.length) throw new Error('The array is empty. Add at least one record.');
    if (records.length > LIMITS.rows) throw new Error('Input exceeds the 10,000 record limit.');
    const keys = [], seen = new Set();
    function field(row, path, val) {
      if (!seen.has(path)) { if (seen.size >= LIMITS.columns) throw new Error('Flattened data exceeds 1,000 columns.'); seen.add(path); keys.push(path); }
      row[path] = val;
    }
    function flatten(row, value, path) {
      if (value instanceof RawNumber || value === null || typeof value !== 'object') { field(row, path, scalar(value)); return; }
      const entries = Object.entries(value);
      if (!entries.length) { if (path !== '') field(row, path, null); return; }
      for (const [key, val] of entries) {
        const next = Array.isArray(value) ? path + '[' + key + ']' : (path ? path + '.' : '') + escapeKey(key);
        flatten(row, val, next);
      }
    }
    const rows = records.map((record, index) => {
      if (!record || typeof record !== 'object' || Array.isArray(record) || record instanceof RawNumber) throw new Error('Record ' + (index + 1) + ' must be a JSON object.');
      const row = Object.create(null); flatten(row, record, ''); return row;
    });
    if (!keys.length) throw new Error('No fields found. Empty records cannot produce a useful spreadsheet.');
    return { keys, rows };
  }
  function csvCell(value) {
    let s = value == null ? '' : String(value);
    if (typeof value === 'string' && /^[\s\u0000-\u001f]*[=+\-@]/.test(value)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function toCSV(matrix) { return '\uFEFF' + matrix.map(row => row.map(csvCell).join(',')).join('\r\n'); }
  const api = { LIMITS, parseLossless, convert, toCSV };
  scope.TCDTEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
