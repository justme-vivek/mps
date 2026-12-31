const test = require('node:test');
const assert = require('node:assert/strict');

// Fake models record what would be written to the database.
let written = null;
const fake = { findOneAndUpdate: async (filter, update) => ((written = { filter, update }), { ok: true }) };
for (const m of ['Settings', 'Content']) {
  const p = require.resolve(`../models/${m}`);
  require.cache[p] = { id: p, filename: p, loaded: true, exports: fake };
}
const { updateGlobalSettings } = require('../controllers/settingsController');
const { updateContentSection } = require('../controllers/contentController');

const res = () => ({
  code: 200,
  body: null,
  status(c) {
    this.code = c;
    return this;
  },
  json(b) {
    this.body = b;
    return this;
  },
});

test('settings: only the five text fields are written, as a $set', async () => {
  written = null;
  const r = res();
  await updateGlobalSettings(
    { body: { schoolName: ' MPS ', phone: '123', isGlobal: false, _id: 'x', $unset: { a: 1 }, role: 'admin' } },
    r
  );
  assert.equal(r.code, 200);
  assert.deepEqual(written.update, { $set: { schoolName: 'MPS', phone: '123' } });
  assert.deepEqual(written.filter, { isGlobal: true });
});

test('settings: non-text and oversized values are rejected before any write', async () => {
  for (const body of [{ email: { $ne: 1 } }, { address: 'x'.repeat(501) }]) {
    written = null;
    const r = res();
    await updateGlobalSettings({ body }, r);
    assert.equal(r.code, 400);
    assert.equal(written, null);
  }
});

test('content: only title and content are written; odd section ids are refused', async () => {
  written = null;
  const r = res();
  await updateContentSection(
    { params: { sectionId: 'about' }, body: { title: 'T', content: 'C', sectionId: 'evil', metadata: { a: 1 } } },
    r
  );
  assert.equal(r.code, 200);
  assert.deepEqual(written.update, { $set: { title: 'T', content: 'C' } });

  for (const sectionId of ['', 'A B', '../x', 'a'.repeat(41), '$where']) {
    written = null;
    const bad = res();
    await updateContentSection({ params: { sectionId }, body: { title: 'T' } }, bad);
    assert.equal(bad.code, 400, sectionId);
    assert.equal(written, null);
  }
  const big = res();
  await updateContentSection({ params: { sectionId: 'about' }, body: { content: 'x'.repeat(20001) } }, big);
  assert.equal(big.code, 400);
});
