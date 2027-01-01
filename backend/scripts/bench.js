// API latency snapshot against a real MongoDB: node scripts/bench.js (needs MONGO_TEST_URI, local only).
// Seeds a few dozen rows, starts the server, times sequential GETs and prints p50/p95/max per endpoint.
const path = require('path');
const { spawn } = require('child_process');
const URI = process.env.MONGO_TEST_URI;
if (!URI || !/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(URI)) {
  console.error('Set MONGO_TEST_URI to a local mongodb:// URL (never Atlas).');
  process.exit(1);
}
const mongoose = require('mongoose');
const PORT = 5058;
const API = `http://127.0.0.1:${PORT}/api`;
const N = 200;

const pct = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];

(async () => {
  await mongoose.connect(URI);
  await mongoose.connection.dropDatabase();
  await require('../models/Notice').insertMany(
    Array.from({ length: 60 }, (_, i) => ({ title: `Notice ${i}`, content: 'x'.repeat(400) }))
  );
  await require('../models/Event').insertMany(
    Array.from({ length: 60 }, (_, i) => ({
      title: `Event ${i}`,
      description: 'x'.repeat(200),
      date: new Date(Date.now() + i * 864e5),
    }))
  );
  const server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: {
      ...process.env,
      PORT: String(PORT),
      MONGO_URI: URI,
      JWT_SECRET: 'bench',
      NODE_ENV: 'test',
      IMAGEKIT_PUBLIC_KEY: 'x',
      IMAGEKIT_PRIVATE_KEY: 'x',
      IMAGEKIT_URL_ENDPOINT: 'https://ik.example.test/x',
    },
    stdio: 'ignore',
  });
  try {
    for (let i = 0; i < 60; i++) {
      try {
        if ((await fetch(`http://127.0.0.1:${PORT}/ready`)).status === 200) break;
      } catch {
        /* starting */
      }
      await new Promise((r) => setTimeout(r, 500));
    }
    for (const url of ['/notices?limit=12', '/events?limit=12', '/notices']) {
      for (let i = 0; i < 20; i++) await (await fetch(API + url)).arrayBuffer(); // warm-up
      const times = [];
      for (let i = 0; i < N; i++) {
        const t = process.hrtime.bigint();
        const r = await fetch(API + url);
        await r.arrayBuffer();
        times.push(Number(process.hrtime.bigint() - t) / 1e6);
      }
      times.sort((a, b) => a - b);
      console.log(
        `${('GET ' + url).padEnd(24)} p50 ${pct(times, 50).toFixed(1)} ms  p95 ${pct(times, 95).toFixed(1)} ms  max ${times[N - 1].toFixed(1)} ms  (n=${N})`
      );
    }
  } finally {
    server.kill();
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
})();
