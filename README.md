# Titan Codes Developer Tools

Free browser tools for WordPress: JSON to Excel, CSV/Excel to JSON, YAML ↔ JSON, and an isolated HTML/CSS/JavaScript playground.

## Installation

Zip this folder as `titancodes-developer-tools`, upload through Plugins > Add Plugin > Upload Plugin, and activate. Activation idempotently creates `/tools/`, `/tools/json-to-excel/`, and `/tools/html-editor/`, plus a Tools entry in the primary menu. Existing unrelated pages are never overwritten. If a URL conflicts, resolve it before reactivating. No data is deleted on deactivation.

Shortcodes: `[tc_tools_hub]`, `[tc_json_to_excel]`, `[tc_html_editor]`, `[tc_csv_to_json]`, `[tc_yaml_to_json]`. Version 1.1.0 adds `/tools/csv-to-json/` and `/tools/yaml-to-json/` on the next administrator request after an update. Existing page content/metadata and Tools menu entries are preserved. No database migration or conversion endpoint.

Requires WordPress 6.0+, PHP 7.4+, and a modern browser with Web Workers, Blob downloads and iframe sandbox support. The plugin page template targets the Titan Codes header/footer wrappers.

## JSON converter

Paste/upload strict JSON. Root input is one object or an array of objects. Objects flatten into dotted paths; lists become indexed columns. Exactly one row per top-level object. Literal backslashes/dots/brackets in keys are escaped; an empty key is represented by `\e`. Select, rename and reorder fields; preview up to 100 rows/50 selected columns and download all accepted data as XLSX or UTF-8 CSV. Input limit: 10 MiB, 10,000 records, 1,000 columns, depth 30. Duplicate object keys are rejected.

Missing/null/empty-container values export as blank cells. Strings preserve leading zeros and date-like text. Numbers over 15 significant digits, unsafe integers, overflow and underflow tokens remain text. Formula-like strings are literal XLSX cells; CSV prefixes formula-triggering strings with an apostrophe. The download notes disclose this CSV transformation.

## HTML playground

HTML, CSS and JavaScript tabs; explicit Run (Ctrl/Cmd+Enter), isolated preview, copy active tab, combined HTML download, confirmed Reset, light/dark theme, fullscreen and preview width presets. Code is not executed on typing. Source preview limit is 3 MiB. External resources, requests, forms and frame navigation are blocked by preview CSP, opaque sandbox and a page-specific `frame-src none` policy. Do not relax these protections. Arbitrary synchronous infinite loops can still stall a browser renderer; source size is not an execution timeout.

## Privacy and performance

No conversion endpoint, input upload, saved code history or input analytics. Input buffers are cleared on leaving the page. Only the editor theme preference uses localStorage. Exclude these tool input areas from any third-party session replay or custom input tracking introduced later. Browser extensions are controlled by the visitor. Plugin code/public pages and normal access logs are separate from user input content.

Only relevant tool assets load on shortcode pages. SheetJS loads inside the export worker only for XLSX. No runtime CDN dependencies. A future theme change may require adapting the tool page template.

## Development and verification

`node tests/engine.test.cjs` exercises parsing, flattening, precision, path collisions, errors, limits and CSV protection. Run PHP syntax checks on PHP files. Browser QA should cover actual XLSX/CSV downloads, controls, worker cancellation, both preview isolation policies and viewports 390/768/1280/1440. Do not use real private data in tests.

## Dependencies and licensing

Original plugin code: GPL-2.0-or-later (see LICENSE). CodeMirror 5.65.21: MIT; SheetJS CE 0.20.3: Apache-2.0. License texts are in assets/vendor. Their original copyright notices remain in the distributed files. The GPL-2.0-or-later option permits use under GPLv3 where required for combined license compatibility.

Official sources: https://codemirror.net/ and https://docs.sheetjs.com/docs/getting-started/installation/standalone/ . SheetJS bundle SHA256: cc015130aa8521e7f088f88898eba949ccdcbfb38df0bd129b44b7273c3a6f41.

## Release and rollback

Build a ZIP with the top-level plugin directory, excluding `.git`, development test outputs and credentials. Save the previous release before updating. To roll back, reinstall that plugin ZIP. Deactivation preserves pages/menu/content; remove the Tools menu link or unpublish the new pages if taking the tools offline. Website theme/content corrections and private snapshots are maintained separately from this public source repository.

## CSV/Excel to JSON (1.1.0)

UTF-8 CSV/TSV paste or upload; XLSX upload and one selected sheet. First-row editable headers or generated column_N names; final keys must be unique and nonempty. Default output preserves displayed text. Optional safe number/Boolean inference retains dates, leading-zero strings, underflow and high-precision values as text. Empty cells are null; wholly empty rows are omitted. Formula cells use saved results only, never recalculated; missing cached results are null and a warning explains stale caches. Cell errors are visible text; merged cells use the anchor only; hidden rows/columns are included.

