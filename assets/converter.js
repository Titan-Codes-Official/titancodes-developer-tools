/* Titan Codes Developer Tools — GPL-2.0-or-later. */
(function () {
  'use strict';
  const root = document.querySelector('.tcdt-json'); if (!root) return;
  const $ = selector => root.querySelector(selector);
  const input = $('#tcdt-json-input'), output = $('[data-output]'), columns = $('[data-columns]');
  let worker = null, dataset = null, mapping = [], busy = false, readGeneration = 0;
  const sample = '[\n  {\n    "order_id": "001",\n    "customer": {"name": "Ada", "city": "Pune"},\n    "items": [{"name": "Notebook", "quantity": 2}, {"name": "Pen", "quantity": 3}],\n    "paid": true\n  },\n  {\n    "order_id": "002",\n    "customer": {"name": "Lin", "city": "Bengaluru"},\n    "items": [{"name": "Pencil", "quantity": 1}],\n    "paid": false\n  }\n]';
  function status(message, error = false) { const el = $('[data-status]'); el.textContent = message; el.classList.toggle('tcdt-error', error); input.setAttribute('aria-invalid', error ? 'true' : 'false'); }
  function setBusy(value, label) {
    busy = value; root.setAttribute('aria-busy', value ? 'true' : 'false'); $('[data-action="cancel"]').hidden = !value;
    for (const btn of root.querySelectorAll('[data-action="load"],[data-action="download"],[data-action="sample"]')) btn.disabled = value;
    if (label) status(label);
  }
  function cancel(message) { if (worker) worker.terminate(); worker = null; setBusy(false); if (message) status(message); }
  function invalidate() { readGeneration++; dataset = null; mapping = []; output.hidden = true; columns.replaceChildren(); $('[data-preview]').replaceChildren(); }
  function runWorker(payload, done) {
    cancel(); setBusy(true, payload.action === 'export' ? 'Preparing your download locally… You can cancel at any time.' : 'Reading and flattening JSON locally…');
    try { worker = new Worker(root.dataset.worker); }
    catch (_) { setBusy(false); status('This browser could not start the local worker. Try a current Chrome, Edge, Firefox or Safari browser.', true); return; }
    const activeWorker = worker;
    worker.onmessage = event => {
      if (worker !== activeWorker) return;
      const result = event.data; cancel();
      if (!result.ok) { status(result.error || 'Conversion failed. Please check your input.', true); return; }
      done(result);
    };
    worker.onerror = () => { cancel(); status('The conversion worker could not complete. Try a smaller file or reload this page.', true); };
    try { worker.postMessage(payload); } catch (_) { cancel(); status('The data could not be passed to the conversion worker. Clear and load it again.', true); }
  }
  function selected() { return mapping.filter(m => m.enabled); }
  function paintPreview() {
    if (!dataset) return;
    const table = $('[data-preview]'), allFields = selected(), fields = allFields.slice(0,50); table.replaceChildren();
    const caption = document.createElement('caption'); caption.textContent = 'Data preview — ' + Math.min(dataset.rows.length, 100) + ' of ' + dataset.rows.length + ' records · ' + fields.length + ' of ' + allFields.length + ' selected columns'; table.append(caption);
    const head = document.createElement('thead'), hr = document.createElement('tr');
    fields.forEach(field => { const th = document.createElement('th'); th.scope = 'col'; th.textContent = field.label; hr.append(th); }); head.append(hr); table.append(head);
    const body = document.createElement('tbody');
    dataset.rows.slice(0, 100).forEach(row => { const tr = document.createElement('tr'); fields.forEach(field => { const td = document.createElement('td'); const val = Object.prototype.hasOwnProperty.call(row, field.key) ? row[field.key] : null; td.textContent = val == null ? '' : String(val); tr.append(td); }); body.append(tr); }); table.append(body);
    $('[data-count]').textContent = dataset.rows.length.toLocaleString() + ' rows · ' + allFields.length.toLocaleString() + ' columns';
  }
  function paintColumns(focusIndex, focusDirection) {
    columns.replaceChildren();
    mapping.forEach((field, index) => {
      const row = document.createElement('div'); row.className = 'tcdt-column-row';
      const label = document.createElement('label'); label.className = 'tcdt-column-check';
      const check = document.createElement('input'); check.type = 'checkbox'; check.checked = field.enabled; check.setAttribute('aria-label', 'Include ' + field.key);
      check.addEventListener('change', () => { field.enabled = check.checked; paintPreview(); });
      const name = document.createElement('span'); name.textContent = field.key; label.append(check, name);
      const rename = document.createElement('input'); rename.type = 'text'; rename.value = field.label; rename.maxLength = 200; rename.setAttribute('aria-label', 'Column heading for ' + field.key); rename.setAttribute('data-gramm', 'false');
      rename.addEventListener('input', () => { field.label = rename.value; paintPreview(); });
      row.append(label, rename);
      for (const [direction, delta, symbol] of [['up', -1, '↑'], ['down', 1, '↓']]) {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'tcdt-move'; button.textContent = symbol; button.dataset.move = direction; button.setAttribute('aria-label', 'Move ' + field.key + ' ' + direction); button.disabled = index + delta < 0 || index + delta >= mapping.length;
        button.addEventListener('click', () => { [mapping[index], mapping[index + delta]] = [mapping[index + delta], mapping[index]]; paintColumns(index + delta, direction); paintPreview(); }); row.append(button);
      }
      columns.append(row);
    });
    if (focusIndex != null) columns.children[focusIndex]?.querySelector('[data-move="' + focusDirection + '"]')?.focus();
  }
  async function load() {
    if (busy) return; const text = input.value;
    if (!text.trim()) { status('Paste JSON or choose a file first.', true); input.focus(); return; }
    invalidate();
    runWorker({ text }, result => { dataset = result.result; mapping = dataset.keys.map(key => ({ key, label: key || '(empty key)', enabled: true })); paintColumns(); paintPreview(); output.hidden = false; status('Loaded ' + dataset.rows.length.toLocaleString() + ' records. Review your preview and download options.'); output.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  }
  function saveBlob(blob, filename) {
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function download() {
    if (!dataset || busy) return;
    const fields = selected();
    if (!fields.length) { status('Select at least one column before exporting.', true); return; }
    const headings = fields.map(m => m.label.trim());
    if (headings.some(x => !x) || new Set(headings).size !== headings.length) { status('Give each selected column a nonempty, unique heading.', true); return; }
    const format = $('#tcdt-format').value;
    const filename = ($('#tcdt-filename').value.trim().replace(/[<>:"/\\|?*\x00-\x1f]/g, '-').replace(/\.(xlsx|csv)$/i, '') || 'titan-codes-data') + '.' + format;
    runWorker({ action: 'export', rows: dataset.rows, fields: fields.map((f,i)=>({key:f.key,label:headings[i]})), includeHeaders:$('[data-headers]').checked, format }, result => { saveBlob(new Blob([format === 'csv' ? result.csv : result.buffer], { type: format === 'csv' ? 'text/csv;charset=utf-8' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), filename); status('Download prepared: ' + filename + '. Your data was processed in this browser.'); });
  }
  root.addEventListener('click', event => {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'sample') { cancel(); invalidate(); input.value = sample; $('#tcdt-json-file').value = ''; status('Sample loaded. Select Load and preview to explore it.'); }
    if (action === 'load') load();
    if (action === 'download') download();
    if (action === 'cancel') cancel('Cancelled. No partial file was downloaded.');
    if (action === 'clear') { cancel(); invalidate(); input.value = ''; $('#tcdt-json-file').value = ''; status('Cleared. No saved history is kept.'); input.focus(); }
  });
  input.addEventListener('input', () => { cancel(); invalidate(); status('Input changed. Load it again to refresh the preview.'); });
  $('#tcdt-json-file').addEventListener('change', async event => {
    const file = event.target.files[0]; if (!file) return; cancel(); invalidate();
    const generation = readGeneration;
    if (file.size > 10 * 1024 * 1024) { event.target.value = ''; status('Choose a JSON file no larger than 10 MB.', true); return; }
    try { const text = await file.text(); if (generation !== readGeneration) return; input.value = text; status('File read locally: ' + file.name + '. Select Load and preview.'); } catch (_) { if (generation === readGeneration) status('The selected file could not be read. Try choosing it again.', true); }
  });
  window.addEventListener('pagehide', () => { cancel(); invalidate(); input.value = ''; });
})();
