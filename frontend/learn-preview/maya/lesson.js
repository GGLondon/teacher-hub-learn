import {animate,timeline} from './face.js'
const $=id=>document.getElementById(id)
const audio=$('audio'), play=$('play'), entry=$('entry'), ink=$('ink')
let model='a', step=1, key='intro', ready=false, paused=false, playing=false
let script,events, hintUsed=false,strokes=[],drawing=false,clip=0
const transitions={intro:'show',good:'compare'}
const resting={intro:'Start lesson',show:'Replay question',good:'Compare offers',compare:'Replay question',final:'Replay prompt',end:'Review again'}
function portrait(k){
 model=k
 for(const id of ['a','b'])$(id).setAttribute('aria-pressed',String(id===model))
}
$('a').onclick=()=>portrait('a')
$('b').onclick=()=>portrait('b')
function playback(){
 play.textContent=playing?'Ⅱ  Pause':paused?'▶  Resume':key==='intro'?'▶  Start lesson':'▶  '+(resting[key]||'Hear again')
 $('wave').classList.toggle('live',playing)
 $('status').textContent=playing?'Live captions':paused?'Paused':step===5?'Lesson complete':step===1?'Ready to start':'Your turn'
}
function page(n){
 if(step!==n){strokes=[];draw()}
 step=n
 $('step').textContent='Step '+n+' of 5'
 $('track').innerHTML=Array.from({length:5},(_,i)=>'<i class="'+(i+1<n||n===5?'done':i+1===n?'on':'')+'"></i>').join('')
 $('example').hidden=n>2
 $('offers').hidden=n<3||n>4
 $('summary').hidden=n!==5
 $('question').textContent=['What’s the sale price?','What’s the sale price?','Which shop is cheaper, and by how much?','How did you work it out?','Nicely done, Alex'][n-1]
 $('comparison').textContent=n===4?'Shop A  £64     ·     Shop B  £62     ·     You save £2':''
 entry.placeholder=n===3?'Shop and difference, e.g. A £4':n===4?'Explain your choice to Jaz…':'Your answer in pounds'
 $('answer').hidden=n===5
 $('answer').querySelector('button').textContent=n===4?'Finish':'Check'
 $('hint').disabled=n>=4
 $('blocks').style.opacity=n===1?0:1
 $('sum').style.opacity=n===1?0:1
}
function stop(){
 clip++
 audio.pause()
 paused=playing=false
 playback()
}
function soundError(){
 stop()
 $('error').textContent='Audio could not start. Select Replay to try again.'
}
async function speak(k){
 if(!ready)return
 stop()
 const token=clip
 $('error').textContent=''
 key=k
 const part=script[k]
 const text=part.line.match(/[^.!?]+[.!?]+/g)||[part.line]
 const pauses=part.events.filter(v=>v.pose[0]===0&&v.end-v.start>420)
 events=part.events
 audio.src='./voice/'+k+'.wav'
 function update(){
   if(token!==clip)return
   const t=audio.currentTime*1000
   const index=Math.min(text.length-1,pauses.filter(v=>v.end<t+120).length)
   const line=text[index].trim()
   if($('line').textContent!==line)$('line').textContent=line
   if(k==='show'){
     $('blocks').style.opacity=t>2450?1:0
     $('blocks').classList.toggle('split',t<9330)
     $('sum').style.opacity=t>9750?1:0
   }
   if(playing)requestAnimationFrame(update)
 }
 audio.onplaying=()=>{if(token===clip){playing=true;paused=false;playback();update()}}
 audio.onended=()=>{
   if(token!==clip)return
   playing=paused=false
   if(transitions[k]){
     page(k==='intro'?2:3)
     $('answer').hidden=false
     $('hint').disabled=false
     speak(transitions[k])
   }else playback()
 }
 try{await audio.play()}catch(err){if(token===clip)soundError()}
}
play.onclick=()=>{
 if(playing){audio.pause();playing=false;paused=true;playback()}
 else if(paused)audio.play().catch(soundError)
 else speak(key)
}
$('repeat').onclick=()=>speak(key)
$('restart').onclick=()=>{
 stop();key='intro';entry.value='';hintUsed=false
 $('line').textContent='Hi Alex! Let’s work out what you’ll pay for this jacket.'
 $('sum').innerHTML='£80 − £20 = <em>?</em>'
 $('blocks').classList.remove('split')
 strokes=[];draw();page(1);playback()
}
$('hint').onclick=()=>{
 if(!ready)return
 hintUsed=true
 if(step<3){
  page(2);$('blocks').classList.remove('split')
  $('sum').innerHTML='£80 − £20 = <em>?</em>'
  speak('hint')
 }else speak('help')
}
entry.oninput=()=>{
 if(playing){audio.pause();paused=true;playing=false;playback()}
}
$('answer').onsubmit=e=>{
 e.preventDefault()
 const raw=entry.value.trim(),v=raw.toLowerCase()
 if(!ready||!v){entry.focus();return}
 $('error').textContent=''
 if(step<3){
  page(2);$('blocks').classList.remove('split')
  const amount=v.replace(/^(£|i pay |the answer is )/,'').replace(/ pounds?$/,'').trim()
  if(Number(amount)===60||amount==='sixty'){
   $('answer').hidden=true
   $('hint').disabled=true
   $('sum').innerHTML='£80 − £20 = <em>£60</em>'
   speak('good')
  }else speak(Number(amount)===20||amount==='twenty'?'saving':'retry')
 }else if(step===3){
  if(/^(shop\s*)?b\b/.test(v)&&/\b(2([.]00)?|two)\b/.test(v)){page(4);speak('final')}
  else {hintUsed=true;speak('check')}
 }else if(step===4){
  if(raw.length<12){$('error').textContent='Write a short sentence about how you compared the offers.';return}
  page(5)
  $('summary').querySelector('blockquote').textContent=raw
  $('support').textContent=(hintUsed?'Hint used · ':'')+'Ready for Jaz to review · Local preview only'
  speak('end')
 }
 entry.value=''
}
function draw(){
 const {width:w,height:h}=ink,c=ink.getContext('2d')
 c.clearRect(0,0,w,h);c.lineWidth=5;c.strokeStyle='#83edc5';c.lineCap=c.lineJoin='round'
 for(const stroke of strokes){
  c.beginPath()
  for(const [x,y] of stroke)c.lineTo(x*w,y*h)
  c.stroke()
 }
}
new ResizeObserver(()=>{
 ink.width=ink.clientWidth*2;ink.height=ink.clientHeight*2;draw()
}).observe(ink)
$('pen').onclick=()=>$('pen').setAttribute('aria-pressed',ink.classList.toggle('draw'))
$('clear').onclick=()=>{strokes=[];draw()}
$('undo').onclick=()=>{strokes.pop();draw()}
function point(e){
 if(!drawing||!strokes.length)return
 const rect=ink.getBoundingClientRect()
 strokes.at(-1).push([(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height])
 draw()
}
ink.onpointerdown=e=>{ink.setPointerCapture(e.pointerId);drawing=true;strokes.push([]);point(e)}
ink.onpointermove=point
ink.onlostpointercapture=()=>drawing=false
async function init(){
 page(1)
 const images={}
 await Promise.all(['a','b'].map(async k=>{
   const img=new Image();img.src='./'+k+'.png';await img.decode();images[k]=img
 }))
 script=await (await fetch('./voice/script.json')).json()
 for(const item of Object.values(script))item.events=timeline(item.visemes)
 animate($('face'),images,()=>({model,events,ms:audio.currentTime*1000,playing,paused}))
 ready=true;play.disabled=false;playback()
}
init().catch(err=>{$('error').textContent='Lesson could not load. Open the local preview server and refresh.';console.error(err)})
