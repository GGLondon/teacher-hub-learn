const assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
const {createHash}=require('node:crypto')
const code='offline-fixture'
const hash=createHash('sha256').update(code).digest('hex')
const gate=require('./private-demo.cjs')(hash)
const origin='https://teacherhublearn.com'
const child=spawn(process.execPath,['tmp/learn-release/api/backend/scripts/maya-live.cjs'],{env:{LEARN_HOSTED:'1',LEARN_CODE_HASH:hash,OPENAI_TEST_API_KEY:'offline',PORT:'5392'},stdio:['ignore','pipe','inherit']})
const get=(path,options)=>fetch('http://127.0.0.1:5392'+path,{redirect:'manual',...options})
async function run(){
 await require('node:events').once(child.stdout,'data')
 assert.equal((await get('/healthz')).status,200)
 assert.equal((await get('/board')).status,303)
 assert.equal((await get('/ticket',{method:'POST',headers:{origin}})).status,401)
 const login=c=>get('/login',{method:'POST',headers:{origin},body:'code='+c})
 assert.equal((await login('wrong')).headers.get('set-cookie'),null)
 const res=await login(code)
 assert.equal(res.headers.get('location'),'/board#meet')
 for(const [site,status] of [['https://teacher-hub-learn.vercel.app',303],['https://example.com',403]]){
  assert.equal((await get('/login',{method:'POST',headers:{origin:site},body:'code='+code})).status,status)
 }
 const cookie=res.headers.get('set-cookie').split(';')[0]
 const headers={cookie,origin}
 for(const path of ['/board','/pilot','/pilot.js','/meet.js','/laura.jpg','/live.js'])assert.equal((await get(path,{headers})).status,200,path)
 assert.equal((await get('/.env',{headers})).status,404)
 const token=await (await get('/ticket',{method:'POST',headers})).text()
 assert.match(token,/^[a-f0-9]{64}$/)
 assert(!gate.upgrade({url:'/meet-talk',headers:{origin,'sec-websocket-protocol':'invalid'}}))
 await get('/logout',{headers})
 assert.equal((await get('/board',{headers})).status,303)
 console.log('Offline demo access tests passed')
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>child.kill())
setTimeout(()=>child.kill(),15000).unref()
