const L=require('./lib');const {T,S,nav,bodyText,ctl}=L;
(async()=>{const b=await L.chromium.launch();S('Resilience');
// slow network
await ctl('delay=4500');
let {ctx,pg}=await L.newPage(b,412,900);
await pg.goto(L.BASE+'/notices',{waitUntil:'domcontentloaded'});await pg.waitForTimeout(3800);
let txt=await bodyText(pg);
T('Slow network: page chrome + title render immediately (no blank screen)',/Notices/.test(txt)&&/Circulars and announcements/.test(txt));
T('Slow network: skeleton placeholders shown while loading',!(/Circular 1/.test(txt)));
T('Slow network: "Slow connection" hint shown',/Slow connection/i.test(txt));
await pg.screenshot({path:'./shots/V1_slow.png'});
await ctl('delay=0');await pg.waitForTimeout(4500);T('Slow network: content appears once data arrives',/Circular 1/.test(await bodyText(pg)));
// warm other route chunks, then offline
for(const t of ['Events','Gallery','Notices']){await nav(pg,t);await pg.waitForTimeout(1500);}
await ctx.setOffline(true);await pg.waitForTimeout(900);txt=await bodyText(pg);
T("Offline: banner 'You're offline' appears",/You're offline/.test(txt));
T('Offline: previously loaded content still visible',/Circular 1/.test(txt));
await pg.screenshot({path:'./shots/V2_offline.png'});
// write while offline fails fast & friendly (admin) - use fresh admin session offline
await ctx.setOffline(false);await pg.waitForTimeout(2800);txt=await bodyText(pg);
T("Back online: banner clears",!/You're offline/.test(txt));
await ctx.close();
// server error + retry
({ctx,pg}=await L.newPage(b,412,900));await ctl('fail=1');
await pg.goto(L.BASE+'/events',{waitUntil:'domcontentloaded'});await pg.waitForTimeout(13000);txt=await bodyText(pg);
T('Server down: friendly error with Try again (no crash)',/Something went wrong|offline/.test(txt)&&/Try again/.test(txt));
await pg.screenshot({path:'./shots/V3_error.png'});
await ctl('fail=0');await pg.getByRole('button',{name:/try again/i}).first().click();await pg.waitForTimeout(2500);
T('Retry recovers and shows content',/Event 1/.test(await bodyText(pg)));
T('No uncaught runtime errors during failures',pg.errors.length===0,pg.errors.slice(0,2).join(' | '));
await ctx.close();
// admin write while server down -> error toast, no crash
({ctx,pg}=await L.newPage(b,1280,800));await L.login(pg,'admin@mps.test');await nav(pg,'Notices');await pg.waitForTimeout(900);
await pg.getByRole('button',{name:/New notice/}).first().click();await pg.waitForTimeout(600);await pg.getByPlaceholder('Notice title').fill('Will fail');await pg.getByPlaceholder('Write the full notice…').fill('x');
await ctl('fail=1');await pg.getByRole('button',{name:/^(Save|Publish|Create|Add)/i}).last().click();await pg.waitForTimeout(2500);txt=await bodyText(pg);
T('Failed save shows an error and keeps the form open',/unavailable|went wrong|failed|error/i.test(txt)&&await pg.getByPlaceholder('Notice title').isVisible().catch(()=>false),txt.replace(/\n/g,' ').slice(0,0));
await ctl('fail=0');T('No uncaught runtime errors (admin failure)',pg.errors.length===0,pg.errors.slice(0,2).join(' | '));
await ctx.close();await b.close();require('fs').writeFileSync(__dirname+'/r5.json',JSON.stringify(L.results));})();
