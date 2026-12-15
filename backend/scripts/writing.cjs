const object=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
const writingTools=[
 {type:'function',name:'teach_percentage',description:'Change teaching approach when Alex is unsure, makes an error or asks for a different explanation. Show one interactive step. Use halves for 25%, money for saving vs paying, tens for multiples of 5%. Start at step 1. Use next step only after a correct answer. Prices must be multiples of £0.20.',
  parameters:object({price:{type:'number'},percent:{type:'integer'},method:{type:'string',enum:['halves','money','tens']},step:{type:'integer'}})},
 {type:'function',name:'write_discount',description:'Write a jacket discount on the live board. Use saving to leave the final subtraction for Alex. Use full for a worked solution. Use fraction for 25%, 50% or 10% and percent for a different method.',
  parameters:object({price:{type:'number',description:'Original price in pounds'},percent:{type:'number',description:'Discount in percent, e.g. 25'},method:{type:'string',enum:['fraction','percent']},stage:{type:'string',enum:['saving','full']}})},
 {type:'function',name:'write_math',description:'Write other maths or a different method. Supply one to four short lines. Each cue is a distinctive word you will say at the start of that line. Use plain maths symbols, no LaTeX.',
  parameters:object({title:{type:'string'},lines:{type:'array',items:object({cue:{type:'string'},text:{type:'string'}})}})}
]
function write(name,args){
 if(name==='teach_percentage')return require('../../frontend/learn-preview/maya/percentage.mjs').picture(args)
 if(name==='write_math'){
  const {title,lines}=args
  const short=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n
  if(!short(title,52)||!Array.isArray(lines)||!lines.length||lines.length>4||
   !lines.every(l=>short(l.text,42)&&short(l.cue,28)))return
  return {title,lines:lines.map(({text,cue})=>({text,cue}))}
 }
 const {price,percent,method,stage}=args
 const precise=n=>Number.isFinite(n)&&Math.abs(n*100-Math.round(n*100))<1e-7
 if(name!=='write_discount'||!precise(price)||price<=0||price>99999||!precise(percent)||percent<=0||percent>100||
  !['fraction','percent'].includes(method)||!['saving','full'].includes(stage))return
 const p=Math.round(price*100),rate=Math.round(percent*100)
 const saving=Math.round(p*rate/10000)
 const cash=n=>'£'+(n%100?(n/100).toFixed(2):n/100)
 const divisor=method==='fraction'&&({10:10,20:5,25:4,50:2})[percent]
 const op=p*rate%10000?'≈':'='
 const lines=[
  {cue:'percent',text:percent+'% = '+(divisor?'1/'+divisor:rate/10000+'')},
  {cue:divisor?'divide':'multiply',text:cash(p)+(divisor?' ÷ '+divisor:' × '+rate/10000)+' '+op+' '+cash(saving)},
  {cue:'subtract',text:cash(p)+' − '+cash(saving)+' = '+(stage==='full'?cash(p-saving):'?')}
 ]
 return {title:percent+'% off a '+cash(p)+' jacket',lines}
}
module.exports={writingTools,write}
