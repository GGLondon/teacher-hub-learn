// User-supplied ElevenLabs Lorena recording, voice l006hw6wZaEYAv80cbzj.
const audio=require('node:fs').readFileSync(require('node:path').join(__dirname,'lorena-welcome.mp3'))
module.exports=function listen(req,res){
 const headers={'Content-Type':'audio/mpeg','Accept-Ranges':'bytes'}
 const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
 let start=0,end=audio.length-1
 if(range){
  start=Number(range[1])
  if(range[2])end=Math.min(end,Number(range[2]))
  if(start>end){
   res.writeHead(416,{'Content-Range':'bytes */'+audio.length})
   return res.end()
  }
  headers['Content-Range']='bytes '+start+'-'+end+'/'+audio.length
 }
 headers['Content-Length']=end-start+1
 res.writeHead(range?206:200,headers)
 res.end(audio.subarray(start,end+1))
}
