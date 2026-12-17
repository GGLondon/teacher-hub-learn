const {contextBridge,ipcRenderer}=require('electron')
const invoke=(name)=>ipcRenderer.invoke('beyond:'+name)
async function verify(){
 const s=await invoke('status')
 if(!s.ready)throw Error('Complete the saved avatar settings in Molly first.')
 const list=await invoke('avatars')
 const avatar=list.find(a=>a.id===s.avatarId)
 if(!avatar||!/\blaura\b/i.test(avatar.name)||avatar.status!=='available')throw Error('Check that Laura is selected and available in Molly.')
 return avatar.name
}
if(location.origin==='http://127.0.0.1:5316'){
 contextBridge.exposeInMainWorld('learnLaura',{
  trace:(label,code)=>ipcRenderer.send('learn:trace',label,code),
  verify,info:()=>ipcRenderer.invoke('learn:budget'),
  prepare:async()=>{
   if(!(await ipcRenderer.invoke('learn:budget')).left)throw Error('No starts left for this period.')
   await verify()
   return invoke('prepare')
  },
  start:async()=>{
   await ipcRenderer.invoke('learn:reserve')
   try{return await invoke('start')}catch(err){await ipcRenderer.invoke('learn:close');throw err}
  },
  stop:()=>ipcRenderer.invoke('learn:close'),
  onLimit:fn=>{ipcRenderer.on('learn:expired',()=>fn())}
 })
}
