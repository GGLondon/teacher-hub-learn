// Build the original Wingsy adapters without changing Molly or copying secrets.
const path=require('node:path')
const fs=require('node:fs')
const {spawn}=require('node:child_process')
const root=path.resolve(__dirname,'../../..')
const molly=process.env.WINGSY_ROOT||path.join(require('node:os').homedir(),'Desktop','Wingsy','wingsy-electron')
const esbuild=require('esbuild')
const out=path.join(root,'tmp','learn-laura')
fs.mkdirSync(out,{recursive:true})
for(const [file,name,platform,format] of [
 ['main/beyond-ipc.ts','provider.cjs','node','cjs'],
 ['renderer/hooks/BeyondAvatarBridge.ts','bridge.js','browser','esm']
]){
 const entry=path.join(molly,'src',file)
 // Both transport participants are dependent agents. LiveKit's empty-room
 // countdown can keep running after they join. Keep it beyond the 180s
 // provider watchdog. Learn still closes video after 165s or on hang-up.
 let input={entryPoints:[entry]}
 if(file==='main/beyond-ipc.ts'){
  const source=fs.readFileSync(entry,'utf8')
  const timer=/(service\.createRoom\(\{[^}]*?emptyTimeout:\s*)30\b/g
  if(source.match(timer)?.length!==1)throw Error('Review Learn room timeout against the updated Wingsy adapter.')
  input={stdin:{contents:source.replace(timer,(_,prefix)=>prefix+'210'),
   sourcefile:path.basename(entry),resolveDir:path.dirname(entry),loader:'ts'}}
 }
 esbuild.buildSync({...input,bundle:true,platform,format,
  external:platform==='node'?['electron']:[],outfile:path.join(out,name),target:'es2022'})
}
if(process.argv.includes('--build-only'))process.exit(0)
const exe=path.join(molly,'node_modules/electron/dist/electron.exe')
const child=spawn(exe,[path.join(__dirname,'desktop.cjs')],{cwd:root,stdio:'inherit',windowsHide:false})
child.on('error',()=>{console.error('Could not start the Wingsy Electron runtime.');process.exitCode=1})
child.on('exit',code=>{process.exitCode=code??1})
