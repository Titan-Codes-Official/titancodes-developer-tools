<?php if (!defined('ABSPATH')) { exit; } ?>
<section class="tcdt tcdt-companion" data-kind="yaml" data-worker="<?php echo esc_url(TCDT_URL . 'assets/yaml-worker.js'); ?>" aria-label="YAML and JSON converter">
  <p class="tcdt-intro">Make configuration data easier to work with. Validate syntax, format a document, or convert between YAML and JSON.</p>
  <div class="tcdt-trust"><span>Browser-only processing</span><span>No signup</span><span>No input upload</span></div>
  <section class="tcdt-panel"><span class="tcdt-label">01 · INPUT</span><h2>Add your document</h2>
    <div class="tcdt-import-settings"><label>Input format<select data-source><option value="yaml">YAML</option><option value="json">JSON</option></select></label><label>Choose a local text file<input type="file" data-file accept=".yaml,.yml,.json,.txt"></label></div>
    <div class="tcdt-actions"><button type="button" class="tcdt-btn" data-action="sample" data-work>Load sample</button></div>
    <label>YAML or JSON input<textarea data-input rows="16" spellcheck="false" placeholder="service: Titan Codes&#10;ready: true"></textarea></label>
    <div class="tcdt-actions"><button type="button" class="tcdt-btn" data-action="validate" data-work>Validate</button><button type="button" class="tcdt-btn" data-action="format" data-work>Format</button><button type="button" class="tcdt-btn tcdt-btn-primary" data-action="convert" data-work>Convert</button><button type="button" class="tcdt-btn" data-action="clear">Clear</button><button type="button" class="tcdt-btn" data-action="cancel" hidden>Cancel</button></div>
    <p class="tcdt-note">One document at a time. Limits: 2 MiB input, 30 nesting levels, 100,000 nodes and 10 MiB output.</p>
    <p role="status" class="tcdt-status" aria-live="polite" data-status>Ready for your document.</p><p class="tcdt-note" data-warnings></p>
  </section>
  <section class="tcdt-panel" data-result hidden><span class="tcdt-label">02 · OUTPUT</span><h2>Your result</h2><label>Formatted or converted output<textarea data-output readonly rows="16" spellcheck="false"></textarea></label><div class="tcdt-actions"><button type="button" class="tcdt-btn" data-action="copy">Copy output</button><button type="button" class="tcdt-btn tcdt-btn-primary" data-action="download">Download output</button></div></section>
  <section class="tcdt-guide"><h2>How to convert YAML to JSON</h2><ol><li>Select YAML and paste or open a document.</li><li>Use Validate to check syntax, or Format to tidy the same format.</li><li>Select Convert to produce JSON. Select JSON as the input format for the reverse direction.</li><li>Review, copy or download the result.</li></ol>
    <h3>Will comments and formatting survive?</h3><p>YAML formatting retains ordinary comments and document structure where supported. Conversion changes the representation: JSON has no comments, and original spacing, quoting and formatting are not preserved.</p>
    <h3>Which YAML features can be converted?</h3><p>Conversion accepts JSON-compatible objects, lists, strings, booleans, nulls and safe numbers. Aliases, custom tags, duplicate keys, nonstring mapping keys, nonfinite numbers and multiple documents are rejected. Numbers that would lose precision are rejected rather than rounded or silently changed into strings. Formatting a YAML document has fewer restrictions than conversion.</p>
    <h3>Does this validate Docker Compose or Kubernetes configuration?</h3><p>This tool checks YAML or JSON syntax and conversion compatibility. It does not validate a product-specific configuration schema or execute any configuration.</p>
    <h3>Is my configuration private?</h3><p>Processing happens in a local browser worker. There is no conversion API, file upload or saved input history. Use Clear to discard the current session data.</p>
    <p>Working with spreadsheets? Try <a href="<?php echo esc_url(home_url('/tools/csv-to-json/')); ?>">CSV and Excel to JSON</a> or <a href="<?php echo esc_url(home_url('/tools/json-to-excel/')); ?>">JSON to Excel</a>. Explore <a href="<?php echo esc_url(home_url('/cloud-services/')); ?>">cloud services</a> for production configuration workflows.</p>
  </section>
</section>
