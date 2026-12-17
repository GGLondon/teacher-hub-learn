const {app,BrowserWindow,ipcMain,session,dialog,screen}=require('electron')
const fs=require('node:fs'),path=require('node:path')
const budget=require('./budget.cjs')
const root=path.resolve(__dirname,'../../..')
const out=path.join(root,'tmp','learn-laura')
const ledger=path.join(app.getPath('appData'),'Teacher Hub Learn','avatar-usage')
// Electron safeStorage requires the original Windows profile. Use an
// in-memory partition for Learn's page, separate from Molly's browser data.
app.setPath('userData',path.join(app.getPath('appData'),'wingsy'))
const calls=require('./diagnostics.cjs').callLog(path.join(root,'tmp'))
let provider,win,watchdog,quitting=false,closing
async function stop(){
 clearTimeout(watchdog);watchdog=null
 if(!closing)closing=provider.closeBeyondSession().finally(()=>{closing=null})
 await closing
}
function quit(){
 if(quitting)return
 quitting=true
 setTimeout(()=>app.exit(0),4500)
 stop().finally(()=>app.exit(0))
}
app.on('window-all-closed',quit)
app.whenReady().then(async()=>{
 // Electron 28 uses Node 18, which cannot require an ES module.
 const {picture}=await import('../../../frontend/learn-preview/maya/percentage.mjs')
 if(!fs.existsSync(path.join(out,'bridge.js'))||!fs.existsSync(path.join(out,'provider.cjs'))){
  require('node:child_process').execFileSync(path.join(process.env.ProgramFiles,'nodejs','node.exe'),[path.join(__dirname,'launch.cjs'),'--build-only'],{cwd:root,windowsHide:true})
 }
 provider=require(path.join(out,'provider.cjs'))
 provider.setupBeyondIpc()
 ipcMain.on('learn:trace',(event,label,code)=>{
  if(win&&event.sender===win.webContents)calls.report(label,code)
 })
 ipcMain.removeHandler('beyond:save')
 ipcMain.handle('learn:budget',()=>budget(ledger).info())
 ipcMain.handle('learn:close',stop)
 ipcMain.handle('learn:reserve',()=>{
  if(watchdog||closing)throw Error('Wait for the previous session to finish.')
  const info=budget(ledger).take()
  calls.report('reserved')
  watchdog=setTimeout(()=>{
   calls.report('timer.avatar')
   if(win&&!win.isDestroyed())win.webContents.send('learn:expired')
   void stop()
  },info.seconds*1000)
 })
 const serve=require('../maya-live.cjs')
 const server=serve(fs.readFileSync(path.join(out,'bridge.js')),url=>{
  const isolated=session.fromPartition('learn-laura')
  isolated.setPermissionRequestHandler((contents,permission,answer,details)=>{
   answer(contents===win.webContents&&contents.getURL()===url&&permission==='media'&&details.mediaTypes?.every(t=>t==='audio'))
  })
  const {width,height}=screen.getPrimaryDisplay().workAreaSize
  win=new BrowserWindow({show:false,center:true,width:Math.min(1366,width),height:Math.min(870,height),minWidth:750,minHeight:640,backgroundColor:'#0b111d',autoHideMenuBar:true,
   webPreferences:{preload:path.join(__dirname,'preload.cjs'),session:isolated,contextIsolation:true,sandbox:true,nodeIntegration:false,backgroundThrottling:false}})
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  win.webContents.on('will-navigate',e=>e.preventDefault())
  win.on('close',()=>calls.report('window.close'))
  win.webContents.on('render-process-gone',()=>{calls.report('renderer.gone');quit()})
  win.webContents.on('did-start-navigation',()=>{if(watchdog)void stop()})
  win.webContents.on('console-message',(_e,_level,msg)=>{if(msg==='Laura available'||msg==='Laura unavailable')console.log(msg)})
  win.once('ready-to-show',()=>{
   if(win.isMinimized())win.restore()
   win.show()
   if(height<900)win.maximize()
   win.focus()
  })
  win.loadURL(url)
 },calls,picture)
 server.on('error',()=>{dialog.showErrorBox('Learn','Close the other Learn Laura window before reopening.');quit()})
}).catch(e=>{dialog.showErrorBox('Teacher Hub Learn','Could not launch Learn. Check the desktop shortcut and Wingsy project. ('+(e.code||e.name)+')');app.exit(1)})
