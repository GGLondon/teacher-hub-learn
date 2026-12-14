// The original Molly bridge handles downsampling, LiveKit byte streams,
// return audio/video, and clearing buffered audio on interruption.
import {BeyondAvatarBridge} from './laura-bridge.js'
const api=window.learnLaura
window.wingsy={beyond:{prepare:api.prepare,start:api.start,stop:api.stop}}
const el=id=>document.getElementById(id)
const camera=document.createElement('video')
camera.autoplay=true;camera.playsInline=true;camera.muted=true
camera.id='laura';camera.hidden=true
el('face').after(camera)
const picker=document.querySelector('.switch')
picker.replaceChildren()
const balance=document.createElement('span')
balance.className='slots'
const clock=document.createElement('strong')
clock.className='remaining'
picker.append(balance,clock)
const standby=document.createElement('div')
standby.className='standby'
standby.innerHTML='<div aria-hidden="true">M</div><strong>Maya</strong><span>Laura · Live video</span>'
camera.after(standby)
el('face').hidden=true
let active=null,checked=false
function updateClock(seconds){
 clock.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
async function refresh(){
 const info=await api.info()
 balance.textContent=info.period==='rehearsal'?'Rehearsals left · '+info.left+' of '+info.limit:'Presentation starts · '+info.left+' of '+info.limit
 if(!active)updateClock(info.seconds)
 if(!active)el('play').disabled=!checked||!info.left
 if(!info.left&&!active)el('line').textContent='No more '+info.period+' starts. The other slots are protected.'
 return info
}
export async function init(expired){
 document.title='Maya with Laura · Teacher Hub Learn'
 document.querySelector('.foot span').textContent='Opening a call uses one slot. OpenAI handles the voice. Beyond Presence and LiveKit deliver video. Local limits only.'
 el('status').textContent='Checking Laura…'
 el('line').textContent='No avatar time is used while this window is idle.'
 api.onLimit(expired)
 try{
  await refresh()
  await api.verify()
  checked=true
  console.log('Laura available')
  el('status').textContent='Ready · No session running'
  el('line').textContent='Let’s work out the sale price together. Start when you’re ready. Each call lasts up to 2 min 45 sec, including video setup.'
  await refresh()
  // The presentation allocation opens even if the window was left idle.
  setInterval(()=>{if(!active&&el('play').textContent==='Start video call')void refresh()},30000)
 }catch(err){
  console.log('Laura unavailable')
  el('status').textContent='Unable to confirm Laura'
  el('line').textContent=err.message.includes('Laura')?'Check Laura is selected and available in Molly.':'Check Molly’s saved avatar settings and your connection, then reload.'
 }
}
export function openLaura(ctx,failed,heard){
 let closed=false,started=false,epoch=0,expiry,interval,sequence=Promise.resolve()
 let busy=false,duration=0,heardAt=null,deadline=0
 const bridge=new BeyondAvatarBridge({
  video:stream=>{
   if(closed)return
   camera.srcObject=stream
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
  const pending=api.start()
  expiry=Date.now()+165000
  interval=setInterval(()=>updateClock(Math.max(0,Math.ceil((expiry-Date.now())/1000))),250)
  await pending
  if(!closed)await refresh()
 }
 const handle={
  connect:async()=>{
   await bridge.connect()
   if(closed)throw Error('Cancelled')
  },
  push(bytes){
   if(!started){
    started=true;duration=0;heardAt=null
    enqueue(()=>bridge.beginUtterance(ctx))
   }
   busy=true
   duration+=bytes.byteLength/48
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
   epoch++;busy=false;started=false;heardAt=null;duration=0
   bridge.interrupt()
   return heard
  },
  close(){
   if(closed)return
   closed=true;epoch++;active=null
   clearInterval(interval)
   bridge.close()
   el('play').disabled=true
   camera.pause();camera.srcObject=null;camera.hidden=true;standby.hidden=false
   void api.stop().then(refresh).catch(()=>{el('status').textContent='Please reopen Learn to reconnect.'})
  }
 }
 active=handle
 return handle
}
