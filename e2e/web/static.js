const http=require('http'),fs=require('fs'),path=require('path');const DIST=process.argv[2];
const T={'.js':'text/javascript','.css':'text/css','.html':'text/html','.png':'image/png','.ttf':'font/ttf','.ico':'image/x-icon','.json':'application/json'};
http.createServer((q,r)=>{let f=path.join(DIST,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())f=path.join(DIST,'index.html');r.setHeader('Content-Type',T[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(r);}).listen(5056,()=>console.log('web up'));
