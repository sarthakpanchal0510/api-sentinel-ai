const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8');
const api = vm.runInNewContext(read('forests.js')+read('inference.js')+';({scoreForests,windowFeatures})');
for (const row of JSON.parse(read('parity.json'))) {
  const prediction = api.scoreForests(row.features);
  assert.ok(Math.abs(prediction.risk-row.risk)<1e-8);
  assert.ok(Math.abs(prediction.anomaly-row.anomaly)<1e-8);
}
assert.equal(api.windowFeatures([]),null);
assert.deepEqual(Array.from(api.windowFeatures(Array.from({length:10},(_,i)=>[100+i,i]))),[109,9,104.5,4.5,7,7]);
console.log('Browser features and both exported forests verified.');
