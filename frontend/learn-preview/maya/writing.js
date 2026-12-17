import {renderMaths} from './maths.js'
// Single-line pen strokes for the most common GCSE calculation symbols.
const glyph={
 '0':'M9 2 C2 -1 -2 17 5 18 C12 20 15 0 8 2',
 '1':'M2 6 L8 2 L7 18 M3 18 L11 18',
 '2':'M1 6 C4 -2 15 2 10 8 Q8 12 1 18 L12 18',
 '3':'M2 3 Q15 -1 6 9 C17 8 11 22 1 17',
 '4':'M8 1 L1 12 L13 12 M10 6 L9 18',
 '5':'M12 2 L4 2 L2 10 C14 4 14 22 1 17',
 '6':'M11 2 C3 1 -3 18 6 18 C14 18 13 5 2 11',
 '7':'M1 2 L12 2 Q6 11 4 18 M3 9 L10 9',
 '8':'M6 9 C-5 4 13 -3 11 5 C10 10 1 10 1 15 C1 21 15 18 10 12 L6 9',
 '9':'M11 6 C11 -2 1 2 2 8 Q3 14 11 7 Q10 16 3 19',
 '£':'M12 5 C9 -1 3 1 5 9 Q7 14 1 18 Q6 16 13 18 M1 10 L9 10',
 '%':'M5 4 C5 0 0 2 1 5 C2 8 5 6 5 4 M12 2 L1 18 M12 15 C12 11 7 13 8 16 C9 19 12 18 12 15',
 '=':'M1 8 L12 8 M1 13 L12 13','+':'M1 10 L12 10 M7 4 L7 16',
 '≈':'M1 8 Q4 5 7 8 Q10 10 12 7 M1 13 Q4 10 7 13 Q10 15 12 12',
 '−':'M1 10 L12 10','×':'M2 5 L11 15 M11 5 L2 15',
 '÷':'M1 10 L12 10 M7 4 v.6 M7 16 v.6','/':'M12 0 L1 20',
 '.':'M3 17 v.7','?':'M1 5 C3 -2 16 1 10 8 Q6 10 6 13 M6 17 v.8'
}
glyph['-']=glyph['−']
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
function ink(row,text){
 const ns='http://www.w3.org/2000/svg'
 if([...text].some(c=>c!==' '&&!Object.hasOwn(glyph,c))){
  row.textContent=text
  if(!reduced())row.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{duration:850})
  return
 }
 const svg=document.createElementNS(ns,'svg')
 svg.setAttribute('aria-hidden','true')
 row.setAttribute('aria-label',text)
 let x=3,index=0
 const speed=Math.min(95,1250/text.length)
 for(const c of text){
  if(c===' '){x+=6;continue}
  const path=document.createElementNS(ns,'path')
  path.setAttribute('d',glyph[c])
  path.setAttribute('transform','translate('+x+' '+(2+Math.sin(x)*.36)+') skewX(-5)')
  path.setAttribute('pathLength','1')
  svg.append(path)
  if(!reduced())path.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{delay:index*speed,duration:speed*1.35,fill:'backwards'})
  x+=c==='.'?7:16
  index++
 }
 svg.setAttribute('viewBox','0 0 '+x+' 24')
 svg.style.width=x/24*1.35+'em'
 row.append(svg)
}
import {picture,money} from './percentage.mjs'
// Only fixed SVG geometry. All tutor-provided labels use textContent.
function diagram(work){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 480 220')
 svg.setAttribute('class','shape')
 svg.setAttribute('role','img')
 svg.setAttribute('aria-label',[work.shape,...work.labels].join(', '))
 const angles=work.labels.some(v=>/°|degree/i.test(v))
 const right=work.shape==='right triangle'
 const [drawing,positions]=({
  rectangle:['<rect x="106" y="27" width="268" height="145" rx="3"/>',[[240,203],[433,107]]],
  square:['<rect x="165" y="22" width="150" height="150"/>',[[240,203],[375,105]]],
  circle:['<circle cx="240" cy="108" r="94"/><path d="M240 108h94"/><circle cx="240" cy="108" r="3"/>',[[286,95]]],
  'straight line':['<path d="M30 172H450M240 172L330 15"/><path d="M174 172a66 66 0 0 1 132 0"/>',[[143,124],[346,135]]]
 })[work.shape]||[
  right?'<path d="M114 172V26L376 172Z M114 150h22v22"/>':
   '<path d="M95 172L224 25L390 172Z"/>'+(angles?'':'<path stroke-dasharray="5 5" d="M224 25V172m0-18h18v18"/>'),
  angles?(right?[[69,178],[410,178],[73,35]]:[[62,178],[425,178],[225,18]]):[[240,203],right?[58,100]:[262,124]]
 ]
 svg.innerHTML=drawing
 positions.forEach(([x,y],i)=>{
  if(!work.labels[i])return
  const text=document.createElementNS(svg.namespaceURI,'text')
  text.setAttribute('x',x);text.setAttribute('y',y)
  text.textContent=work.labels[i]
  if(text.textContent.length>8){text.setAttribute('textLength','85');text.setAttribute('lengthAdjust','spacingAndGlyphs')}
  svg.append(text)
 })
 return svg
}
export function makeWriting(host,back,report=()=>{}){
 const page=host.querySelector('.page'),nav=host.querySelector('nav')||host.querySelector('.tools')
 const panel=document.createElement('section')
 panel.className='page live-work'
 panel.hidden=true
 panel.innerHTML='<div class="ink-label">Laura’s working</div><h2></h2><div class="ink-lines" aria-live="polite"></div><div class="ink-actions"><button id="resumeTask">← Back to exercise</button><button id="moreInk">Next line →</button></div>'
 host.append(panel)
 const lines=panel.querySelector('.ink-lines'),more=panel.querySelector('#moreInk')
 panel.querySelector('#resumeTask').onclick=back
 let work,count=0,timer,paused=false
 let attempts=0,solved=false
 const methods={halves:'Halve it twice',money:'Keep or pay?',tens:'Build it from 10%'}
 const describe=()=>work.method+' · '+work.title+' · step '+work.step+' of '+work.total+'. '+(solved?'Completed correctly.':work.question)
 function alternative(){
  const method=work.method==='tens'?(work.percent===25?'halves':'money'):'tens'
  open(picture({...work,method,step:1}))
 }
 function drawPicture(){
  const w=work
  lines.innerHTML='<div class="visual"><div class="method"></div><div class="strip"></div><div class="key"></div><form class="try-sum"><label for="tryPrice"></label><div><input id="tryPrice" inputmode="decimal" maxlength="10" placeholder="£"><button class="primary">Check</button></div></form><p role="status"></p></div>'
  const find=s=>lines.querySelector(s)
  find('.method').textContent=methods[w.method]+'  ·  '+w.step+' of '+w.total
  const strip=find('.strip')
  const cells=w.parts===4?4:2
  const ratio=w.highlight/w.parts
  const paired=cells===4&&w.labels.length===2
  find('.key').classList.toggle('paired',paired)
  const widths=cells===2?[ratio,1-ratio]:Array(cells).fill(1/cells)
  strip.setAttribute('aria-hidden','true')
  widths.forEach((width,i)=>{
   const piece=document.createElement('span')
   piece.style.flex=String(width)
   if(i===0)piece.className='kept'
   if(width>=.2)piece.textContent=Math.round(100*width)+'%'
   strip.append(piece)
  })
  w.labels.forEach(label=>{
   const tag=document.createElement('span')
   tag.textContent=label
   find('.key').append(tag)
  })
  find('label').textContent=w.question
  const result=find('p'),input=find('input')
  more.textContent='Try another way'
  more.disabled=false
  find('form').onsubmit=e=>{
   e.preventDefault()
   const value=input.value.trim().replace(/^£\s*/,'')
   if(!/^\d+(?:\.\d{1,2})?$/.test(value)){result.textContent='Enter an amount in pounds.';return}
   const amount=Math.round(Number(value)*100)
   if(amount!==w.answer){
    if(++attempts>=2&&w.step!==w.total){
     alternative()
     report('[Practice] Two unsuccessful attempts. Already switched to '+describe())
    }else{
     result.textContent=w.tip
     input.select()
     report('[Practice] '+describe()+' I tried '+money(amount)+'. Give one clue. Keep this diagram.')
    }
    return
   }
   if(w.step===w.total){
    solved=true
    find('form').hidden=true
    find('.key').lastElementChild.textContent=money(amount)+' to pay'
    result.textContent='Correct. You save '+money(Math.round(w.price*100)-amount)+' and pay '+money(amount)+'.'
    more.hidden=true
   }else{
    open(picture({...w,step:w.step+1}))
    find('p').textContent='Yes, '+money(amount)+' is right.'
   }
   report('[Practice] Correct answer '+money(amount)+'. Already advanced. '+describe())
  }
 }
 function show(){
  if(!work||count>=work.lines.length)return
  const row=document.createElement('div')
  lines.append(row)
  if(work.lines[count].text.length>36)row.className='long-line'
  ink(row,work.lines[count++].text)
  more.disabled=count===work.lines.length
  more.textContent=more.disabled?'All lines shown':'Next line →'
 }
 function finish(){
  if(!work||paused||timer||count===work.lines.length)return
  timer=setTimeout(()=>{timer=null;show();finish()},1150)
 }
 function pause(){clearTimeout(timer);timer=null;paused=true}
 function open(next){
  pause()
  page.hidden=nav.hidden=true
  panel.hidden=false
  panel.querySelector('h2').textContent=next.title
  work=next;count=0;paused=false;attempts=0;solved=false;more.hidden=false
  lines.replaceChildren()
  host.querySelector('.spoken-question')?.remove()
  panel.querySelector('#resumeTask').textContent=work.topicBoard?'← Jacket exercise':'← Back to exercise'
  const geometry=work.title==='Geometry'&&!work.topicBoard
  document.body.classList.toggle('open-maths',!!work.topicBoard)
  const topic=document.querySelector('.classroom-topic')
  if(topic)topic.textContent=' / '+(work.topicBoard?work.title:'Percentages')
  const crumb=document.querySelector('.crumb')
  if(crumb)crumb.textContent='GCSE Maths › '+(work.topicBoard?work.title:'Percentages')
  host.classList.toggle('geometry',geometry)
  document.body.classList.toggle('geometry-mode',geometry)
  panel.querySelector('.ink-label').textContent=work.method||work.question?'Your turn':'Laura’s working'
  if(work.topicBoard){
   more.hidden=true
   panel.querySelector('.ink-label').textContent='GCSE Maths'
   renderMaths(lines,work)
   return
  }
  if(work.method){drawPicture();return}
  if(work.question){
   more.hidden=true
   if(work.shape)lines.append(diagram(work))
   const question=document.createElement('p')
   question.className='math-prompt'
   question.textContent=work.question
   lines.append(question)
   return
  }
  show()
 }
 more.onclick=()=>{
  if(!work.method){show();return}
  alternative()
  report('[Practice] I asked for a different approach. Already switched to '+describe())
 }
 return {open,pause,finish,
  close(){pause();work=null;host.classList.remove('geometry');document.body.classList.remove('geometry-mode','open-maths');const topic=document.querySelector('.classroom-topic'),crumb=document.querySelector('.crumb');if(topic)topic.textContent=' / Percentages';if(crumb)crumb.textContent='GCSE Maths › Percentages';host.querySelector('.spoken-question')?.remove();page.hidden=nav.hidden=false;panel.hidden=true},
  current:()=>work?.topicBoard?work.title+' '+work.question:work?.method?describe():work?.question?work.title+' '+work.question:work?'Live example: '+work.title+'. Visible working: '+work.lines.slice(0,count).map(l=>l.text).join('; '):'',
  replay(){open(work);finish()},
  hint(){if(work.topicBoard)return;if(work.question&&!work.method)return;if(work.method){if(!solved)lines.querySelector('p').textContent=work.tip;return}
   if(count<work.lines.length)show();else panel.querySelector('h2').textContent=work.title+' · Check each step'},
  cue(line){
   if(paused||!work||count>=work.lines.length)return
   const spoken=line.toLowerCase()
   const token=work.lines[count].cue.toLowerCase()
   const cues={divide:/divid|split|four equal|quarter of|÷/,multiply:/multipl|times|×/,subtract:/subtract|take away|minus|left to pay|take off|−/}
   if(Object.hasOwn(cues,token)?cues[token].test(spoken):spoken.includes(token))show()
  }
 }
}
