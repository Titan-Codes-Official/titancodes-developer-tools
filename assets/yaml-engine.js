/* Titan Codes YAML/JSON engine. GPL-2.0-or-later. Requires local yaml library. */
(function (scope) {
  'use strict';
  function convert(text, action, source) {
    if (new TextEncoder().encode(text).length > 2 * 1024 * 1024) throw Error('Input exceeds 2 MiB.');
    if (!text.trim()) throw Error('Add a YAML or JSON document first.');
    if (source === 'json') { try { JSON.parse(text); } catch (e) { throw Error('Invalid JSON: ' + e.message); } }
    const lineCounter = new TCDTYaml.LineCounter();
    const docs = TCDTYaml.parseAllDocuments(text, { lineCounter, uniqueKeys: true, intAsBigInt: true, keepSourceTokens: true, prettyErrors: true, schema: 'core' });
    if (docs.length !== 1) throw Error('Use one document at a time. Multiple YAML documents are unsupported.');
    const doc = docs[0]; if (doc.errors.length) throw Error(doc.errors[0].message);
    if (doc.warnings.length) throw Error(doc.warnings[0].message);
    const converting = action === 'convert'; let nodes = 0;
    function fail(node, message) { const p = lineCounter.linePos(node?.range?.[0] || 0); throw Error(message + ' at line ' + p.line + ', column ' + p.col + '.'); }
    function walk(node, depth) {
      if (++nodes > 100000 || depth > 30) fail(node, 'Document exceeds 100,000 nodes or 30 nesting levels');
      if (TCDTYaml.isAlias(node)) { if (converting) fail(node, 'Aliases are unsupported for conversion'); return null; }
      if (node?.tag && !['tag:yaml.org,2002:str','tag:yaml.org,2002:int','tag:yaml.org,2002:float','tag:yaml.org,2002:bool','tag:yaml.org,2002:null','tag:yaml.org,2002:map','tag:yaml.org,2002:seq'].includes(node.tag)) fail(node, 'Custom tags are unsupported');
      if (TCDTYaml.isMap(node)) {
        const out = Object.create(null), keys = new Set();
        for (const pair of node.items) {
          if (!TCDTYaml.isScalar(pair.key) || typeof pair.key.value !== 'string') { if (converting) fail(pair.key, 'JSON object keys must be strings'); walk(pair.key, depth + 1); }
          const key = pair.key?.value;
          if (keys.has(key)) fail(pair.key, 'Duplicate object key'); keys.add(key);
          out[key] = walk(pair.value, depth + 1);
        }
        return out;
      }
      if (TCDTYaml.isSeq(node)) return node.items.map(n => walk(n, depth + 1));
      if (!node) return null;
      const v = node.value;
      if (typeof v === 'bigint') { if (converting && (v > BigInt(Number.MAX_SAFE_INTEGER) || v < BigInt(Number.MIN_SAFE_INTEGER))) fail(node, 'Number would lose precision in JSON conversion'); return Number(v); }
      if (typeof v === 'number' && converting) {
        const raw = String(node.source || '').replace(/_/g, ''), significant = raw.split(/[eE]/)[0].replace(/[^\d]/g, '').replace(/^0+/, '').length;
        if (!Number.isFinite(v)) fail(node, 'Nonfinite numbers are unsupported');
        if (significant > 15 || (v === 0 && /[1-9]/.test(raw.split(/[eE]/)[0]))) fail(node, 'Number would lose precision in conversion');
      }
      return v;
    }
    const value = walk(doc.contents, 0); let output;
    if (action === 'validate') return { output: '', message: 'Valid ' + source.toUpperCase() + ' document. Conversion has stricter JSON compatibility checks.' };
    if (action === 'format') output = source === 'json' ? (walkForJSON(), JSON.stringify(value, null, 2)) : doc.toString({ lineWidth: 100 });
    else if (source === 'yaml') output = JSON.stringify(value, null, 2);
    else output = new TCDTYaml.Document(value).toString({ lineWidth: 100 });
    function walkForJSON() { /* Recheck JSON formatting for precision before serializing. */ if (source === 'json' && !converting) return convert(text, 'convert', 'json'); }
    if (new TextEncoder().encode(output).length > 10 * 1024 * 1024) throw Error('Output exceeds 10 MiB.');
    return { output, extension: action === 'convert' ? (source === 'yaml' ? 'json' : 'yaml') : source, message: 'Document ' + (action === 'convert' ? 'converted' : 'formatted') + ' locally.' };
  }
  scope.TCDTYamlEngine = { convert };
})(typeof self !== 'undefined' ? self : globalThis);
