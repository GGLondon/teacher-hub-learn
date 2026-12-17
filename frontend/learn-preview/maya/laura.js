// The original Molly bridge handles downsampling, LiveKit byte streams,
// return audio/video, and clearing buffered audio on interruption.
import {BeyondAvatarBridge} from './laura-bridge.js'
const online=!window.learnLaura
const api=window.learnLaura||{}
window.wingsy={beyond:{}}
const el=id=>document.getElementById(id)
const camera=document.createElement('video')
camera.autoplay=true;camera.playsInline=true;camera.muted=true
camera.id='laura';camera.hidden=true
const portrait=online?document.querySelector('.portrait'):el('face')
portrait.after(camera)
const picker=online?document.createElement('div'):document.querySelector('.switch')
if(!online)picker.replaceChildren()
const balance=document.createElement('span')
balance.className='slots'
const clock=document.createElement('strong')
clock.className='remaining'
picker.append(balance,clock)
const standby=document.createElement('div')
standby.className='standby'
standby.innerHTML='<div aria-hidden="true">L</div><strong>Laura</strong><span>Live video</span>'
if(online){
 clock.classList.add('video-time')
 camera.after(clock)
 clock.hidden=true
}else{
 camera.after(standby)
 portrait.hidden=true
}
let active=null,checked=false,continuing=false,closing=false
function updateClock(seconds){
 clock.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
async function refresh(){
 const info=await api.info()
 balance.textContent=info.period==='rehearsal'?'Rehearsals left · '+info.left+' of '+info.limit:'Presentation starts · '+info.left+' of '+info.limit
 if(continuing)return info
 if(!active)updateClock(info.seconds)
 if(!active)el('play').disabled=closing||!checked||!info.left
 if(!info.left&&!active)el('line').textContent='No more '+info.period+' starts. The other slots are protected.'
 return info
}
export const videoNotice='One start per video call. If video ends, voice continues until you end the call or the 15-minute voice limit is reached. OpenAI voice credit applies.'
export async function init(expired){
 document.title='Laura · Teacher Hub Learn'
 document.querySelector('.foot span').textContent=videoNotice+' Beyond Presence and LiveKit deliver video.'
 el('status').textContent='Checking Laura…'
 el('line').textContent='No avatar time is used while this window is idle.'
 api.onLimit(expired)
 try{
  await refresh()
  await api.verify()
  checked=true
  console.log('Laura available')
  el('status').textContent='Ready · No session running'
  el('line').textContent='Let’s work out the sale price together. Start when you’re ready. Video lasts up to 2 min 45 sec including setup, then we can keep talking by voice.'
  await refresh()
  // The presentation allocation opens even if the window was left idle.
  setInterval(()=>{if(!active&&el('play').textContent==='Start video call')void refresh()},30000)
 }catch(err){
  console.log('Laura unavailable')
  el('status').textContent='Unable to confirm Laura'
  el('line').textContent=err.message.includes('Laura')?'Check Laura is selected and available in Molly.':'Check Molly’s saved avatar settings and your connection, then reload.'
 }
}
export function endVoice(){
 continuing=false
 el('play').disabled=true
 void refresh().catch(()=>{el('status').textContent='Reopen Learn to reconnect.'})
}
export function openLaura(ctx,failed,heard,transport=api){
 window.wingsy.beyond={prepare:transport.prepare,stop:transport.stop}
 let closed=false,started=false,epoch=0,expiry,interval,sequence=Promise.resolve()
 let busy=false,duration=0,heardAt=null,deadline=0
 // Retain only recent in-flight speech in RAM. Resume at the estimated
 // playback position if the video track goes away in the middle of a word.
 let packets=[]
 const bridge=new BeyondAvatarBridge({
  video:stream=>{
   if(closed)return
   camera.srcObject=stream
   if(online){portrait.hidden=!!stream;clock.hidden=!stream}
   camera.hidden=!stream;standby.hidden=!!stream
   if(stream)camera.play().catch(err=>{if(!closed&&err.name!=='AbortError')failed('Laura’s video could not play.')})
  },
  freeze:yes=>{if(yes)camera.pause();else if(camera.srcObject)camera.play().catch(()=>{})},
  delay:()=>{heardAt=performance.now();heard(heardAt)},
  failure:msg=>{if(!closed)failed(msg)}
 })
 function enqueue(fn){
  const pass=epoch
  sequence=sequence.then(()=>{if(!closed&&pass===epoch)return fn()}).catch(()=>{if(!closed)failed('Audio stopped. Please reconnect.')})
 }
 // Reserve only when LiveKit is joined and the avatar worker is about to start.
 window.wingsy.beyond.start=async()=>{
  if(closed)throw Error('Cancelled')
  const pending=transport.start()
  expiry=Date.now()+165000
  interval=setInterval(()=>updateClock(Math.max(0,Math.ceil((expiry-Date.now())/1000))),250)
  await pending
  if(!closed&&!online)await refresh()
 }
 const handle={
  connect:async()=>{
   await bridge.connect()
   if(closed)throw Error('Cancelled')
  },
  push(bytes){
   if(!started){
    started=true;duration=0;heardAt=null;packets=[]
    enqueue(()=>bridge.beginUtterance(ctx))
   }
   busy=true
   packets.push({at:duration,bytes})
   duration+=bytes.byteLength/48
   while(packets.length&&packets[0].at<duration-15000)packets.shift()
   deadline=(heardAt||performance.now()+700)+duration
   enqueue(()=>bridge.forwardPcm(new Uint8Array(bytes)))
  },
  finish(){
   if(!started)return
   started=false
   enqueue(()=>bridge.finishUtterance())
  },
  speaking(){
   if(busy&&!started&&performance.now()>(heardAt?heardAt+duration+120:deadline+500))busy=false
   return busy
  },
  interrupt(){
   if(!handle.speaking())return null
   const heard=bridge.heardMilliseconds()
   packets=[]
   epoch++;busy=false;started=false;heardAt=null;duration=0
   bridge.interrupt()
   return heard
  },
  remaining(){
   if(!handle.speaking())return []
   const played=heardAt===null?0:Math.max(0,performance.now()-heardAt)
   return packets.map(({at,bytes})=>bytes.slice(Math.max(0,Math.floor((played-at)*24))*2)).filter(b=>b.byteLength)
  },
  close(keepVoice=false){
   if(closed)return
   closed=true;epoch++;active=null;packets=[]
   continuing=keepVoice
   closing=true
   if(keepVoice){
    balance.textContent='Laura'
    clock.textContent='Voice only'
   }
   clearInterval(interval)
   bridge.close()
   if(online){
    camera.pause();camera.srcObject=null;camera.hidden=true;portrait.hidden=false;clock.hidden=true
    closing=false
    return
   }
   el('play').disabled=!keepVoice
   camera.pause();camera.srcObject=null;camera.hidden=true;standby.hidden=false
   void api.stop().then(()=>{closing=false;return refresh()}).catch(()=>{
    el('error').textContent='Check video cleanup before opening another video call.'
   })
  }
 }
 active=handle
 return handle
}
