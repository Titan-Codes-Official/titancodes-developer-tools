# Titan Codes Developer Tools

Free browser tools for WordPress: JSON to Excel and an isolated HTML/CSS/JavaScript playground.

## Installation

Zip this folder as `titancodes-developer-tools`, upload through Plugins > Add Plugin > Upload Plugin, and activate. Activation idempotently creates `/tools/`, `/tools/json-to-excel/`, and `/tools/html-editor/`, plus a Tools entry in the primary menu. Existing unrelated pages are never overwritten. If a URL conflicts, resolve it before reactivating. No data is deleted on deactivation.

Shortcodes: `[tc_tools_hub]`, `[tc_json_to_excel]`, `[tc_html_editor]`.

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
