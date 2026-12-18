const page=require('fs').readFileSync('output/English preview/Reading with Laura.html')
require('http').createServer((req,res)=>{
 if(req.url!=='/'||req.headers.host!=='127.0.0.1:5392'){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
 res.end(page)
}).listen(5392,'127.0.0.1',()=>console.log('Ready'))
