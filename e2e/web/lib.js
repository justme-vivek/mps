require('fs').mkdirSync('./shots',{recursive:true});
const {chromium}=require('playwright');
const BASE='http://localhost:5056',API='http://localhost:5000/api';
const results=[];let section='';
const T=(name,ok,detail='')=>{results.push({section,name,ok:!!ok,detail});console.log(`${ok?'PASS':'FAIL'}  [${section}] ${name}${detail?'  — '+detail:''}`);};
const S=(s)=>{section=s;};
const ctl=(q)=>fetch(API+'/__ctl?'+q);
async function newPage(b,w=1280,h=800){const ctx=await b.newContext({viewport:{width:w,height:h}});const pg=await ctx.newPage();pg.errors=[];
 pg.on('pageerror',e=>pg.errors.push('PAGEERROR '+e.message.slice(0,140)));
 pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|503|401|403|404/.test(m.text()))pg.errors.push('CONSOLE '+m.text().slice(0,140));});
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
