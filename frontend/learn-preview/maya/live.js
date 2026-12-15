import {animate} from './face.js'
const $=id=>document.getElementById(id)
const play=$('play'),mic=$('repeat'),end=$('restart'),entry=$('entry'),ink=$('ink'),status=$('status')
let model='a',strokes=[],drawing=false,call=null,ready=false
let laura
const videoMode=!!window.learnLaura
const voiceOnly=!videoMode&&document.body.classList.contains('voice-board')
let lesson,videoWriting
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
function disconnect(c,message='Call ended'){
 if(!c||c!==call)return
 call=null
 lesson?.cancel()
 clearTimeout(c.timer)
 c.stream?.getTracks().forEach(t=>t.stop())
 c.avatar?.close()
 c.ws?.close()
 c.ctx.close().catch(()=>{})
 $('wave').classList.remove('live')
 status.textContent=message
 controls()
}
function stopOutput(c,send=true){
 c.pendingAudio=null
 c.endpoint=null
 lesson?.cancel()
 if(c.avatar){
  c.captionQueue=[]
  const heard=c.avatar.interrupt()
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
function facial(){
 const c=call
 if(!c)return {model,playing:false}
 while(c.captionQueue.length&&c.captionQueue[0].at<=c.ctx.currentTime+.12){
  const event=c.captionQueue.shift()
  if(event.work){lesson.write(event.work);continue}
  if(event.finish){lesson.finish();continue}
  const caption=event.text
  $('line').textContent=caption.length>170?'…'+caption.slice(-152).replace(/^\S*\s/,''):caption
  lesson?.cue(caption)
  if(voiceOnly)$('line').scrollTop=$('line').scrollHeight
 }
 if(voiceOnly){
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
  stream.getAudioTracks()[0].onended=()=>{if(c.stream===stream)mute(c)}
  $('error').textContent=''
 }catch{
  if(call===c){mute(c);$('error').textContent='Microphone unavailable. Allow microphone access in Edge and click Enable mic, or type below.'}
 }finally{c.requesting=false;controls()}
}
function mute(c){
 c.input?.disconnect();c.stream?.getTracks().forEach(t=>t.stop());c.stream=null;controls()
}
function send(c,text,image){
 const ms=stopOutput(c,false)
 c.turnEnd=0
 c.ws.send(JSON.stringify({type:'message',text,ms,image}))
 c.thinking=true
}
async function start(withMic,text){
 if(call||!ready)return
 const ctx=new AudioContext({latencyHint:'interactive'})
 const meter=ctx.createAnalyser();meter.fftSize=1024;meter.connect(ctx.destination)
 const c=call={ctx,meter,wave:new Float32Array(meter.fftSize),peak:.08,pose:[0,0,0],lastFrame:0,until:0,first:null,sources:new Set(),captionQueue:[]}
 controls();if(!voiceOnly)board('jacket')
 $('error').textContent=''
 $('line').textContent=withMic?'Allow microphone access to chat. You can interrupt Laura at any time.':'Starting a conversation with your microphone off…'
 c.timer=setTimeout(()=>disconnect(c,'Connection timed out · Try again'),videoMode?70000:30000)
 try{
  await ctx.resume()
  if(!videoMode&&!voiceOnly)await prepareSpeech(c)
  if(c!==call)return
  if(withMic)await enable(c)
  if(c!==call)return
  if(videoMode){
   if(!c.stream){disconnect(c,'Microphone required before starting video');return}
   $('line').textContent='Connecting the whiteboard and Laura’s video…'
   c.avatar=laura.openLaura(ctx,msg=>{if(c===call){disconnect(c,'Video ended');$('error').textContent=msg}},at=>reportDelay(c,at))
   await c.avatar.connect()
   if(c!==call)return
  }
  const ws=c.ws=new WebSocket('ws://'+location.host+(voiceOnly?'/board-talk':'/talk'))
  ws.binaryType='arraybuffer'
  ws.onclose=e=>disconnect(c,e.reason==='time'?'Demo ended':'Disconnected · Try again')
  ws.onerror=()=>disconnect(c,'Unable to connect · Try again')
  ws.onmessage=({data})=>{
   if(c!==call)return
   if(typeof data!=='string'){output(c,data);return}
   const m=JSON.parse(data)
   if(m.type==='ready'){
    clearTimeout(c.timer);c.ready=true;c.thinking=false;controls()
    $('line').textContent=c.stream?'You can speak now.':'Type a message or enable your microphone.'
    if(voiceOnly)ws.send(JSON.stringify({type:'begin',text:'[Board] Current exercise for later, not a spoken request. '+lesson.context()}))
    else if(text)send(c,text)
   }
   if(m.type==='caption'){
    if(c.captionId!==m.id){c.captionId=m.id;c.caption=''}
    c.caption+=m.text
    c.captionQueue.push({at:videoMode?c.ctx.currentTime+.6:c.until,text:c.caption})
   }
   if(m.type==='writing'&&lesson)c.captionQueue.push({at:videoMode?c.ctx.currentTime+.6:c.until,work:m.work})
   if(m.type==='audioEnd'){
    c.avatar?.finish()
    if(lesson)c.captionQueue.push({at:videoMode?c.ctx.currentTime+.6:c.until,finish:true})
   }
   if(m.type==='board'){
    if(voiceOnly)lesson.queue(m.view,Math.max(0,(c.until-c.ctx.currentTime)*1000))
    else board(m.view)
   }
   if(m.type==='listening'){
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
  disconnect(c,videoMode?'Video setup stopped':'Could not start audio · Try again')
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
window.addEventListener('pagehide',()=>disconnect(call))
function draw(){
 const {width:w,height:h}=ink,c=ink.getContext('2d')
 c.clearRect(0,0,w,h);c.lineWidth=5;c.strokeStyle='#83edc5';c.lineCap=c.lineJoin='round'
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
async function init(){
 if(voiceOnly){
  const {makeBoard}=await import('./board.js')
  lesson=makeBoard({
   ask:(text,image)=>{if(call?.ready)send(call,text,image)},
   notify:text=>{if(call?.ready)call.ws.send(JSON.stringify({type:'boardContext',text}))}
  })
  controls();ready=true;play.disabled=false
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
  await laura.init(()=>disconnect(call,'Video time limit reached'))
  ready=true
  setInterval(facial,50)
  return
 }
 const images={}
 await Promise.all(['a','b'].map(async k=>{const img=new Image();img.src='./'+k+'.png';await img.decode();images[k]=img}))
 animate($('face'),images,facial)
 ready=true;play.disabled=false
}
init().catch(()=>{$('error').textContent='Refresh to reload Laura.'})
