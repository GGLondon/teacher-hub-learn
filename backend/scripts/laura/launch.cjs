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
 esbuild.buildSync({entryPoints:[path.join(molly,'src',file)],bundle:true,platform,format,
  external:platform==='node'?['electron']:[],outfile:path.join(out,name),target:'es2022'})
}
if(process.argv.includes('--build-only'))process.exit(0)
const exe=path.join(molly,'node_modules/electron/dist/electron.exe')
const child=spawn(exe,[path.join(__dirname,'desktop.cjs')],{cwd:root,stdio:'inherit',windowsHide:false})
child.on('error',()=>{console.error('Could not start the Wingsy Electron runtime.');process.exitCode=1})
child.on('exit',code=>{process.exitCode=code??1})
