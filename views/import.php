<?php if (!defined('ABSPATH')) { exit; } ?>
<section class="tcdt tcdt-companion" data-kind="import" data-worker="<?php echo esc_url(TCDT_URL . 'assets/import-worker.js?ver=' . TCDT_VERSION); ?>" aria-label="CSV and Excel to JSON converter">
  <p class="tcdt-intro">From spreadsheet rows to useful JSON. Choose your sheet, check the field names, and take your data with you.</p>
  <div class="tcdt-trust"><span>Browser-only processing</span><span>No signup</span><span>No file upload</span></div>
  <section class="tcdt-panel"><span class="tcdt-label">01 · INPUT</span><h2>Add CSV or Excel data</h2>
    <div class="tcdt-actions"><button type="button" class="tcdt-btn" data-action="sample" data-work>Load sample</button></div>
    <label>Choose a local CSV, TSV or XLSX file<input type="file" accept=".csv,.tsv,.txt,.xlsx" data-file></label>
    <p class="tcdt-note">Your file stays in this browser. UTF-8 text and unencrypted XLSX only; legacy XLS is unsupported.</p>
    <label>Or paste CSV<textarea data-input rows="10" spellcheck="false" placeholder="id,name&#10;001,Ada"></textarea></label>
    <div class="tcdt-import-settings">
      <label data-sheet-wrap hidden>Worksheet<select data-sheet aria-label="Worksheet"></select></label>
      <label>CSV delimiter<select data-delimiter><option value="">Auto-detect</option><option value=",">Comma</option><option value=";">Semicolon</option><option value="&#9;">Tab</option></select></label>
      <label class="tcdt-checkbox"><input type="checkbox" data-first-row checked>First row contains field names</label>
    </div>
    <div class="tcdt-actions"><button type="button" class="tcdt-btn tcdt-btn-primary" data-action="load" data-work>Load and preview</button><button type="button" class="tcdt-btn" data-action="clear">Clear</button><button type="button" class="tcdt-btn" data-action="cancel" hidden>Cancel</button></div>
    <p class="tcdt-note">Limits: 10 MiB input, 10,000 data rows, 1,000 columns and one million cells. Larger sheets are rejected, never silently truncated.</p>
    <p role="status" class="tcdt-status" aria-live="polite" data-status>Ready for your data.</p><p class="tcdt-note" data-warnings></p>
  </section>
  <section class="tcdt-panel" data-config hidden><span class="tcdt-label">02 · FIELD NAMES</span><h2>Review your JSON fields</h2>
    <p>Field names must be unique and nonempty. In no-header mode, every row is data and names start with column_1.</p>
    <details><summary>Edit field names</summary><div class="tcdt-field-grid" data-fields></div></details>
    <label class="tcdt-checkbox"><input type="checkbox" data-types>Convert safe numbers and true/false values</label>
    <p class="tcdt-note">Text is preserved by default. Leading-zero IDs, long numbers and dates stay text even with type conversion. Empty cells become null; entirely blank rows are skipped.</p>
    <div class="tcdt-actions"><button type="button" class="tcdt-btn tcdt-btn-primary" data-action="generate" data-work>Generate JSON</button></div>
  </section>
  <section class="tcdt-panel" data-result hidden><span class="tcdt-label">03 · OUTPUT</span><h2>Your JSON</h2>
    <div class="tcdt-table-wrap" tabindex="0" role="region" aria-label="Scrollable JSON record preview"><table data-preview></table></div>
    <label>JSON output<textarea data-output readonly rows="14" spellcheck="false"></textarea></label>
    <div class="tcdt-actions"><button type="button" class="tcdt-btn" data-action="copy">Copy JSON</button><button type="button" class="tcdt-btn tcdt-btn-primary" data-action="download">Download JSON</button></div>
    <p class="tcdt-note">Table preview shows up to 100 rows and 50 columns. JSON output and download contain all accepted data, up to 25 MiB.</p>
  </section>
  <section class="tcdt-guide"><h2>How to convert CSV or Excel to JSON</h2><ol><li>Paste CSV or choose a local file.</li><li>For Excel, select one worksheet. Choose whether the first row contains field names.</li><li>Load the data, check the preview, and edit duplicate or blank names if flagged.</li><li>Choose optional type conversion, generate again if needed, then copy or download JSON.</li></ol>
    <h3>What happens to Excel formulas?</h3><p>This tool uses saved formula results and never executes or recalculates formulas. Saved results may be stale. A missing saved result becomes null. Recalculate and save the workbook in your spreadsheet app when fresh values matter.</p>
    <h3>Are dates and IDs changed?</h3><p>Displayed text is preserved by default. Dates stay strings without a guessed timezone. This tool cannot restore digits already rounded in the source workbook. Error cells remain visible error text; merged cells use only their anchor value. Hidden rows and columns are included.</p>
    <h3>Is my file stored?</h3><p>No input or output is uploaded or saved by this tool. Clear removes the current session data. Large files still need browser memory; processing can be cancelled.</p>
    <p>Need the reverse conversion? Try <a href="<?php echo esc_url(home_url('/tools/json-to-excel/')); ?>">JSON to Excel</a>. For configuration data, use <a href="<?php echo esc_url(home_url('/tools/yaml-to-json/')); ?>">YAML ↔ JSON</a>. Explore <a href="<?php echo esc_url(home_url('/api-development-integration/')); ?>">API development and integration</a> for repeatable data workflows.</p>
  </section>
</section>
