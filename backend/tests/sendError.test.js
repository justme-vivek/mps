const test = require('node:test');
const assert = require('node:assert/strict');
const sendError = require('../utils/sendError');

const res = () => ({
  code: 0,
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
const quiet = (fn) => {
  const orig = console.error;
  console.error = () => {};
  try {
    return fn();
  } finally {
    console.error = orig;
  }
};

test('unexpected errors: generic message plus request id, internals stay out of the body', () => {
  const r = res();
  quiet(() =>
    sendError({ id: 'req-1' }, r, 500, 'Server Error', new Error('connect ECONNREFUSED 10.0.0.5:27017 user=admin'))
  );
  assert.equal(r.code, 500);
  assert.deepEqual(r.body, { message: 'Server Error', requestId: 'req-1' });
});

test('validation errors written in our schemas are shown; a malformed id becomes a 400', () => {
  const v = res();
  const err = { name: 'ValidationError', errors: { title: { kind: 'required', message: 'Title is required' } } };
  quiet(() => sendError({ id: 'r' }, v, 400, 'Invalid notice data', err));
  assert.equal(v.body.message, 'Title is required');

  const enumErr = {
    name: 'ValidationError',
    errors: { status: { kind: 'enum', message: '`x` is not a valid enum value for path `status`.' } },
  };
  const e = res();
  quiet(() => sendError({ id: 'r' }, e, 400, 'Invalid notice data', enumErr));
  assert.equal(e.body.message, 'Invalid notice data'); // driver-generated text is not shown

  const c = res();
  quiet(() =>
    sendError({ id: 'r' }, c, 500, 'Server Error', {
      name: 'CastError',
      path: '_id',
      message: 'Cast to ObjectId failed for value "abc"',
    })
  );
  assert.equal(c.code, 400);
  assert.equal(c.body.message, 'Invalid value for _id');
});
