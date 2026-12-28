const test = require('node:test');
const assert = require('node:assert');
const { findPaged } = require('../utils/paginate');

// Minimal stand-in for a Mongoose model: records skip/limit, returns the chain.
const fakeModel = () => {
  const calls = {};
  const chain = {
    sort: () => chain,
    skip: (n) => ((calls.skip = n), chain),
    limit: (n) => ((calls.limit = n), chain),
    lean: () => chain,
  };
  return { calls, find: () => chain, countDocuments: async () => 120 };
};
const res = () => ({
  headers: {},
  set(k, v) {
    this.headers[k] = v;
  },
});

test('caps limit at 50 and sets X-Total-Count', async () => {
  const m = fakeModel();
  const r = res();
  await findPaged(m, {}, {}, { query: { limit: '500', page: '3' } }, r);
  assert.equal(m.calls.limit, 50);
  assert.equal(m.calls.skip, 100);
  assert.equal(r.headers['X-Total-Count'], '120');
});

test('page below 1 is treated as page 1', async () => {
  const m = fakeModel();
  await findPaged(m, {}, {}, { query: { limit: '10', page: '-4' } }, res());
  assert.equal(m.calls.skip, 0);
});

test('no limit falls back to 50 and still reports the total', async () => {
  const calls = {};
  const q = {
    sort: () => q,
    skip: (n) => ((calls.skip = n), q),
    limit: (n) => ((calls.limit = n), q),
    lean: () => Promise.resolve(['row']),
  };
  const model = { find: () => q, countDocuments: async () => 400 };
  const headers = {};
  await findPaged(model, {}, {}, { query: {} }, { set: (k, v) => (headers[k] = v) });
  assert.equal(calls.limit, 50);
  assert.equal(calls.skip, 0);
  assert.equal(headers['X-Total-Count'], '400');
});
