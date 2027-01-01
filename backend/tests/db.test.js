// Integration tests against a real MongoDB. They run only when MONGO_TEST_URI is set (CI starts a
// MongoDB service), and refuse to run against anything but a local server, so Atlas is never touched.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { spawn } = require('child_process');
const path = require('path');

const URI = process.env.MONGO_TEST_URI;
const local = URI && /^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(URI);
if (URI && !local) throw new Error('MONGO_TEST_URI must be a local mongodb:// URL (not Atlas)');
const skip = URI ? false : 'set MONGO_TEST_URI to run database tests';

const PORT = 5057;
const API = `http://127.0.0.1:${PORT}`;
const SECRET = 'db-test-secret';
process.env.JWT_SECRET = SECRET;

let mongoose, User, Notice, Otp, server;
const json = (token, body, method = 'POST') => ({
  method,
  headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
  body: JSON.stringify(body),
});
const login = async (email, password) => {
  const r = await fetch(`${API}/api/auth/login`, json(null, { email, password }));
  return { status: r.status, body: await r.json() };
};

test.before(async () => {
  if (skip) return;
  mongoose = require('mongoose');
  User = require('../models/User');
  Notice = require('../models/Notice');
  Otp = require('../models/Otp');
  await mongoose.connect(URI);
  await mongoose.connection.dropDatabase();
  await User.create({ name: 'Admin', email: 'admin@test.dev', password: 'AdminPass123', role: 'admin' });
  await User.create({ name: 'Pupil', email: 'user@test.dev', password: 'UserPass1234', role: 'user' });
  server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: {
      ...process.env,
      PORT: String(PORT),
      MONGO_URI: URI,
      JWT_SECRET: SECRET,
      NODE_ENV: 'test',
      CORS_ORIGINS: '',
      IMAGEKIT_PUBLIC_KEY: 'x',
      IMAGEKIT_PRIVATE_KEY: 'x',
      IMAGEKIT_URL_ENDPOINT: 'https://ik.example.test/x',
    },
    stdio: 'ignore',
  });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`${API}/ready`)).status === 200) return;
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('server did not become ready');
});

test.after(async () => {
  if (skip) return;
  server?.kill();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('health and ready', { skip }, async () => {
  assert.equal((await fetch(`${API}/health`)).status, 200);
  assert.equal((await fetch(`${API}/ready`)).status, 200);
  const r = await fetch(`${API}/health`);
  assert.ok(r.headers.get('x-request-id'));
});

test('login: right password gives a token and the server-decided role; wrong one is refused', { skip }, async () => {
  const ok = await login('admin@test.dev', 'AdminPass123');
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);
  assert.equal(ok.body.user?.role ?? ok.body.role, 'admin');
  assert.equal((await login('admin@test.dev', 'wrong-password')).status, 401);
  assert.equal((await login('nobody@test.dev', 'AdminPass123')).status, 401);
  // an object where a string belongs must be refused, not treated as a query
  const inj = await fetch(`${API}/api/auth/login`, json(null, { email: { $ne: null }, password: 'x' }));
  assert.equal(inj.status, 400);
});

test('writes: no token 401, normal user 403, admin 201; guests can read with a total', { skip }, async () => {
  const admin = (await login('admin@test.dev', 'AdminPass123')).body.token;
  const user = (await login('user@test.dev', 'UserPass1234')).body.token;
  const body = { title: 'Holiday', content: 'School closed on Monday' };
  assert.equal((await fetch(`${API}/api/notices`, json(null, body))).status, 401);
  assert.equal((await fetch(`${API}/api/notices`, json(user, body))).status, 403);
  assert.equal((await fetch(`${API}/api/notices`, json(admin, body))).status, 201);
  const list = await fetch(`${API}/api/notices`);
  assert.equal(list.status, 200);
  assert.equal(list.headers.get('x-total-count'), '1');
  assert.equal((await list.json()).length, 1);
});

test('lists are paged: limit is honoured and the total is reported', { skip }, async () => {
  await Notice.insertMany(Array.from({ length: 4 }, (_, i) => ({ title: `N${i}`, content: 'c' })));
  const r = await fetch(`${API}/api/notices?limit=2&page=2`);
  assert.equal((await r.json()).length, 2);
  assert.equal(r.headers.get('x-total-count'), '5');
});

test('the role is re-read from the database: a demoted admin loses access with the same token', { skip }, async () => {
  const token = (await login('admin@test.dev', 'AdminPass123')).body.token;
  const body = { title: 'Again', content: 'x' };
  assert.equal((await fetch(`${API}/api/notices`, json(token, body))).status, 201);
  await User.updateOne({ email: 'admin@test.dev' }, { role: 'user' });
  assert.equal((await fetch(`${API}/api/notices`, json(token, body))).status, 403);
  await User.updateOne({ email: 'admin@test.dev' }, { role: 'admin' });
});

test('settings: unknown fields are ignored', { skip }, async () => {
  const token = (await login('admin@test.dev', 'AdminPass123')).body.token;
  const r = await fetch(
    `${API}/api/settings`,
    json(token, { schoolName: 'Modern Public School', evil: 'x', isGlobal: false }, 'PUT')
  );
  assert.equal(r.status, 200);
  const doc = await r.json();
  assert.equal(doc.schoolName, 'Modern Public School');
  assert.equal(doc.evil, undefined);
  assert.equal(doc.isGlobal, true);
});

test('OTP against real MongoDB: parallel guesses cannot exceed 5 compares; one code works once', { skip }, async () => {
  const { verifyOtp, MAX_ATTEMPTS } = require('../utils/otp');
  const hash = (c) => crypto.createHmac('sha256', SECRET).update(c).digest('hex');
  const make = () =>
    Otp.create({
      email: 'o@test.dev',
      purpose: 'reset',
      otpHash: hash('123456'),
      expiresAt: new Date(Date.now() + 60000),
      lastSentAt: new Date(),
    });
  const run = (id, code) =>
    verifyOtp({ otpId: id, purpose: 'reset', code }).then(
      () => 'ok',
      (e) => e.message
    );

  const a = await make();
  const guesses = Array.from({ length: 60 }, (_, i) => String(200000 + i));
  const out = await Promise.all([...guesses.map((g) => run(a._id, g)), run(a._id, '123456')]);
  assert.equal(out.filter((r) => r === 'ok').length, 0);
  assert.equal((await Otp.findById(a._id)).attempts, MAX_ATTEMPTS);

  const b = await make();
  const two = await Promise.all([run(b._id, '123456'), run(b._id, '123456'), run(b._id, '123456')]);
  assert.equal(two.filter((r) => r === 'ok').length, 1);
});

test('errors: no internals in responses, a request id is returned, a bad id is a 400', { skip }, async () => {
  const token = (await login('admin@test.dev', 'AdminPass123')).body.token;
  const bad = await fetch(`${API}/api/notices`, json(token, { content: 'no title' }));
  assert.equal(bad.status, 400);
  const body = await bad.json();
  assert.equal(body.error, undefined, 'raw error field must not be sent');
  assert.ok(body.requestId);
  assert.ok(bad.headers.get('x-request-id'));

  const malformed = await fetch(`${API}/api/notices/not-an-id`);
  assert.equal(malformed.status, 400);
  const text = await malformed.text();
  assert.ok(!/Cast to|ObjectId|mongoose/i.test(text), text);
});
