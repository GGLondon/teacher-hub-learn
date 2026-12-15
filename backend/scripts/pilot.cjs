const path=require('node:path')
const fs=require('node:fs')
let bundle,modified
module.exports=function pilot(url,res,folder){
 const dir=path.join(folder,'../pilot')
 try{
  const js=url==='/pilot.js'
  const stamp=fs.statSync(path.join(dir,'pilot.jsx')).mtimeMs
  if(js&&(!bundle||stamp!==modified)){
   bundle=require('esbuild').buildSync({
   entryPoints:[path.join(dir,'pilot.jsx')],bundle:true,write:false,minify:true,
   define:{'process.env.NODE_ENV':'"production"'}
   }).outputFiles[0].contents
   modified=stamp
  }
  const html=url==='/pilot'
  const body=js?bundle:fs.readFileSync(path.join(dir,html?'index.html':'pilot.css'))
  res.writeHead(200,{'Content-Type':(js?'text/javascript':html?'text/html':'text/css')+'; charset=utf-8',
   'Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'"})
  res.end(body)
 }catch(e){console.error(e.message);res.writeHead(500);res.end('Unable to load pilot. Check local Learn dependencies.')}
}
