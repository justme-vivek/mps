// Double-tapping Save must send exactly one create request.
const L = require('./lib');
const { T, S, nav, login } = L;
(async () => {
  const b = await L.chromium.launch();
  const { ctx, pg } = await L.newPage(b, 1280, 800);
  S('Double tap');
  await login(pg, 'admin@mps.test');
  await nav(pg, 'Notices');
  await pg.waitForTimeout(700);
  let posts = 0;
  pg.on('request', (r) => r.method() === 'POST' && /\/notices$/.test(r.url()) && posts++);
  await pg.getByRole('button', { name: /New notice/ }).first().click();
  await pg.getByPlaceholder('Notice title').fill('Double tap notice');
  await pg.getByPlaceholder('Write the full notice…').fill('Body');
  const save = pg.getByRole('button', { name: /^Save$/ }).last();
  const box = await save.boundingBox();
  // two clicks inside the same frame, before React can re-render the disabled button
  await pg.evaluate(({ x, y }) => {
    const el = document.elementFromPoint(x, y);
    for (let i = 0; i < 2; i++) el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  await pg.waitForTimeout(1500);
  T('Save pressed twice sends one create request', posts === 1, `requests: ${posts}`);
  await ctx.close();
  await b.close();
  const f = L.results.filter((r) => !r.ok);
  console.log(`\n${L.results.length - f.length}/${L.results.length} passed`);
  f.forEach((r) => console.log('FAIL', r.name, r.detail));
})();
