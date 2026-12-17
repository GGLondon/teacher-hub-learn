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
  close(code,reason){this.emit('close',code,reason)}
 }
 Socket.WebSocketServer=class extends EventEmitter{constructor(){super();hub=this}}
 const fakeServer=Object.assign(new EventEmitter(),{listen(){throw Error('Unexpected listen')}})
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../maya-live.cjs'),'utf8'),{
  __dirname,Buffer,module:{},process:{env:{OPENAI_TEST_API_KEY:'fixture'},versions:{electron:'mock'}},
  setTimeout(fn,delay){timers.set(fn,delay);return fn},clearTimeout(fn){timers.delete(fn)},
  require(name){
   if(name==='./meet.cjs')return require('../meet.cjs')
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
 const calls=require('./diagnostics.cjs').callLog(dir)
 calls.report('start')
 calls.report('reserved')
 calls.report('video.ready')
 calls.report('voice.ready')
 calls.report('private')
 calls.report('avatar.clear.failed','private')
 const old=calls.bind()
 calls.report('start')
 old('local.closed',4000)
 calls.report('timer.avatar')
 calls.report('local.closed',1006)
 const history=fs.readFileSync(path.join(dir,'laura-calls.jsonl'),'utf8')
 assert(!history.includes('private'))
 const ends=history.trim().split('\n').map(JSON.parse).filter(e=>e.firstStop)
 assert.deepEqual(ends.map(e=>e.firstStop),['avatar.clear.failed','avatar.clear.failed','timer.avatar','timer.avatar'])
 assert(ends[0].conversationMs>=0&&ends[0].avatarMs>=0)
 for(const [kind,first] of [['close','voice.closed'],['error','voice.error']]){
  const lost=new Socket()
  hub.emit('connection',lost,false)
  upstream.emit(kind,kind==='close'?1011:new Error('private'),'private')
  await finished
  const records=fs.readFileSync(path.join(dir,'laura-diagnostics.jsonl'),'utf8')
  assert(!records.includes('private'))
  assert.equal(JSON.parse(records.trim().split('\n').at(-1)).firstStop,first)
 }
 const board=new Socket()
 hub.emit('connection',board,true)
 event('session.created')
 const vad=upstream.sent[0].session.audio.input.turn_detection
 assert.equal(vad.type,'server_vad')
 assert.equal(vad.silence_duration_ms,600)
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
 // A promise should continue once, a real question must leave thinking time.
 function speak(delta,id){
  event('response.created')
  event('response.output_audio.delta',{item_id:id,delta:'AA=='})
  event('response.output_audio_transcript.delta',{item_id:id,delta})
 }
 const before=requests()
 for(const question of [
  'Want to try 15% next, or a different percentage?',
  'Ready for another one, or shall we change topic?',
  'What would you like instead—algebra, fractions, ratio, shape, or something else?',
  'Want to try another?',
  'Do you want another ratio question, or would you like to switch topic?',
  'Want to say what each person gets?',
  'Let’s start with a choice. Would you like another example'
 ]){
  event('input_audio_buffer.speech_started')
  event('input_audio_buffer.speech_stopped')
  speak(question,'question-fixture')
  event('response.done')
  assert.equal(requests(),before,question)
 }
 event('input_audio_buffer.speech_started')
 event('input_audio_buffer.speech_stopped')
 speak('Let me show you a new example.','offer')
 event('response.done')
 assert.equal(requests(),before+1)
 speak('Let me show you another example.','offer2')
 event('response.done')
 assert.equal(requests(),before+1)
 event('input_audio_buffer.speech_started')
 event('input_audio_buffer.speech_stopped')
 speak('What is the area of this rectangle?','question')
 event('response.function_call_arguments.done',{name:'draw_geometry',arguments:JSON.stringify({shape:'rectangle',labels:['8 cm','5 cm'],question:'What is the area of this rectangle?'})})
 event('response.done')
 assert.equal(requests(),before+1)
 assert.equal(board.sent.find(m=>m.work?.shape==='rectangle').work.labels[0],'8 cm')
 speak('Let me show you the next step.','cutoff')
 event('input_audio_buffer.speech_started')
 event('response.done',{response:{status:'cancelled'}})
 assert.equal(requests(),before+1)
 board.emit('close')
 await finished
 const voice=fs.readFileSync(path.join(dir,'laura-voice.jsonl'),'utf8')
 assert(!voice.includes('eighty'))
 const events=voice.trim().split('\n').map(JSON.parse)
 assert(events.some(x=>x.possibleRephrase&&!x.overlapsPrevious))
 assert(events.some(x=>x.event==='audio.scheduled'&&x.playbackMs===10&&x.totalMs===1210))
 for(const isBrowser of [true,false]){
  const chosen=new Socket()
  hub.emit('connection',chosen,isBrowser,true)
  event('session.created')
  const config=upstream.sent[0].session
  assert(config.tools.some(t=>t.name==='teach_topic'))
  assert(!config.instructions.includes('default board is the jacket'))
  event('session.updated')
  if(isBrowser)chosen.emitMessage({type:'begin',text:'Open topic'})
  advanceOpening()
  assert(upstream.sent.some(m=>m.response?.instructions.includes('which GCSE maths topic')))
  event('response.created')
  event('response.function_call_arguments.done',{name:'teach_topic',arguments:JSON.stringify({topic:'Trigonometry',visual:'graph',data:['0,360,-1,1','sin(x)'],question:'Find the maximum.'})})
  event('response.done')
  const graph=chosen.sent.find(m=>m.work?.visual==='graph')
  assert.equal(graph.work.curves[0][120],0)
  assert.equal(graph.work.curves[0][360],100)
  chosen.emit('close')
  await finished
 }
 const visit=new Socket()
 hub.emit('connection',visit,true,true,true)
 event('session.created')
 assert.match(upstream.sent[0].session.instructions,/Never repeat a greeting/)
 assert(!upstream.sent[0].session.instructions.includes('briefly introduce yourself'))
 event('session.updated')
 visit.emitMessage({type:'begin',text:'Returning visit'})
 advanceOpening()
 assert.match(upstream.sent.at(-1).response.instructions,/returning visit, skip the introduction/)
 event('response.created')
 event('input_audio_buffer.speech_started')
 event('response.done',{response:{status:'cancelled'}})
 advanceOpening()
 assert.equal(requests(),1)
 visit.emit('close')
 await finished
 console.log('Passed synthetic timing, repetition, tool events, privacy and Laura greeting checks')
}
run().catch(e=>{console.error(e);process.exitCode=1})
