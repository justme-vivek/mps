// With reduced motion on, loading skeletons must be static (no shimmer sweep element).
const L = require('./lib');
const { T, S, BASE } = L;

async function sweepCount(b, reducedMotion) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion });
  const pg = await ctx.newPage();
  // Hold the notices response so the skeleton stays on screen long enough to inspect.
  await pg.route('**/api/notices*', async (route) => {
    await new Promise((r) => setTimeout(r, 2500));
    route.continue();
  });
  await pg.goto(BASE + '/notices');
  await pg.waitForTimeout(1200);
  const skeletons = await pg.locator('[aria-hidden=true]').count();
  const sweeps = await pg.locator('[style*="skewX"]').count();
  await ctx.close();
  return { skeletons, sweeps };
}

(async () => {
  const b = await L.chromium.launch();
  S('Reduced motion');
  const normal = await sweepCount(b, 'no-preference');
  const reduced = await sweepCount(b, 'reduce');
  T('Normal motion: skeleton shimmer is rendered', normal.sweeps > 0, JSON.stringify(normal));
  T('Reduced motion: skeleton is static (no shimmer)', reduced.sweeps === 0 && reduced.skeletons > 0, JSON.stringify(reduced));
  await b.close();
  const f = L.results.filter((r) => !r.ok);
  console.log(`\n${L.results.length - f.length}/${L.results.length} passed`);
})();
