const test = require('node:test');
const assert = require('node:assert/strict');
// Controllers build an ImageKit client on load; dummy values are enough because nothing is sent.
process.env.IMAGEKIT_PUBLIC_KEY ||= 'test';
process.env.IMAGEKIT_PRIVATE_KEY ||= 'test';
process.env.IMAGEKIT_URL_ENDPOINT ||= 'https://ik.example.test/x';
process.env.JWT_SECRET ||= 'test';

const { protect, adminOnly } = require('../middleware/auth');

const WRITES = ['post', 'put', 'patch', 'delete'];
// Writes that are public on purpose (sign-in, registration and password-reset steps) or user-level (favourites).
const PUBLIC_AUTH = new Set([
  '/login',
  '/register/initiate',
  '/register/verify',
  '/forgot-password/initiate',
  '/forgot-password/verify',
  '/reset-password',
]);

// Signed-in users (not only admins) may count a PDF download.
const USER_LEVEL = new Set(['/:id/download']);

function writeRoutes(file) {
  const router = require(`../routes/${file}`);
  const out = [];
  for (const layer of router.stack) {
    if (!layer.route) continue;
    for (const method of WRITES) {
      if (layer.route.methods[method]) {
        const handlers = layer.route.stack.filter((l) => l.method === method).map((l) => l.handle);
        out.push({ label: `${method.toUpperCase()} ${layer.route.path}`, path: layer.route.path, handlers });
      }
    }
  }
  return out;
}

for (const file of ['event', 'notice', 'faculty', 'gallery', 'banner', 'content', 'settings', 'download', 'media']) {
  test(`${file} routes: every write is protect then adminOnly`, () => {
    const routes = writeRoutes(`${file}Routes`);
    assert.ok(routes.length > 0, 'no write routes found, the check would be vacuous');
    for (const r of routes) {
      if (file === 'download' && USER_LEVEL.has(r.path)) {
        assert.ok(r.handlers.includes(protect), `${r.label} must use protect`);
        continue;
      }
      const p = r.handlers.indexOf(protect);
      const a = r.handlers.indexOf(adminOnly);
      assert.ok(p >= 0 && a > p, `${r.label} must run protect before adminOnly`);
    }
  });
}

test('auth routes: only the sign-in and reset steps are public', () => {
  for (const r of writeRoutes('authRoutes')) {
    if (PUBLIC_AUTH.has(r.path)) continue;
    assert.ok(r.handlers.includes(protect), `${r.label} must require a signed-in user`);
  }
});

test('favourite writes require a signed-in user', () => {
  const routes = writeRoutes('favoriteRoutes');
  assert.ok(routes.length > 0);
  for (const r of routes) assert.ok(r.handlers.includes(protect), `${r.label} must use protect`);
});

test('adminOnly rejects a non-admin and a missing user', () => {
  const res = () => ({
    code: 0,
    status(c) {
      this.code = c;
      return this;
    },
    json() {
      return this;
    },
  });
  for (const req of [{ user: { role: 'user' } }, {}]) {
    const r = res();
    let called = false;
    adminOnly(req, r, () => (called = true));
    assert.equal(called, false);
    assert.equal(r.code, 403);
  }
  let ok = false;
  adminOnly({ user: { role: 'admin' } }, res(), () => (ok = true));
  assert.equal(ok, true);
});
