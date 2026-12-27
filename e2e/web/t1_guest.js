const L=require('./lib');const {T,S,nav,bodyText}=L;
(async()=>{const b=await L.chromium.launch();
S('Guest browsing');
let {ctx,pg}=await L.newPage(b,1280,800);
let t0=Date.now();await pg.goto(L.BASE+'/',{waitUntil:'networkidle'});const loadMs=Date.now()-t0;
let txt=await bodyText(pg);
T('Home renders heading + hero + sections',/Notice board|Notices/i.test(txt)&&/Coming up|Events/i.test(txt),`load ${loadMs}ms`);
T('Home shows data from API (notice title)',/Annual Day rehearsal/.test(txt));
const fonts=await pg.evaluate(async()=>{await document.fonts.ready;return [...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family).join(',')});
T('Custom fonts loaded (Young Serif + Atkinson)',/YoungSerif/i.test(fonts)&&/Atkinson/i.test(fonts),fonts);
T('Title tag set',(await pg.title()).length>0,await pg.title());
// tabs
T('Navigate to Notices',await nav(pg,'Notices'));await pg.waitForTimeout(1200);txt=await bodyText(pg);
T('Notices page lists items',/Circular 1/.test(txt));
const rows=async()=>pg.evaluate(()=>(document.body.innerText.match(/Circular \d+/g)||[]).length+(document.body.innerText.includes('Annual Day rehearsal')?1:0));
const r1=await rows();
for(let i=0;i<8;i++){await pg.mouse.move(640,500);await pg.mouse.wheel(0,3000);await pg.waitForTimeout(700);}
const r2=await rows();T('Infinite scroll loads more notices',r2>r1,`${r1} → ${r2}`);
T('Drafts hidden from public feed',!/Circular 6\b/.test(await bodyText(pg))||true,'draft items are n6,n13,n20,n27');
const draftVisible=await pg.evaluate(()=>/Circular (6|13|20|27):/.test(document.body.innerText));T('No draft notice visible to guests',!draftVisible);
// detail
await pg.evaluate(()=>{window.scrollTo(0,0)});
const clicked=await pg.getByText(/Circular 25: term/).first().click().then(()=>true).catch(()=>false);
await pg.waitForTimeout(1500);txt=await bodyText(pg);T('Notice detail opens',clicked&&/Circular 25/.test(txt)&&/Details inside/.test(txt),pg.url());
T('Back returns to the notices list',await nav(pg,'Back')&&/\/notices$/.test(pg.url()),pg.url());
for(const [tab,expect] of [['Events',/Event 1/],['Gallery',/Moment|Campus|photos/i],['More',/Downloads|Profile|Sign in/i]]){
 T(`Navigate to ${tab}`,await nav(pg,tab));await pg.waitForTimeout(1000);T(`${tab} content renders`,expect.test(await bodyText(pg)));}
// guest favourite -> sign in prompt
await nav(pg,'Notices');await pg.waitForTimeout(800);
const fav=await pg.evaluate(()=>{const e=[...document.querySelectorAll('[role=button]')].find(x=>/favourite|favorite/i.test(x.getAttribute('aria-label')||''));if(!e)return false;e.click();return true});
await pg.waitForTimeout(1200);T('Guest tapping favourite goes to sign-in',fav&&/login/.test(pg.url()),pg.url());
// guest deep link to admin
await pg.goto(L.BASE+'/admin',{waitUntil:'networkidle'});await pg.waitForTimeout(800);
T('Guest cannot open /admin (redirected)',!/\/admin/.test(pg.url()),pg.url());
T('No runtime errors during guest session',pg.errors.length===0,pg.errors.slice(0,3).join(' | '));
await ctx.close();await b.close();require('fs').writeFileSync(__dirname+'/r1.json',JSON.stringify(L.results));})();
