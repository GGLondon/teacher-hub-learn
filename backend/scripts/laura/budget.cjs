// Five rehearsal starts and two desktop presentation starts (two are on Learn online). One start reserves
// a full three-minute provider slot, even across restarts and early hangups.
const fs=require('node:fs')
const path=require('node:path')
function budget(directory,now=Date.now()){
 const presentation=now>=Date.parse('2026-12-17T11:30:00Z')
 const period=presentation?'presentation':'rehearsal'
 const limit=presentation?2:5
 const slot=i=>path.join(directory,'2026-12-17-'+period+'-'+i)
 function info(){
  let left=0
  for(let i=1;i<=limit;i++)if(!fs.existsSync(slot(i)))left++
  return {period,left,limit,seconds:165}
 }
 function take(){
  fs.mkdirSync(directory,{recursive:true})
  for(let i=1;i<=limit;i++){
   try{fs.writeFileSync(slot(i),new Date(now).toISOString(),{flag:'wx'});return info()}
   catch(e){if(e.code!=='EEXIST')throw e}
  }
  throw Error('All '+period+' starts used. The other slots are protected.')
 }
 return {info,take}
}
module.exports=budget
