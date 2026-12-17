// Same private lesson socket for signalling. LiveKit handles the media.
export function videoChoice(start,busy){
 const button=document.createElement('button')
 button.id='video-call'
 button.hidden=true
 const info=document.createElement('small')
 info.className='video-info'
 document.getElementById('play').after(button)
 document.querySelector('.controls').after(info)
 let checking=false,available=false
 async function refresh(){
  if(checking||busy()||document.hidden)return
  checking=true
  try{
   const res=await fetch('/video-info',{cache:'no-store'})
   if(!res.ok)throw Error()
   const state=await res.json()
   available=state.left>0
   info.textContent=state.message
   button.textContent='Start video call'
  }catch{available=false;info.textContent='Video unavailable · Voice is still available.'}
  finally{checking=false;update()}
 }
 function update(){
  button.hidden=busy()||!available
  info.hidden=busy()
 }
 button.onclick=()=>{
  if(!busy()&&available&&confirm('Start Laura’s live avatar? This uses one video start, including setup. Video lasts up to 2 min 45 sec, then Laura continues by voice.'))start()
 }
 document.addEventListener('visibilitychange',refresh)
 setInterval(refresh,30000)
 refresh()
 return {refresh,update}
}
export function signalling(ws,expired){
 let waiting,stopped=false
 function request(action){
  if(waiting||stopped||ws.readyState!==1)return Promise.reject(Error('Video unavailable'))
  return new Promise((resolve,reject)=>{
   waiting={resolve,reject,action}
   ws.send(JSON.stringify({type:'avatar',action}))
  })
 }
 function stop(){
  if(stopped)return
  stopped=true
  if(ws.readyState===1)ws.send(JSON.stringify({type:'avatar',action:'stop'}))
  waiting?.reject(Error('Video ended'))
  waiting=null
 }
 function receive(m){
  if(stopped)return
  if(m.action==='expired'){expired();return}
  if(waiting?.action!==m.action)return
  const pending=waiting
  waiting=null
  if(m.ok)pending.resolve(m.value)
  else pending.reject(Error('Video unavailable'))
 }
 return {prepare:()=>request('prepare'),start:()=>request('start'),stop:async()=>stop(),receive}
}
