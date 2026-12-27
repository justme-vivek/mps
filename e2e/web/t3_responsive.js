const L=require('./lib');const {T,S,nav,bodyText,openDrawer,login}=L;
const sizes=[[360,640],[375,667],[390,844],[412,915],[768,1024],[820,1180],[1024,768],[1280,720],[1366,768],[1440,900],[1920,1080]];
const audit=()=>({
 overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1,
 small:[...document.querySelectorAll('[role=button],[role=link],[role=tab],a,button,input')].filter(e=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&r.top<innerHeight&&(r.height<40||r.width<40)}).map(e=>(e.getAttribute('aria-label')||e.textContent||e.tagName).trim().slice(0,24)+` ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`),
 tiny:[...document.querySelectorAll('div,span,p')].filter(e=>e.children.length===0&&(e.textContent||'').trim()&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0&&parseFloat(getComputedStyle(e).fontSize)<11.5).length,
 bottomBar:(()=>{const e=[...document.querySelectorAll('[role=tab],[role=link]')].filter(x=>x.getBoundingClientRect().width>0&&/^(Home|Notices|Events|Gallery|More)/.test((x.getAttribute('aria-label')||x.textContent||'').trim()));if(!e.length)return 'none';const y=e[0].getBoundingClientRect().top;return y>innerHeight*0.6?'bottom':y<120?'top':'mid'})(),
});
(async()=>{const b=await L.chromium.launch();let all=[];
for(const [w,h] of sizes){S(`Responsive ${w}x${h}`);
 const {ctx,pg}=await L.newPage(b,w,h);
 for(const p of ['/','/notices','/events','/gallery','/more','/login']){
  await pg.goto(L.BASE+p,{waitUntil:'networkidle'});await pg.waitForTimeout(700);const a=await pg.evaluate(audit);
  const wide=w>=1024;
  if(p!=='/login'){T(`${p}: no horizontal scroll`,!a.overflow);T(`${p}: nav position is ${wide?'top':'bottom'}`,a.bottomBar===(wide?'top':'bottom'),a.bottomBar);}
  else T(`/login: no horizontal scroll`,!a.overflow);
  T(`${p}: no text below 11.5px`,a.tiny===0,`${a.tiny} elements`);
  if(a.small.length)all.push(`${w}x${h} ${p}: ${[...new Set(a.small)].slice(0,6).join('; ')}`);
  await pg.screenshot({path:`${L.BASE&&'./shots'}/R_${w}x${h}_${p.replace(/\//g,'_')||'home'}.png`});}
 await login(pg,'admin@mps.test');
 for(const lbl of ['Dashboard','Notices','Media Library','Settings']){
  if(w<1024)await openDrawer(pg);await nav(pg,lbl);await pg.waitForTimeout(900);const a=await pg.evaluate(audit);
  T(`admin ${lbl}: no horizontal scroll`,!a.overflow);
  if(a.small.length)all.push(`${w}x${h} admin ${lbl}: ${[...new Set(a.small)].slice(0,6).join('; ')}`);
  if(lbl==='Notices')await pg.screenshot({path:`./shots/R_${w}x${h}_admin_notices.png`});}
 T('admin: sidebar permanent only on wide',await pg.evaluate((wide)=>{const e=[...document.querySelectorAll('[role=button],[role=link],a')].find(x=>/Hero Banners/.test(x.textContent||'')&&x.getBoundingClientRect().width>0&&x.getBoundingClientRect().left>=0&&x.getBoundingClientRect().right<=innerWidth);return wide?!!e:!e},w>=1024));
 T('no runtime errors',pg.errors.length===0,pg.errors.slice(0,2).join(' | '));
 await ctx.close();}
console.log('\n--- elements under 40px in visible viewport (tap-target report) ---');[...new Set(all)].forEach(x=>console.log(x));
await b.close();require('fs').writeFileSync(__dirname+'/r3.json',JSON.stringify(L.results));})();
