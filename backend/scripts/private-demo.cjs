const {randomBytes,createHash,timingSafeEqual}=require('node:crypto')
const origins=new Set(['https://teacherhublearn.com','https://teacher-hub-learn.vercel.app'])
const token=()=>randomBytes(32).toString('hex')
const hash=s=>createHash('sha256').update(s).digest()
module.exports=function createDemo(codeHash){
 if(!/^[a-f0-9]{64}$/.test(codeHash))throw Error('Missing demo credential')
 const sessions=new Map(),tickets=new Map()
 const valid=(map,id)=>map.has(id)&&map.get(id)>Date.now()
 const issue=(map,ttl)=>{
  for(const id of map.keys())if(!valid(map,id))map.delete(id)
  if(map.size>=100)map.delete(map.keys().next().value)
  const id=token()
  map.set(id,Date.now()+ttl)
  return id
 }
 const cookie='__Host-learn='
 function handle(req,res){
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('X-Frame-Options','DENY')
  res.setHeader('X-Robots-Tag','noindex, nofollow')
  const end=(code,msg='')=>{res.writeHead(code);res.end(msg);return true}
  const redirect=path=>{res.setHeader('Location',path);return end(303)}
  if(req.url==='/healthz')return end(200,'Learn ready')
  if(req.method==='POST'&&!origins.has(req.headers.origin))return end(403)
  const id=req.headers.cookie?.split(/; */).find(c=>c.startsWith(cookie))?.slice(cookie.length)
  if(req.url==='/login'&&req.method==='POST'){
   let body=''
   req.on('data',buf=>{body+=buf;if(body.length>1024)req.destroy()})
   req.on('end',()=>{
    const params=new URLSearchParams(body)
    if(!timingSafeEqual(hash((params.get('code')||'').trim()),Buffer.from(codeHash,'hex')))return redirect('/?error=1')
    sessions.delete(id)
    res.setHeader('Set-Cookie',cookie+issue(sessions,8*3600000)+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800')
    redirect(params.get('view')==='jaz'?'/pilot':'/board#meet')
   })
   return true
  }
  if(req.url==='/logout'){
   sessions.delete(id)
   res.setHeader('Set-Cookie',cookie+'; HttpOnly; Secure; Path=/; Max-Age=0')
   return redirect('/')
  }
  if(!valid(sessions,id))return req.method==='GET'?redirect('/'):end(401)
  if(req.url==='/ticket'&&req.method==='POST')return end(200,issue(tickets,30000))
  if(req.url==='/'||req.url==='/index.html')return redirect('/board#meet')
  return false
 }
 function upgrade(req){
  if(!origins.has(req.headers.origin)||!['/board-talk','/meet-talk','/maths-talk'].includes(req.url))return false
  const id=req.headers['sec-websocket-protocol']
  return valid(tickets,id)&&tickets.delete(id)
 }
 return {handle,upgrade}
}
