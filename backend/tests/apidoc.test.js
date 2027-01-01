const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { buildApiDoc } = require('../scripts/apiDoc');

test('docs/API.md matches the routes (run `node backend/scripts/apiDoc.js` to refresh)', () => {
  const committed = fs.readFileSync(path.join(__dirname, '..', '..', 'docs', 'API.md'), 'utf8');
  assert.equal(committed, buildApiDoc());
});
