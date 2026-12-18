const assert=require('node:assert/strict')
const {create,temporary,encode}=require('./class.cjs')
const {Client}=require('pg')
const {randomUUID}=require('node:crypto')
const config=JSON.parse(process.env.LEARN_CLASS_DB)
const db=new Client({ssl:config.ssl})
const code='test-'+randomUUID()
const origin='https://teacherhublearn.com'
const serve=create(config)
const server=require('node:http').createServer(serve)
async function run(){
 await db.connect()
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const url='http://127.0.0.1:'+server.address().port+'/class'
 const first=temporary(),next=temporary().slice(0,8),teacherPass=temporary().slice(0,15)
 const ids=[]
 for(const [login,name,role,group] of [['99001','Alex G','student',code],['mock@example.invalid','Teacher','teacher',code],['99002','Hidden Learner','student',code+'-other']]){
  const inserted=await db.query("insert into learn_class.accounts(login,display_name,role,class_code,secret,temporary_until) values($1,$2,$3,$4,$5,now()+interval '1 day') returning id",[login,name,role,group,await encode(first)])
  ids.push(inserted.rows[0].id)
 }
 const browser=()=>{
  let cookie=''
  return async (endpoint='',data,status=200,site=origin)=>{
   const r=await fetch(url+endpoint,{redirect:'manual',headers:{cookie,origin:site},...(data?{method:'POST',body:new URLSearchParams(data)}:{})})
   cookie=r.headers.get('set-cookie')?.split(';')[0]??cookie
   const body=await r.text()
   assert.equal(r.status,status,endpoint+' got '+r.status)
   return body
  }
 }
 const student=browser(),teacher=browser(),other=browser()
 const login={login:'99001',password:first}
 await student('/login',login,403,'https://example.invalid')
 await student('/login',{login:"O'Connor",password:first},401)
 await student('/login',login,303)
 assert.equal((await student()).match(/minlength="8"/g)?.length,2)
 await student('/change',{password:next.slice(1),confirm:next.slice(1)},400)
 await student('/welcome',{},403)
 await student('/change',{password:first,confirm:first},400)
 await student('/change',{password:next,confirm:next},303)
 await other('/login',login,401)
 assert.match(await student(),/Alex – <em>Founder Member/)
 await student('/welcome',{},303)
 assert.match(await student(),/You’re all set/)
 await student('/reset',{student:ids[0],password:next},403)
 await teacher('/login',{login:'mock@example.invalid',password:first},303)
 assert.equal((await teacher()).match(/minlength="15"/g)?.length,2)
 await teacher('/change',{password:teacherPass.slice(1),confirm:teacherPass.slice(1)},400)
 await teacher('/change',{password:teacherPass,confirm:teacherPass},303)
 const roster=await teacher()
 assert.ok(roster.includes('1 of 1 completed')&&!roster.includes('Hidden Learner'))
 await teacher('/reset',{student:ids[2],password:teacherPass},404)
 await teacher('/reset',{student:ids[0],password:'bad'},403)
 const reset=await teacher('/reset',{student:ids[0],password:teacherPass})
 assert.match(await student(),/Sign in to Learn/)
 await student('/login',{...login,password:next},401)
 await student('/login',{...login,password:reset.match(/<code>([^<]+)/)[1]},303)
 assert.equal((await student()).match(/minlength="8"/g)?.length,2)
 await student('/change',{password:next.slice(1),confirm:next.slice(1)},400)
 await teacher('/logout',{},303)
 assert.match(await teacher(),/Sign in to Learn/)
 console.log('Passed login, password change, welcome, isolation, reset, session and logout checks')
}
run().catch(e=>{console.error(e.name,e.code,e.code==='ERR_ASSERTION'?e.message.slice(0,80):'');process.exitCode=1}).finally(async()=>{
 try{await db.query('delete from learn_class.accounts where class_code in ($1,$2)',[code,code+'-other'])}
 finally{server.close();await serve.close();await db.end()}
})
