const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const WS=require('ws')
const ui=require('./class-ui.cjs')
const lorena=require('./welcome-audio.cjs')
const port=Number(process.env.COMPARE_PORT||5388),host='127.0.0.1:'+port
const paragraphs=ui.welcome({display_name:''}).split('<div id="words">')[1].split('</div>')[0].trim()
const script=paragraphs.replaceAll('</p>','\n').replace(/<[^>]+>/g,'').trim()
const voices=['marin','coral','sage','shimmer']
const direction='You are Laura, an English tutor speaking to a college student in London. Read the entire supplied welcome verbatim, including the final question. No introduction, additions or answers. Use a natural contemporary southern English accent from England throughout. Non-rhotic pronunciation, long ah in class and ask. Say Mr Twist as Mister Twist, and GCSE as individual letters. Warm, calm, conversational, gently encouraging. Pause briefly at each paragraph.'
function wav(pcm){
 const h=Buffer.alloc(44)
 h.write('RIFF');h.writeUInt32LE(pcm.length+36,4);h.write('WAVEfmt ',8)
 h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22)
 h.writeUInt32LE(24000,24);h.writeUInt32LE(48000,28)
 h.writeUInt16LE(2,32);h.writeUInt16LE(16,34)
 h.write('data',36);h.writeUInt32LE(pcm.length,40)
 return Buffer.concat([h,pcm])
}
function render(voice,connect){
 return new Promise((resolve,reject)=>{
  const socket=connect()
  const parts=[]
  let size=0,started=false,done=false
  const timer=setTimeout(()=>finish('Timed out. Try again.'),120000)
  function finish(error){
   if(done)return
   done=true
   clearTimeout(timer)
   socket.close()
   if(error)reject(new Error(error))
   else resolve(wav(Buffer.concat(parts)))
  }
  const send=data=>socket.send(JSON.stringify(data))
  socket.on('close',()=>finish('Connection ended before the recording was ready.'))
  socket.on('error',()=>finish('Could not connect to OpenAI.'))
  socket.on('message',buf=>{
   try{
    const e=JSON.parse(buf)
    if(e.type==='session.created')send({type:'session.update',session:{
     type:'realtime',output_modalities:['audio'],instructions:direction,
     audio:{output:{voice,format:{type:'audio/pcm',rate:24000}}}
    }})
    if(e.type==='session.updated'&&!started){
     started=true
     send({type:'conversation.item.create',item:{type:'message',role:'user',content:[{type:'input_text',text:'Read this welcome exactly as written:\n\n'+script}]}})
     send({type:'response.create',response:{instructions:direction}})
    }
    if(e.type==='response.output_audio.delta'){
     const chunk=Buffer.from(e.delta,'base64')
     size+=chunk.length
     if(size>7200000)return finish('Recording too long.')
     parts.push(chunk)
    }
    if(e.type==='error')finish('OpenAI could not generate this sample. '+String(e.error?.code||'').slice(0,50))
    if(e.type==='response.done')finish(e.response.status==='completed'&&size?null:'The recording was incomplete. Please try again.')
   }catch{finish('Invalid audio response.')}
  })
 })
}
function server(connect){
 const cache=new Map()
 const html=fs.readFileSync(path.join(__dirname,'compare-voices.html'),'utf8').replace('<!--welcome-->',paragraphs)
 return http.createServer(async(req,res)=>{
  res.setHeader('Content-Security-Policy',"default-src 'none'; media-src 'self' blob:; connect-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
  res.setHeader('Cache-Control','no-store')
  const end=(status,type,body)=>{res.writeHead(status,{'Content-Type':type});res.end(body)}
  if(req.headers.host!==host)return end(403,'text/plain','Local only')
  if(req.method==='GET'&&req.url==='/')return end(200,'text/html; charset=utf-8',html)
  if(req.method==='GET'&&req.url==='/lorena.mp3')return lorena(req,res)
  const voice=req.url.slice(1)
  if(req.method!=='POST'||req.headers.origin!=='http://'+host||!voices.includes(voice)||req.headers['x-preview']!=='listen')return end(404,'text/plain','Unavailable')
  if(!cache.has(voice))cache.set(voice,render(voice,connect))
  try{end(200,'audio/wav',await cache.get(voice))}
  catch(e){cache.delete(voice);end(502,'text/plain',e.message)}
 })
}
if(require.main===module){
 const key=process.env.OPENAI_TEST_API_KEY||require('dotenv').parse(fs.readFileSync(path.join(__dirname,'../.env.ai-test'))).OPENAI_TEST_API_KEY
 if(!key)throw Error('Missing local Learn voice credential')
 server(()=>new WS('wss://api.openai.com/v1/realtime?model=gpt-realtime-2.1',{headers:{Authorization:'Bearer '+key},handshakeTimeout:12000}))
 .listen(port,'127.0.0.1',()=>console.log('Voice comparison ready at http://'+host))
}
module.exports={server,render,voices,script}

