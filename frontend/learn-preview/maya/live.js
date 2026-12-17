import {theme,toggleMenu} from './shell.js'
import {animate} from './face.js'
const $=id=>document.getElementById(id)
const play=$('play'),mic=$('repeat'),end=$('restart'),entry=$('entry'),ink=$('ink'),status=$('status')
let model='a',strokes=[],drawing=false,call=null,ready=false
let laura,videoChoice,signalling
let testLog
function rehearsalLog(){
 const panel=document.createElement('dialog')
 panel.style.cssText='width:min(92vw,560px);background:var(--surface,#151f30);color:var(--text,white);border:1px solid #64748b;border-radius:16px;padding:22px'
 panel.innerHTML=`<h2>Test transcript</h2>
 <p>Adult rehearsal only. Use fictional details. OpenAI transcribes the microphone for an extra charge. Learn keeps the text in this page only. Refresh or close to clear it.</p>
 <label><input type="checkbox"> Log my next call</label>
 <pre style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:40vh;overflow:auto;font:14px/1.5 system-ui;user-select:text"></pre>
 <button type="button">Clear</button> <button type="button" class="primary">Done</button>`
 document.body.append(panel)
 const box=panel.querySelector('input'),out=panel.querySelector('pre')
 let rows=[]
 function clear(){rows=[];out.textContent='';box.checked=false}
 panel.querySelector('button').onclick=()=>{clear();if(call)call.logging=false}
 panel.querySelector('.primary').onclick=()=>panel.close()
 window.addEventListener('pagehide',clear)
 return {
  show(){box.disabled=!!call;panel.showModal()},
  begin(){if(!box.checked)return false;clear();return true},
  add({who,text,ms,key}){
   const row={who,text,ms}
   const existing=key&&rows.find(r=>r.key===key)
   if(existing)Object.assign(existing,row)
   else rows.push({...row,key})
   if(rows.length>500)rows.shift()
   out.textContent=rows.slice().sort((a,b)=>a.ms-b.ms).map(r=>(r.ms/1000).toFixed(2)+'s  '+r.who+' · '+r.text).join('\n')
  }
 }
}
const videoMode=!!window.learnLaura
const voiceOnly=!videoMode&&document.body.classList.contains('voice-board')
let visit
let lesson,videoWriting,chosenTopic=''
const openMode=()=>!!document.querySelector('.live-work:not([hidden]) .maths-card')
function chooseTopic(){
 chosenTopic=''
 showWork({topicBoard:true,title:'Open topic',visual:'working',steps:[],lines:[],question:'',rows:[]})
 const box=document.querySelector('.maths-card')
 if(!call)$('line').textContent='Pick a topic, or start the call and tell Laura what you want to learn.'
 box.innerHTML='<h3>What would you like to learn?</h3><p>Choose any GCSE Maths topic. Say it to Laura during the call, or type it here.</p><form class="topic-choice"><input maxlength="110" aria-label="GCSE Maths topic" placeholder="e.g. Completing the square" required><button class="primary">Choose</button></form><div class="topic-ideas"></div><p class="topic-state" role="status"></p>'
 const form=box.querySelector('form'),input=form.querySelector('input')
 for(const topic of ['Pythagoras','Quadratic graphs','Probability trees','Ratio']){
  const b=document.createElement('button')
  b.textContent=topic
  b.onclick=()=>{input.value=topic;form.requestSubmit()}
  box.querySelector('.topic-ideas').append(b)
 }
 form.onsubmit=e=>{
  e.preventDefault()
  chosenTopic=input.value.trim()
  if(!chosenTopic)return
  box.querySelector('.topic-state').textContent=chosenTopic+' · '+(call?'Selected':'Press '+(videoMode?'Start video call':'Talk to Laura')+' to begin.')
  if(call?.ready)send(call,'Teach me '+chosenTopic+'. Show a question on the board now.')
 }
}
const views=['jacket','quarters','sale','shops','comparison']
function board(view){
 if(voiceOnly){lesson?.show(view);return}
 const n=views.indexOf(view)
 if(n<0)return
 videoWriting?.close()
 if($('step').textContent!=='Step '+(n+1)+' of 5'){strokes=[];draw()}
 $('step').textContent='Step '+(n+1)+' of 5'
 $('track').innerHTML=views.map((_,i)=>'<i class="'+(i<n?'done':i===n?'on':'')+'"></i>').join('')
 $('example').hidden=n>2
 $('offers').hidden=n<3
 $('question').textContent=n>2?'Which shop is cheaper, and by how much?':'What’s the sale price?'
 $('comparison').textContent=n===4?'Shop A  £64   ·   Shop B  £62   ·   You save £2':''
 $('blocks').style.opacity=n===0?0:1
 $('sum').style.opacity=n===0?0:1
 $('sum').innerHTML='£80 − £20 = <em>'+(n===2?'£60':'?')+'</em>'
}
function choose(k){
 model=k
 for(const id of ['a','b'])$(id).setAttribute('aria-pressed',String(id===model))
}
$('a').onclick=()=>choose('a')
$('b').onclick=()=>choose('b')
const tip=document.querySelector('.foot span')
tip.textContent='Live AI voice · Audio and messages go to OpenAI during a call. Use fictional details. Headphones recommended.'
entry.placeholder='Ask Laura or type an answer…'
$('answer').querySelector('button').textContent='Send'
$('line').textContent='Start a live conversation about the £80 jacket, or type a question below.'
end.hidden=true
function controls(){
 videoChoice?.update()
 const c=call
 lesson?.connection(!!c?.ready,!!c)
 play.textContent=c?(c.ready?'End call':'Cancel'):videoMode?'Start video call':'Talk to Laura'
 if(videoMode){
  $('answer').hidden=!c?.ready
  $('hint').hidden=!c?.ready
 }
 play.classList.toggle('hangup',!!c)
 mic.textContent=c?.stream?'Mute mic':c?.requesting?'Allow mic…':'Enable mic'
 mic.hidden=!c
 mic.disabled=!!c?.requesting||!c?.ready
 $('hint').disabled=!!c&&!c.ready
 $('answer').querySelector('button').disabled=!!c&&!c.ready
}
function callEvent(label,code){
 if(videoMode)window.learnLaura.trace?.(label,code)
}
// Never write bridge messages, network error strings or speaker text to disk.
function videoFailure(message){
 const reasons=[
  [/clear interrupted speech/,'avatar.clear.failed'],
  [/stream ended/,'avatar.left'],
  [/avatar disconnected/,'avatar.disconnected'],
  [/falling behind/,'avatar.backlog'],
  [/stream speech/,'avatar.send.failed'],
  [/video could not play/,'avatar.video.failed'],
  [/playback was blocked/,'avatar.audio.blocked'],
  [/Audio stopped/,'avatar.audio.failed']
 ]
 return reasons.find(([pattern])=>pattern.test(message))?.[1]||'avatar.unknown'
}
function keepTeaching(c,reason){
 if(!c||c!==call||!c.avatar)return
 callEvent(reason)
 const video=c.avatar
 c.avatar=null
 c.continuing=true
 const tail=video.remaining()
 video.close(true)
 callEvent('voice.continued')
 // The WebSocket, audio context, microphone and lesson all stay mounted.
 c.first=null
 c.until=c.ctx.currentTime
 for(const packet of tail)output(c,packet)
 for(const cue of c.captionQueue)cue.at=Math.min(cue.at,c.until)
 document.body.classList.add('voice-fallback')
 tip.textContent='Video off · Keep talking or typing. End call stops the microphone and voice session.'
 controls()
}
function disconnect(c,message='Call ended',reason='user.hangup',code){
 if(!c||c!==call)return
 callEvent(reason,code)
 call=null
 visit?.ended()
 lesson?.cancel()
 clearTimeout(c.timer)
 c.stream?.getTracks().forEach(t=>t.stop())
 c.avatar?.close()
 if(c.continuing){
  document.body.classList.remove('voice-fallback')
  tip.textContent=c.originalTip||laura.videoNotice
  if(videoMode)laura.endVoice()
 }
 if(videoMode&&c.ws?.readyState===1)c.ws.close(4000,reason)
 else c.ws?.close()
 c.ctx.close().catch(()=>{})
 $('wave').classList.remove('live')
 status.textContent=message
 if(c.withVideo)videoChoice?.refresh()
 controls()
}
function stopOutput(c,send=true){
 c.pendingAudio=null
 c.endpoint=null
 lesson?.cancel()
 if(c.avatar){
  c.captionQueue=[]
  const heard=c.avatar.interrupt()
  if(heard!==null)callEvent('interrupted')
  if(send&&heard!==null&&c.ws.readyState===1)c.ws.send(JSON.stringify({type:'stop',ms:heard}))
  return heard
 }
 const ms=c.first==null?null:Math.max(0,1000*(c.ctx.currentTime-c.first))
 for(const s of c.sources)s.stop()
 c.sources.clear();c.first=null;c.until=0;c.captionQueue=[]
 c.pose=[0,0,0]
 if(c.detector)c.detector.visemeActive=-1
 if(send&&ms!==null&&c.ws.readyState===1)c.ws.send(JSON.stringify({type:'stop',ms}))
 return ms
}
function reportDelay(c,at){
 if(c!==call)return
 if(c.pendingAudio&&c.ws.readyState===1){
  const {turn,speech,first,endpoint}=c.pendingAudio
  c.pendingAudio=null
  c.ws.send(JSON.stringify({type:'heard',turn,speech,
   endpointMs:endpoint?.last?Math.round(endpoint.stop-endpoint.last):null,
   replyMs:endpoint?Math.round(first-endpoint.stop):null,
   avatarMs:Math.max(0,Math.round(at-first))}))
 }
 if(!c.turnEnd)return
 const elapsed=at-c.turnEnd
 if(elapsed>0&&elapsed<30000){
  const label='Last reply ≈ '+(elapsed/1000).toFixed(2)+' s'
  if(lesson)lesson.timing(label)
  else tip.textContent=tip.textContent.split(' · Last reply')[0]+' · '+label
 }
 c.turnEnd=0
}
function output(c,bytes){
 if(c.avatar){c.avatar.push(bytes);return}
 const samples=new Int16Array(bytes)
 if(!samples.length)return
 const ctx=c.ctx,buf=ctx.createBuffer(1,samples.length,24000),data=buf.getChannelData(0)
 for(let i=0;i<samples.length;i++)data[i]=samples[i]/32768
 const src=ctx.createBufferSource()
 src.buffer=buf;src.connect(c.meter)
 const lead=c.detector ? .09 : 0
 const at=Math.max(c.until,ctx.currentTime+(voiceOnly ? .01 : .02)+lead)
 reportDelay(c,performance.now()+1000*(at-ctx.currentTime+(ctx.outputLatency||0)))
 // Read the same PCM just ahead of playback. Cancelling a turn stops both
 // sources immediately, without leaving buffered speech in a delay node.
 if(c.detector){
  const analysis=ctx.createBufferSource()
  analysis.buffer=buf
  analysis.connect(c.detector)
  analysis.start(at-lead)
  c.sources.add(analysis)
  analysis.onended=()=>c.sources.delete(analysis)
 }
 if(!c.sources.size)c.first=at
 c.sources.add(src);c.until=at+buf.duration
 src.onended=()=>{c.sources.delete(src);if(!c.sources.size)c.first=null}
 src.start(at)
 if(c.continuing&&!c.playbackLogged){c.playbackLogged=true;callEvent('voice.playback')}
}
// HeadAudio order: aa E I O U, PP SS TH DD FF, kk nn RR CH silence.
// Separate lip aperture, rounding and incisor visibility. PP includes M/B.
const poses=[
 [.84,.04,.58],[.54,-.13,.85],[.32,-.15,.85],[.63,.77,.24],[.32,.96,.1],
 [0,.04,0],[.15,-.1,.83],[.25,.02,.68],[.28,.01,.71],[.12,.01,.86],
 [.42,.06,.55],[.21,0,.54],[.31,.42,.38],[.22,.44,.66],[0,0,0]
]
async function prepareSpeech(c){
 try{
  const {HeadAudio}=await import('./headaudio/headaudio.mjs')
  await c.ctx.audioWorklet.addModule('./headaudio/headworklet.mjs')
  const detector=new HeadAudio(c.ctx,{visemeMinMs:45})
  await detector.loadModel('./headaudio/model-en-mixed.bin')
  c.detector=detector
 }catch{console.warn('Sound model unavailable. Using the local speech envelope.')}
}
function revealBoard(){
 visit?.showBoard()
 if(videoMode&&document.body.classList.contains('lobby'))document.querySelector('.begin')?.click()
}
function showWork(work){
 if(!work.topicBoard||work.title!=='Open topic')revealBoard()
 if(work.topicBoard&&work.title!=='Open topic')chosenTopic=''
 lesson.write(work)
 if(!work.method&&!work.question)lesson.finish()
}
// If the tutor asks aloud without a tool call, keep the maths visible.
function spokenQuestion(c,text){
 if(!lesson||!text.includes('?'))return
 // Only promote a maths task, never the surrounding conversation or a topic choice.
 const last=text.slice(0,text.lastIndexOf('?')+1).trim().split(/(?<=[.!?])\s+/).pop()
 if(c.shownQuestion===last||/\b(?:want to|do you want|would you|shall we|shall i|ready for|fancy|prefer|rather|chat|switch topic|another (?:one|question)|how do you feel)\b/i.test(last))return
 const maths=/\d|£|%|\b(?:percent|per cent|half|quarter|third|double|divide|minus|times|discount|saving|area|perimeter|angle|triangle|rectangle|circle|square|equation|fraction|multiply|subtract|plus|equal|ratio|hypotenuse|gradient|numerator|denominator|algebra|geometry)\b/i
 const task=/\b(?:what|calculate|solve|how much|how many|find|work out|which|how do|how would|can you|why|where|is the|does the|share|simplify|expand|factorise)\b/i
 if(!maths.test(last)||!task.test(last))return
 c.shownQuestion=last
 const question=last.slice(-380)
 if(visit&&document.body.classList.contains('lobby')){
  showWork({title:'Your turn',topicBoard:true,visual:'working',steps:[],rows:[],question,lines:[]})
  return
 }
 const host=document.querySelector('.board')
 const shape=question.toLowerCase().match(/\b(right(?:-angled)? triangle|triangle|rectangle|circle|square(?! (?:cm|metre|centimetre|unit))|straight line)\b/)?.[1]?.replace('-angled','')
 if((shape||/geometry|perimeter|angle/i.test(question))&&!host.classList.contains('geometry')&&(!openMode()||host.querySelector('.topic-choice'))){
  showWork({title:'Geometry',question,shape,labels:[],lines:[]})
  return
 }
 const visible=host.querySelector('.live-work:not([hidden]) .math-prompt,.live-work:not([hidden]) .try-sum label')
 if(visible&&question.toLowerCase().endsWith(visible.textContent.toLowerCase()))return
 if(visible&&openMode()&&c.boardTurn===c.turnIndex)return
 if(host.querySelector('.topic-choice')){
  showWork({title:'Your turn',topicBoard:true,visual:'working',steps:[],rows:[],question,lines:[]})
  return
 }
 revealBoard()
 let banner=host.querySelector('.spoken-question')
 if(!banner){
  banner=document.createElement('div')
  banner.className='spoken-question'
  host.querySelector('.bar').after(banner)
 }
 banner.textContent=question
}
function facial(){
 const c=call
 if(!c)return {model,playing:false}
 while(c.captionQueue.length&&c.captionQueue[0].at<=c.ctx.currentTime+.12){
  const event=c.captionQueue.shift()
  if(event.finish){lesson.finish();continue}
  const caption=event.text
  $('line').textContent=caption.length>170?'…'+caption.slice(-152).replace(/^\S*\s/,''):caption
  if(!event.readingBoard)spokenQuestion(c,caption)
  lesson?.cue(caption)
  if(voiceOnly)$('line').scrollTop=$('line').scrollHeight
 }
 if((voiceOnly&&!c.avatar)||c.continuing){
  const speaking=c.sources.size>0
  $('wave').classList.toggle('live',speaking)
  const label=!c.ready?'Connecting…':speaking?'Laura · AI voice':c.thinking?'Thinking…':c.stream?'Listening · Mic on':'Mic off · Type to chat'
  if(status.textContent!==label)status.textContent=label
  return
 }
 if(videoMode){
  const speaking=c.avatar?.speaking()
  $('wave').classList.toggle('live',!!speaking)
  const label=!c.ready?(c.requesting?'Allow microphone access…':'Connecting Laura…'):speaking?'Laura · AI voice':c.thinking?'Thinking…':c.stream?'Listening · Mic on':'Mic off · Type to chat'
  if(status.textContent!==label)status.textContent=label
  return {model,playing:false}
 }
 c.meter.getFloatTimeDomainData(c.wave)
 let energy=0
 for(let i=1;i<c.wave.length;i++){
  energy+=c.wave[i]**2
 }
 const rms=Math.sqrt(energy/c.wave.length)
 c.peak=Math.max(.064,c.peak*.986,rms)
 const level=Math.min(1,Math.max(0,(rms-.004)/c.peak)**.63)
 const dt=Math.min(60,Math.max(1,(c.ctx.currentTime-c.lastFrame)*1000))
 c.lastFrame=c.ctx.currentTime
 const id=c.detector?.visemeActive
 const shape=poses[id]||[.48,.09,.45]
 const gate=Math.min(1,level*3.6)
 const target=[shape[0]*(.5*gate+.5*level),shape[1]*gate,shape[2]*gate]
 for(let i=0;i<3;i++){
  const tau=i===0?(id===5?13:30):48
  c.pose[i]+=(target[i]-c.pose[i])*(1-Math.exp(-dt/tau))
 }
 const speaking=c.sources.size>0
 $('wave').classList.toggle('live',speaking)
 const label=!c.ready?'Connecting…':speaking?'Laura · AI voice':c.thinking?'Thinking…':c.stream?'Listening · Mic on':'Mic off · Type to chat'
 if(status.textContent!==label)status.textContent=label
 return {model,playing:speaking,livePose:c.pose}
}
async function enable(c){
 if(c.requesting)return
 c.requesting=true;controls()
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})
  if(call!==c){stream.getTracks().forEach(t=>t.stop());return}
  c.stream=stream
  if(!c.node){
   await c.ctx.audioWorklet.addModule('./mic.js')
   if(call!==c)return
   c.node=new AudioWorkletNode(c.ctx,'maya-input')
   c.node.port.onmessage=({data})=>{
    if(c!==call||!c.stream||!c.ready||c.ws.readyState!==1||c.ws.bufferedAmount>=120000)return
    const samples=new Int16Array(data)
    let power=0
    for(const x of samples)power+=x*x
    if(power>samples.length*400**2)c.lastSound=performance.now()
    c.ws.send(data)
   }
   c.node.connect(c.ctx.destination)
  }
  c.input=c.ctx.createMediaStreamSource(stream);c.input.connect(c.node)
  stream.getAudioTracks()[0].onended=()=>{if(c===call&&c.stream===stream){callEvent('mic.ended');mute(c)}}
  $('error').textContent=''
 }catch{
  if(call===c){mute(c);$('error').textContent='Microphone unavailable. Allow microphone access in Edge and click Enable mic, or type below.'}
 }finally{c.requesting=false;controls()}
}
function mute(c){
 c.input?.disconnect();c.stream?.getTracks().forEach(t=>t.stop());c.stream=null;controls()
}
function send(c,text,image){
 c.turnIndex=(c.turnIndex||0)+1
 const ms=stopOutput(c,false)
 c.turnEnd=0
 c.ws.send(JSON.stringify({type:'message',text,ms,image}))
 c.thinking=true
}
async function start(withMic,text,withVideo=false){
 if(call||!ready)return
 const ctx=new AudioContext({latencyHint:'interactive'})
 const meter=ctx.createAnalyser();meter.fftSize=1024;meter.connect(ctx.destination)
 const c=call={ctx,meter,wave:new Float32Array(meter.fftSize),peak:.08,pose:[0,0,0],lastFrame:0,until:0,first:null,sources:new Set(),captionQueue:[]}
 callEvent('start')
 c.withVideo=withVideo
 c.originalTip=tip.textContent
 let stage='setup.audio'
 controls();if(!voiceOnly&&!openMode())board('jacket')
 $('error').textContent=''
 $('line').textContent=withMic?'Allow microphone access to chat. You can interrupt Laura at any time.':'Starting a conversation with your microphone off…'
 c.timer=setTimeout(()=>disconnect(c,'Connection timed out · Try again','timer.setup'),videoMode||withVideo?75000:30000)
 try{
  await ctx.resume()
  if(!videoMode&&!voiceOnly)await prepareSpeech(c)
  if(c!==call)return
  if(withMic)await enable(c)
  if(c!==call)return
  if(withVideo&&!c.stream){disconnect(c,'Allow microphone access before starting video');return}
  if(videoMode){
   if(!c.stream){disconnect(c,'Microphone required before starting video','setup.microphone');return}
   $('line').textContent='Connecting the whiteboard and Laura’s video…'
   stage='setup.avatar'
   c.avatar=laura.openLaura(ctx,msg=>keepTeaching(c,videoFailure(msg)),at=>reportDelay(c,at))
   try{await c.avatar.connect()}catch(err){
    if(c!==call)return
    if(/starts left|starts used/.test(err.message))throw err
    keepTeaching(c,/video did not arrive/.test(err.message)?'setup.video.timeout':'setup.avatar')
   }
   if(c!==call)return
  }
  if(c.avatar)callEvent('video.ready')
  stage='setup.voice'
  const path=visit?'/meet-talk':openMode()?'/maths-talk':voiceOnly?'/board-talk':'/talk'
  const online=location.protocol==='https:'
  let ticket
  if(online){
   const res=await fetch('/ticket',{method:'POST'})
   if(!res.ok){disconnect(c,'Please sign in again');location.assign('/');return}
   ticket=await res.text()
   if(c!==call)return
  }
  c.logging=online&&testLog?.begin()
  const ws=c.ws=online?new WebSocket('wss://learn-api-production-de10d6d9.up.railway.app'+path+(c.logging?'?transcript=1':''),ticket):new WebSocket('ws://'+location.host+path)
  ws.binaryType='arraybuffer'
  ws.onclose=e=>disconnect(c,e.reason==='time'?'Demo ended':'Disconnected · Try again','socket.closed',e.code)
  ws.onerror=()=>disconnect(c,'Unable to connect · Try again','socket.error')
  ws.onmessage=async({data})=>{
   if(c!==call)return
   if(typeof data!=='string'){output(c,data);return}
   const m=JSON.parse(data)
   if(m.type==='testLine'){if(c.logging)testLog.add(m);return}
   if(m.type==='avatar'){c.videoLink?.receive(m);return}
   if(m.type==='ready'){
    callEvent('voice.ready')
    if(withVideo){
     $('line').textContent='Connecting Laura’s video…'
     try{
      laura=await import('./laura.js')
      if(c!==call)return
      c.videoLink=signalling(ws,()=>keepTeaching(c,'timer.avatar'))
      c.avatar=laura.openLaura(ctx,msg=>keepTeaching(c,videoFailure(msg)),at=>reportDelay(c,at),c.videoLink)
      await c.avatar.connect()
     }catch{
      if(c!==call)return
      keepTeaching(c,'setup.avatar')
      $('error').textContent='Video unavailable. You can continue with Laura by voice.'
     }
     if(c!==call)return
    }
    clearTimeout(c.timer);c.ready=true;c.thinking=false;controls()
    $('line').textContent=c.stream?'You can speak now.':'Type a message or enable your microphone.'
    if(visit)ws.send(JSON.stringify({type:'begin',text:visit.context()}))
    else if(voiceOnly)ws.send(JSON.stringify({type:'begin',text:'[Board] Current exercise for later, not a spoken request. '+lesson.context()}))
    if(openMode()&&chosenTopic)send(c,'Teach me '+chosenTopic+'. Show a question on the board now.')
    else if(text)send(c,text)
   }
   if(m.type==='learning')visit?.remember(m.notes)
   if(m.type==='caption'){
    visit?.heard()
    if(c.captionId!==m.id){c.captionId=m.id;c.caption=''}
    c.caption+=m.text
    c.captionQueue.push({at:c.avatar?c.ctx.currentTime+.6:c.until,text:c.caption,readingBoard:m.readingBoard})
   }
   if(m.type==='writing'&&lesson){
    c.boardTurn=c.turnIndex??0
    showWork(m.work)
    c.shownQuestion=''
   }
   if(m.type==='audioEnd'){
    c.avatar?.finish()
    if(lesson)c.captionQueue.push({at:c.avatar?c.ctx.currentTime+.6:c.until,finish:true})
   }
   if(m.type==='board'){
    revealBoard()
    if(voiceOnly)lesson.queue(m.view,Math.max(0,(c.until-c.ctx.currentTime)*1000))
    else board(m.view)
   }
   if(m.type==='listening'){
    c.turnIndex=(c.turnIndex||0)+1
    stopOutput(c);c.thinking=false;c.turnEnd=0
    if(performance.now()-c.lastSound>1000)c.lastSound=0
   }
   if(m.type==='thinking'){
    c.thinking=true;c.turnEnd=c.lastSound||0;c.lastSound=0
    c.endpoint={speech:m.speech,last:c.turnEnd,stop:performance.now()}
   }
   if((videoMode||voiceOnly)&&m.type==='audioFirst'){
    const endpoint=c.endpoint?.speech===m.speech?c.endpoint:null
    c.pendingAudio={turn:m.turn,speech:m.speech,first:performance.now(),endpoint}
    c.endpoint=null
   }
   if(m.type==='done')c.thinking=false
   if(m.type==='error'){
    c.thinking=false
    $('error').textContent='Laura couldn’t complete that turn. Please ask again.'+(m.code?' ('+m.code+')':'')
   }
  }
 }catch(err){
  if(c!==call)return
  if(/video did not arrive/.test(err.message))stage='setup.video.timeout'
  if(/starts left|starts used/.test(err.message))stage='setup.limit'
  disconnect(c,videoMode?'Video setup stopped':'Could not start audio · Try again',stage)
  if(videoMode)$('error').textContent=err.message.includes('starts')?'Check the remaining rehearsal slots.':'Check the LiveKit connection, Laura availability and free credits before retrying.'
 }
}
play.onclick=()=>call?disconnect(call):start(true)
mic.onclick=()=>call?.stream?mute(call):call&&enable(call)
function ask(text){
 if(voiceOnly&&!call?.ready)return
 if(!call)start(false,text)
 else if(call.ready)send(call,text)
}
$('answer').onsubmit=e=>{e.preventDefault();if(entry.value.trim()){ask(entry.value.trim());entry.value=''}}
$('hint').onclick=()=>ask('Can I have a small hint about the current question?')
window.addEventListener('pagehide',()=>disconnect(call,'Call ended','page.exit'))
for(const event of ['offline','online'])window.addEventListener(event,()=>{if(call)callEvent(event)})
function draw(){
 const {width:w,height:h}=ink,c=ink.getContext('2d')
 c.clearRect(0,0,w,h);c.lineWidth=5;c.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue('--mint').trim();c.lineCap=c.lineJoin='round'
 for(const stroke of strokes){
  c.beginPath()
  for(const [x,y] of stroke)c.lineTo(x*w,y*h)
  c.stroke()
 }
}
new ResizeObserver(()=>{ink.width=ink.clientWidth*2;ink.height=ink.clientHeight*2;draw()}).observe(ink)
$('pen').onclick=()=>$('pen').setAttribute('aria-pressed',ink.classList.toggle('draw'))
$('clear').onclick=()=>{strokes=[];draw()}
$('undo').onclick=()=>{strokes.pop();draw()}
function point(e){
 if(!drawing||!strokes.length)return
 const rect=ink.getBoundingClientRect()
 strokes.at(-1).push([(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height])
 draw()
}
ink.onpointerdown=e=>{ink.setPointerCapture(e.pointerId);drawing=true;strokes.push([]);point(e)}
ink.onpointermove=point
ink.onlostpointercapture=()=>drawing=false
function classroom(){
 const body=document.body
 body.classList.add('shell','classroom')
 const header=document.querySelector('header .wrap')
 const panel=document.querySelector('aside.panel')
 const brand=header.querySelector('.brand')
 const svg=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
 const side=document.createElement('nav')
 side.className='rail'
 side.setAttribute('aria-label','Lesson menu')
 const shade=document.createElement('div')
 shade.className='shade'
 body.prepend(side,shade)
 function control(parent,title,icon,fn,cls=''){
  const el=document.createElement('button')
  el.title=title;el.setAttribute('aria-label',title)
  el.className=cls
  el.innerHTML=svg(icon)+(parent===side?'<span>'+title+'</span>':'')
  el.onclick=fn
  parent.append(el)
  return el
 }
 function resize(state){
  toggleMenu(state,'classroom')
  for(const btn of [burger,collapse])btn.setAttribute('aria-expanded',String(state))
 }
 const toggle=()=>resize(!body.classList.contains('expanded'))
 const burger=control(header,'Open menu','M3 6h18M3 12h18M3 18h18',toggle,'iconButton burger')
 header.prepend(burger)
 const topics=document.createElement('button')
 topics.className='open-topic'
 topics.textContent='Open topic'
 topics.onclick=()=>{
  chooseTopic()
  if(visit)visit.showBoard()
  else if(videoMode&&body.classList.contains('lobby'))welcome(false)
 }
 document.querySelector('.board .bar strong').after(topics)
 if(videoMode){
  const pick=topics.cloneNode(true)
  pick.onclick=topics.onclick
  pick.classList.add('choose-first')
  document.querySelector('.controls').append(pick)
 }
 const home=()=>{
  if(videoMode){welcome(true);return}
  if(call&&!confirm('End the call and return to Learn?'))return
  location.href=location.hash==='#alex'?'/pilot#student':'/pilot'
 }
 const logo=control(side,'Teacher Hub Learn','M2 9l10-5 10 5-10 5zM6 11v5q6 5 12 0v-5M22 9v7',home,'railLogo')
 logo.querySelector('span').innerHTML='Teacher Hub <b>Learn</b>'
 brand.innerHTML='GCSE Maths <span class="classroom-topic"> / Percentages</span>'
 const collapse=control(side,'Toggle menu','M3 3h18v18H3zM9 3v18',toggle)
 shade.onclick=()=>resize(false)
 window.addEventListener('keydown',e=>{if(e.key==='Escape')resize(false)})
 resize(false)
 if(voiceOnly&&location.hash!=='#meet'){
  control(side,'Meet Laura','M21 11.5a9 9 0 0 1-13 8L3 21l1.5-5a9 9 0 1 1 16.5-4.5Z',()=>{
   if(call&&!confirm('End this call and open Meet Laura?'))return
   // Both lessons share /board. A fragment change alone keeps the old lesson running.
   history.pushState(null,'','/board#meet')
   location.reload()
  })
 }
 control(side,videoMode?'Welcome':'Home','M3 10l9-7 9 7v11h-7v-7h-4v7H3z',home)
 if(location.protocol==='https:'){
  testLog=rehearsalLog()
  control(side,'Test transcript','M4 3h16v18H4zM8 8h8M8 12h8M8 16h5',()=>testLog.show())
 }
 if(location.protocol==='https:')control(side,'Sign out','M10 3H4v18h6M9 12h12m-5-5 5 5-5 5',()=>location.assign('/logout'))
 const focus=el=>{if(innerWidth<=760)resize(false);el.scrollIntoView({block:'center'})}
 control(side,'Whiteboard','M2 4h20M4 4v13h16V4M12 17v4m-4 1 4-5 4 5',()=>{if(videoMode)welcome(false);visit?.open();focus(document.querySelector('.board'))}).setAttribute('aria-current','page')
 if(voiceOnly)control(side,'My working','M16 4l4 4M4 20l4-1L21 6l-4-4L4 15z',()=>{visit?.open();focus($('paper'))})
 control(side,'Call controls','M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4',()=>focus(play),'last')
 const mode=control(header,'Theme','',()=>{theme(!document.documentElement.classList.contains('light'));update();draw()},'iconButton')
 header.insertBefore(mode,header.querySelector('.primary,.user'))
 function update(){
  const light=document.documentElement.classList.contains('light')
  mode.title=light?'Use dark mode':'Use light mode'
  mode.setAttribute('aria-label',mode.title)
  mode.innerHTML=svg(light?'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z':'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1')
 }
 update()
 if(voiceOnly){
  panel.insertAdjacentHTML('afterbegin','<div class="portrait" role="img" aria-label="Laura · Voice only"></div>')
  return
 }
 const begin=control(document.querySelector('.controls'),'Start lesson','M4 12h16m-6-6 6 6-6 6',()=>welcome(false),'primary begin')
 begin.prepend('Start lesson ')
 document.querySelector('.heading').insertAdjacentHTML('beforebegin','<div class="greeting"><h1>Good morning, Alex</h1><p>GCSE Maths · Percentage discounts</p></div>')
 function welcome(show){
  const apply=()=>{
   body.classList.toggle('lobby',show)
   begin.hidden=!show
   if(innerWidth<=760)resize(false)
   window.scrollTo(0,0)
  }
  if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.startViewTransition(apply)
  else apply()
 }
 body.classList.add('lobby')
}
async function init(){
 if(voiceOnly){
  const {makeBoard}=await import('./board.js')
  lesson=makeBoard({
   ask:(text,image)=>{if(call?.ready)send(call,text,image)},
   notify:text=>{if(call?.ready)call.ws.send(JSON.stringify({type:'boardContext',text}))}
  })
  classroom()
  if(location.hash==='#maths')chooseTopic()
  if(location.hash==='#meet'){
   const {meet}=await import('./meet.js')
   visit=meet(chooseTopic,()=>!!call)
   document.body.classList.add('board-ready')
   if(location.protocol==='https:'){
    try{
     const web=await import('./online-video.js')
     signalling=web.signalling
     videoChoice=web.videoChoice(()=>start(true,null,true),()=>!!call)
    }catch{$('error').textContent='Video unavailable. Voice is still available.'}
   }
  }
  controls();ready=true;play.disabled=false
  document.body.classList.add('board-ready')
  setInterval(facial,25)
  return
 }
 board('jacket');controls()
 if(videoMode){
  const {makeWriting}=await import('./writing.js')
  videoWriting=makeWriting(document.querySelector('.board'),()=>{
   videoWriting.close()
   if(call?.ready)send(call,'I returned to the original £80 exercise. Continue from step '+$('step').textContent+'.')
  },text=>{if(call?.ready)send(call,text)})
  lesson={connection(){},cancel:videoWriting.pause,write:videoWriting.open,finish:videoWriting.finish,
   cue:videoWriting.cue,timing(label){tip.textContent=tip.textContent.split(' · Last reply')[0]+' · '+label}}
  laura=await import('./laura.js')
  classroom()
  await laura.init(()=>keepTeaching(call,'timer.avatar'))
  ready=true
  setInterval(facial,50)
  return
 }
 const images={}
 await Promise.all(['a','b'].map(async k=>{const img=new Image();img.src='./'+k+'.png';await img.decode();images[k]=img}))
 animate($('face'),images,facial)
 ready=true;play.disabled=false
}
init().catch(()=>{
 document.body.classList.add('board-error')
 $('error').textContent='Refresh to reload Laura.'
})
