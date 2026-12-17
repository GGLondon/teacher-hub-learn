const palette=['#3978de','#169d87','#cd7b29','#9863d6','#ce5476','#488fbe','#988431','#9a6262','#679d48','#6964ba']
const element=(tag,parent,text)=>{
 const el=document.createElement(tag)
 if(text!=null)el.textContent=text
 parent.append(el)
 return el
}
export function renderMaths(parent,w){
 const box=element('section',parent)
 box.className='maths-card'
 const rows=w.rows
 if(w.visual==='table'){
  const scroll=element('div',box)
  scroll.className='data-scroll'
  const table=element('table',scroll)
  rows.forEach((cells,i)=>{
   const tr=element('tr',table)
   for(const v of cells)element(i?'td':'th',tr,v)
  })
 }else if(w.visual!=='working')plot(box,w)
 for(const line of w.steps)element('p',box,line).className='maths-step'
 if(w.question)element('p',box,w.question).className='math-prompt'
 if(w.needsRepair)element('small',box,'Diagram unavailable · Ask Laura to redraw it')
}
function plot(box,{visual,rows,curves}){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 480 248')
 svg.setAttribute('role','img')
 svg.setAttribute('aria-label',visual+' · '+rows.map(r=>r.join(' ')).join(', '))
 box.append(svg)
 const sky='var(--sky)',fg='var(--text)',grid='var(--edge)',accent='var(--mint)'
 function draw(tag,attrs){
  const el=document.createElementNS(svg.namespaceURI,tag)
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)
  svg.append(el)
  return el
 }
 function label(x,y,s,fill=fg,size=15){
  const value=String(s)
  const el=draw('text',{x,y,fill,'font-size':size,'text-anchor':'middle'})
  el.textContent=value
  return el
 }
 const line=(x1,y1,x2,y2,stroke=sky,width=2)=>draw('line',{x1,y1,x2,y2,stroke,'stroke-width':width})
 const dot=(cx,cy,r=4,fill=accent)=>draw('circle',{cx,cy,r,fill})
 const rect=(x,y,width,height,fill)=>draw('rect',{x,y,width,height,rx:3,fill})
 const fmt=n=>String(+n.toPrecision(5))
 const sum=rows.reduce((s,r)=>s+Number(r[1]),0)
 if(['graph','coordinates','scatter'].includes(visual)){
  const [a,b,c,d]=rows[0].map(Number)
  const X=n=>49+405*(n-a)/(b-a),Y=n=>207-185*(n-c)/(d-c)
  const ticks=(lo,hi)=>{
   const raw=(hi-lo)/6, base=10**Math.floor(Math.log10(raw))
   const step=base*[1,2,2.5,5,10].find(v=>v*base>=raw)
   return Array.from({length:10},(_,i)=>(Math.ceil(lo/step)+i)*step).filter(n=>n<=hi)
  }
  for(const n of ticks(a,b)){line(X(n),22,X(n),207,grid,1);label(X(n),227,fmt(n),fg,13)}
  for(const n of ticks(c,d)){line(49,Y(n),454,Y(n),grid,1);label(24,Y(n)+4,fmt(n),fg,13)}
  const x=X(Math.min(b,Math.max(a,0))),y=Y(Math.min(d,Math.max(c,0)))
  line(49,y,454,y,fg,1.4);line(x,22,x,207,fg,1.4)
  label(467,y+4,'x');label(x,14,'y')
  if(curves){
   curves.forEach((curve,j)=>{
    let path='',prev=null
    curve.forEach((v,i)=>{
     if(v!==null)path+=(prev===null||Math.abs(prev-v)>45?'M':'L')+(49+i*405/480)+' '+(22+v*1.85)
     prev=v
    })
    draw('path',{d:path,fill:'none',stroke:j?accent:sky,'stroke-width':3})
    element('span',box,'y = '+rows[j+1][0].replace(/^y\s*=/i,'')).style.color=j?accent:sky
   })
  }else{
   rows.slice(1).forEach(([px,py,name],i)=>{
    if(i&&visual==='coordinates')line(X(rows[i][0]),Y(rows[i][1]),X(px),Y(py),sky,3)
    dot(X(px),Y(py))
    if(name)label(X(px)+9,Y(py)-8,name)
   })
  }
 }else if(visual==='fraction'){
  svg.setAttribute('viewBox','0 0 480 '+(rows.length*66+8))
  rows.forEach(([n,d],i)=>{
   label(36,43+i*66,n+' / '+d)
   for(let j=0;j<d;j++)rect(75+j*390/d,13+i*66,390/d-3,47,j<n?palette[0]:grid)
  })
 }else if(visual==='number_line'){
  svg.setAttribute('viewBox','0 0 480 118')
  const [a,b]=rows[0].map(Number)
  const X=v=>36+408*(v-a)/(b-a)
  line(36,60,444,60)
  const steps=Number.isInteger(b-a)&&b-a<=12?b-a:4
  for(let i=0;i<=steps;i++){
   const n=a+i*(b-a)/steps
   line(X(n),52,X(n),68);label(X(n),89,fmt(n))
  }
  rows.slice(1).forEach(([n,v])=>{dot(X(n),60,6);label(X(n),35,v||n,accent)})
 }else if(visual==='bars'){
  const max=Math.max(...rows.map(r=>+r[1])),step=440/rows.length
  line(20,205,460,205,fg)
  rows.forEach(([name,n],i)=>{
   const x=20+step*(i+.5),height=159*n/max
   rect(x-step*.32,205-height,step*.64,height,palette[i])
   label(x,195-height,n);label(x,228,name,fg,Math.min(15,step*1.5/name.length))
  })
 }else if(visual==='pie'||visual==='strip'){
  let at=0
  if(visual==='strip')svg.setAttribute('viewBox','0 0 480 98')
  rows.forEach(([name,n],i)=>{
   const t=n/sum
   if(visual==='strip')rect(8+464*at,16,Math.max(0,464*t-2),66,palette[i])
   else if(t===1)dot(240,124,112,palette[i])
   else if(t){
    const pos=v=>[240+112*Math.sin(v*2*Math.PI),124-112*Math.cos(v*2*Math.PI)].join(' ')
    draw('path',{d:'M240 124L'+pos(at)+'A112 112 0 '+(t>.5?1:0)+' 1 '+pos(at+t)+'Z',fill:palette[i],stroke:'var(--surface)'})
   }
   const tag=element('span',box,name+' · '+n)
   tag.style.borderLeft='10px solid '+palette[i]
   at+=t
  })
 }else if(visual==='venn'){
  rect(8,4,464,238,'var(--surface)').setAttribute('stroke',grid)
  ;[181,299].forEach((cx,i)=>{
   draw('circle',{cx,cy:119,r:95,fill:i?accent:sky,'fill-opacity':.1,stroke:i?accent:sky})
   label(cx+(i?55:-55),24,rows[i].join(', '))
  })
  ;[[133,127],[240,127],[347,127],[422,227]].forEach(([x,y],i)=>label(x,y,rows[i+2].join(', ')))
 }else if(visual==='tree'){
  const branches=[[22,124,182,63],[22,124,182,185],[194,63,364,26],[194,63,364,94],[194,185,364,155],[194,185,364,222]]
  branches.forEach(([x,y,u,v],i)=>{
   line(x,y,u,v,i<2?sky:accent);dot(u,v)
   label((x+u)/2,(y+v)/2-9,rows[i][1])
   label(i<2?u:u+54,i<2?v-14:v+4,rows[i][0])
  })
 }else if(visual==='sketch'){
  for(const [action,...args] of rows){
   const [x,y,u,v]=args.map(Number)
   if(action==='text')label(x,y,args.slice(2).join(','))
   else if(action==='circle')draw('circle',{cx:x,cy:y,r:u,fill:'none',stroke:sky,'stroke-width':2})
   else{
    line(x,y,u,v)
    const angle=Math.atan2(v-y,u-x)
    if(action==='arrow')for(const d of [-.45,.45])line(u,v,u-12*Math.cos(angle+d),v-12*Math.sin(angle+d))
   }
  }
 }
}
