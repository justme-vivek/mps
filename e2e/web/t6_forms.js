const L=require('./lib');const {T,S,nav,openDrawer,login,bodyText}=L;
const SIZES=[[360,640],[375,667],[390,844],[412,915],[480,800],[768,1024],[820,1180],[1024,768],[1280,800],[1366,768],[1920,1080]];
(async()=>{const b=await L.chromium.launch();
for(const [w,h] of SIZES){
 const {ctx,pg}=await L.newPage(b,w,h);S(`Forms ${w}x${h}`);
 const metrics=async(label,{expectSave=true}={})=>pg.evaluate((expectSave)=>{
   const vis=(e)=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
   const overflow=document.documentElement.scrollWidth>innerWidth+1;
   const save=[...document.querySelectorAll('[role=button],button')].filter(vis).find(e=>/^(save|sign in|send|verify|update|submit|create account|continue)/i.test((e.getAttribute('aria-label')||e.textContent||'').trim()));
   const sr=save&&save.getBoundingClientRect();
   const small=[...document.querySelectorAll('input:not([type=checkbox]):not([role=switch]),textarea,[role=button],[role=link]')].filter(vis).filter(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.height<43.5&&!/^(Show|Hide)/.test(e.getAttribute('aria-label')||'')&&e.getBoundingClientRect().width>0}).map(e=>(e.getAttribute('aria-label')||e.placeholder||e.textContent||e.tagName).trim().slice(0,24)+':'+Math.round(e.getBoundingClientRect().height));
   return {overflow,saveVisible:!!sr&&sr.bottom<=innerHeight+1&&sr.top>=0,hasSave:!!sr,small};
 },expectSave);
 const check=async(label,opt)=>{const m=await metrics(label,opt);T(`${label}: no horizontal scroll`,!m.overflow);if(!opt||opt.expectSave!==false)T(`${label}: primary button visible without scrolling`,m.saveVisible);if(m.small.length)T(`${label}: controls >=44px`,false,[...new Set(m.small)].slice(0,5).join('; '));else T(`${label}: controls >=44px`,true);};
 // auth screens
 await pg.goto(L.BASE+'/login',{waitUntil:'networkidle'});await check('login');
 await pg.goto(L.BASE+'/forgot-password',{waitUntil:'networkidle'});await check('forgot password');
 await login(pg,'admin@mps.test');
 for(const [lbl,btn,ph] of [['Events',/New event/,'Event title'],['Notices',/New notice/,'Notice title'],['Gallery',/Add photo/,'e.g. Annual Day 2026']]){
  if(w<1024)await openDrawer(pg);await nav(pg,lbl);await pg.waitForTimeout(700);
  await pg.getByRole('button',{name:btn}).first().click().catch(()=>{});await pg.waitForTimeout(700);
  const open=await pg.getByPlaceholder(ph).isVisible().catch(()=>false);T(`${lbl} form opens`,open);
  if(!open)continue;
  await check(`${lbl} form`);
  const di=pg.locator('input[type=date]');T(`${lbl}: date uses a picker (no text box)`,await di.count()===1&&!(await pg.getByPlaceholder(/YYYY/).count()));
  if(lbl==='Events'){T('Events: time uses a picker',await pg.locator('input[type=time]').count()===1);
   const rows=await pg.evaluate(()=>{const d=document.querySelector('input[type=date]').getBoundingClientRect(),t=document.querySelector('input[type=time]').getBoundingClientRect();return Math.abs(d.top-t.top)<4});
   T(`Events: date and time side by side only on tablet/laptop`,rows===(w>=768));
   await di.fill('2027-03-12');await pg.locator('input[type=time]').fill('10:30');
   await pg.getByPlaceholder('Event title').fill(`Picker event ${w}`);await pg.getByPlaceholder('What is happening?').fill('Test');
   await pg.getByRole('button',{name:/^Save$/}).last().click();await pg.waitForTimeout(1500);
   T('Events: saved date+time shows in list',/12 Mar 2027, 10:30 AM/.test(await bodyText(pg)),(await bodyText(pg)).match(/12 Mar 2027[^\n]*/)?.[0]);
  } else if(lbl==='Notices'){await di.fill('2027-01-05');await pg.getByPlaceholder('Notice title').fill(`Dated notice ${w}`);await pg.getByPlaceholder('Write the full notice…').fill('Body');
   await pg.getByRole('button',{name:/^Save$/}).last().click();await pg.waitForTimeout(1500);T('Notices: picked date saved',/5 Jan 2027/.test(await bodyText(pg)));
  } else {await pg.getByRole('button',{name:/Close/}).first().click().catch(()=>{});await pg.waitForTimeout(400);}
  await pg.screenshot({path:`./shots/F_${w}x${h}_${lbl}.png`});
 }
 // short-viewport keyboard sanity: form body scrolls, header and save stay
 T(`no runtime errors`,pg.errors.length===0,pg.errors.slice(0,2).join(' | '));
 await ctx.close();}
await b.close();const f=L.results.filter(r=>!r.ok);console.log(`\n${L.results.length-f.length}/${L.results.length} passed`);f.forEach(r=>console.log('FAIL',r.section,r.name,r.detail));})();
