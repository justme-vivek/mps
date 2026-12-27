const L=require('./lib');const {T,S,nav,bodyText,openDrawer,login}=L;
(async()=>{const b=await L.chromium.launch();
S('Auth');
let {ctx,pg}=await L.newPage(b,1280,800);
await pg.goto(L.BASE+'/login',{waitUntil:'networkidle'});
T('Login page renders form',await pg.locator('input').count()>=2&&/Sign in/.test(await bodyText(pg)));
// empty submit -> validation
await pg.getByRole('button',{name:/sign in/i}).first().click();await pg.waitForTimeout(600);
T('Empty submit shows validation (no navigation)',/login/.test(pg.url())&&/required|valid|enter|at least/i.test(await bodyText(pg)),(await bodyText(pg)).replace(/\n/g,' | ').slice(0,120));
// wrong password
await login(pg,'user@mps.test','wrongpass');
T('Wrong password shows error, stays on login',/login/.test(pg.url())&&/invalid|incorrect|wrong/i.test(await bodyText(pg)),pg.url());
// enter key
await login(pg,'user@mps.test','Passw0rd!',true);
T('Enter key submits login (user)',!/login/.test(pg.url()),pg.url());
let txt=await bodyText(pg);T('User lands on home with greeting',/Riya|Good (morning|afternoon|evening)/.test(txt));
T('Signed-in top nav shows account (no "Sign in")',!(await pg.evaluate(()=>[...document.querySelectorAll('[role=link],[role=button]')].some(e=>/^Sign in$/.test((e.textContent||'').trim()&&e.getAttribute('aria-label')||e.textContent.trim())))));
// favourite as user
await nav(pg,'Notices');await pg.waitForTimeout(1000);
const favd=await pg.evaluate(()=>{const e=[...document.querySelectorAll('[role=button]')].filter(x=>/Save to favourites/i.test(x.getAttribute('aria-label')||'')&&x.getBoundingClientRect().width>0)[0];if(!e)return false;e.click();return true});
await pg.waitForTimeout(1200);T('User can favourite without login prompt',favd&&!/login/.test(pg.url()),pg.url());
// user cannot reach admin
await pg.goto(L.BASE+'/admin',{waitUntil:'networkidle'});await pg.waitForTimeout(800);T('Non-admin cannot open /admin',!/\/admin/.test(pg.url()),pg.url());
T('No runtime errors (auth)',pg.errors.length===0,pg.errors.slice(0,3).join(' | '));
await ctx.close();

S('Admin');
({ctx,pg}=await L.newPage(b,1280,800));
await login(pg,'admin@mps.test','Passw0rd!',true);
T('Admin login routes to /admin',/\/admin/.test(pg.url()),pg.url());
txt=await bodyText(pg);T('Dashboard shows stat cards + quick actions',/Notices/.test(txt)&&/Events/.test(txt)&&/Quick actions|New/i.test(txt));

for(const [label,expect] of [['Hero Banners',/Admissions Open|banner/i],['Notices',/Annual Day|Circular/],['Events',/Event 1/],['Gallery',/Moment|photo/i],['Faculty',/Sharma|faculty/i],['Downloads',/Document 1|Publish/],['Media Library',/Upload image/],['Website Content',/content/i],['Settings',/school|settings/i],['Profile',/Admin Vivek|admin@mps/]]){
 const ok=await nav(pg,label);await pg.waitForTimeout(900);T(`Admin screen: ${label}`,ok&&expect.test(await bodyText(pg)));}
// CRUD notices
await nav(pg,'Notices');await pg.waitForTimeout(800);
await pg.getByRole('button',{name:/New notice/}).first().click().catch(()=>{});await pg.waitForTimeout(800);
T('New notice form opens',/Edit notice|New notice/.test(await bodyText(pg))&&await pg.getByPlaceholder('Notice title').isVisible().catch(()=>false));
// validation
const save=pg.getByRole('button',{name:/^(Save|Publish|Create|Add)/i}).last();
await save.click().catch(()=>{});await pg.waitForTimeout(700);
T('Saving empty notice is blocked with a message',/required|title|enter/i.test(await bodyText(pg))&&await pg.getByPlaceholder('Notice title').isVisible().catch(()=>false));
await pg.getByPlaceholder('Notice title').fill('Playwright test notice');await pg.getByPlaceholder('Write the full notice…').fill('Created by the automated test.');
await save.click();await pg.waitForTimeout(1500);
T('Created notice appears in admin list',/Playwright test notice/.test(await bodyText(pg)));
// public sees it
await ctx.setOffline?.(false);
// edit
const editBtn=pg.getByRole('button',{name:/Edit Playwright test notice/i}).first();
const hasEdit=await editBtn.count();
if(hasEdit){await editBtn.click();await pg.waitForTimeout(700);await pg.getByPlaceholder('Notice title').fill('Playwright edited notice');await pg.getByRole('button',{name:/^(Save|Update)/i}).last().click();await pg.waitForTimeout(1300);
 T('Edited notice shows new title',/Playwright edited notice/.test(await bodyText(pg))&&!/Playwright test notice/.test(await bodyText(pg)));}
else T('Edit button reachable (aria-label "Edit …")',false,'no button labelled Edit Playwright test notice');
// delete
const delBtn=pg.getByRole('button',{name:/Delete Playwright edited notice/i}).first();
if(await delBtn.count()){await delBtn.click();await pg.waitForTimeout(600);T('Delete asks for confirmation',/Delete notice\?/.test(await bodyText(pg)));
 await pg.getByRole('button',{name:/^Delete$/}).last().click();await pg.waitForTimeout(1300);T('Deleted notice removed from list',!/Playwright edited notice/.test(await bodyText(pg)));}
else T('Delete button reachable',false);
// events create
await nav(pg,'Events');await pg.waitForTimeout(800);await pg.getByRole('button',{name:/New event/}).first().click().catch(()=>{});await pg.waitForTimeout(700);
T('New event form opens',/New event|Edit event/.test(await bodyText(pg)));
T('No runtime errors (admin)',pg.errors.length===0,pg.errors.slice(0,3).join(' | '));
// logout
await nav(pg,'Profile');await pg.waitForTimeout(800);
const lo=await pg.evaluate(()=>{const e=[...document.querySelectorAll('[role=button]')].find(x=>/sign out|log out|logout/i.test((x.getAttribute('aria-label')||x.textContent)));if(!e)return false;e.click();return true});
await pg.waitForTimeout(700);T('Sign out asks for confirmation',/Sign out\?/.test(await bodyText(pg)));await pg.getByRole('button',{name:/^Sign Out$/}).last().click();await pg.waitForTimeout(1500);T('Admin can sign out',lo&&!/\/admin/.test(pg.url()),pg.url());
await ctx.close();await b.close();require('fs').writeFileSync(__dirname+'/r2.json',JSON.stringify(L.results));})();
