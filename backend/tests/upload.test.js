const test = require('node:test');
const assert = require('node:assert');
const { validateUpload } = require('../utils/imageValidation');

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);
const PDF = Buffer.from('%PDF-1.4\n%test');

test('accepts a real PNG and a real PDF', () => {
  assert.equal(validateUpload({ originalname: 'a.png', buffer: PNG }).ok, true);
  assert.equal(validateUpload({ originalname: 'a.pdf', buffer: PDF }).ok, true);
});

test('rejects disallowed extensions', () => {
  assert.equal(validateUpload({ originalname: 'a.exe', buffer: PNG }).ok, false);
  assert.equal(validateUpload({ originalname: 'noext', buffer: PNG }).ok, false);
});

test('rejects content that is not an image or PDF, even with a good extension', () => {
  assert.equal(validateUpload({ originalname: 'a.png', buffer: Buffer.from('<script>alert(1)</script>') }).ok, false);
});

test('rejects an extension that does not match the content', () => {
  assert.equal(validateUpload({ originalname: 'a.pdf', buffer: PNG }).ok, false);
});
