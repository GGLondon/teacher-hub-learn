const {randomUUID}=require('node:crypto')
const opens=Date.parse('2026-12-17T11:30:00Z')
const ends=Date.parse('2026-12-18T00:00:00Z')
const seconds=165
const period=now=>now>=opens&&now<ends?'presentation':
 now>=Date.parse('2026-12-16T00:00:00Z')&&now<Date.parse('2026-12-17T00:00:00Z')?'rehearsal':null
function service(env){
 const {AccessToken,RoomServiceClient}=require('livekit-server-sdk')
 const {Pool}=require('pg')
 const settings=JSON.parse(env.LEARN_LAURA)
 const {beyKey,livekitUrl,livekitKey,livekitSecret,avatarId}=settings
 if(!/^wss:\/\/[a-z0-9-]+\.livekit\.cloud\/?$/i.test(livekitUrl)||avatarId!=='7c9ca52f-d4f7-46e1-a4b8-0c8655857cc3'||!beyKey||!livekitKey||!livekitSecret)throw Error('Invalid avatar configuration')
 const db=new Pool({...JSON.parse(env.LEARN_COUNTER),max:2,connectionTimeoutMillis:4500,query_timeout:5000})
 db.on('error',()=>console.warn('Video counter connection lost'))
 const rooms=new RoomServiceClient(livekitUrl.replace('wss:','https:'),livekitKey,livekitSecret,{requestTimeout:8,failover:false})
 async function token(room,publish){
  const auth=new AccessToken(livekitKey,livekitSecret,{identity:publish?'bey-avatar-agent':'learn-audio-source',ttl:'3m'})
  auth.kind='agent'
  if(publish)auth.attributes={'lk.publish_on_behalf':'learn-audio-source'}
  auth.addGrant({roomJoin:true,room,canSubscribe:true,canPublish:publish,canPublishData:true})
  return auth.toJwt()
 }
 return {
  async remaining(reserve,window){
   const sql=window==='rehearsal'?'select learn_video.rehearsal_remaining($1) as left_count':'select learn_video.remaining($1) as left_count'
   const result=await db.query(sql,[reserve])
   return result.rows[0].left_count
  },
  async prepare(room){
   await rooms.createRoom({name:room,emptyTimeout:210,departureTimeout:5,maxParticipants:2})
   return {url:livekitUrl,token:await token(room,false)}
  },
  async start(room,signal){
   const jwt=await token(room,true)
   const response=await fetch('https://api.bey.dev/v1/sessions',{
    method:'POST',headers:{'x-api-key':beyKey,'Content-Type':'application/json'},
    body:JSON.stringify({transport:'livekit',avatar_id:avatarId,url:livekitUrl,token:jwt}),
    signal:AbortSignal.any([signal,AbortSignal.timeout(20000)])
   })
   if(!response.ok)throw Error('Video unavailable')
  },
  async close(room){
   try{await rooms.deleteRoom(room)}catch{await rooms.deleteRoom(room)}
  }
 }
}
function controller(provider,now=Date.now){
 async function info(){
  const time=now()
  if(!provider||time>=ends)return {left:0,message:'Video unavailable · Voice is available.'}
  const window=period(time)
  if(!window)return {left:0,message:'Video reserved for Thursday 17 December from 11:30 am UK time.'}
  const count=await provider.remaining(false,window)
  const label=window==='rehearsal'?'Rehearsal':'Presentation'
  return {left:count,message:count?label+' · '+count+' of '+(window==='rehearsal'?5:2)+' starts left · Up to 2 min 45 sec':label+' starts used · Continue by voice.'}
 }
 function bind(client,relay){
  const room='learn-'+randomUUID()
  const abort=new AbortController()
  let phase='idle',timer,allocation
  const cleanup=()=>provider.close(room).catch(()=>console.warn('Video room cleanup incomplete'))
  function stop(expired=false){
   if(phase==='closed')return
   const previous=phase
   phase='closed'
   clearTimeout(timer)
   abort.abort()
   if(!['idle','checking','preparing'].includes(previous))void cleanup()
   if(expired)relay({type:'avatar',action:'expired'})
  }
  client.once('close',()=>stop())
  return async action=>{
   const reply=(ok,value)=>relay({type:'avatar',action,ok,value})
   if(action==='stop'){stop();return}
   try{
    const window=period(now())
    if(!provider||!window)return reply(false)
    if(action==='prepare'&&phase==='idle'){
     phase='checking'
     allocation=window
     if(!(await provider.remaining(false,window))||abort.signal.aborted)return reply(false)
     phase='preparing'
     timer=setTimeout(()=>stop(true),30000)
     const data=await provider.prepare(room)
     if(abort.signal.aborted){await cleanup();return}
     phase='ready'
     return reply(true,data)
    }
    if(action==='start'&&phase==='ready'&&allocation===window){
     phase='reserving'
     await provider.remaining(true,window)
     if(abort.signal.aborted)return
     clearTimeout(timer)
     timer=setTimeout(()=>stop(true),seconds*1000)
     phase='running'
     await provider.start(room,abort.signal)
     if(!abort.signal.aborted)reply(true)
     return
    }
    reply(false)
   }catch{
    if(phase==='preparing'||(phase==='closed'&&action==='prepare'))void cleanup()
    stop()
    reply(false)
   }
  }
 }
 return {info,bind}
}
exports.controller=controller
exports.online=()=>{
 try{return controller(service(process.env))}
 catch{console.warn('Video disabled · configuration unavailable');return controller(null)}
}
