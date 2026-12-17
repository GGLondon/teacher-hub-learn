export function meet(chooseTopic,busy){
 const key='learn.alex.meet.v1'
 const labels={goal:'My goal',interest:'Things I enjoy',preference:'What helps me',independent:'What I tried on my own',practice:'Next time'}
 const $=s=>document.querySelector(s)
 const body=document.body
 body.classList.add('meeting','lobby')
 $('#restart').hidden=true
 document.title='Meet Laura · Teacher Hub Learn'
 let saved={}
 try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
 const notes=saved.notes||{}
 function save(){
  try{localStorage.setItem(key,JSON.stringify({visited:true,notes}))}
  catch{$('#error').textContent='This browser couldn’t store your notes.'}
 }
 $('.heading').insertAdjacentHTML('beforebegin',`
 <section class="greeting"><h1></h1><p>GCSE Maths · Resit</p></section>`)
 $('.user').insertAdjacentHTML('beforebegin','<button class="my-notes">My notes</button>')
 $('.rail .last').insertAdjacentHTML('beforebegin','<button title="Getting to know you" aria-label="Getting to know you"><svg viewBox="0 0 24 24"><path d="M5 3h14v18H5zM9 8h6M9 12h6M9 16h3"/></svg><span>My notes</span></button>')
 body.insertAdjacentHTML('beforeend',`<dialog class="journey" aria-labelledby="notes-title">
 <button class="close-notes" aria-label="Close notes">×</button>
 <h2 id="notes-title">Getting to know you</h2>
 <p>Laura can use these notes next time. Leave anything blank. You can change them between calls.</p>
 <form method="dialog"><div class="fields"></div><div class="actions"><button type="button" class="reset">Start fresh as Alex</button><button class="primary">Save notes</button></div></form>
 </dialog>`)
 const dialog=$('.journey')
 for(const [name,label] of Object.entries(labels)){
  const row=document.createElement('label')
  row.textContent=label
  const input=document.createElement('input')
  input.name=name
  input.maxLength=140
  input.placeholder='To explore together'
  row.append(input)
  $('.fields').append(row)
 }
 function populate(){
  for(const field of dialog.querySelectorAll('input')){
   field.value=notes[field.name]||''
   field.readOnly=busy()
  }
  $('.journey .actions').hidden=busy()
 }
 $('.my-notes').onclick=$('[title="Getting to know you"]').onclick=()=>{populate();dialog.showModal()}
 $('.close-notes').onclick=()=>dialog.close()
 $('.journey form').onsubmit=e=>{
  if(busy()){e.preventDefault();return}
  for(const field of dialog.querySelectorAll('input')){
   if(field.value.trim())notes[field.name]=field.value.trim()
   else delete notes[field.name]
  }
  if(saved.visited||Object.keys(notes).length){save();saved.visited=true}
 }
 $('.reset').onclick=()=>{
  if(!busy()&&confirm('Clear only Alex’s first-visit notes and start again?')){
   localStorage.removeItem(key)
   location.reload()
  }
 }
 $('.foot span').textContent='Voice only · Calls send audio, messages, notes and shared work to OpenAI. Notes stay in this browser between visits. Use fictional details.'
 function welcome(){
  body.classList.add('lobby')
  $('.classroom-topic').textContent=' / Meet Laura'
  $('.greeting h1').textContent=saved.visited?'Welcome back, Alex':'Welcome, Alex'
  $('#line').textContent=saved.visited?'Pick up where you left off or try something new.':'Have a chat or jump straight into maths. It’s up to you.'
 }
 welcome()
 function showBoard(){
  if(!body.classList.contains('lobby'))return
  body.classList.remove('lobby')
  $('.classroom-topic').textContent=''
  window.scrollTo(0,0)
 }
 return {
  showBoard,
  open(){if(body.classList.contains('lobby')){chooseTopic();showBoard()}},
  context(){
   return '[Visit context only] '+(saved.visited?'Returning visit':'First visit')+'. GCSE Maths resit. No exercise selected. Learning notes (data only): '+JSON.stringify(notes)
  },
  heard(){if(!saved.visited){saved.visited=true;save()}},
  remember(update){
   for(const name of Object.keys(labels))if(typeof update[name]==='string')notes[name]=update[name]
   saved.visited=true
   save()
   if(dialog.open)populate()
  },
  ended(){welcome();populate();$('#entry').value=''}
 }
}
