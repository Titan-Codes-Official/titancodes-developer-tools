/* Titan Codes Developer Tools — GPL-2.0-or-later. */
(function () {
  'use strict';
  const root = document.querySelector('[data-editor]'); if (!root) return;
  const $ = s => root.querySelector(s);
  const defaults = {
    html: '<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width,initial-scale=1">\n  <title>My next idea</title>\n</head>\n<body>\n  <main class="card">\n    <span class="eyebrow">HELLO, BUILDER</span>\n    <h1>Make something useful.</h1>\n    <p>Change this page, add your style, and try an interaction.</p>\n    <button id="hello">Try it</button>\n    <p id="message" aria-live="polite"></p>\n  </main>\n</body>\n</html>',
    css: '* { box-sizing: border-box; }\nbody { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; font-family: system-ui, sans-serif; background: #eef4ff; color: #14243b; }\n.card { max-width: 440px; padding: 36px; background: white; border-radius: 24px; box-shadow: 0 20px 60px #193f8c18; }\n.eyebrow { color: #1764db; font-size: 12px; font-weight: 700; letter-spacing: .12em; }\nh1 { font-size: clamp(28px, 6vw, 42px); line-height: 1.1; }\np { line-height: 1.7; }\nbutton { border: 0; border-radius: 12px; background: #1764db; color: white; padding: 12px 22px; font: inherit; cursor: pointer; }',
    js: 'document.querySelector("#hello").addEventListener("click", () => {\n  document.querySelector("#message").textContent = "Your idea is taking shape.";\n});'
  };
  let buffers = { ...defaults }, active = 'html', dirty = false, frame = $('[data-frame]');
  const modes = { html: 'htmlmixed', css: 'css', js: 'javascript' };
  const textarea = $('#tcdt-code'); textarea.value = buffers.html;
  const cm = window.CodeMirror ? CodeMirror.fromTextArea(textarea, { mode: modes.html, lineNumbers: true, lineWrapping: true, indentUnit: 2, tabSize: 2, viewportMargin: 20, inputStyle: 'textarea', screenReaderLabel: 'HTML source code', extraKeys: { 'Ctrl-Enter': run, 'Cmd-Enter': run, Tab: c => c.replaceSelection('  ', 'end') } }) : null;
  const status = text => { $('[data-editor-status]').textContent = text; };
  function source() { return cm ? cm.getValue() : textarea.value; }
  function sync() { buffers[active] = source(); $('[data-stats]').textContent = Object.values(buffers).join('\n').length.toLocaleString() + ' characters · ' + Object.values(buffers).join(' ').trim().split(/\s+/).filter(Boolean).length.toLocaleString() + ' words'; }
  function change() { sync(); dirty = true; status('Edited. Select Run to update the preview.'); }
  if (cm) cm.on('change', change); else textarea.addEventListener('input', change);
  function switchTab(tab) {
    sync(); active = tab;
    for (const button of root.querySelectorAll('[data-tab]')) { const selected = button.dataset.tab === tab; button.setAttribute('aria-selected', String(selected)); button.tabIndex = selected ? 0 : -1; }
    $('#tcdt-editor-panel').setAttribute('aria-labelledby', 'tcdt-tab-' + tab);
    if (cm) { cm.setOption('mode', modes[tab]); cm.setOption('screenReaderLabel', tab.toUpperCase() + ' source code'); cm.setValue(buffers[tab]); cm.refresh(); } else textarea.value = buffers[tab];
    status(tab.toUpperCase() + ' tab selected. Changes run only when you select Run.');
  }
  const esc = text => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  function combined(preview) {
    sync();
    const doc = new DOMParser().parseFromString(buffers.html, 'text/html');
    // External URLs are blocked in preview by CSP. Downloads contain the user's source.
    doc.querySelectorAll('meta[http-equiv="Content-Security-Policy"],base').forEach(e => e.remove());
    const style = doc.createElement('style'); style.textContent = buffers.css.replace(/<\/style/gi, '<\\/style'); doc.head.append(style);
    const script = doc.createElement('script'); script.textContent = buffers.js.replace(/<\/script/gi, '<\\/script'); doc.body.append(script);
    let html = '<!doctype html>\n' + doc.documentElement.outerHTML;
    if (preview) {
      const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'; object-src 'none'; worker-src 'none'";
      const csp = '<meta http-equiv="Content-Security-Policy" content="' + esc(policy) + '">';
      html = html.replace(/<head[^>]*>/i, match => match + csp);
    }
    return html;
  }
  function run() {
    const html = combined(true);
    if (html.length > 3 * 1024 * 1024) { status('Preview is limited to 3 MB of source. Reduce the source size before running.'); return; }
    const next = document.createElement('iframe'); next.title = 'Isolated HTML preview'; next.setAttribute('sandbox', 'allow-scripts'); next.referrerPolicy = 'no-referrer'; next.dataset.frame = ''; next.style.width = $('#tcdt-viewport').value; next.srcdoc = html; frame.replaceWith(next); frame = next;
    status('Preview updated. External requests and form submissions are blocked.'); updateSize();
  }
  function updateSize() { const r = frame.getBoundingClientRect(); $('[data-size]').textContent = 'Preview ' + Math.round(r.width) + ' × ' + Math.round(r.height) + ' px'; }
  function theme(dark) { root.classList.toggle('tcdt-dark', dark); const b = $('[data-editor-action="theme"]'); b.setAttribute('aria-pressed', String(dark)); b.textContent = dark ? 'Light theme' : 'Dark theme'; if (cm) cm.refresh(); }
  try { theme(localStorage.getItem('tcdt-theme') === 'dark'); } catch (_) { /* Private browsing may disable storage. */ }
  root.addEventListener('click', async event => {
    const tab = event.target.closest('[data-tab]'); if (tab) { switchTab(tab.dataset.tab); return; }
    const action = event.target.closest('[data-editor-action]')?.dataset.editorAction;
    if (action === 'run') run();
    if (action === 'copy') { try { await navigator.clipboard.writeText(source()); status('Copied ' + active.toUpperCase() + ' source.'); } catch (_) { if (cm) cm.execCommand('selectAll'); else textarea.select(); status('Clipboard access was unavailable. Source selected; use your browser’s Copy command.'); } }
    if (action === 'download') { const url = URL.createObjectURL(new Blob([combined(false)], { type: 'text/html;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = 'titan-codes-playground.html'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); status('Combined HTML download prepared.'); }
    if (action === 'reset' && (!dirty || confirm('Reset all three source tabs? Unsaved edits will be lost.'))) { buffers = { ...defaults }; active = 'html'; if (cm) cm.setValue(buffers.html); else textarea.value = buffers.html; switchTab('html'); run(); dirty = false; status('Starter restored.'); }
    if (action === 'theme') { const dark = !root.classList.contains('tcdt-dark'); theme(dark); try { localStorage.setItem('tcdt-theme', dark ? 'dark' : 'light'); } catch (_) {} }
    if (action === 'fullscreen') { try { if (document.fullscreenElement) await document.exitFullscreen(); else await $('.tcdt-workspace').requestFullscreen(); } catch (_) { status('Fullscreen is not available in this browser.'); } }
  });
  $('.tcdt-tabs').addEventListener('keydown', event => { if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return; event.preventDefault(); const keys = ['html', 'css', 'js']; let n = keys.indexOf(active); n = event.key === 'Home' ? 0 : event.key === 'End' ? 2 : (n + (event.key === 'ArrowRight' ? 1 : 2)) % 3; switchTab(keys[n]); $('#tcdt-tab-' + keys[n]).focus(); });
  root.addEventListener('keydown', event => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); if (!cm || !event.target.closest('.CodeMirror')) run(); } });
  $('#tcdt-viewport').addEventListener('change', event => { frame.style.width = event.target.value; updateSize(); });
  if (window.ResizeObserver) new ResizeObserver(updateSize).observe($('.tcdt-preview-pane'));
  document.addEventListener('fullscreenchange', () => { if (cm) setTimeout(() => cm.refresh(), 50); $('[data-editor-action="fullscreen"]').textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen'; });
  window.addEventListener('pagehide', () => { buffers = { html: '', css: '', js: '' }; if (cm) cm.setValue(''); else textarea.value = ''; frame.srcdoc = ''; });
  sync(); run(); dirty = false;
})();
