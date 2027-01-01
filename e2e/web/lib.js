require('fs').mkdirSync('./shots',{recursive:true});
const {chromium}=require('playwright');
const BASE='http://localhost:5056',API='http://localhost:5000/api';
const fs=require('fs'),path=require('path');
const SUITE=path.basename(process.argv[1]||'suite',  '.js'),DEBUG=!!process.env.DEBUG,STRICT=!!process.env.STRICT;
const LOGS=path.join(__dirname,'logs');fs.mkdirSync(LOGS,{recursive:true});
const results=[];let section='';const pages=[];const pending=[];let failN=0;
// DEBUG=1 writes every request, response and console line to logs/<suite>.log
const dbg=(line)=>{if(DEBUG)fs.appendFileSync(path.join(LOGS,SUITE+'.log'),new Date().toISOString().slice(11,23)+' '+line+'\n');};
// On a failed check keep evidence: screenshot + page HTML + the recent diagnostics of that page
async function snapshot(pg,id,label){try{const base=path.join(LOGS,`${SUITE}-fail${id}`);
 await pg.screenshot({path:base+'.png'}).catch(()=>{});fs.writeFileSync(base+'.html',await pg.content().catch(()=>''));
 fs.writeFileSync(base+'.txt',`${label}\nurl: ${pg.url()}\n\n`+['pageErrors','consoleErrors','failedRequests','httpErrors'].map(k=>`${k}:\n  `+(pg.diag[k].slice(-15).join('\n  ')||'(none)')).join('\n\n'));}catch{}}
const T=(name,ok,detail='')=>{results.push({section,name,ok:!!ok,detail});console.log(`${ok?'PASS':'FAIL'}  [${section}] ${name}${detail?'  — '+detail:''}`);
 if(!ok){failN++;const pg=pages.filter(p=>!p.isClosed()).sort((x,y)=>y.lastActive-x.lastActive)[0];if(pg)pending.push(snapshot(pg,failN,`[${section}] ${name} — ${detail}`));}};
const S=(s)=>{section=s;};
const ctl=(q)=>fetch(API+'/__ctl?'+q);
async function newPage(b,w=1280,h=800){const ctx=await b.newContext({viewport:{width:w,height:h}});const pg=await ctx.newPage();pg.errors=[];pages.push(pg);
 pg.diag={pageErrors:[],consoleErrors:[],failedRequests:[],httpErrors:[]};
 pg.lastActive=Date.now();for(const ev of ['response','framenavigated','console','request'])pg.on(ev,()=>{pg.lastActive=Date.now();});
 pg.on('pageerror',e=>{pg.errors.push('PAGEERROR '+e.message.slice(0,140));pg.diag.pageErrors.push(e.message.slice(0,300));dbg('PAGEERROR '+e.stack);});
 pg.on('console',m=>{dbg(`console.${m.type()} ${m.text().slice(0,300)}`);if(m.type()!=='error')return;pg.diag.consoleErrors.push(m.text().slice(0,300));
  if(!/Failed to load resource|ERR_|503|401|403|404/.test(m.text()))pg.errors.push('CONSOLE '+m.text().slice(0,140));});
 pg.on('requestfailed',r=>{const f=r.failure()?.errorText||'';dbg(`REQFAIL ${r.method()} ${r.url()} ${f}`);if(!/ABORTED/.test(f))pg.diag.failedRequests.push(`${r.method()} ${r.url()} ${f}`);});
 pg.on('response',r=>{dbg(`${r.status()} ${r.request().method()} ${r.url()}`);if(r.status()>=400)pg.diag.httpErrors.push(`${r.status()} ${r.request().method()} ${r.url()}`);});
 return {ctx,pg};}
// click a nav item (tab / drawer link) by visible label
async function nav(pg,label){
 const ok=await pg.evaluate((n)=>{const els=[...document.querySelectorAll('[role=tab],[role=link],[role=button],a')].filter(x=>{const r=x.getBoundingClientRect();return r.width>0&&r.height>0});
  const e=els.find(x=>((x.getAttribute('aria-label')||x.textContent)||'').trim().split(',')[0]===n)||els.find(x=>((x.getAttribute('aria-label')||x.textContent)||'').trim().startsWith(n));if(!e)return false;e.click();return true;},label);
 await pg.waitForTimeout(900);return ok;}
async function openDrawer(pg){await pg.evaluate(()=>document.querySelector('[aria-label="Show navigation menu"]')?.click());await pg.waitForTimeout(500);}
async function login(pg,email,pw='Passw0rd!',viaEnter=false){
 await pg.goto(BASE+'/login',{waitUntil:'networkidle'});const i=pg.locator('input');await i.nth(0).fill(email);await i.nth(1).fill(pw);
 if(viaEnter)await i.nth(1).press('Enter');else await pg.getByRole('button',{name:/sign in/i}).first().click();await pg.waitForTimeout(1800);}
const bodyText=(pg)=>pg.evaluate(()=>document.body.innerText);
module.exports={chromium,BASE,API,T,S,ctl,newPage,nav,openDrawer,login,bodyText,results};

// Report at exit so the suites need no changes: summary, JSON report, exit code 1 on any failure
let reported=false;
async function report(crash){if(reported)return;reported=true;if(crash){T('Suite finished without crashing',false,String(crash.stack||crash).slice(0,400));}
 await Promise.all(pending);
 fs.writeFileSync(path.join(LOGS,SUITE+'.json'),JSON.stringify({suite:SUITE,results,diag:pages.map(p=>p.diag)},null,1));
 const fails=results.filter(r=>!r.ok);const all=(k)=>pages.flatMap(p=>p.diag?.[k]||[]);
 console.log(`\n== ${SUITE}: ${results.length-fails.length} passed, ${fails.length} failed | page errors ${all('pageErrors').length}, failed requests ${all('failedRequests').length}, HTTP>=400 ${all('httpErrors').length}`);
 for(const f of fails)console.log(`   FAIL [${f.section}] ${f.name} ${f.detail}`);
 if(fails.length)console.log(`   evidence in e2e/web/logs/${SUITE}-fail*.{png,html,txt}`);
 if(DEBUG)console.log(`   verbose log: e2e/web/logs/${SUITE}.log`);
 let code=fails.length?1:0;
 if(STRICT&&(all('pageErrors').length||all('failedRequests').length)){console.log('   STRICT: unexpected page errors or failed requests');code=1;}
 return code;}
process.on('beforeExit',async()=>{const c=await report();if(c)process.exitCode=c;});
for(const ev of ['uncaughtException','unhandledRejection'])process.on(ev,async(e)=>{const c=await report(e);process.exit(c||1);});
