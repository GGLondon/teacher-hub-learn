const fs=require('node:fs')
const path=require('node:path')

// One append-only local event stream, independent of launcher stdout.
exports.open=function open(dir,session,voiceOnly=false){
 fs.mkdirSync(dir,{recursive:true})
 const stream=fs.createWriteStream(path.join(dir,voiceOnly?'laura-voice.jsonl':'laura-diagnostics.jsonl'),{flags:'a'})
 stream.on('error',()=>console.warn('Laura diagnostics unavailable'))
 const seen=new Set()
 function log(event,data){
  if(!stream.destroyed&&!stream.writableEnded)stream.write(JSON.stringify({session,ms:Date.now()-session,event,...data})+'\n')
 }
 function timing(m,lastTurn,lastSpeech){
  const {turn,speech,endpointMs,replyMs,avatarMs}=m
  const valid=n=>Number.isInteger(n)&&n>=0&&n<=180000
  if(!valid(turn)||!turn||turn>lastTurn||seen.has(turn)||!valid(speech)||speech>lastSpeech||
     !valid(avatarMs)||!(endpointMs===null||valid(endpointMs))||!(replyMs===null||valid(replyMs)))return
  seen.add(turn)
  const totalMs=endpointMs===null||replyMs===null?null:endpointMs+replyMs+avatarMs
  log(voiceOnly?'audio.scheduled':'audio.heard',{speech,turn,endpointMs,replyMs,...(voiceOnly?{playbackMs:avatarMs}:{avatarMs}),totalMs})
 }
 return {log,timing,close:done=>stream.end(done)}
}

// Independent of the speech socket so setup failures and late close events survive.
// Only fixed labels and numeric codes cross the logging boundary.
const steps=new Set(['start','reserved','video.ready','voice.ready','mic.ended','interrupted','offline','online','voice.warning','voice.continued','voice.playback'])
const ends=new Set(['user.hangup','page.exit','window.close','renderer.gone','timer.avatar','timer.voice','timer.setup',
 'setup.microphone','setup.avatar','setup.video.timeout','setup.limit','setup.voice','setup.audio',
 'avatar.left','avatar.disconnected','avatar.backlog','avatar.clear.failed','avatar.send.failed',
 'avatar.video.failed','avatar.audio.blocked','avatar.audio.failed','avatar.unknown',
 'voice.closed','voice.error','local.error','local.closed','socket.error','socket.closed'])
exports.callLog=function(dir){
 const file=path.join(dir,'laura-calls.jsonl')
 let current=null
 function begin(){
  const start=Date.now()
  let first,ready,reserved
  return (event,code)=>{
   if(!steps.has(event)&&!ends.has(event))return
   const ms=Date.now()-start
   if(event==='voice.ready')ready=ms
   if(event==='reserved')reserved=ms
   const row={start,ms,event}
   if(Number.isInteger(code)&&code>=0&&code<=65535)row.code=code
   if(ends.has(event)){
    first??=event
    row.firstStop=first
    if(ready!=null)row.conversationMs=ms-ready
    if(reserved!=null)row.avatarMs=ms-reserved
   }
   try{fs.appendFileSync(file,JSON.stringify(row)+'\n')}catch{console.warn('Call diagnostics unavailable')}
  }
 }
 return {
  report(event,code){
   if(event==='start')current=begin()
   current?.(event,code)
  },
  bind(){return current}
 }
}
