// On the web a signed-in user pressing Download opens the PDF in a new tab (no app cache on the web).
const L = require('./lib');
const { T, S, nav, login } = L;
(async () => {
  const b = await L.chromium.launch();
  const { ctx, pg } = await L.newPage(b, 1280, 800);
  S('PDF download (web)');
  await login(pg, 'user@mps.test');
  await nav(pg, 'More');
  await nav(pg, 'Downloads'); // in-app navigation: a page reload would drop the in-memory web session
  await pg.waitForTimeout(800);
  await pg.waitForTimeout(1200);
  const btn = pg.getByRole('button', { name: /^Download / }).first();
  const found = (await btn.count()) > 0;
  T('Downloads page lists a download button', found);
  if (found) {
    const popup = pg.waitForEvent('popup', { timeout: 6000 }).catch(() => null);
    await btn.click();
    const p = await popup;
    T('Pressing Download opens the file in a new tab', !!p, p ? p.url().slice(0, 60) : 'no popup');
    T('No download-failed toast', (await pg.getByText('Download failed').count()) === 0);
  }
  T('No runtime errors', pg.errors.length === 0, pg.errors.join(' | '));
  await b.close();
  const f = L.results.filter((r) => !r.ok);
  console.log(`\n${L.results.length - f.length}/${L.results.length} passed`);
})();
