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
