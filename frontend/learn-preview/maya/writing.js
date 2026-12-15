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
export function makeWriting(host,back){
 const page=host.querySelector('.page'),nav=host.querySelector('nav')||host.querySelector('.tools')
 const panel=document.createElement('section')
 panel.className='page live-work'
 panel.hidden=true
 panel.innerHTML='<div class="ink-label">Laura’s working</div><h2></h2><div class="ink-lines" aria-live="polite"></div><div class="ink-actions"><button id="resumeTask">← Back to exercise</button><button id="moreInk">Next line →</button></div>'
 host.append(panel)
 const lines=panel.querySelector('.ink-lines'),more=panel.querySelector('#moreInk')
 panel.querySelector('#resumeTask').onclick=back
 let work,count=0,timer,paused=false
 function show(){
  if(!work||count>=work.lines.length)return
  const row=document.createElement('div')
  lines.append(row)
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
  work=next;count=0;paused=false
  lines.replaceChildren()
  show()
 }
 more.onclick=show
 return {open,pause,finish,
  close(){pause();work=null;page.hidden=nav.hidden=false;panel.hidden=true},
  current:()=>work?'Live example: '+work.title+'. Visible working: '+work.lines.slice(0,count).map(l=>l.text).join('; '):'',
  replay(){open(work);finish()},
  hint(){if(count<work.lines.length)show();else panel.querySelector('h2').textContent=work.title+' · Check each step'},
  cue(line){
   if(paused||!work||count>=work.lines.length)return
   const spoken=line.toLowerCase()
   const token=work.lines[count].cue.toLowerCase()
   const cues={divide:/divid|split|four equal|quarter of|÷/,multiply:/multipl|times|×/,subtract:/subtract|take away|minus|left to pay|take off|−/}
   if(Object.hasOwn(cues,token)?cues[token].test(spoken):spoken.includes(token))show()
  }
 }
}
