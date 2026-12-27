/* GPL-2.0-or-later */
importScripts('vendor/yaml.min.js?ver=2.8.2', 'yaml-engine.js?ver=1.1.0');
self.onmessage = function (event) { try { self.postMessage({ ok: true, ...TCDTYamlEngine.convert(event.data.text, event.data.action, event.data.source) }); } catch (error) { self.postMessage({ ok: false, error: error.message }); } };
