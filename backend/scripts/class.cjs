const {randomBytes,randomInt,createHash,scrypt,timingSafeEqual}=require('node:crypto')
const derive=require('node:util').promisify(scrypt)
const view=require('./class-ui.cjs')
const listen=require('./welcome-audio.cjs')
const digest=s=>createHash('sha256').update(s).digest('hex')
function temporary(){
 const chars='abcdefghjkmnpqrstuvwxyz23456789'
 return Array.from({length:4},()=>Array.from({length:4},()=>chars[randomInt(chars.length)]).join('')).join('-')
}
async function encode(password,salt=randomBytes(16).toString('hex')){
 const key=await derive(password,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024})
 return salt+':'+key.toString('hex')
}
async function matches(password,secret){
 const result=await encode(password,secret.split(':')[0])
 return timingSafeEqual(Buffer.from(result),Buffer.from(secret))
}
function create(config,origin='https://teacherhublearn.com'){
 const {Pool}=require('pg')
 const pool=new Pool({...config,max:4,connectionTimeoutMillis:6000,query_timeout:8000})
 pool.on('error',()=>console.error('Class connection unavailable'))
 const query=(sql,args)=>pool.query(sql,args)
 const one=async(sql,args)=>(await query(sql,args)).rows[0]
 const cookie='__Host-learn-class'
 let busy=0
 async function route(req,res){
  const path=req.url.split('?')[0]
  const post=req.method==='POST'
  const send=(html,status=200)=>{res.writeHead(status,{'Content-Type':'text/html; charset=utf-8'});res.end(html)}
  const back=()=>{res.writeHead(303,{Location:'/class'});res.end()}
  const setCookie=(value,age)=>res.setHeader('Set-Cookie',cookie+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age)
  const token=digest((req.headers.cookie||'').split(/; */).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)||'')
  const error=(msg,code=400)=>send(view.error(msg),code)
  if(!post&&req.method!=='GET')return error('Unsupported request.',405)
  if(!post&&(path==='/class/voice.js'||path==='/class/password.js')){
   res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'});return res.end(path==='/class/password.js'?view.visibility:view.voice)
  }
  let data=''
  if(post){
   if(req.headers.origin!==origin || req.headers['content-type']?.split(';')[0]!=='application/x-www-form-urlencoded')return error('Please sign in again.',403)
   req.setEncoding('utf8')
   for await(const part of req){data+=part;if(data.length>4096)return error('Please try again.',413)}
  }
  const form=new URLSearchParams(data)
  const get=k=>form.get(k)||''
  const pass=get('password')
  async function start(user){
   const id=randomBytes(32).toString('hex')
   const age=user.temporary_until?600:3600
   await query('delete from learn_class.sessions where token=$1 or expires<=now()',[token])
   await query("insert into learn_class.sessions values($1,$2,$3,now()+$4 * interval '1 second')",[digest(id),user.id,user.version,age])
   setCookie(id,age)
   back()
  }
  async function verify(user){
   if(!user){await encode(pass);return false}
   const attempt=await one(`insert into learn_class.attempts as t values($1,now(),1)
    on conflict(account) do update set
    attempts=case when t.since<now()-interval '10 minutes' then 1 else t.attempts+1 end,
    since=case when t.since<now()-interval '10 minutes' then now() else t.since end returning attempts`,[user.id])
   if(attempt.attempts>8||!await matches(pass,user.secret))return false
   await query('delete from learn_class.attempts where account=$1',[user.id])
   return true
  }
  if(post&&path==='/class/logout'){
   await query('delete from learn_class.sessions where token=$1',[token]);setCookie('',0);return back()
  }
  if(post&&path==='/class/login'){
   const login=get('login').trim().toLowerCase()
   const user=await one('select * from learn_class.accounts where login=$1 and (temporary_until is null or temporary_until>now())',[login])
   if(!await verify(user))return send(view.login('Check your details or ask for a reset. After repeated attempts wait 10 minutes.'),401)
   return start(user)
  }
  const user=await one(`select a.* from learn_class.sessions s join learn_class.accounts a on a.id=s.account
    where token=$1 and s.expires>now() and s.version=a.version and (temporary_until is null or temporary_until>now())`,[token])
  if(!user)return post?error('Your session ended. Please sign in again.',401):send(view.login())
  if(user.temporary_until){
   const minimum=user.role==='student'?8:15
   if(!post)return send(view.change(minimum))
   if(path!=='/class/change')return error('Choose a new password first.',403)
   if(Array.from(pass.trim()).length<minimum||pass.length>128||pass!==get('confirm')||pass.toLowerCase().includes(user.login)||await matches(pass,user.secret))
    return send(view.change(minimum,'Use a different password of '+minimum+'–128 characters without your login. Both entries must match.'),400)
   const updated=await one(`update learn_class.accounts set secret=$1,temporary_until=null,version=version+1
    where id=$2 and version=$3 and temporary_until>now() returning *`,[await encode(pass),user.id,user.version])
   if(!updated)return error('Sign in again.')
   return start(updated)
  }
  if(user.role==='teacher'){
   if(!post){
    const students=(await query(`select id,display_name,welcomed_at,temporary_until from learn_class.accounts
     where role='student' and class_code=$1 order by display_name`,[user.class_code])).rows
    return send(view.teacher(user,students))
   }
   if(path==='/class/reset'&&/^[a-f0-9-]{36}$/.test(get('student'))){
    if(!await verify(user))return error('Check your teacher password. After repeated attempts wait 10 minutes.',403)
    const code=temporary()
    const student=await one(`update learn_class.accounts set secret=$1,temporary_until=now()+interval '7 days',version=version+1
     where id=$2 and role='student' and class_code=$3 returning id,display_name`,[await encode(code),get('student'),user.class_code])
    if(!student)return error('Student unavailable.',404)
    await query('delete from learn_class.attempts where account=$1',[student.id])
    return send(view.reset(student,code))
   }
  }else{
   if(!post&&path==='/class/lorena-welcome.mp3')return listen(req,res)
   if(!post)return send(!user.welcomed_at||path==='/class/welcome'?view.welcome(user):view.home(user))
   if(path==='/class/welcome'){
    await query('update learn_class.accounts set welcomed_at=coalesce(welcomed_at,now()) where id=$1 and version=$2',[user.id,user.version])
    return back()
   }
  }
  return error('This action isn’t available.',403)
 }
 const serve=async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('X-Robots-Tag','noindex, nofollow')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','same-origin')
  res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; media-src 'self'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'")
  if(busy>=24){res.writeHead(429);return res.end('Please try again shortly.')}
  busy++
  try{await route(req,res)}catch(e){
   console.error('Class request failed',e.code||e.name)
   if(!res.headersSent)res.writeHead(503)
   res.end('Please try again shortly.')
  }finally{busy--}
 }
 serve.close=()=>pool.end()
 return serve
}
module.exports={create,encode,temporary,matches}
