// Mock school API for browser testing (stateful CRUD, pagination, fault injection).
const http=require('http');
let DELAY=0,FAIL=false;const d=(n)=>new Date(Date.now()+n*864e5).toISOString();
const seq={n:100,e:100,d:100,b:100,f:100,g:100,m:100};
const db={
 notices:Array.from({length:30},(_,i)=>({_id:'n'+i,title:i===0?'Annual Day rehearsal schedule for Classes VI-X':`Circular ${i}: term planning update`,content:'Details inside.',date:d(-i),isPinned:i===0,isImportant:i%5===0,status:i%7===6?'draft':'published'})),
 events:Array.from({length:26},(_,i)=>({_id:'e'+i,title:'Event '+(i+1),date:d(i*3-4),location:'Main Hall',description:'Details'})),
 downloads:Array.from({length:14},(_,i)=>({_id:'d'+i,title:'Document '+(i+1),category:'General',downloadCount:i,createdAt:d(-i),fileUrl:'x.pdf'})),
 gallery:['A','B','C','D','E','F'].map((t,i)=>({_id:'g'+i,title:'Moment '+t,category:i%2?'Events':'Campus',imageUrl:'http://localhost:5000/img.svg',date:d(-i)})),
 banners:[{_id:'b0',title:'Admissions Open',subtitle:'2026-27',imageUrl:'http://localhost:5000/img.svg',isActive:true,order:1}],
 faculty:[{_id:'f0',name:'Dr. A. Sharma',designation:'Principal',photoUrl:'http://localhost:5000/img.svg',order:1,isActive:true}],
 media:[{_id:'m0',name:'photo.jpg',type:'image',url:'http://localhost:5000/img.svg',size:90000}],
};
const users={'admin@mps.test':{_id:'u1',name:'Admin Vivek',email:'admin@mps.test',role:'admin',token:'tok-admin',createdAt:d(-90),pw:'Passw0rd!'},'user@mps.test':{_id:'u2',name:'Riya Student',email:'user@mps.test',role:'user',token:'tok-user',createdAt:d(-30),pw:'Passw0rd!'}};
const favs=new Set();
const pub=(u)=>{const {pw,...r}=u;return r;};
const parseBody=(buf,ct)=>{const s=buf.toString();if(!s)return{};if(/json/.test(ct||''))try{return JSON.parse(s)}catch{return{}};const o={};for(const m of s.matchAll(/name="([^"]+)"\r\n\r\n([^\r]*)\r\n/g))o[m[1]]=m[2];return o;};
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="#9db0f0"/><circle cx="300" cy="200" r="90" fill="#fff"/></svg>';
http.createServer((q,r)=>{
 r.setHeader('Access-Control-Allow-Origin','*');r.setHeader('Access-Control-Allow-Headers','*');r.setHeader('Access-Control-Allow-Methods','*');r.setHeader('Access-Control-Expose-Headers','X-Total-Count');
 if(q.method==='OPTIONS'){r.writeHead(204);return r.end();}
 const u=new URL(q.url,'http://x');
 if(u.pathname==='/img.svg'){r.setHeader('Content-Type','image/svg+xml');return r.end(svg);}
 const p=u.pathname.replace(/^\/api/,'');
 if(p==='/__last'){return r.end(JSON.stringify(global.LAST||null));}
 if(p==='/__ctl'){DELAY=+u.searchParams.get('delay')||0;FAIL=u.searchParams.get('fail')==='1';return r.end('ok');}
 const chunks=[];q.on('data',c=>chunks.push(c));q.on('end',()=>setTimeout(()=>{
  if(p==='/media'&&q.method==='POST'){const raw=Buffer.concat(chunks);global.LAST={len:raw.length,named:raw.includes('filename="probe.png"'),png:raw.includes(Buffer.from([0x89,0x50,0x4e,0x47])),objstr:raw.includes('[object Object]')};}
  if(p==='/__last'){return r.end(JSON.stringify(global.LAST||null));}
  r.setHeader('Content-Type','application/json');const body=parseBody(Buffer.concat(chunks),q.headers['content-type']);
  const send=(code,o)=>{r.writeHead(code);r.end(JSON.stringify(o));};
  if(FAIL)return send(503,{message:'Service unavailable'});
  const auth=(q.headers.authorization||'').replace('Bearer ','');const who=Object.values(users).find(x=>x.token===auth);
  if(p==='/auth/login'&&q.method==='POST'){const x=users[(body.email||'').toLowerCase()];if(!x||x.pw!==body.password)return send(401,{message:'Invalid email or password'});return send(200,pub(x));}
  if(p==='/auth/me')return who?send(200,pub(who)):send(401,{message:'Not authorised'});
  if(p==='/settings')return send(200,{schoolName:'Model Public School',email:'office@mps.test',phone:'+91 99999 00000',address:'Sector 4',admissionsOpen:true});
  if(p==='/favorites'||p==='/favorites/ids')return send(200,[...favs]);
  if(p.startsWith('/content/'))return send(200,{title:'About',content:'Welcome to our school.'});
  const m=p.match(/^\/(notices|events|downloads|gallery|banners|faculty|media)(?:\/(\w+))?$/);
  if(m){const [,k,id]=m;const list=db[k];
   if(q.method==='GET'&&!id){let a=[...list];const st=u.searchParams.get('status');if(st)a=a.filter(x=>x.status===st);const ty=u.searchParams.get('type');if(ty)a=a.filter(x=>x.type===ty);
    const lim=parseInt(u.searchParams.get('limit'));if(lim>0){const pg=parseInt(u.searchParams.get('page'))||1;r.setHeader('X-Total-Count',a.length);a=a.slice((pg-1)*lim,pg*lim);}return send(200,a);}
   if(q.method==='GET'&&id){const x=list.find(i=>i._id===id);return x?send(200,x):send(404,{message:'Not found'});}
   if(!who||who.role!=='admin')return send(403,{message:'Admin access required'});
   if(q.method==='POST'){const x={_id:k[0]+(seq[k[0]]++),createdAt:new Date().toISOString(),...body,isPinned:body.isPinned==='true',isImportant:body.isImportant==='true'};list.unshift(x);return send(201,x);}
   if(q.method==='PUT'){const i=list.findIndex(x=>x._id===id);if(i<0)return send(404,{message:'Not found'});list[i]={...list[i],...body};return send(200,list[i]);}
   if(q.method==='DELETE'){const i=list.findIndex(x=>x._id===id);if(i<0)return send(404,{message:'Not found'});list.splice(i,1);return send(200,{message:'Deleted'});}
  }
  send(404,{message:'Not found'});
 },DELAY));
}).listen(5000,()=>console.log('mock up'));
