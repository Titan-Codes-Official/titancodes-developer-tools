const assert = require('node:assert/strict');
const E = require('../assets/json-engine.js');
let count = 0;
function test(name, fn) { fn(); count++; console.log('PASS ' + name); }
test('nested arrays keep record count and all indexed values', () => {
  const d = E.convert('[{"id":"001","customer":{"name":"Ada"},"items":[{"name":"A"},{"name":"B"}]},{"id":"002","items":[]}]');
  assert.equal(d.rows.length, 2); assert.equal(d.rows[0]['items[1].name'], 'B'); assert.equal(d.rows[0].id, '001'); assert.ok(d.keys.includes('customer.name'));
});
test('preserves numbers before JavaScript or Excel can lose precision', () => {
  const d = E.convert('{"long":123456789012345678901,"decimal":0.1234567890123456789,"normal":42,"scientific":1e309}');
  assert.equal(d.rows[0].long, '123456789012345678901'); assert.equal(d.rows[0].decimal, '0.1234567890123456789'); assert.equal(d.rows[0].normal,42); assert.equal(d.rows[0].scientific,'1e309');
});
test('literal path keys do not collide with nested paths', () => {
  const d = E.convert('{"customer.name":"literal","customer":{"name":"nested"},"items[0]":"text","items":["array"],"__proto__":{"polluted":true}}');
  assert.equal(d.rows[0]['customer\\.name'],'literal'); assert.equal(d.rows[0]['customer.name'],'nested'); assert.equal(d.rows[0]['items\\[0\\]'],'text'); assert.equal({}.polluted,undefined);
  const empty=E.convert('{"":{"x":1},"x":2,"\\\\e":{"x":3},"small":1e-400}');
  assert.equal(empty.rows[0]['\\e.x'],1); assert.equal(empty.rows[0].x,2); assert.equal(empty.rows[0]['\\\\e.x'],3); assert.equal(empty.rows[0].small,'1e-400');
});
test('strict errors for invalid or unsupported JSON', () => {
  for (const text of ['','{bad}', '{"a":1,}', '[1]', 'null', 'true', '[]', '{}', '{"a":01}', '{"a":1e}', '{"a":1,"a":2}']) assert.throws(()=>E.convert(text));
});
test('Unicode, Boolean, null, empty data, missing fields', () => {
  const d = E.convert('[{"name":"नमस्ते 🌏","ok":true,"nil":null,"empty":{}},{"other":false}]');
  assert.equal(d.rows[0].name,'नमस्ते 🌏'); assert.equal(d.rows[0].ok,true); assert.equal(d.rows[0].nil,null); assert.equal(d.rows[0].empty,null); assert.equal(d.rows[1].name,undefined);
});
test('enforces records, columns, input size and depth', () => {
  assert.throws(()=>E.convert(JSON.stringify(Array.from({length:10001},()=>({a:1})))),/record limit/);
  assert.throws(()=>E.convert(JSON.stringify(Object.fromEntries(Array.from({length:1001},(_,i)=>['k'+i,1])))),/columns/);
  assert.throws(()=>E.convert('{"x":"'+'x'.repeat(E.LIMITS.bytes)+'"}'),/10 MB/);
  assert.throws(()=>E.convert('{"a":'.repeat(32)+'1'+'}'.repeat(32)),/Nesting/);
});
test('CSV escapes quotes, delimiters, Unicode and formula-like text', () => {
  const csv=E.toCSV([['id','note'],['001','a,"b"\nnext'],['=1+1','@SUM(A1)'],[-3,false]]);
  assert.ok(csv.startsWith('\uFEFF')); assert.ok(csv.includes('"a,""b""\nnext"')); assert.ok(csv.includes('"\'=1+1"')); assert.ok(csv.includes('"\'@SUM(A1)"')); assert.ok(csv.includes('"-3","false"'));
});
console.log(count+' engine checks passed.');
