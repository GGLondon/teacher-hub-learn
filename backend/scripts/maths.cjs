// A compact, bounded board vocabulary. No markup or executable expressions.
const formats={
 working:'no data, use steps for algebra, number, proof or any other topic',
 graph:'first row xmin,xmax,ymin,ymax. Then one or two formulas in x using + - * / ^ ( ) sqrt abs sin cos tan pi. Trig uses degrees. Example ["-4,4,-5,12","x^2-4","2*x"]',
 coordinates:'first row xmin,xmax,ymin,ymax then x,y,label per point. Repeat the first point to close a polygon',
 scatter:'same as coordinates without joining points',
 bars:'category,value per row. Nonnegative values, equal width categories',
 pie:'category,value per row',
 strip:'label,value per row for proportional parts e.g. ["Red,2","Blue,3"]',
 fraction:'numerator,denominator per row for up to three proper fractions',
 number_line:'first row min,max then value,label per mark',
 table:'one comma separated row per line, headings first. Use for grouped data, sequences, ratios, sample spaces or simultaneous equations',
 tree:'two-stage binary probability tree. Six rows of outcome,probability in breadth-first order: first pair then each pair of children',
 venn:'six rows: left set name, right set name, left only, intersection, right only, outside. Use ? for unknowns',
 sketch:'custom schematic for any shape, vector, solid or diagram on a 480 by 240 canvas, y down. Rows: line,x1,y1,x2,y2 or arrow,x1,y1,x2,y2 or circle,cx,cy,r or text,x,y,label (centred). Keep labels inside canvas. Never send SVG'
}
const tool={type:'function',name:'teach_topic',description:'Show a complete GCSE board for ANY maths topic. Give one purpose, clear example, 0–4 short steps and ONE question. Include all givens. Never show the answer to the question. When changing examples supply the whole new board. Data is an array of strings. '+Object.entries(formats).map(([key,value])=>key+': '+value).join('. '),
 parameters:{type:'object',additionalProperties:false,required:['topic','visual','data','steps','question'],properties:{
 topic:{type:'string'},visual:{type:'string',enum:Object.keys(formats)},data:{type:'array',items:{type:'string'}},
 steps:{type:'array',items:{type:'string'}},question:{type:'string'}
 }}}

