import {makeWriting} from './writing.js'
import {picture} from './percentage.mjs'
const $=id=>document.getElementById(id)
const views=['jacket','quarters','sale','shops','comparison']
const titles=['What’s the sale price?','How much is one quarter?','What do you pay?','Which shop is cheaper?','Explain your choice']
const labels=['The offer','The discount','Sale price','Two offers','Your reasoning']
const hints=[
 '25% means 25 out of 100. How many groups of 25 make 100?',
 'Divide £80 into four equal parts, then tap one part to take it away.',
 'The discount is what you save. Subtract it from the original price.',
 '10% of £80 is £8. Double that for Shop A. Compare the saving with £18.',
 'Tell Jaz what each discount was worth and how you compared the two prices.'
]
const prompts=[
 'A jacket costs £80 with 25% off. Ask what fraction that is.',
 'Four £20 blocks represent the £80 jacket. Ask me to select one quarter.',
 'Ask what remains after taking £20 off £80.',
 'Compare Shop A (20% off £80) with Shop B (£18 off £80). Ask for the difference.',
 'I am explaining the £64 versus £62 choice. Check my reasoning.'
]
const cash=s=>/^£?\s*\d+(?:\.\d{1,2})?$/.test(s.trim())?Number(s.trim().replace('£','')):NaN
export function makeBoard({ask,notify}){
 let step=0,online=false,selected=-1,amount='',shop='',diff='',explanation='',timer,previousCue='',completed=false
 const notes=views.map(()=>[])
 const host=document.querySelector('.board')
 // An explicit demo link keeps the standalone board independent. Store only
 // aggregate practice signals for the current fictional assignment.
 const demo=location.hash==='#alex'
 function record(key){
  if(!demo)return
  try{
   const signals=JSON.parse(localStorage.getItem('learn.alex.practice')||'{}')
   signals[key]=(signals[key]||0)+1
   localStorage.setItem('learn.alex.practice',JSON.stringify(signals))
  }catch{}
 }
 if(demo){
  record('opened')
  const leave=document.createElement('button')
  leave.textContent='Independent check →'
  leave.className='primary'
  leave.onclick=()=>{
   location.href='/pilot#check'
  }
  document.querySelector('.user').replaceWith(leave)
 }
 const side=document.querySelector('aside')
 document.querySelector('.switch').outerHTML='<div class="mode"><i></i> Voice only</div>'
 $('face').remove()
 document.querySelector('.foot span').textContent='Voice calls send audio and lesson activity to OpenAI and use voice credit. No Laura minutes. Use fictional details.'
 $('line').textContent='Try the board on your own, or start a voice lesson with Laura.'
 $('status').textContent='Mic off'
 const tools=document.querySelector('.tools')
 side.insertAdjacentHTML('beforeend',`<section class="pad">
  <div class="flex"><strong>My working</strong></div>
  <div class="paper"><canvas id="paper" aria-label="Write your calculations here with a mouse, finger or stylus"></canvas><span id="water">Write or draw here</span></div>
  <button id="share" disabled>Show Laura my working</button>
  <small id="privacy">Your notes stay here until you share them.</small>
 </section>`)
 document.querySelector('.pad .flex').append(tools)
 $('pen').remove()
 host.innerHTML=`<div class="bar flex"><strong><svg viewBox="0 0 24 24"><path d="M2 4h20M4 4v13h16V4M12 17v4m-4 1 4-5 4 5"/></svg>Whiteboard</strong>
 <button id="again">↻ Replay steps</button></div>
 <div class="page"><div id="phase"></div><h2 id="question"></h2><div id="scene"></div>
 <div id="feedback" role="status"></div></div>
 <nav class="flex"><button id="prev">← Back</button><button class="primary" id="next"></button></nav>`
 $('restart').hidden=false
 const writing=makeWriting(host,()=>go(step),ask)
 let hintCount=0,wrongPrices=0
 function help(method,reason){
  record(method)
  cancel()
  writing.open(picture({price:80,percent:25,method}))
  if(online)ask('[Practice] '+reason+' Already switched to '+writing.current())
 }
 $('restart').textContent='Reset board'
 const form=$('answer')
 $('status').insertAdjacentHTML('afterend','<div id="latency"></div>')
 side.querySelector('.captions').append(document.querySelector('.controls'))
 const canvas=$('paper'),ctx=canvas.getContext('2d')
 let pointer=null
 function paint(){
  const w=canvas.width,h=canvas.height
  ctx.fillStyle='#101b2c';ctx.fillRect(0,0,w,h)
  ctx.strokeStyle='#c7ebff';ctx.lineWidth=5;ctx.lineCap=ctx.lineJoin='round'
  for(const stroke of notes[step]){
   ctx.beginPath()
   for(const [x,y] of stroke)ctx.lineTo(x*w,y*h)
   ctx.stroke()
  }
  const empty=!notes[step].length
  $('water').hidden=!empty
  $('share').disabled=empty||!online
  $('undo').disabled=$('clear').disabled=empty
 }
 // Fixed pixel dimensions preserve the drawing through resize and tab changes.
 canvas.width=1000;canvas.height=550
 function point(e){
  if(pointer!==e.pointerId||!notes[step].length)return
  const r=canvas.getBoundingClientRect()
  notes[step].at(-1).push([(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height])
  paint()
 }
 canvas.onpointerdown=e=>{
  if(pointer!==null)return
  pointer=e.pointerId;canvas.setPointerCapture(pointer);notes[step].push([]);point(e)
 }
 canvas.onpointermove=point
 canvas.onlostpointercapture=()=>pointer=null
 $('undo').onclick=()=>{notes[step].pop();paint()}
 $('clear').onclick=()=>{notes[step]=[];paint()}
 $('share').onclick=()=>{
  const image=canvas.toDataURL('image/png')
  if(image.length>=550000){feedback('Please simplify your drawing before sharing.');return}
  ask(context()+' Here is my handwriting. Read it back, then give me one useful prompt about my method.',image)
  $('privacy').textContent='This snapshot was sent for feedback. Later edits stay here.'
 }
 function context(){
  if(writing.current())return writing.current()
  return prompts[step]+(step===1&&selected>=0?' I selected one £20 block.':'')+
   (step===2&&amount?' My entry is '+amount:'')+(step===3&&shop?' My choice is '+shop+' and difference '+diff:'')
 }
 function feedback(text,ok=false){
  $('feedback').textContent=text
  $('feedback').classList.toggle('correct',ok)
 }
 function cancel(){clearTimeout(timer);writing.pause()}
 function go(n,manual=true){
  if(n<0||n>=views.length)return
  cancel();writing.close();pointer=null;step=n;previousCue=''
  hintCount=wrongPrices=0
  $('privacy').textContent='Your notes stay here until you share them.'
  render()
  if(manual)notify(context())
 }
 function reveal(){
  const stage=$('scene')
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   stage.animate([{opacity:.15},{opacity:1}],{duration:400})
  stage.getAnimations({subtree:true}).forEach(a=>{a.cancel();a.play()})
 }
 $('again').onclick=()=>writing.current()?writing.replay():reveal()
 $('prev').onclick=()=>go(step-1)
 $('next').onclick=()=>go(step+1)
 $('restart').onclick=()=>{
  selected=-1;amount=diff=shop=explanation='';completed=false
  notes.forEach(s=>s.length=0)
  go(0)
 }
 $('hint').onclick=()=>{
  record('hint')
  if(writing.current()){writing.hint();if(online)ask(context()+' Give me one hint about this example.');return}
  if(step<=2&&++hintCount>=2){help(step===2?'money':'halves','I need a different hint.');return}
  feedback(hints[step])
  if(online)ask(context()+' Give me one hint, without the answer.')
 }
 function chunk(i){
  const active=i===selected
  return `<button type="button" aria-label="Quarter ${i+1}, £20" aria-pressed="${active}" style="--i:${i}" class="part ${active?'taken':''}" data-index="${i}">£20</button>`
 }
 function render(){
  host.querySelector('.spoken-question')?.remove()
  $('step').textContent='Step '+(step+1)+' of 5'
  $('track').innerHTML=views.map((_,i)=>'<i class="'+(i<step||completed&&step===4?'done':i===step?'on':'')+'"></i>').join('')
  $('phase').textContent=labels[step]
  $('question').textContent=titles[step]
  $('prev').disabled=!step
  const next=$('next')
  next.disabled=false;next.hidden=false
  next.textContent=['Split into quarters →','Find the price →','Compare offers →','Explain why →',''][step]
  const scene=$('scene')
  feedback('')
  if(step===0){
   scene.innerHTML=`<div id="example"><div class="jacket" role="img" aria-label="Blue jacket with a sale tag"></div>
    <div class="calc"><div class="price" data-mark="price">£80 <span data-mark="percent">25% off</span></div>
    <div class="workline" data-mark="quarter"><span>25%</span><span>=</span><span>25 / 100</span><span>=</span><em>¼</em></div>
    <p>One quarter of the price comes off.</p></div></div>`
   feedback('How would you split £80 into four equal parts?')
  }
  if(step===1){
   scene.innerHTML=`<div class="workline" data-mark="quarter"><span>£80</span><span>÷ 4</span><span>=</span><em>£20</em></div>
   <div class="parts">${[0,1,2,3].map(chunk).join('')}</div>
   <p id="selection"></p>`
   function select(i){
    selected=i
    scene.querySelectorAll('.part').forEach((b,j)=>{
     b.classList.toggle('taken',j===i);b.setAttribute('aria-pressed',j===i)
    })
    $('selection').textContent=i<0?'Tap one block to take off 25%.':'£20 off · Three quarters left to pay'
    next.disabled=i<0
    feedback(i<0?'Each blue block is worth the same amount.':'That’s the discount. What are the three blue blocks worth together?',i>=0)
   }
   for(const b of scene.querySelectorAll('.part'))b.onclick=()=>{select(+b.dataset.index);notify(context())}
   select(selected)
  }
  if(step===2){
   scene.innerHTML=`<div class="parts static">${[0,1,2,3].map(i=>'<span class="part '+(i===(selected<0?3:selected)?'taken':'')+'">£20</span>').join('')}</div>
    <form id="priceForm"><label for="cost" class="workline" data-mark="subtract"><span>£80</span><span>− £20</span><span>=</span><span>£<input id="cost" inputmode="decimal" maxlength="8" aria-label="Sale price in pounds" placeholder="?"></span></label><button>Check price</button></form>`
   $('cost').value=amount
   next.disabled=cash(amount)!==60
   $('cost').oninput=e=>{amount=e.target.value;next.disabled=true;feedback('')}
   $('priceForm').onsubmit=e=>{
    e.preventDefault()
    const price=cash(amount),ok=price===60
    if(Number.isFinite(price))record(ok?'correct':price===20?'saving':'retry')
    if(ok)wrongPrices=0
    else if(Number.isFinite(price)&&(price===20||++wrongPrices>=2)){
     next.disabled=true
     help('money',price===20?'I confused the £20 saving with the price.':'I tried twice to find the price.')
     return
    }
    next.disabled=!ok
    feedback(ok?'Correct. You save £20 and pay £60.':price===20?'£20 is the saving. What’s left to pay?':'Add the three blue blocks to find the sale price.',ok)
    if(online)ask(context()+' I checked my sale price. Respond briefly to my method.')
   }
   if(!next.disabled)feedback('£80 − £20 = £60. You pay for three quarters.',true)
  }
  if(step===3){
   scene.innerHTML=`<div class="shops">${['A','B'].map((v,i)=>`<button data-mark="shop${v}" aria-pressed="${shop===v}">Shop ${v}<b>${i?'£18':'20%'} off</b><span>£80 jacket</span></button>`).join('')}</div>
   <form id="shopForm"><label>Cheaper by £ <input id="gap" maxlength="8" inputmode="decimal" placeholder="?" aria-label="Price difference in pounds"></label><button>Check offer</button></form>`
   $('gap').value=diff
   next.disabled=!(shop==='B'&&cash(diff)===2)
   for(const b of scene.querySelectorAll('.shops button'))b.onclick=()=>{
    shop=b.dataset.mark.slice(-1)
    for(const el of scene.querySelectorAll('.shops button'))el.setAttribute('aria-pressed',el===b)
    next.disabled=true;feedback('How much less would you pay at Shop '+shop+'?')
   }
   $('gap').oninput=e=>{diff=e.target.value;next.disabled=true;feedback('')}
   $('shopForm').onsubmit=e=>{
    e.preventDefault()
    if(!shop){feedback('Select Shop A or Shop B first.');return}
    const ok=shop==='B'&&cash(diff)===2
    next.disabled=!ok
    feedback(ok?'Yes, Shop B is £2 cheaper. How do you know?':'Check both sale prices. Remember that 20% is not £20.',ok)
    if(online)ask(context()+' Please check my choice and ask about my reasoning.')
   }
  }
  if(step===4){
   scene.innerHTML=`<div class="totals"><p data-mark="shopA">Shop A <b>£80 − £16 = £64</b></p><p data-mark="shopB">Shop B <b>£80 − £18 = £62</b></p></div>
    <form id="reason"><label for="why">Why is Shop B better value?</label><textarea rows="2" id="why" maxlength="450" placeholder="I worked out 20% by…"></textarea><button class="primary">${online?'Discuss with Laura':'Finish practice'}</button></form>`
   next.hidden=true
   $('why').value=explanation
   $('why').oninput=e=>{explanation=e.target.value;completed=false;$('track').lastElementChild.className='on';feedback('')}
   $('reason').onsubmit=e=>{
    e.preventDefault()
    if(!explanation.trim()){feedback('Write a sentence about your method.');return}
    completed=true
    if(online)ask(context()+' My explanation is: '+explanation)
    feedback(online?'Sent to Laura for feedback.':'Practice complete. Your explanation is here until you reset or close the lesson.',true)
    $('track').lastElementChild.className='done'
   }
  }
  paint()
 }
 render()
 return {
  context,cancel,
  write(work){if(work.method&&work.step===1)record(work.method);cancel();writing.open(work)},
  finish:writing.finish,
  connection(active,busy){
   online=active;form.hidden=!active
   $('hint').disabled=busy&&!active
   $('share').disabled=!active||!notes[step].length
   if($('reason'))$('reason').querySelector('button').textContent=active?'Discuss with Laura':'Finish practice'
  },
  timing(label){$('status').title=label;$('latency').textContent=label},
  queue(view,delay){
   cancel()
   const n=views.indexOf(view)
   if(n<0||n===step&&!writing.current())return
   timer=setTimeout(()=>go(n,false),delay)
  },
  cue(line){
   if(writing.current()){writing.cue(line);return}
   const last=line.toLowerCase().slice(-55)
   const matches=[...last.matchAll(/shop (a|b)\b|quarter|four equal|25%|twenty.five per cent|eighty|£80|subtract|take away|minus/g)]
   const m=matches.at(-1)
   if(!m)return
   const mark=m[1]?'shop'+m[1].toUpperCase():/quarter|equal/.test(m[0])?'quarter':/80|eighty/.test(m[0])?'price':/25|twenty/.test(m[0])?'percent':'subtract'
   if(previousCue===mark)return
   const target=host.querySelector('[data-mark="'+mark+'"]')
   if(!target)return
   previousCue=mark
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)target.animate([{backgroundColor:'#468cef66',outline:'2px solid #83edc5'},{backgroundColor:'transparent',outline:'2px solid transparent'}],{duration:1250})
  },
  show(view){go(views.indexOf(view),false)}
 }
}
