const maths=require('./maths.cjs')
const object=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
const shapes=['triangle','rectangle','square','circle','straight line','right triangle']
const writingTools=[maths.tool,
 {type:'function',name:'draw_geometry',description:'Draw a labelled shape immediately. Provide the full question with givens. For rectangles use base, height labels. For triangles use base, perpendicular height or three interior angles in left, right, top order. Circle uses radius. Straight line uses two adjacent angles. Use ? for the unknown and include units. Diagram is schematic.',
  parameters:object({shape:{type:'string',enum:shapes},question:{type:'string'},labels:{type:'array',items:{type:'string'}}})},
 {type:'function',name:'ask_math',description:'Display a new maths question for Alex to attempt, including all given numbers, without the answer. Use draw_geometry instead for shapes.',
  parameters:object({question:{type:'string'}})},
 {type:'function',name:'teach_percentage',description:'Change teaching approach when Alex is unsure, makes an error or asks for a different explanation. Show one interactive step. Use halves for 25%, money for saving vs paying, tens for multiples of 5%. Start at step 1. Use next step only after a correct answer. Prices must be multiples of £0.20.',
  parameters:object({price:{type:'number'},percent:{type:'integer'},method:{type:'string',enum:['halves','money','tens']},step:{type:'integer'}})},
 {type:'function',name:'write_discount',description:'Write a jacket discount on the live board. Use saving to leave the final subtraction for Alex. Use full for a worked solution. Use fraction for 25%, 50% or 10% and percent for a different method.',
  parameters:object({price:{type:'number',description:'Original price in pounds'},percent:{type:'number',description:'Discount in percent, e.g. 25'},method:{type:'string',enum:['fraction','percent']},stage:{type:'string',enum:['saving','full']}})},
 {type:'function',name:'write_math',description:'Write other maths or a different method. Supply one to four short lines. Each cue is a distinctive word you will say at the start of that line. Use plain maths symbols, no LaTeX.',
  parameters:object({title:{type:'string'},lines:{type:'array',items:object({cue:{type:'string'},text:{type:'string'}})}})}
]
function numeric(value){
 if(typeof value!=='string')return value
 const clean=value.trim().replace(/^£\s*/,'').replace(/\s*%$/,'')
 return /^\d+(?:\.\d+)?$/.test(clean)?Number(clean):NaN
}
function short(v,n){return typeof v==='string'&&v.trim()&&v.length<=n}
function write(name,args,picture){
 if(!args||typeof args!=='object')return
 if(name==='teach_topic')return maths.topic(args)
 if(name==='draw_geometry'||name==='ask_math'){
  if(!short(args.question,380))return
  const work={title:name==='draw_geometry'?'Geometry':'Your turn',question:args.question.trim(),lines:[]}
  if(name==='ask_math')return work
  const shape=String(args.shape).toLowerCase().replace(/-/g,' ')
  const labels=args.labels??[]
  if(!shapes.includes(shape)||!Array.isArray(labels)||labels.length>3||!labels.every(v=>short(String(v),20)))return
  return {...work,shape,labels:labels.map(String)}
 }
 if(name==='write_math'){
  const raw=Array.isArray(args.lines)?args.lines:[args.lines]
  const lines=raw.map(l=>typeof l==='string'?{text:l}:l)
  if(!lines.length||lines.length>6||!lines.every(l=>short(l?.text,150)))return
  return {title:short(args.title,100)?args.title:'Maths',lines:lines.map(({text,cue})=>({text,cue:short(cue,40)?cue:text.trim().split(/\s+/)[0]}))}
 }
 const price=numeric(args.price),percent=numeric(args.percent)
 if(name==='teach_percentage'){
  const method=args.method??(percent===25?'halves':'tens')
  const step=numeric(args.step??1)
  return (picture??require('../../frontend/learn-preview/maya/percentage.mjs').picture)({price,percent,method,step})
 }
 const method=args.method||'percent',stage=args.stage||'saving'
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