Limits: 10 MiB compressed/input bytes, 10,000 data rows, 1,000 columns, one million rectangular cells, 25 MiB JSON output; preview100rows/50columns. ZIP central directory must declare at most64MiB expanded content and20,000entries. ZIP64 and encryption unsupported. These bounds and cancellation reduce risk but cannot guarantee memory availability on every device. Strictly check declared ranges before building arrays. Never silently truncate.

## YAML/JSON (1.1.0)

Validate, format, convert, copy/download, clear. One UTF-8 document; 2MiB input, depth30, 100,000nodes, output10MiB. Local MIT `yaml`2.8.2 bundled with esbuild0.27.2. YAML formatting retains ordinary comments/structure. Conversion accepts JSON-compatible values and rejects aliases, custom tags, duplicate/nonstring keys, nonfinite values, multiple documents and precision-losing numbers. JSON syntax is strict. Numeric rejection is conservative (unsafe integers or more than15significant decimal digits); no silent rounding or number-to-string coercion. YAML syntax validation has fewer restrictions than conversion; it is not Compose/Kubernetes schema validation.

Rebuild YAML vendor bundle using pinned dependencies in `package.json`: `npm install`, then `npm run build:yaml`. Never deploy node_modules. MIT license is assets/vendor/YAML-LICENSE. Run `node tests/companions.test.cjs` for spreadsheet/YAML worker regression checks, plus the original engine suite.

## Changelog

1.1.0: two companion converters and hub cards, per-page assets, bounded workers and idempotent creation of new pages on upgrade. Existing HTML preview policies and existing page metadata remain unchanged.

## Docker Environment Explorer (1.2.0)

Shortcode `[tc_docker_environment]`, path `/tools/docker-compose-environment/`. One Compose file, optional .env, supplied shell KEY=value assignments and up to20 explicitly mapped env_file texts. No network/path loading, runtime/image/CLI inspection, include/extends/multi-file merge or general Compose schema validation. Ordinary anchors/merge keys supported within alias/depth limits. Values in Compose YAML interpolate regardless of quoting; single-quoted .env stays literal. Shell assignments are already evaluated values, not commands. Image ENV and CLI override context remain unknown.

Shows supplied interpolation sources, replaced fields and declared service environment with winning/overridden sources. Missing shell context is unknown unless the user explicitly assumes no other shell variables. Required missing env_file and unsupported inheritance are flagged incomplete. Single-file configuration-selection environment variables are not applied. `format: raw` and `required: false` env_file supported. Booleans in environment mappings must be quoted. Unset/null pass-through values remove lower-priority values when absent under the explicit assumption.

All result values masked by default; per-value reveal is independent of the explicit include-values download checkbox. Default reports contain no `value` fields. Input fields themselves show the supplied text. Never log inputs or errors containing source text; safe parse diagnostics omit values. No input storage or telemetry. Limits:1MiB aggregate supplied text;50services;20fileinputs/references;2,000environment entries/assignments;50,000nodes/operations;depth30;interpolationdepth20;100alias expansion budget;8MiB output;15second worker timeout. Reject rather than silently truncate; tables preview100rows and reports include all accepted entries.

Reference QA uses official Docker Compose v2.39.4 standalone `config --format json`, without starting containers. Five fixture groups cover operators/defaults/empty values, shell/environment/env_file overrides, env_file reference context, quotes/multiline and raw format. Compose config serializes literal dollar signs doubled; comparison normalizes that escaping for displayed values. This is tested-subset evidence, not full Compose/runtime compatibility. The reference executable remains in private QA storage and is not shipped.

## Cron Builder (1.2.0)

Shortcode `[tc_cron_builder]`, path `/tools/cron-builder/`. Original browser engine, no new runtime dependency. Visual five-field builder/presets, expression input, English explanation, named timezone, UTC reference time, next10matches, copy/download/Clear/cancel. Supports `*`, lists, increasing ranges, steps and JAN–DEC/SUN–SAT;Sunday0/7. Literal `*` counts unrestricted; any other day pattern (including steps) counts restricted. Both restricted day fields use OR. Quartz/seconds/years/macros/commands rejected. This calculator's explicit dialect is not a promise about every scheduler.

Uses browser Intl timezone rules. Iterates matching calendar dates, resolves all valid UTC offsets, skips nonexistent wall times and includes both repeated times. Results strictly follow the displayed reference instant. Reference years2000–2100; eight-year horizon, max10results, expression256characters and15second cancellable worker. Shows partial match count/horizon instead of claiming no later runs exist. No jobs installed/executed. Timezone rules depend on the browser's timezone database.

Tests include UTC/Kolkata, day OR, Sunday0/7, leap days/impossible dates, malformed dialects, and both New York and London repeated-time transitions. Synthetic examples contain no real credentials.

## Changelog 1.2.0

Adds Docker Environment Explorer and Cron Builder hub cards/pages, scoped assets and browser workers. Existing tools, theme styles outside new controls and existing page metadata remain intact. The approved site integration also adds one link to the existing Docker article; that content edit is separate from the public plugin activation code.
