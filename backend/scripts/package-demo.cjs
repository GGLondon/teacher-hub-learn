// Isolate public files and server dependencies from local demo data and credentials.
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'../..')
process.chdir(root)
const out='tmp/learn-release'
const api=out+'/api'
const web=out+'/web'
const save=(file,content)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,content)}
const copy=(src,dest)=>save(dest,fs.readFileSync(src))
for(const file of ['maya-live.cjs','private-demo.cjs','class.cjs','class-ui.cjs','welcome-audio.cjs','lorena-welcome.mp3','meet.cjs','writing.cjs','maths.cjs','laura/diagnostics.cjs']){
 copy('backend/scripts/'+file,api+'/backend/scripts/'+file)
}
const base='frontend/learn-preview/'
copy('backend/scripts/laura/online.cjs',api+'/backend/scripts/laura/online.cjs')
for(const name of ['laura.js','online-video.js'])copy(base+'maya/'+name,api+'/'+base+'maya/'+name)
copy('tmp/learn-laura/bridge.js',api+'/'+base+'maya/laura-bridge.js')
for(const file of ['board.css','lesson.css','shell.css','index.html','board.js','face.js','live.js','maths.js','meet.js','mic.js','shell.js','writing.js','percentage.mjs','laura.jpg','a.png','b.png']){
 copy(base+'maya/'+file,api+'/'+base+'maya/'+file)
}
for(const file of ['pilot.css','index.html'])copy(base+'pilot/'+file,api+'/'+base+'pilot/'+file)
require('esbuild').buildSync({entryPoints:[base+'pilot/pilot.jsx'],outfile:api+'/'+base+'pilot/pilot.js',bundle:true,minify:true,define:{'process.env.NODE_ENV':'"production"'}})
save(api+'/backend/scripts/pilot.cjs',`
module.exports=(url,res,folder)=>{
 const name=url==='/pilot'?'index.html':url.slice(1)
 const type={'index.html':'text/html','pilot.js':'text/javascript','pilot.css':'text/css'}[name]
 res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'"})
 res.end(require('fs').readFileSync(require('path').join(folder,'../pilot',name)))
}`)
save(api+'/package.json',JSON.stringify({name:'learn-api',private:true,engines:{node:'22.x'},scripts:{start:'node backend/scripts/maya-live.cjs'},dependencies:{ws:require('../../package.json').dependencies.ws,'livekit-server-sdk':'2.20.1',pg:'8.16.3'}}))
save(api+'/railway.json',JSON.stringify({deploy:{healthcheckPath:'/healthz',healthcheckTimeout:90}}))
for(const name of ['index.html','vercel.json','favicon.svg'])copy('frontend/private-demo/'+name,web+'/'+name)
copy(base+'maya/laura.jpg',web+'/laura.jpg')
const link=require('../../.vercel/project.json')
if(link.projectId!=='prj_sH8BLWI9ZeJoepgt0Dpc7JQacyL2')throw Error('Unexpected project')
copy('.vercel/project.json',web+'/.vercel/project.json')
