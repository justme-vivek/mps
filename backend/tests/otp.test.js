const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

process.env.JWT_SECRET ||= 'test';

// In-memory stand-in for the Otp model. Each operation runs without awaiting inside, so it is atomic
// like a MongoDB single-document update; this checks the verify logic, not MongoDB itself.
const docs = new Map();
const matches = (d, f) =>
  Object.entries(f).every(([k, v]) => {
    if (v && typeof v === 'object' && !(v instanceof Date)) {
      if ('$gt' in v) return d[k] > v.$gt;
      if ('$lt' in v) return d[k] < v.$lt;
    }
    return v === null ? d[k] == null : String(d[k]) === String(v);
  });
const find = (f) => [...docs.values()].find((d) => matches(d, f));
const FakeOtp = {
  findById: async (id) => docs.get(String(id)) || null,
  findOneAndUpdate: async (f, u) => {
    const d = find(f);
    if (!d) return null;
    if (u.$inc) for (const [k, n] of Object.entries(u.$inc)) d[k] += n;
    return { ...d };
  },
  updateOne: async (f, u) => {
    const d = find(f);
    if (!d) return { modifiedCount: 0 };
    Object.assign(d, u.$set);
    return { modifiedCount: 1 };
  },
};
const modelPath = require.resolve('../models/Otp');
require.cache[modelPath] = { id: modelPath, filename: modelPath, loaded: true, exports: FakeOtp };
const { verifyOtp, MAX_ATTEMPTS } = require('../utils/otp');
const crypto = require('crypto');

const hash = (code) => crypto.createHmac('sha256', process.env.JWT_SECRET).update(code).digest('hex');
function seed(code = '123456', over = {}) {
  const id = String(docs.size + 1);
  docs.set(id, {
    _id: id,
    email: 'a@b.c',
    purpose: 'reset',
    otpHash: hash(code),
    attempts: 0,
    consumedAt: null,
    expiresAt: new Date(Date.now() + 60_000),
    ...over,
  });
  return id;
}
const run = (otpId, code, extra = {}) =>
  verifyOtp({ otpId, purpose: 'reset', code, ...extra }).then(
    () => 'ok',
    (e) => e.message
  );

test('correct code is accepted once; second use is rejected', async () => {
  const id = seed();
  assert.equal(await run(id, '123456'), 'ok');
  assert.match(await run(id, '123456'), /already used/);
});

test('two parallel requests with the right code: exactly one wins', async () => {
  const id = seed();
  const out = await Promise.all([run(id, '123456'), run(id, '123456')]);
  assert.equal(out.filter((r) => r === 'ok').length, 1);
});

test('parallel wrong guesses cannot exceed the attempt limit, even with the right code last', async () => {
  const id = seed();
  const guesses = Array.from({ length: 50 }, (_, i) => String(100000 + i));
  const out = await Promise.all([...guesses.map((g) => run(id, g)), run(id, '123456')]);
  assert.equal(out.filter((r) => r === 'ok').length, 0, 'the 51st request must not get through');
  const wrong = out.filter((r) => /Incorrect code/.test(r)).length;
  assert.ok(wrong <= MAX_ATTEMPTS, `compared ${wrong} codes`);
  assert.equal(docs.get(id).attempts, MAX_ATTEMPTS);
});

test('expired, wrong-purpose and wrong-email requests are refused and burn no attempt', async () => {
  const expired = seed('123456', { expiresAt: new Date(Date.now() - 1000) });
  assert.match(await run(expired, '123456'), /expired/);
  const id = seed();
  assert.match(
    await verifyOtp({ otpId: id, purpose: 'register', code: '123456' }).then(
      () => 'ok',
      (e) => e.message
    ),
    /no longer valid/
  );
  assert.match(await run(id, '123456', { email: 'someone@else.c' }), /no longer valid/);
  assert.equal(docs.get(id).attempts, 0);
});
