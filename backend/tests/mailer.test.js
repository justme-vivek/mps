const test = require('node:test');
const assert = require('node:assert/strict');

test('without SMTP, sending an OTP fails and the code is neither logged nor returned', async () => {
  for (const k of ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS']) delete process.env[k];
  const logged = [];
  const orig = { log: console.log, warn: console.warn, error: console.error };
  for (const k of Object.keys(orig)) console[k] = (...a) => logged.push(a.join(' '));
  try {
    const { sendOtpEmail } = require('../config/mailer');
    await assert.rejects(() => sendOtpEmail('a@b.c', '654321', 'reset'), /not configured/);
  } finally {
    Object.assign(console, orig);
  }
  assert.ok(!logged.some((l) => l.includes('654321')), 'code must not appear in logs');
});
