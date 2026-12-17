// Replay the local relay with both sockets, credentials and HTTP server stubbed.
const assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const fs=require('node:fs')
const vm=require('node:vm')
let server,provider
class Socket extends EventEmitter {
 constructor(){super();provider=this;this.readyState=1;this.sent=[]}
 send(data){if(typeof data==='string')this.sent.push(JSON.parse(data))}
 terminate(){}
}
Socket.WebSocketServer=class extends EventEmitter{constructor(){super();server=this}}
const client=new Socket()
const mocks={
 ws:Socket,'node:http':{createServer:()=>({on(){},listen(){}})},
 './laura/diagnostics.cjs':{open:()=>({log(){},close(){}})}
}
vm.runInNewContext(fs.readFileSync(require.resolve('./maya-live.cjs'),'utf8'),{
 __dirname,require:id=>mocks[id]||require(id),process:{env:{OPENAI_TEST_API_KEY:'fixture'},versions:{},argv:[]},
 Buffer,setTimeout,clearTimeout,console:{log(){}}
})
server.emit('connection',client,true,true,true)
const emit=(type,detail={})=>provider.emit('message',JSON.stringify({type,...detail}))
const count=()=>provider.sent.filter(m=>m.type==='response.create').length
function replay(text,{note=true,interrupt=false,status='completed'}={}){
 emit('response.created')
 emit('response.output_audio.delta',{item_id:'reply',delta:'AA=='})
 emit('response.output_audio_transcript.delta',{item_id:'reply',delta:text})
 if(note)emit('response.function_call_arguments.done',{name:'remember_learning',call_id:'test',arguments:'{"goal":"Work"}'})
 if(interrupt)emit('input_audio_buffer.speech_started')
 emit('response.done',{response:{status}})
}
try{
 const phrase='Okay, let me think how to keep this focused on work and simple.'
 replay(phrase)
 assert.equal(count(),1)
 assert.match(provider.sent.at(-1).response.instructions,/Finish your thought/)
 replay(phrase,{note:false})
 assert.equal(count(),1)
 for(const text of ['What sort of work interests you?','Let me ask you this. What kind of work?','Would you like to chat or try maths?','Goodbye, Alex.']){
  emit('input_audio_buffer.speech_started')
  replay(text)
  assert.equal(count(),1)
 }
 replay(phrase,{interrupt:true})
 replay(phrase,{status:'cancelled'})
 assert.equal(count(),1)
 emit('input_audio_buffer.speech_started')
 replay(phrase,{note:false})
 assert.equal(count(),2)
 emit('session.created')
 assert.match(provider.sent.at(-1).session.instructions,/An unclear reply to a choice never means yes/)
 function boardTurn(text,question,interrupt=false){
  emit('input_audio_buffer.speech_started')
  emit('response.created')
  if(text){
   emit('response.output_audio.delta',{item_id:'intro',delta:'AA=='})
   emit('response.output_audio_transcript.delta',{item_id:'intro',delta:text})
  }
  emit('response.function_call_arguments.done',{name:'teach_topic',call_id:'test',arguments:JSON.stringify({topic:'Practice',visual:'working',data:[],steps:[],question})})
  if(interrupt)emit('input_audio_buffer.speech_started')
  emit('response.done',{response:{status:interrupt?'cancelled':'completed'}})
 }
 for(const [intro,q] of [
  ['Alright, we’ll jump straight in with a quick percentage question.','What is 10% of £30?'],
  ['Sure, switching to a quick geometry question now.','What is the area of a 5 cm by 3 cm rectangle?'],
  ['Okay, switching to ratio with a quick one.','Simplify 6 to 9.'],
  ['','Find 15% of £40.']
 ]){
  const before=count()
  boardTurn(intro,q)
  assert.equal(count(),before+1)
  const read=provider.sent.at(-1).response
  assert.equal(read.tool_choice,'none')
  assert(read.instructions.includes(q))
  replay(q,{note:false})
  assert.equal(count(),before+1)
  boardTurn(q,q)
  boardTurn(intro,q,true)
  assert.equal(count(),before+1)
 }
 console.log('Offline opening, question read-out, interruption and clarification instruction checks passed')
}finally{client.emit('close',1000)}
