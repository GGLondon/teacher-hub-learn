const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const css=`*{box-sizing:border-box}body{margin:0;background:#0b111d;color:#f7faff;font:16px/1.55 "Segoe UI",Arial,sans-serif}
header,section{background:#151f30;border:1px solid #2b3c53}header{display:flex;align-items:center;gap:9px;padding:12px 5%;font-weight:700;background:#101928}
header form{margin-left:auto}header i{font:800 19px/33px Arial;text-align:center;background:linear-gradient(145deg,#5bbcff,#1657e8);width:33px;border-radius:10px}
main{width:min(92%,470px);margin:clamp(28px,10vh,110px) auto}main.wide{width:min(92%,710px);margin:35px auto}
section,article{padding:clamp(18px,4vw,32px);border-radius:20px;margin-bottom:14px}
article{background:linear-gradient(120deg,#163562,#20567c);border:1px solid #326897}
h1,h2,p{margin:0 0 14px}h1{font-size:clamp(25px,5vw,32px);line-height:1.2;letter-spacing:-.7px}h2{font-size:20px}
p{color:#d3e1f2}small,a,summary{color:#98d5ff}small{display:block;font-weight:700;margin-bottom:9px}label{font-weight:600;font-size:15px}
input,button{display:block;font:inherit;width:100%;min-height:46px;padding:11px 14px;color:white;border-radius:11px}
.password{position:relative;display:block}.password input{padding-right:82px}.password button{position:absolute;right:3px;top:3px;bottom:3px;width:73px;min-height:40px;padding:0;background:#192e4a;color:#a9dbff;font-size:14px}.password button[hidden]{display:none}
input{background:#0b1526;border:1px solid #526781;margin:6px 0 17px}
button{background:#235edc;border:none;font-weight:650;cursor:pointer}button:hover{filter:brightness(1.15)}
.secondary,header button{width:auto;font-size:14px;background:#192e4a;border:1px solid #476482;padding:8px 14px}
details{margin-top:16px}details p{font-size:15px;margin:10px 0 0}summary{cursor:pointer}b,em{color:#79efd2;font-style:normal}
aside{color:#ffce88;margin-bottom:12px}code{font-size:clamp(16px,4vw,22px);letter-spacing:.5px}hr{border:0;border-top:1px solid #30435b;margin:17px 0}
.row{display:flex;flex-wrap:wrap;gap:6px 12px;justify-content:space-between;align-items:center}
.row h2{margin:0}.row small{margin:0}strong{color:#fff}details form{margin:12px 0}p.current{background:#21416a;border-radius:6px;outline:5px solid #21416a;color:white}
@media(max-width:430px){header{font-size:14px}header button{padding:6px 9px}}`
const page=(title,body,logged=true,wide=false)=>`<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Teacher Hub Learn</title><style>${css}</style></head><body>
<header><i>T</i> Teacher Hub Learn ${logged?'<form method="post" action="/class/logout"><button name="submit" value="1">Sign out</button></form>':''}</header><main class="${wide?'wide':''}">${body}</main><script src="/class/password.js"></script></body></html>`
const password=(label,name='password',minimum=0)=>`<label for="pw-${name}">${label}</label><div class="password"><input id="pw-${name}" type="password" name="${name}" autocomplete="${minimum?'new':'current'}-password" ${minimum?'minlength="'+minimum+'"':''} maxlength="128" required><button type="button" hidden aria-controls="pw-${name}">Show</button></div>`
const warning=msg=>msg?`<aside role="alert">${msg}</aside>`:''
exports.login=msg=>page('Sign in',`<section><small>GCSE English Language</small><h1>Sign in to Learn</h1>
<form method="post" action="/class/login">${warning(msg)}<label>Student ID or teacher email<input name="login" autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="128"></label>
${password('Learn password')}<button>Sign in →</button></form>
<details><summary>Forgotten your password?</summary><p>Ask Mr Twist for a new temporary password. Teachers can ask Geoff to reset their account. Your college password won’t work here.</p></details></section>`,false)
exports.change=(minimum,msg)=>page('Choose a password',`<section><small>First sign-in</small><h1>Choose your password</h1><p>Use at least ${minimum} characters. Try three unrelated words. Keep this separate from your college password.</p>
${warning(msg)}<form action="/class/change" method="post">${password('New Learn password','password',minimum)}${password('Repeat password','confirm',minimum)}<button>Save and continue →</button></form></section>`)
const badge=u=>`<small>${esc(u.display_name.split(' ')[0])} – <em>Founder Member</em></small>`
exports.welcome=u=>page('Welcome',`<article>${badge(u)}<h1>Welcome to Learn</h1><div class="row"><strong>Laura · Your AI English tutor</strong><button class="secondary" id="listen" hidden>▶ Listen to Laura</button><span role="status" id="audio-status"></span></div></article>
<section><div id="words"><p>Hi! I’m Laura, your personal AI English tutor. Your principal, Mr Twist, chose your class to be among the first to try Teacher Hub Learn.</p>
<p>You’re one of 18 students helping shape how this works for others. I’ll help you practise for your English GCSE at your own pace. If something doesn’t make sense, we can try another way.</p>
<p><b>Be honest.</b> Try answering in your own words, even if you’re unsure. Mistakes help us work out what to practise.</p>
<p><b>Make an effort.</b> Give each question a go. If you get stuck, ask for help.</p>
<p><b>Give us feedback.</b> Tell Mr Twist what helped and what you’d change. Your ideas matter.</p>
<p>Mr Twist can see when you finish this welcome. When lessons start, he’ll be able to review your work and see where you need support.</p>
<p>Ready to get started?</p></div><form method="post" action="/class/welcome"><button name="submit" value="1">${u.welcomed_at?'Back to my class':'Let’s get started'} →</button></form></section><script src="/class/voice.js"></script>`,true,true)
exports.voice=`
const btn=document.querySelector('#listen'),statusLine=document.querySelector('#audio-status')
const lines=[...document.querySelectorAll('#words p')]
const starts=[0,10.2,21.95,29.65,35.06,41.33,49.18]
const audio=new Audio()
audio.preload='none'
audio.src='/class/lorena-welcome.mp3'
btn.hidden=false
function highlight(){
 const active=audio.paused?-1:starts.findLastIndex(t=>t<=audio.currentTime)
 lines.forEach((line,i)=>line.classList.toggle('current',i===active))
}
function stop(){
 audio.pause()
 if(audio.readyState)audio.currentTime=0
 btn.textContent='▶ Listen to Laura'
 statusLine.textContent=''
 highlight()
}
function failed(){
 stop()
 statusLine.textContent='Couldn’t play the recording. Refresh the page and try again.'
}
audio.ontimeupdate=highlight
audio.onplaying=()=>{statusLine.textContent='';highlight()}
audio.onended=stop
audio.onerror=failed
btn.onclick=async()=>{
 if(!audio.paused)return stop()
 btn.textContent='■ Stop'
 statusLine.textContent='Loading…'
 try{await audio.play()}catch(e){if(e.name!=='AbortError')failed()}
}
addEventListener('pagehide',stop)
`
exports.home=u=>page('My class',`<article>${badge(u)}<h1>GCSE English Language</h1>${esc(u.class_code)}</article><section><h2>You’re all set</h2><p>There’s no work assigned yet. Mr Twist will let you know when your first reading lesson is ready.</p><a href="/class/welcome">Read or listen to Laura’s welcome again</a></section>`)
exports.teacher=(u,students)=>page('My class',`<article><small>${esc(u.display_name)} · Teacher</small><h1>GCSE English Language</h1>${esc(u.class_code)} · ${students.length} students</article>
<section><h2>${students.filter(s=>s.welcomed_at).length} of ${students.length} completed the welcome</h2><p>Check the student’s identity before resetting a password. Give the new password to them privately.</p>${students.map(s=>`<hr><div class="row"><strong>${esc(s.display_name)}</strong><small>${s.temporary_until?'Temporary password':s.welcomed_at?'<em>Welcome complete</em>':'Welcome pending'}</small></div>
<details><summary>Reset password</summary><form method="post" action="/class/reset"><input type="hidden" name="student" value="${s.id}">${password('Confirm your teacher password')}<button>Replace password and sign student out</button></form></details>`).join('')}</section>`,true,true)
exports.reset=(s,code)=>page('New password',`<section><h1>${esc(s.display_name)}</h1><p>Temporary password · valid for 7 days</p><p><code>${code}</code></p><p>Give this to the student privately now. You won’t be able to view it again.</p><a href="/class">Return to class</a></section>`)
exports.error=msg=>page('Try again',`<section><p>${msg}</p><a href="/class">Return to Learn</a></section>`,false)


exports.visibility=`for(const button of document.querySelectorAll('.password button')){
 const input=document.getElementById(button.getAttribute('aria-controls'))
 function toggle(show){
  input.type=show?'text':'password'
  button.textContent=show?'Hide':'Show'
  button.setAttribute('aria-label',button.textContent+' '+input.labels[0].textContent.toLowerCase())
 }
 button.hidden=false
 toggle(false)
 button.addEventListener('click',()=>toggle(input.type==='password'))
 input.form.addEventListener('submit',()=>toggle(false))
 window.addEventListener('pagehide',()=>toggle(false))
}`