// Parse a small maths grammar, with conventional power and unary minus precedence.
function formula(input){
 const s=input.toLowerCase().replace(/^y\s*=/,'').replace(/\s/g,'').replaceAll('²','^2').replaceAll('³','^3').replaceAll('π','pi').replaceAll('−','-').replaceAll('×','*').replaceAll('÷','/')
 const tokens=s.match(/sqrt|sin|cos|tan|abs|pi|x|(?:\d+\.?\d*|\.\d+)|[-+/*^()]/g)||[]
 if(tokens.join('')!==s||tokens.length>64)throw Error('expression')
 let i=0
 const consume=t=>tokens[i]===t&&(i++,true)
 function atom(){
  if(consume('(')){const a=sum();if(!consume(')'))throw Error('parentheses');return a}
  const v=tokens[i++]
  if(v==='x')return x=>x
  if(v==='pi')return ()=>Math.PI
  if(Number.isFinite(Number(v)))return ()=>Number(v)
  if(['sqrt','abs','sin','cos','tan'].includes(v)&&tokens[i]==='('){
   const fn=atom(),k=['sqrt','abs'].includes(v)?1:Math.PI/180
   return x=>Math[v](fn(x)*k)
  }
  throw Error('operand')
 }
 function power(){
  if(consume('-')){const a=power();return x=>-a(x)}
  if(consume('+'))return power()
  const a=atom()
  if(!consume('^'))return a
  const b=power()
  return x=>a(x)**b(x)
 }
 function product(){
  let a=power()
  while(i<tokens.length&&!['+','-',')'].includes(tokens[i])){
   const divide=consume('/')
   if(!divide)consume('*')
   const l=a,r=power()
   a=divide?x=>l(x)/r(x):x=>l(x)*r(x)
  }
  return a
 }
 function sum(){
  let a=product()
  while(['+','-'].includes(tokens[i])){
   const minus=tokens[i++]==='-',l=a,r=product()
   a=minus?x=>l(x)-r(x):x=>l(x)+r(x)
  }
  return a
 }
 const result=sum()
 if(i!==tokens.length)throw Error('expression')
 return result
}
const num=v=>typeof v==='string'&&v!==''&&Number.isFinite(+v)&&Math.abs(+v)<=1e9
function compile(visual,data){
 if(visual==='working')return {visual,rows:[]}
 if(!Array.isArray(data)||!data.length||data.length>48||!data.every(v=>typeof v==='string'&&v.length<=160))return
 const rows=data.map(s=>s.split(',').map(v=>v.trim()))
 const [range,...rest]=rows
 const rangeOK=range.length===4&&range.every(num)&&+range[1]>+range[0]&&+range[3]>+range[2]
 switch(visual){
  case 'graph':{
   if(!rangeOK||!rest.length||rest.length>2)return
   const [a,b,c,d]=range.map(Number)
   const curves=data.slice(1).map(expr=>{
    const f=formula(expr.trim())
    const points=Array.from({length:481},(_,i)=>{
     const y=f(a+(b-a)*i/480)
     return Number.isFinite(y)&&y>=c&&y<=d?+(100*(d-y)/(d-c)).toFixed(4):null
    })
    if(!points.some(y=>y!==null))throw Error('outside')
    return points
   })
   return {visual,rows,curves}
  }
  case 'scatter':case 'coordinates':
   if(!rangeOK||!rest.length||!rest.every(([x,y])=>num(x)&&num(y)&&+x>=+range[0]&&+x<=+range[1]&&+y>=+range[2]&&+y<=+range[3]))return
   break
  case 'bars':case 'pie':case 'strip':
   if(rows.length>10||!rows.every(([l,n])=>l&&num(n)&&+n>=0)||!rows.some(r=>+r[1]>0))return
   break
  case 'fraction':
   if(rows.length>3||!rows.every(([n,d])=>num(n)&&num(d)&&Number.isInteger(+n)&&Number.isInteger(+d)&&+n>=0&&+n<=+d&&+d>=1&&+d<=24))return
   break
  case 'number_line':
   if(!range.every(num)||range.length!==2||+range[1]<=+range[0]||!rest.every(([v])=>num(v)&&+v>=+range[0]&&+v<=+range[1]))return
   break
  case 'tree':if(rows.length!==6||!rows.every(r=>r.length===2))return;break
  case 'venn':if(rows.length!==6)return;break
  case 'table':if(rows.length>10||range.length>9||!rows.every(r=>r.length===range.length))return;break
  case 'sketch':
   if(!rows.every(([op,...v])=>{
    if(op==='text')return v.length>=3&&num(v[0])&&num(v[1])
    return (op==='circle'?v.length===3&&+v[2]>0:['line','arrow'].includes(op)&&v.length===4)&&v.every(num)
   }))return
   break
  default:return
 }
 return {visual,rows}
}
function topic(args){
 const title=String(args.topic||'GCSE Maths').trim().slice(0,72)
 const steps=(Array.isArray(args.steps)?args.steps:[]).filter(v=>typeof v==='string'&&v.trim()).slice(0,4).map(v=>v.slice(0,180))
 const question=typeof args.question==='string'?args.question.trim().slice(0,400):''
 if(!question&&!steps.length)return
 const work={title,question,steps,lines:[],topicBoard:true}
 let chart
 try{chart=compile(args.visual||'working',args.data)}catch{}
 if(!chart&&args.visual!=='working')work.needsRepair=true
 return {...work,...(chart||{visual:'working',rows:[]})}
}
module.exports={tool,topic,formula}
