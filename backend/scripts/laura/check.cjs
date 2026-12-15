// Local test only. No external services, real microphone, or avatar calls.
// Run from repository root after building the two Molly modules.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const budget=require('./budget.cjs')
const {chromium}=require('playwright-core')
const dir=fs.mkdtempSync(path.resolve('tmp/laura-check-'))
const test=()=>budget(dir,Date.parse('2026-12-17T11:29:59Z'))
const demo=()=>budget(dir,Date.parse('2026-12-17T11:30:00Z'))
for(let i=4;i>=0;i--)assert.equal(test().take().left,i)
assert.throws(()=>test().take())
assert.equal(demo().info().left,4)
for(let i=3;i>=0;i--)assert.equal(demo().take().left,i)
assert.throws(()=>demo().take())
console.log('Separate, persistent rehearsal and Thursday budgets passed')
async function run(){
 const fixture=require('node:http').createServer((req,res)=>{
  const name=req.url==='/'?'index.html':req.url.slice(1)
  if(!['index.html','lesson.css','live.js','writing.js','percentage.mjs','laura.js','face.js','mic.js','a.png','laura-bridge.js'].includes(name)){res.writeHead(404);return res.end()}
  let body=fs.readFileSync(name==='laura-bridge.js'?'tmp/learn-laura/bridge.js':'frontend/learn-preview/maya/'+name)
  if(name==='index.html')body=body.toString().replace('./lesson.js','./live.js')
  if(name==='laura.js')body=body.toString().replace('const bridge=new BeyondAvatarBridge','window.simulateReturn=()=>heard(performance.now());const bridge=new BeyondAvatarBridge')
  if(name==='laura-bridge.js')body=body.toString().replace('room = new Room(','room = new window.TestRoom(')
  res.writeHead(200,{'Content-Type':{'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png'}[path.extname(name)],'Content-Security-Policy':"default-src 'self'; connect-src 'none'; style-src 'self' 'unsafe-inline'; media-src 'self' blob: mediastream:; img-src 'self' data:"})
  res.end(body)
 })
 assert(fs.readFileSync('tmp/learn-laura/bridge.js','utf8').includes('room = new Room('))
 await new Promise(resolve=>fixture.listen(0,'127.0.0.1',resolve))
 fixture.unref()
 const browser=await chromium.launch({channel:'msedge'})
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  page.setDefaultTimeout(45000)
  page.on('pageerror',e=>console.error(e.message))
  page.on('console',m=>console.log(m.text().slice(0,110)))
  await page.addInitScript(()=>{
   window.report={bytes:0,clear:0,starts:0,ended:0}
   window.WebSocket=class{
    constructor(){this.readyState=1;window.mock=this;setTimeout(()=>deliver('ready'),50)}
    close(){this.readyState=3}
    send(data){if(typeof data==='string'&&JSON.parse(data).type==='heard')window.timing=JSON.parse(data)}
   }
   window.deliver=type=>mock.onmessage({data:JSON.stringify({type})})
   window.TestRoom=class{
    constructor(){window.room=this;this.localParticipant={
      registerRpcMethod(){},performRpc:async()=>{report.clear++},
      streamBytes:async options=>{report.topic=options.topic;return {write:async b=>{report.bytes+=b.length},close:async()=>{report.ended++}}}
    }}
    on(k,cb){if(k==='trackSubscribed')this.video=cb}
    async connect(){}
    async disconnect(){}
    async startAudio(){}
   }
   const canvas=document.createElement('canvas')
   window.learnLaura={
    prepare:async()=>({}),verify:async()=>true,stop:async()=>{},
    info:async()=>({left:5,limit:5,period:'rehearsal',seconds:165}),
    onLimit:f=>window.expire=f,
    start:async()=>{report.starts++;room.video({kind:'video',setPlayoutDelay(){},mediaStreamTrack:canvas.captureStream().getVideoTracks()[0]},null,{identity:'bey-avatar-agent'})}
   }
   navigator.mediaDevices.getUserMedia=async()=>new AudioContext().createMediaStreamDestination().stream
  })
  await page.goto('http://127.0.0.1:'+fixture.address().port+'/')
  await page.waitForSelector('#play:enabled')
  assert.equal(await page.evaluate(()=>report.starts),0)
  await page.click('#play')
  await page.waitForFunction(()=>document.querySelector('#play').textContent==='End call')
  assert.equal(await page.title(),'Laura · Teacher Hub Learn')
  await page.evaluate(()=>{
   deliver('listening')
   mock.onmessage({data:JSON.stringify({type:'thinking',speech:1})})
   mock.onmessage({data:JSON.stringify({type:'audioFirst',turn:2,speech:1})})
   mock.onmessage({data:new Int16Array(2400).buffer})
   deliver('audioEnd')
   simulateReturn()
  })
  const timing=await page.evaluate(()=>window.timing)
  assert.equal(timing.turn,2)
  assert.equal(timing.endpointMs,null)
  assert(timing.replyMs>=0&&timing.avatarMs>=0)
  await page.waitForFunction(()=>report.ended===1)
  assert.deepEqual(await page.evaluate(()=>report),{starts:1,clear:0,bytes:3200,ended:1,topic:'lk.audio_stream'})
  await page.evaluate(()=>{mock.onmessage({data:new Int16Array(2400).buffer})})
  await page.waitForFunction(()=>report.bytes===6400)
  await page.evaluate(()=>deliver('listening'))
  await page.waitForFunction(()=>report.clear===1)
  await page.evaluate(()=>{mock.onmessage({data:new Int16Array(2400).buffer});deliver('audioEnd')})
  await page.waitForFunction(()=>report.bytes===9600||mock.readyState===3)
  assert.equal(await page.evaluate(()=>report.bytes),9600,await page.locator('#error').textContent())
  await page.evaluate(work=>mock.onmessage({data:JSON.stringify({type:'writing',work})}),require('../writing.cjs').write('write_discount',{price:120,percent:25,stage:'full',method:'fraction'}))
  await page.waitForSelector('.ink-lines svg')
  assert.match(await page.locator('.live-work h2').innerText(),/£120/)
  await page.click('#resumeTask')
  await page.waitForSelector('#example')
  await page.evaluate(()=>expire())
  assert.equal(await page.locator('#status').textContent(),'Video time limit reached')
  assert.equal(await page.evaluate(()=>mock.readyState),3)
  console.log('Idle, video attach, 24→16 kHz, early interruption, buffer clear, resumed speech and automatic disconnect passed')
 }finally{fixture.close();await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
