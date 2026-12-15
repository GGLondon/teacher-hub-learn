// No sockets, credentials, microphone, or real usage ledger.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const {EventEmitter}=require('node:events')
const assert=require('node:assert/strict')
async function run(){
 const dir=fs.mkdtempSync(path.resolve('tmp/diagnostic-test-'))
 let hub,upstream,finished
 const timers=new Map()
 function advanceOpening(){
  for(const [fn,delay] of timers)if(delay===1000){timers.delete(fn);fn()}
 }
 class Socket extends EventEmitter {
  constructor(){super();this.readyState=1;this.sent=[];upstream=this}
  send(data){if(typeof data==='string')this.sent.push(JSON.parse(data))}
  emitMessage(m){this.emit('message',JSON.stringify(m),false)}
  terminate(){}
 }
 Socket.WebSocketServer=class extends EventEmitter{constructor(){super();hub=this}}
 const fakeServer=Object.assign(new EventEmitter(),{listen(){throw Error('Unexpected listen')}})
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../maya-live.cjs'),'utf8'),{
  __dirname,Buffer,module:{},process:{env:{OPENAI_TEST_API_KEY:'fixture'},versions:{electron:'mock'}},
  setTimeout(fn,delay){timers.set(fn,delay);return fn},clearTimeout(fn){timers.delete(fn)},
  require(name){
   if(name==='node:http')return {createServer:()=>fakeServer}
   if(name==='ws')return Socket
   if(name==='./writing.cjs')return require('../writing.cjs')
   if(name==='./laura/diagnostics.cjs')return {open(_,session,voiceOnly){
    const log=require('./diagnostics.cjs').open(dir,session,voiceOnly)
    return {...log,close(){finished=new Promise(resolve=>log.close(resolve))}}
   }}
   if(['node:fs','node:path'].includes(name))return require(name)
   throw Error('Unexpected import')
  }
 })
 const client=new Socket()
 hub.emit('connection',client,false)
 const event=(type,data={})=>upstream.emitMessage({type,...data})
 event('session.created');event('session.updated')
 assert.match(upstream.sent[0].session.instructions,/You are Laura/)
 assert.equal(upstream.sent.length,1)
 advanceOpening()
 assert.match(upstream.sent[1].response.instructions,/returning student/)
 assert.match(upstream.sent[1].response.instructions,/friendly check-in/)
 assert.doesNotMatch(upstream.sent[1].response.instructions,/I’m Laura/)
 event('input_audio_buffer.speech_started');event('input_audio_buffer.speech_stopped')
 for(let turn=1;turn<=2;turn++){
  event('response.created')
  event('response.output_audio.delta',{item_id:'x',delta:'AA=='})
  event('response.output_audio_transcript.delta',{item_id:'x',delta:'Hello private test one two. Hello private test one two.'})
  if(turn===1)event('response.function_call_arguments.done',{name:'show_board',arguments:'{"view":"sale"}'})
  event('response.done')
 }
 const heard={type:'heard',speech:1,turn:1,endpointMs:450,replyMs:750,avatarMs:600,text:'private'}
 client.emitMessage(heard);client.emitMessage(heard);client.emitMessage({...heard,turn:2,replyMs:-1})
 client.emit('close')
 await finished
 const raw=fs.readFileSync(path.join(dir,'laura-diagnostics.jsonl'),'utf8')
 assert(!raw.includes('private'))
 const rows=raw.trim().split('\n').map(JSON.parse)
 const timing=rows.filter(x=>x.event==='audio.heard')
 assert.equal(timing.length,1);assert.equal(timing[0].totalMs,1800)
 const last=rows.filter(x=>x.event==='reply.end').at(-1)
 assert(last.repeatedWithin&&last.sameAsPrevious&&last.overlapsPrevious&&last.greetings===2)
 assert(rows.some(x=>x.event==='board.tool'))
 assert(rows.some(x=>x.event==='followup.skipped'))
 const board=new Socket()
 hub.emit('connection',board,true)
 event('session.created')
 const vad=upstream.sent[0].session.audio.input.turn_detection
 assert.equal(vad.type,'server_vad')
 assert.equal(vad.silence_duration_ms,300)
 assert.equal(vad.interrupt_response,true)
 event('session.updated')
 board.emitMessage({type:'begin',text:'fixture'})
 const requests=()=>upstream.sent.filter(m=>m.type==='response.create').length
 event('input_audio_buffer.speech_started')
 advanceOpening()
 assert.equal(requests(),0)
 event('input_audio_buffer.speech_stopped')
 event('response.created')
 event('response.function_call_arguments.done',{name:'show_board',arguments:'{"view":"sale"}'})
 event('response.done')
 assert.equal(requests(),1)
 event('response.created')
 event('response.function_call_arguments.done',{name:'show_board',arguments:'{"view":"quarters"}'})
 event('input_audio_buffer.speech_started')
 event('response.done',{response:{status:'cancelled'}})
 assert.equal(requests(),1)
 event('input_audio_buffer.speech_stopped')
 for(const delta of ['Divide eighty by four for a quarter','Split £80 into equal fourths']){
  event('response.created')
  event('response.output_audio.delta',{item_id:'a',delta:'AA=='})
  event('response.output_audio_transcript.delta',{item_id:'a',delta})
  event('response.done')
 }
 board.emitMessage({...heard,turn:3,avatarMs:10})
 board.emit('close')
 await finished
 const voice=fs.readFileSync(path.join(dir,'laura-voice.jsonl'),'utf8')
 assert(!voice.includes('eighty'))
 const events=voice.trim().split('\n').map(JSON.parse)
 assert(events.some(x=>x.possibleRephrase&&!x.overlapsPrevious))
 assert(events.some(x=>x.event==='audio.scheduled'&&x.playbackMs===10&&x.totalMs===1210))
 console.log('Passed synthetic timing, repetition, tool events, privacy and Laura greeting checks')
}
run().catch(e=>{console.error(e);process.exitCode=1})
