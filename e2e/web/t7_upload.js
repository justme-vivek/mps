const L=require('./lib');const fs=require('fs');const {T,S}=L;S('Upload');
(async()=>{const b=await L.chromium.launch();const {pg}=await L.newPage(b,1280,800);
await L.login(pg,'admin@mps.test');await L.nav(pg,'Media');await pg.waitForTimeout(800);
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');fs.writeFileSync('./shots/probe.png',png);
let req=null;pg.on('request',r=>{if(r.method()==='POST'&&/\/media$/.test(r.url()))req=r});
const [fc]=await Promise.all([pg.waitForEvent('filechooser',{timeout:8000}).catch(()=>null),pg.getByRole('button',{name:/Upload image/i}).first().click()]);
T('Upload opens the file chooser',!!fc);if(fc)await fc.setFiles('./shots/probe.png');
await pg.waitForTimeout(2000);
T('Upload request is sent',!!req);
if(req){const c=await (await fetch('http://localhost:5000/__last')).json();T('Body is a real file part (named, PNG, not "[object Object]")',c&&c.named&&c.png&&!c.objstr,req.headers()['content-type']);}
T('Progress bar cleared after upload',(await pg.locator('[role=progressbar][aria-label=Uploading]').count())===0);T('No runtime errors during upload',pg.errors.length===0,pg.errors.slice(0,3).join(' | '));await b.close();})();
