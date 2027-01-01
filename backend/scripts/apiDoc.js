// Builds docs/API.md from the real route files, so the doc cannot drift from the code.
//   node scripts/apiDoc.js          rewrite ../docs/API.md
//   (tests/apidoc.test.js fails when the committed file is out of date)
const fs = require('fs');
const path = require('path');

// Controllers build an ImageKit client on load; dummy values are enough because nothing is sent.
process.env.IMAGEKIT_PUBLIC_KEY ||= 'doc';
process.env.IMAGEKIT_PRIVATE_KEY ||= 'doc';
process.env.IMAGEKIT_URL_ENDPOINT ||= 'https://ik.example.test/doc';
process.env.JWT_SECRET ||= 'doc';

const { protect, adminOnly } = require('../middleware/auth');
const { validateFile } = require('../middleware/upload');

function buildApiDoc() {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const mounts = [...server.matchAll(/app\.use\('(\/api\/\w+)',\s*(\w+),\s*require\('\.\/routes\/(\w+)'\)\)/g)].map(
    (m) => ({
      prefix: m[1],
      limiter: m[2],
      file: m[3],
    })
  );
  const lines = [
    '# API reference',
    '',
    '_Generated from `backend/routes/*` by `node backend/scripts/apiDoc.js`. Do not edit by hand; a test fails when it is stale._',
    '',
    'Base URL: the value of `EXPO_PUBLIC_API_URL` (ends in `/api`). Lists accept `?page&limit` (limit 1 to 50, default 50) and return the total in the `X-Total-Count` header.',
    'Access: **Public** needs no token, **Signed in** needs a valid token, **Admin** needs a token whose user is an admin in the database.',
    '',
  ];
  for (const { prefix, limiter, file } of mounts) {
    const router = require(`../routes/${file}`);
    lines.push(
      `## ${prefix}`,
      '',
      `Rate limit: \`${limiter}\`.`,
      '',
      '| Method | Path | Access | Notes |',
      '|---|---|---|---|'
    );
    for (const layer of router.stack) {
      if (!layer.route) continue;
      for (const l of layer.route.stack) {
        const method = l.method.toUpperCase();
        const handlers = layer.route.stack.filter((x) => x.method === l.method).map((x) => x.handle);
        if (handlers[0] !== l.handle) continue; // one row per method
        const access = handlers.includes(adminOnly) ? 'Admin' : handlers.includes(protect) ? 'Signed in' : 'Public';
        const notes = handlers.includes(validateFile) ? 'multipart file upload (type and content checked)' : '';
        lines.push(
          `| ${method} | \`${prefix}${layer.route.path === '/' ? '' : layer.route.path}\` | ${access} | ${notes} |`
        );
      }
    }
    lines.push('');
  }
  return lines.join('\n');
}

module.exports = { buildApiDoc };

if (require.main === module) {
  const out = path.join(__dirname, '..', '..', 'docs', 'API.md');
  fs.writeFileSync(out, buildApiDoc());
  console.log(`wrote ${out}`);
}
