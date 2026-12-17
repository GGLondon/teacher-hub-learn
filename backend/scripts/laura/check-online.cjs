// All requests are intercepted, no real mic, model or avatar provider.
const {chromium}=require('playwright-core')
const {EventEmitter}=require('events')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {controller}=require('./online.cjs')
async function counters(){
 let time=Date.parse('2026-12-16T11:30:00Z'),calls=0,closes=0
 const left={rehearsal:5,presentation:2}
 const svc=controller({
  async remaining(take,period){if(take){if(!left[period])throw Error();left[period]--}return left[period]},
  async prepare(){return {token:'fixture'}},
  async start(){calls++},
  async close(){closes++}
 },()=>time)
 const connection=()=>svc.bind(new EventEmitter(),()=>{})
 const attempt=async()=>{
  const send=connection()
  await send('prepare');await Promise.all([send('start'),send('start')]);await send('stop')
 }
 assert.equal((await svc.info()).left,5)
 for(let n=0;n<6;n++)await attempt()
 assert.equal(calls,5)
 assert.deepEqual(left,{rehearsal:0,presentation:2})
 time=Date.parse('2026-12-17T11:29:59Z')
 await attempt()
 assert.equal(calls,5)
 time+=1000
 assert.equal((await svc.info()).left,2)
 await attempt();await attempt();await attempt()
 assert.equal(calls,7);assert.equal(closes,7)
 console.log('Opening time, replay and cap passed')
}
async function main(){
 await counters()
 const browser=await chromium.launch({channel:'msedge'})
 try{
 const p=await browser.newPage()
 p.on('pageerror',e=>console.error(e.message))
 p.on('console',e=>console.log(e.text().slice(0,160)))
 p.setDefaultTimeout(6500)
 let available=false
 let releaseWelcome
 const loadingWelcome=new Promise(resolve=>{releaseWelcome=resolve})
 await p.route('**/*',async route=>{
  const u=new URL(route.request().url())
  if(u.origin!=='https://learn.invalid')return route.abort()
  if(u.pathname==='/video-info')return route.fulfill({json:{left:available?2:0,message:available?'Two starts':'Protected'}})
  if(u.pathname==='/ticket')return route.fulfill({body:'test'})
  let name=u.pathname.slice(1)
  if(name==='meet.js')await loadingWelcome
  if(['pilot','pilot.css','pilot.js'].includes(name))return route.fulfill({path:'tmp/learn-release/api/frontend/learn-preview/pilot/'+(name==='pilot'?'index.html':name)})
  if(name==='board')name='index.html'
  if(!/^[a-z.-]+$/.test(name))return route.abort()
  const path='tmp/learn-release/api/frontend/learn-preview/maya/'+name
  if(!fs.existsSync(path))return route.abort()
  if(name==='live.js')return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(path,'utf8').replace(/catch\{\s*if\(call===c\)\{mute/, 'catch(err){console.error(err.stack);if(call===c){mute').replace('await c.avatar.connect()\n     }catch{','await c.avatar.connect()\n     }catch(err){console.error(err.message);')})
  if(name==='index.html')return route.fulfill({contentType:'text/html',body:fs.readFileSync(path,'utf8').replace('<body>','<body class="voice-board">').replace('./lesson.js','./live.js').replace('</head>','<link rel="stylesheet" href="./board.css"></head>')})
  if(name==='laura-bridge.js')return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(path,'utf8').replace('room = new Room(','room = new window.TestRoom(')})
  return route.fulfill({path})
 })
 await p.routeWebSocket('**/*',ws=>ws.close())
 await p.addInitScript(()=>{
  if(location.href==='about:blank')return
  window.starts=0;window.actions=[];window.calls=0
  const canvas=document.createElement('canvas')
  window.WebSocket=class{
   constructor(url){this.url=url;window.calls++;window.mock=this;this.readyState=1;setTimeout(()=>this.emit({type:'ready'}),15)}
   emit(m){this.onmessage({data:JSON.stringify(m)})}
   send(data){
    if(typeof data!=='string')return
    const m=JSON.parse(data)
    if(m.type!=='avatar')return
    actions.push(m.action)
    if(m.action==='stop')return
    this.emit({...m,ok:true,value:{}})
    if(m.action==='start'){
     window.starts++
     room.video({kind:'video',setPlayoutDelay(){},mediaStreamTrack:canvas.captureStream().getVideoTracks()[0]},null,{identity:'bey-avatar-agent'})
    }
   }
   close(){this.readyState=3}
  }
  window.TestRoom=class{
   constructor(){window.room=this;this.localParticipant={registerRpcMethod(){},streamBytes:async()=>({write:async b=>window.bytes=b.length,close:async()=>{}})}}
   on(k,f){if(k==='trackSubscribed')this.video=f;if(k==='trackUnsubscribed')this.left=f}
   async connect(){} async disconnect(){} async startAudio(){}
  }
  navigator.mediaDevices.getUserMedia=async()=>new AudioContext().createMediaStreamDestination().stream
  // Worklet module requests bypass Playwright's page route on some browsers.
  AudioWorklet.prototype.addModule=async()=>{}
  window.AudioWorkletNode=class extends GainNode{constructor(ctx){super(ctx);this.port={}}}
 })
 await p.goto('https://learn.invalid/board#meet',{waitUntil:'domcontentloaded'})
 await p.waitForSelector('.rail',{state:'attached'})
 assert.equal(await p.isVisible('.board'),false)
 releaseWelcome()
 await p.waitForSelector('.greeting')
 assert.equal(await p.isVisible('.board'),false)
 console.log('Whiteboard hidden during delayed welcome and after loading')
 for(const route of ['pilot#home','pilot#student','board#alex']){
  await p.goto('about:blank')
  await p.goto('https://learn.invalid/'+route)
  console.log('Checking Meet Laura from',route)
  await p.getByRole('button',{name:'Meet Laura',exact:true}).click()
  await p.waitForURL('https://learn.invalid/board#meet')
  await p.waitForSelector('.greeting')
  assert.equal(await p.evaluate(()=>calls),0)
 }
 await p.waitForSelector('text=Protected')
 assert(!await p.isVisible('#video-call'))
 await p.click('[title="Test transcript"]')
 await p.check('dialog input')
 await p.click('dialog .primary')
 await p.click('#play')
 await p.waitForSelector('text=End call')
 assert(await p.evaluate(()=>mock.url.endsWith('?transcript=1')))
 await p.evaluate(()=>{
  mock.emit({type:'testLine',who:'You',ms:100,key:'a',text:'pending'})
  mock.emit({type:'testLine',who:'Laura',ms:500,text:'Hello'})
  mock.emit({type:'testLine',who:'You',ms:100,key:'a',text:'<hi>'})
 })
 assert.equal(await p.textContent('dialog pre'),'0.10s  You · <hi>\n0.50s  Laura · Hello')
 async function caption(text){
  await p.evaluate(text=>mock.emit({type:'caption',id:text,text}),text)
  await p.waitForFunction(text=>document.querySelector('#line').textContent===text,text)
 }
 const chat='Alright. What’s one small thing you’re looking forward to this week, even if it’s tiny?'
 await caption('Hi Alex. Would you like to chat or try 10%?')
 assert(!await p.isVisible('.board'))
 await p.evaluate(()=>document.querySelector('.open-topic').click())
 await caption('Hi Alex. Do you want a quick percentage problem, or would you rather just chat first?')
 await caption(chat)
 assert(await p.isVisible('.topic-choice'))
 assert(!await p.isVisible('.spoken-question'))
 await caption('Good thinking. What is 10% of £80?')
 assert.equal(await p.textContent('.math-prompt'),'What is 10% of £80?')
 await caption(chat)
 assert(!await p.isVisible('.spoken-question'))
 assert.equal(await p.textContent('.math-prompt'),'What is 10% of £80?')
 assert.equal(await p.evaluate(()=>starts),0)
 await p.click('#play')
 available=true
 await p.reload()
 await p.waitForSelector('#video-call')
 assert.equal(await p.textContent('dialog pre'),'')
 p.once('dialog',d=>d.dismiss())
 await p.click('#video-call')
 assert.equal(await p.evaluate(()=>calls),0)
 for(const cause of ['expired','dropped']){
  p.once('dialog',d=>d.accept())
  await p.click('#video-call')
  await p.waitForSelector('#laura:visible').catch(async e=>{console.log(await p.evaluate(()=>[actions,document.body.innerText.slice(-400)]));throw e})
  await p.waitForSelector('text=End call')
  assert(!await p.evaluate(()=>mock.url.includes('transcript')))
  const width=(await p.locator('#laura').boundingBox()).width
  await p.evaluate(work=>mock.emit({type:'writing',work}),require('../writing.cjs').write('ask_math',{question:'What is 10% of £80?'}))
  await p.waitForSelector('.math-prompt')
  assert((await p.locator('#laura').boundingBox()).width<width)
  await p.evaluate(()=>{mock.onmessage({data:new Int16Array(4320).buffer});mock.emit({type:'audioEnd'})})
  await p.waitForFunction(()=>window.bytes>0)
  await p.evaluate(cause=>cause==='expired'?mock.emit({type:'avatar',action:'expired'}):room.left(null,null,{identity:'bey-avatar-agent'}),cause)
  await p.waitForSelector('.voice-fallback')
  assert(await p.isVisible('.portrait'))
  assert.equal(await p.evaluate(()=>mock.readyState),1)
  await p.click('#play')
 }
 assert.deepEqual(await p.evaluate(()=>actions),['prepare','start','stop','prepare','start','stop'])
 console.log('Hosted UI lock, voice-only, cancel, two fake calls, PCM, whiteboard, expiry and dropped video passed')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
