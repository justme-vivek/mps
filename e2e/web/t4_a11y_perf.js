const L=require('./lib');const {T,S,nav,bodyText,login}=L;const fs=require('fs');
const axeSrc=fs.readFileSync(__dirname+'/node_modules/axe-core/axe.min.js','utf8');
async function axe(pg){await pg.evaluate(axeSrc);return pg.evaluate(async()=>{const r=await axe.run(document,{resultTypes:['violations']});return r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,help:v.help,sample:(v.nodes[0].html||'').slice(0,90),target:(v.nodes[0].target||[]).join(' ').slice(0,80)}))});}
(async()=>{const b=await L.chromium.launch();
S('Accessibility (axe-core)');const agg={};
for(const [w,h] of [[412,915],[1280,800]]){const {ctx,pg}=await L.newPage(b,w,h);
 for(const p of ['/','/notices','/events','/gallery','/more','/login']){await pg.goto(L.BASE+p,{waitUntil:'networkidle'});await pg.waitForTimeout(900);const v=await axe(pg);
  const bad=v.filter(x=>x.impact==='serious'||x.impact==='critical');
  T(`${w}px ${p}: no serious/critical violations`,bad.length===0,bad.map(x=>`${x.id}×${x.n}`).join(', '));
  v.forEach(x=>{const k=x.id+'|'+x.impact;agg[k]=agg[k]||{...x,pages:0};agg[k].pages++;});}
 await login(pg,'admin@mps.test');
 for(const lbl of ['Dashboard','Notices','Downloads','Media Library','Settings']){if(w<1024){await pg.evaluate(()=>document.querySelector('[aria-label="Show navigation menu"]')?.click());await pg.waitForTimeout(400);}await nav(pg,lbl);await pg.waitForTimeout(900);
  const v=await axe(pg);const bad=v.filter(x=>x.impact==='serious'||x.impact==='critical');T(`${w}px admin ${lbl}: no serious/critical violations`,bad.length===0,bad.map(x=>`${x.id}×${x.n}`).join(', '));
  v.forEach(x=>{const k=x.id+'|'+x.impact;agg[k]=agg[k]||{...x,pages:0};agg[k].pages++;});}
 await ctx.close();}
console.log('\n--- distinct axe findings ---');Object.values(agg).sort((a,b)=>b.pages-a.pages).forEach(x=>console.log(`${x.impact.padEnd(9)} ${x.id} (${x.pages} pages, ${x.n} nodes): ${x.help}\n          e.g. ${x.target} :: ${x.sample}`));

S('Performance (cold load, 1366x768, no cache)');
{const ctx=await b.newContext({viewport:{width:1366,height:768}});const pg=await ctx.newPage();
 await pg.addInitScript(()=>{window.__lcp=0;window.__cls=0;new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__cls+=e.value}).observe({type:'layout-shift',buffered:true});});
 let bytes=0,jsBytes=0,reqs=0;pg.on('response',async r=>{try{const body=await r.body();const isJs=/\.js/.test(r.url());const len=isJs?require('zlib').gzipSync(body).length:body.length;bytes+=len;reqs++;if(isJs)jsBytes+=len}catch{}});
 const t0=Date.now();await pg.goto(L.BASE+'/',{waitUntil:'networkidle'});const total=Date.now()-t0;await pg.waitForTimeout(800);
 const m=await pg.evaluate(()=>({lcp:Math.round(window.__lcp),cls:+window.__cls.toFixed(3),fcp:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0),dcl:Math.round(performance.timing.domContentLoadedEventEnd-performance.timing.navigationStart)}));
 console.log(`   FCP ${m.fcp}ms  LCP ${m.lcp}ms  CLS ${m.cls}  load(networkidle) ${total}ms  transfer ${(bytes/1024).toFixed(0)}KB (JS ${(jsBytes/1024).toFixed(0)}KB, ${reqs} requests)`);
 T('FCP under 1.8s (good)',m.fcp<1800,m.fcp+'ms');T('LCP under 2.5s (good)',m.lcp<2500,m.lcp+'ms');T('CLS under 0.1 (good)',m.cls<0.1,String(m.cls));
 // Regression guard on what a compressing host sends (measured 2027-01-01: about 950KB); raise only on purpose.
 T('Initial JS under 1.2MB gzipped',jsBytes<1.2*1024*1024,(jsBytes/1024).toFixed(0)+'KB gzipped');
 // route-chunk laziness
 const before=reqs;await nav(pg,'Gallery');await pg.waitForTimeout(1200);T('Opening a new screen fetches its own chunk (lazy routes)',reqs>before,`${reqs-before} new requests`);
 await ctx.close();}
await b.close();fs.writeFileSync(__dirname+'/r4.json',JSON.stringify(L.results));})();
