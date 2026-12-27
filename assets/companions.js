/* Titan Codes companion tools. GPL-2.0-or-later. */
(function () {
  'use strict';
  const root = document.querySelector('.tcdt-companion'); if (!root) return;
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const input = $('[data-input]'), file = $('[data-file]'), result = $('[data-result]');
  let worker = null, generation = 0, sourceFile = null, loaded = false, json = '', extension = 'json';
  function status(s, error = false) { $('[data-status]').textContent = s; $('[data-status]').classList.toggle('tcdt-error', error); }
  function cancel() { if (worker) worker.terminate(); worker = null; root.removeAttribute('aria-busy'); $$('[data-work]').forEach(b => b.disabled = false); $('[data-action="cancel"]').hidden = true; }
  function invalidate() { generation++; cancel(); loaded = false; json = ''; result.hidden = true; $('[data-output]').value = ''; if ($('[data-preview]')) $('[data-preview]').replaceChildren(); if ($('[data-fields]')) $('[data-fields]').replaceChildren(); if ($('[data-config]')) $('[data-config]').hidden = true; }
  function warnings(items) { $('[data-warnings]').textContent = (items || []).join(' '); }
  function run(payload, done) {
    cancel(); status('Processing locallyâ€¦'); root.setAttribute('aria-busy', 'true'); $$('[data-work]').forEach(b => b.disabled = true); $('[data-action="cancel"]').hidden = false;
    try { worker = new Worker(root.dataset.worker); const active = worker;
      worker.onmessage = event => { if (active !== worker) return; const r = event.data; cancel(); if (!r.ok) { status(r.error, true); return; } done(r); };
      worker.onerror = () => { if (active !== worker) return; cancel(); status('The worker could not finish. Try a smaller input or reload this page.', true); };
      worker.postMessage(payload);
    } catch (_) { cancel(); status('Could not start local processing. Try a current browser.', true); }
  }
  function save(content, ext) { const url = URL.createObjectURL(new Blob([content], { type: ext === 'json' ? 'application/json;charset=utf-8' : 'text/yaml;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = 'titan-codes-data.' + ext; a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); }
  function show(content, ext) { json = content; extension = ext; $('[data-output]').value = content; result.hidden = false; }
  async function pick() {
    invalidate(); sourceFile = null; const f = file.files[0]; if (!f) return;
    const max = root.dataset.kind === 'import' ? 10 : 2;
    if (f.size > max * 1024 * 1024) { status('File exceeds ' + max + ' MiB.', true); return; }
    const token = generation;
    try {
      if (root.dataset.kind === 'import' && /\.xlsx$/i.test(f.name)) {
        const buffer = await f.arrayBuffer(); if (token !== generation) return; sourceFile = buffer; input.value = ''; input.disabled = true;
        run({ kind: 'xlsx', action: 'inspect', buffer }, r => { const select = $('[data-sheet]'); select.replaceChildren(); r.sheets.forEach(name => { const option = document.createElement('option'); option.value = name; option.textContent = name; select.append(option); }); $('[data-sheet-wrap]').hidden = false; status('Workbook read locally. Select a sheet, then Load and preview.'); });
      } else {
        if (root.dataset.kind === 'import' && !/\.(csv|tsv|txt)$/i.test(f.name)) throw Error('Choose a CSV, TSV or XLSX file. Legacy XLS and encrypted workbooks are unsupported.');
        const buffer = await f.arrayBuffer(); if (token !== generation) return; const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer); input.disabled = false; input.value = text; if ($('[data-sheet-wrap]')) $('[data-sheet-wrap]').hidden = true; status('File read locally. Choose an action to continue.');
      }
    } catch (e) { if (token === generation) status(e.message || 'Could not read the file. Use UTF-8 text.', true); }
  }
  file.addEventListener('change', pick);
  input.addEventListener('input', () => { invalidate(); sourceFile = null; status('Input changed. Run again to update the output.'); });
  function payload(action) { return sourceFile ? { kind: 'xlsx', buffer: sourceFile, sheet: $('[data-sheet]').value, action, firstRow: $('[data-first-row]').checked } : { kind: 'csv', text: input.value, delimiter: $('[data-delimiter]').value, action, firstRow: $('[data-first-row]').checked }; }
  function renderHeaders(r) {
    const container = $('[data-fields]'); container.replaceChildren();
    r.headers.forEach((name, i) => { const label = document.createElement('label'); label.textContent = 'Column ' + (i + 1); const field = document.createElement('input'); field.type = 'text'; field.value = name; field.dataset.header = ''; field.setAttribute('aria-label', 'Field name for column ' + (i + 1)); field.addEventListener('input', () => { cancel(); result.hidden = true; json = ''; $('[data-output]').value = ''; status('Field names changed. Generate JSON again.'); }); label.append(field); container.append(label); });
    loaded = true; $('[data-config]').hidden = false; warnings(r.warnings); status('Loaded ' + r.count + ' data rows and ' + r.width + ' columns. Check field names, then Generate JSON.'); exportImport();
  }
  function exportImport() {
    if (!loaded) { status('Load the data first.', true); return; }
    const fields = $$('[data-header]'), names = fields.map(e => e.value); fields.forEach(e => e.setAttribute('aria-invalid', !e.value.trim() || names.filter(n => n === e.value).length > 1 ? 'true' : 'false'));
    if (fields.some(e => e.getAttribute('aria-invalid') === 'true')) { status('Use unique, nonempty field names before generating JSON.', true); return; }
    const p = payload('export'); p.options = { headers: names, firstRow: $('[data-first-row]').checked, typed: $('[data-types]').checked };
    run(p, r => { show(r.json, 'json'); warnings(r.warnings); const table = $('[data-preview]'); table.replaceChildren(); const caption = document.createElement('caption'); caption.textContent = r.count + ' records Â· preview up to 100 rows and 50 columns'; table.append(caption); const head = document.createElement('tr'); r.keys.forEach(k => { const th = document.createElement('th'); th.scope = 'col'; th.textContent = k; head.append(th); }); table.append(head); r.preview.forEach(row => { const tr = document.createElement('tr'); r.keys.forEach(k => { const td = document.createElement('td'); td.textContent = row[k] === null ? 'null' : String(row[k]); tr.append(td); }); table.append(tr); }); status('Generated ' + r.count + ' JSON records locally.'); });
  }
  if (root.dataset.kind === 'import') {
    ['[data-first-row]', '[data-sheet]', '[data-delimiter]'].forEach(s => $(s).addEventListener('change', () => { invalidate(); status('Settings changed. Load and preview again.'); }));
    $('[data-types]').addEventListener('change', () => { cancel(); json = ''; result.hidden = true; $('[data-output]').value = ''; status('Type setting changed. Generate JSON again.'); });
  } else $('[data-source]').addEventListener('change', () => { invalidate(); status('Input format changed. Choose an action.'); });
  root.addEventListener('click', async event => {
    const btn = event.target.closest('[data-action]'); if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'cancel') { cancel(); status('Cancelled. No input was uploaded.'); }
    else if (action === 'clear') { invalidate(); sourceFile = null; input.disabled = false; input.value = ''; file.value = ''; warnings([]); if ($('[data-sheet-wrap]')) $('[data-sheet-wrap]').hidden = true; status('Cleared.'); }
    else if (action === 'sample') {
      invalidate(); sourceFile = null; file.value = ''; input.disabled = false; if ($('[data-sheet-wrap]')) $('[data-sheet-wrap]').hidden = true;
      input.value = root.dataset.kind === 'import' ? 'id,name,active\n001,Ada,true\n002,"Lin, Q",false' : $('[data-source]').value === 'json' ? '{"service":"Titan Codes","features":["APIs","Cloud"],"ready":true}' : '# Example configuration\nservice: Titan Codes\nfeatures:\n  - APIs\n  - Cloud\nready: true\n'; status('Sample loaded. Choose an action.');
    } else if (action === 'load') run(payload('load'), renderHeaders);
    else if (action === 'generate') exportImport();
    else if (['validate','format','convert'].includes(action)) { result.hidden = true; json = ''; run({ text: input.value, action, source: $('[data-source]').value }, r => { if (r.output) show(r.output, r.extension); status(r.message); }); }
    else if (action === 'copy') { try { await navigator.clipboard.writeText(json); status('Output copied.'); } catch (_) { status('Clipboard unavailable. Select and copy the output manually.', true); } }
    else if (action === 'download' && json) { save(json, extension); status('Download prepared locally.'); }
  });
  addEventListener('pagehide', () => { cancel(); sourceFile = null; json = ''; input.value = ''; $('[data-output]').value = ''; });
})();
