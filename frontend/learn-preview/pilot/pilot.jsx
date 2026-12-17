import {theme,menuDefault,toggleMenu} from '../maya/shell.js'
import {Sun,Moon,Menu,PanelLeft,ArrowLeftRight} from 'lucide-react'
import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import {GraduationCap,CalendarDays,Library,ClipboardList,Home,ArrowRight,ChevronRight,Clock,Check,Printer,Search,RotateCcw,AlertCircle,Calculator,BookOpen,FlaskConical,Leaf,Monitor,Briefcase,Play,Pencil,User,MessageCircle,CheckCircle2} from 'lucide-react'
import {courses} from '../lessons'

const subjects=[
 {name:'Maths',icon:Calculator,colour:'blue',topic:'Percentage discounts',level:'GCSE resit',goal:'Find a sale price and explain the difference between saving and paying.',topics:['Percentage discounts','Percentage increases','Comparing offers'],question:'A £68 pair of trainers has 25% off. What do you pay?',expected:51},
 {name:'English',icon:BookOpen,colour:'purple',topic:'Reading for meaning',level:'KS3 · Reading',goal:'Choose a quotation that shows how a character feels.',topics:['Choosing a quotation','Word choice','Reading for contrast'],example:courses.English[0].question,clue:courses.English[0].explanation,question:'“Ben opened the envelope, buried his face in his hands and let out a sigh.” Which action suggests he might be upset?',options:['Opened the envelope','Buried his face in his hands','Held a letter'],expected:1},
 {name:'Science',icon:FlaskConical,colour:'teal',topic:'Changes of state',level:'KS3 · Chemistry',goal:'Identify a change of state and explain it using particles.',topics:['Melting and freezing','Evaporation','Condensation'],example:'What happens to the particles when ice melts?',clue:'The particles gain energy. They can move past each other as the solid becomes liquid. Cooling can reverse this change.',question:'Melted wax cools and becomes solid. What is this change called?',options:['Melting','Freezing','Evaporation'],expected:1},
 {name:'Digital skills',icon:Monitor,colour:'blue',level:'Functional skills',topic:'Finding reliable information'},
 {name:'Life skills',icon:Briefcase,colour:'orange',level:'Independent living',topic:'Planning a weekly budget'},
 {name:'Wellbeing',icon:Leaf,colour:'teal',level:'Personal development',topic:'Building a routine'}
]
const days=['Mon 14','Tue 15','Wed 16','Thu 17','Fri 18']
const seed=[
 {id:1,subject:0,day:3,time:'10:00',minutes:20,goal:subjects[0].goal},
 {id:2,subject:1,day:3,time:'13:00',minutes:15,goal:subjects[1].goal},
 {id:3,subject:2,day:4,time:'10:00',minutes:20,goal:subjects[2].goal}
]
const key='learn.martin.preview.v1',practice='learn.alex.practice'
const initial={plan:seed,current:1,follow:'',reports:{},drafts:{}}
const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))||fallback}catch{return fallback}}
function Art(){
 return <svg className="art" viewBox="0 0 270 220" aria-hidden="true">
 <defs><linearGradient id="cover" x2="1" y2="1"><stop stopColor="#78d9ff"/><stop offset="1" stopColor="#3264f5"/></linearGradient>
 <linearGradient id="pencil" x2="1" y2="0"><stop stopColor="#ffac34"/><stop offset="1" stopColor="#ffda68"/></linearGradient></defs>
 <g stroke="#98d7ff" opacity=".24" fill="none"><circle cx="134" cy="112" r="88"/><circle cx="134" cy="112" r="105" strokeDasharray="3 5"/><ellipse cx="134" cy="112" rx="130" ry="54" transform="rotate(-25 134 112)"/></g>
 <ellipse cx="138" cy="197" rx="88" ry="9" fill="#0c2148" opacity=".48"/>
 <g transform="rotate(-12 125 111)"><rect x="60" y="33" width="134" height="155" rx="17" fill="#223f9b"/><rect x="59" y="26" width="134" height="155" rx="17" fill="url(#cover)"/>
 <rect x="70" y="47" width="112" height="120" rx="9" fill="#eaf6ff"/>
 {[86,125,164].map(x=><rect key={x} x={x-5} y="17" width="10" height="36" rx="5" fill="#6bcaff" stroke="#214d9c" strokeWidth="3"/>)}
 <path d="M84 69h53" stroke="#2358c7" strokeWidth="7" strokeLinecap="round"/>
 {Array.from({length:12},(_,i)=><rect key={i} x={82+i%4*24} y={83+Math.floor(i/4)*25} width="17" height="17" rx="4" fill={[1,5,8].includes(i)?'#2cb49b':i===6?'#ffb946':'#bfd8fa'}/>)}</g>
 <g transform="rotate(32 200 99)"><rect x="190" y="37" width="20" height="109" rx="5" fill="url(#pencil)"/><path d="M190 146h20l-10 24z" fill="#ffe6b9"/><path d="M196 161h8l-4 9z" fill="#142655"/><path d="M190 52h20" stroke="white" strokeWidth="8"/><rect x="190" y="31" width="20" height="17" rx="5" fill="#ff8661"/></g>
 <circle cx="179" cy="162" r="31" fill="#65ebc1" stroke="#c1ffec" strokeWidth="3"/><path d="M165 162l10 10 18-21" fill="none" stroke="#09595e" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>
 {[[38,76],[242,120],[182,16],[60,176]].map(([x,y])=><path key={x} transform={'translate('+x+' '+y+')'} d="M0-12Q1-1 10 0Q1 1 0 12Q-1 1-10 0Q-1-1 0-12" fill="#ffdc75"/>)}
 </svg>
}
function Tile({s}){const Icon=s.icon;return <span className={'tile '+s.colour}><Icon size={31}/></span>}
const when=p=>days[p.day]+' Dec · '+p.time+' · '+p.minutes+' min'
const action=(label,fn,cls='')=><button className={cls} onClick={fn}>{label}<ArrowRight size={17}/></button>
const views=[['home','Overview',Home],['library','Subjects',Library],['plan','Weekly plan',CalendarDays],['report','Report',ClipboardList]]
function App(){
 const [db,set]=useState(()=>read(key,initial))
 const [page,view]=useState(()=>['check','report','student','progress','timetable','plan','library','meeting'].includes(location.hash.slice(1))?location.hash.slice(1):'home')
 const [search,filter]=useState(''),[edit,change]=useState(null),[reset,confirm]=useState(false)
 const [answer,choose]=useState(''),[why,explain]=useState(''),[shown,reveal]=useState(false),[error,warn]=useState('')
 const current=db.plan.find(p=>p.id===db.current)||db.plan[0],s=subjects[current.subject],result=db.reports[current.id]
 const signals=read(practice,{})
 const save=patch=>{const next={...db,...patch};localStorage.setItem(key,JSON.stringify(next));set(next)}
 const go=where=>{if(innerWidth<=760)setOpen(false);view(where);change(null);filter('');choose('');explain('');reveal(false);warn('');confirm(false);history.replaceState(null,'','#'+where);window.scrollTo(0,0)}
 const select=(p,where)=>{save({current:p.id});go(where)}
 const schedule=(i,p)=>{go('plan');change(p||{subject:i,day:4,time:'11:00',minutes:20,goal:subjects[i].goal})}
 const start=()=>{localStorage.removeItem(practice);location.href='/board#alex'}
 const sorted=[...db.plan].sort((a,b)=>a.day-b.day||a.time.localeCompare(b.time))
 const minutes=db.plan.reduce((n,p)=>n+p.minutes,0)
 const count=Object.keys(db.reports).length
 const sessionList=<div className="stack">{sorted.map(p=>{
  const item=subjects[p.subject],done=db.reports[p.id]
  return <article key={p.id} className="row"><Tile s={item}/><div className="grow"><small>{item.name} · {when(p)}</small><h3>{item.topic}</h3>{page==='plan'&&<p>{p.goal}</p>}{done&&<span className="mint">✓ Check submitted</span>}</div>
  <div className="actions">{page==='plan'&&!done&&<button onClick={()=>schedule(p.subject,p)}><Pencil size={15}/>Edit</button>}
  <button onClick={()=>select(p,done?'report':'student')}>{done?'Report':'Open'} <ChevronRight size={16}/></button></div></article>
 })}</div>
 const heading=(tag,title,desc)=><div className="heading"><small>{tag}</small><h1>{title}</h1><p>{desc}</p></div>
 const profile=<section><h2>Alex’s learning profile</h2><p>17 · GCSE Maths resit</p><hr/><small>Starting point · Sample</small><p>Finds half of a price confidently. Sometimes gives the saving as the amount to pay.</p><hr/><small>Agreed support</small><p>Short sessions, visual examples and a choice of voice or text. Camera off.</p><hr/><small>Review with Jaz</small><p>Friday 18 December · 14:00</p></section>
 const intro=<article className={'hero '+(result?'complete':'')}><div><small>{result?'✓   Check submitted':'Next for Alex   ·   '+s.name}</small><h2>{s.topic}</h2><p>{current.goal}</p><div className="actions">{result?action('Review evidence',()=>go('report'),'white'):action('View as Alex',()=>go('student'),'white')}<button onClick={()=>go('plan')}>View plan</button></div></div><Art/></article>
 const summary=<section><h2>Week at a glance</h2><div className="stat"><strong>{count} / {db.plan.length}</strong> checks submitted</div><div className="meter">{sorted.map(p=><i key={p.id} className={db.reports[p.id]?'filled':''}/>)}</div><p>{minutes} minutes planned · {new Set(db.plan.map(p=>p.subject)).size} subjects</p></section>
 const support=<section><small className={db.follow?'mint':'amber'}><AlertCircle size={16}/> {db.follow?'Follow-up recorded':'Follow-up due · Sample'}</small><h2>Sam missed a session</h2><p>09:00 Maths · Assigned to Aya</p>{db.follow?<p>{db.follow}</p>:<><p>Check the attendance record and follow the centre’s agreed procedure.</p><button onClick={()=>save({follow:'Aya to check the register and follow up today. Contact pending.'})}>Record next action</button></>}<p className="fine">Simulation only. No alert is sent.</p></section>
 function assign(e){
  e.preventDefault()
  if(!edit.goal.trim())return warn('Add a learning goal.')
  const min=t=>Number(t.slice(0,2))*60+Number(t.slice(3))
  if(db.plan.some(p=>p.id!==edit.id&&p.day===edit.day&&min(p.time)<min(edit.time)+edit.minutes&&min(edit.time)<min(p.time)+p.minutes))return warn('This overlaps another lesson. Choose a different time.')
  const lesson={...edit,id:edit.id||Date.now()}
  save({current:lesson.id,plan:edit.id?db.plan.map(p=>p.id===edit.id?lesson:p):[...db.plan,lesson]})
  go('home')
 }
 function submit(e){
  e.preventDefault()
  const maths=current.subject===0
  const money=String(answer).trim().replace(/^£\s*/,'')
  if(maths&&!/^\d+(\.\d{1,2})?$/.test(money)||answer===''||!why.trim())return warn('Enter an answer and explain your thinking.')
  const correct=(maths?Number(money):Number(answer))===s.expected
  const record={correct,answer:maths?'£'+money:s.options[Number(answer)],why:why.trim(),signals:maths?signals:{},time:new Date().toISOString()}
  save({reports:{...db.reports,[current.id]:record}})
  go('finished')
 }
 const student=['student','check','finished','timetable','progress'].includes(page)
 const role=student?'alex':'jaz'
 const [open,setOpen]=useState(()=>menuDefault(role))
 const [light,setLight]=useState(()=>document.documentElement.classList.contains('light'))
 const welcome=page==='student'&&!result&&current.subject===0
 React.useLayoutEffect(()=>{
  document.body.classList.add('shell')
  setOpen(menuDefault(role))
 },[role])
 React.useLayoutEffect(()=>{
  toggleMenu(open,role)
  const escape=e=>{if(e.key==='Escape')setOpen(false)}
  window.addEventListener('keydown',escape)
  return ()=>window.removeEventListener('keydown',escape)
 },[open])
 const toggle=()=>setOpen(!open)
 const links=student?[['student','Home',Home],['timetable','My timetable',CalendarDays],['progress','My progress',ClipboardList]]:views
 return <>
 <div className="shade" onClick={()=>setOpen(false)}/>
 <nav className="rail" aria-label="Learn">
 <button className="railLogo" title="Teacher Hub Learn" onClick={()=>go(links[0][0])}><GraduationCap/><span>Teacher Hub <b>Learn</b></span></button>
 <button title="Toggle menu" aria-label="Toggle menu" aria-expanded={open} onClick={toggle}><PanelLeft/><span>Collapse menu</span></button>
 <button title="Meet Laura" aria-label="Meet Laura" onClick={()=>location.assign('/board#meet')}><MessageCircle/><span>Meet Laura</span></button>
 {links.map(([id,label,Icon])=><button key={id} title={label} aria-label={label} aria-current={page===id?'page':undefined} onClick={()=>go(id)}><Icon/><span>{label}</span></button>)}
 <button className="last" title="Switch view" onClick={()=>go(student?'home':'student')}><ArrowLeftRight/><span>Switch view</span></button>
 </nav>
 <header><div className="wrap bar">
 <button className="iconButton burger" aria-label="Open menu" aria-expanded={open} onClick={toggle}><Menu/></button>
 <button className="brand" onClick={()=>go(links[0][0])}>{student?<>Teacher Hub <b>Learn</b></>:'Tutor workspace'}</button>
 <button className="iconButton" title={light?'Use dark mode':'Use light mode'} onClick={()=>{theme(!light);setLight(!light)}}>{light?<Moon/>:<Sun/>}</button>
 <button className="user" title={student?'Exit preview':'Preview as Alex'} onClick={()=>go(student?'home':'student')}><b>{student?'A':'J'}</b>{student?'Alex':'Jaz'}</button></div></header>
 <main className={'wrap '+(page==='home'?'overview':'')}>
 {welcome&&<div className="welcome"><div><h1>Good morning, Alex</h1><p>Ready to pick up where we left off?</p></div>
 <div className="portrait" role="img" aria-label="Laura, AI tutor"><span><b>Laura</b> · AI tutor</span></div>
 <div><small>GCSE Maths　 ·　 {current.minutes} minutes</small><h2>{s.topic}</h2></div>
 {action('Let’s begin',start,'primary')}
 <details><summary>About this lesson</summary><p>{current.goal}</p><p>Explore the £80 jacket, then choose Independent check to answer on your own. This ends any voice call. Voice is optional and uses OpenAI credit. Use fictional details only.</p></details></div>}
 {page==='timetable'&&<>{heading('14–18 December','My timetable','Choose a lesson to start or see your answer.')}
 <div className="stack">{sorted.map(p=><button className="row" key={p.id} onClick={()=>select(p,'student')}><Tile s={subjects[p.subject]}/><div className="grow"><small>{when(p)}</small>{subjects[p.subject].topic}</div>{db.reports[p.id]?<CheckCircle2 className="mint"/>:<ChevronRight/>}</button>)}</div></>}
 {page==='progress'&&<>{heading('14–18 December','My progress','Your independent checks this week.')}{summary}{sorted.map(p=><section key={p.id}><h3>{subjects[p.subject].topic}</h3><p>{db.reports[p.id]?.why||'No answer submitted yet.'}</p></section>)}</>}
 {page==='home'&&<>
 {heading('Thursday 17 December 2026','Good morning, Jaz',db.plan.length+' lessons planned for Alex this week · Local demo')}
 {intro}
 <h3>Needs your attention</h3>
 {support}
 <details><summary>This week’s lessons</summary>{sessionList}<button className="link" onClick={()=>go('library')}>+ Add lesson</button></details>
 <details><summary>Alex’s learning profile and weekly progress</summary>{summary}{profile}</details></>}
 {page==='library'&&<>
 {heading('Curriculum library','Choose a subject','Three sample lessons are ready to assign. The other subjects illustrate possible future coverage.')}
 <label className="search"><Search size={19}/><input placeholder="Search subjects or topics" aria-label="Search subjects or topics" value={search} onChange={e=>filter(e.target.value)}/></label>
 <div className="grid">{subjects.map((item,i)=>[item.name,item.level,item.topic,...(item.topics||[])].join(' ').toLowerCase().includes(search.toLowerCase().trim())&&<section key={item.name}><div className="flex"><Tile s={item}/><div><small>{item.level}</small><h2>{item.name}</h2></div></div><h3>{item.topic}</h3><p>{item.goal||'Proposed for discussion with the centre.'}</p><hr/>
 <div className="spread"><span className={item.goal?'mint':'dim'}>{i===0?'Laura + whiteboard':item.goal?'Short practice':'Proposed'}</span>{item.goal&&action('Plan lesson',()=>schedule(i))}</div></section>)}</div>
 {!subjects.some(item=>[item.name,item.level,item.topic,...(item.topics||[])].join(' ').toLowerCase().includes(search.toLowerCase().trim()))&&<p>No matching subjects. Try “Maths”.</p>}</>}
 {page==='plan'&&<>
 {heading('Alex · 14–18 December','Weekly plan','Set a goal, schedule a short lesson and preview the independent check.')}
 <div className="columns"><div>{edit?<section><div className="flex"><Tile s={subjects[edit.subject]}/><h2>{subjects[edit.subject].topic}</h2></div>
 <form onSubmit={assign}><label>Learning goal<textarea rows="3" maxLength="240" value={edit.goal} onChange={e=>change({...edit,goal:e.target.value})}/></label>
 <div className="fields">{[['day','Day'],['time','Start time'],['minutes','Minutes']].map(([k,label])=><label key={k}>{label}{k==='time'?<input required type="time" value={edit.time} onChange={e=>change({...edit,time:e.target.value})}/>:<select value={edit[k]} onChange={e=>change({...edit,[k]:+e.target.value})}>{(k==='day'?days:[10,15,20,25,30,40]).map((x,i)=><option key={x} value={k==='day'?i:x}>{x}</option>)}</select>}</label>)}</div>
 {edit.subject===0&&<><small>Suggested approach for Alex</small><p>Start with the £80 jacket. If Alex confuses the saving with the price, show both amounts side by side. Use his confidence with halves to find a quarter.</p></>}
 <small>Independent check</small><p>{subjects[edit.subject].question}</p>
 <p role="alert">{error}</p><div className="actions"><button className="primary">Assign to Alex</button><button type="button" onClick={()=>go('plan')}>Cancel</button></div></form></section>:<>{sessionList}<button className="primary" onClick={()=>go('library')}>+ Add a lesson</button></>}</div><aside>{profile}{summary}</aside></div></>}
 {page==='student'&&!welcome&&<>
 {heading(s.name+' · '+when(current),'Welcome back, Alex',current.goal)}
 <div className="columns"><section><div className="flex"><Tile s={s}/><h2>{s.topic}</h2></div>
 {result?<><p>You’ve already sent this answer to Jaz.</p><blockquote>{result.answer} — {result.why}</blockquote></>:<><h2>{s.example}</h2>{!shown?<button onClick={()=>reveal(true)}>Explore the example</button>:<><p>{s.clue}</p>{action('Independent check',()=>go('check'),'primary')}</>}</>}
 </section><aside><section><h2>Today’s steps</h2><p>01 · Explore an example</p><p>02 · Try a question on your own</p><p>03 · Explain your thinking to Jaz</p></section></aside></div></>}
 {page==='check'&&!result&&<>
 {heading(s.name+' · Your turn','Try it on your own','Laura is off for this question. Jaz will see your answer and how you worked it out.')}
 <section className="narrow"><h2>{s.question}</h2><form onSubmit={submit}>
 {s.options?s.options.map((v,i)=><label className="radio" key={v}><input type="radio" name="answer" checked={answer===String(i)} onChange={()=>choose(String(i))}/>{v}</label>):<label>Sale price in pounds<input inputMode="decimal" placeholder="£" maxLength="10" value={answer} onChange={e=>choose(e.target.value)}/></label>}
 <label>How did you decide?<textarea rows="3" maxLength="550" placeholder="I worked it out by…" value={why} onChange={e=>explain(e.target.value)}/></label>
 <p role="alert">{error}</p><button className="primary">Send to Jaz <ArrowRight size={17}/></button></form></section></>}
 {(page==='finished'||page==='check')&&result&&<section className="narrow"><CheckCircle2 className="mint" size={44}/><h1>Thanks, Alex</h1><p>Jaz can now review your answer and explanation in this demo.</p>{action('Switch to Jaz’s report',()=>go('report'),'primary')}</section>}
 {page==='report'&&<Report {...{db,save,result,current,s,select,go}}/>}
 {page==='meeting'&&<Discussion/>}
 {!student&&<footer><button className="link" onClick={()=>go('meeting')}><MessageCircle size={16}/>Council discussion</button>
 {reset?<div className="actions">Clear this demo’s plan and answers?<button onClick={()=>{localStorage.removeItem(practice);save(initial);go('home')}}>Yes, reset</button><button onClick={()=>confirm(false)}>Cancel</button></div>:<button className="link" onClick={()=>confirm(true)}><RotateCcw size={15}/>Reset demo</button>}</footer>}
 </main></>
}


function Report({db,save,result,current,s,select,go}){
 const sig=result?.signals||{}
 const chosen=Object.entries({halves:'Halving twice',money:'Saving versus paying',tens:'Building from 10%'}).filter(([k])=>sig[k]).map(([,v])=>v)
 const defaults=result?.correct?'Check whether Alex can explain the method with a different example.':'Review the answer together, then try a simpler example.'
 const draft={note:'',reviewed:false,...db.drafts[current.id]}
 const nextStep=draft.next??(result?defaults:'Collect a first independent answer.')
 const update=patch=>save({drafts:{...db.drafts,[current.id]:{...draft,reviewed:false,...patch}}})
 const count=Object.keys(db.reports).length
 return <><div className="heading spread"><div><small>Jaz · Learning Centre · 14–18 December 2026</small><h1>Alex’s progress report</h1><p>Fictional placement · Weekly review · {draft.reviewed?'Tutor reviewed':'Draft for Jaz'}</p></div>
 <button className="primary" onClick={()=>window.print()}><Printer size={17}/>Print / Save PDF</button></div>
 <div className="stats">{[[db.plan.length,'Lessons planned'],[db.plan.reduce((n,p)=>n+p.minutes,0)+' min','Planned teaching time'],[count,'Checks submitted'],[Object.values(db.reports).filter(x=>x.correct).length,'Correct answers']].map(([n,t])=><section key={t}><small>{t}</small><h2>{n}</h2></section>)}</div>
 <div className="columns"><div className="stack"><section><small>Selected lesson · {s.name}</small><h2>{s.topic}</h2><p>{current.goal}</p><hr/>
 {!result?<><p>No independent answer recorded for this lesson.</p>{action('View as Alex',()=>go('student'))}</>:<>
 <h3>Practice with support</h3>
 <p>{current.subject!==0?'Short reading and worked example.':sig.opened?'Whiteboard opened. '+(sig.hint||0)+' hint requests. '+(sig.saving?'Alex entered the £20 saving as the price to pay. ':'')+(sig.correct?'£60 entered correctly during practice. ':'')+(chosen.length?'Diagrams shown — '+chosen.join(', ')+'.':''):'No practice events captured.'}</p>
 <hr/><small>Independent check · Laura off</small><h3>{s.question}</h3><blockquote>{result.answer}<br/>“{result.why}”</blockquote>
 <p className={result.correct?'mint':'amber'}>{result.correct?'✓ Answer matches the expected result':'Check this answer with Alex'}</p>
 <p className="fine">Submitted {new Date(result.time).toLocaleString('en-GB')}. Only the answer is checked automatically. Jaz reviews the reasoning.</p></>}
 </section>
 <section><h2>Tutor review</h2>
 <div className="screen"><label>Jaz’s observation<textarea rows="2" value={draft.note} placeholder="What does the evidence show?" onChange={e=>update({note:e.target.value})}/></label>
 <label>Next teaching step<textarea rows="2" value={nextStep} onChange={e=>update({next:e.target.value})}/></label>
 {result&&<button disabled={!draft.note.trim()||!nextStep.trim()||draft.reviewed} onClick={()=>update({reviewed:true})}>{draft.reviewed?'✓ Reviewed by Jaz':'Mark as reviewed'}</button>}</div>
 <div className="paper"><p>{draft.note||'Awaiting tutor observations.'}</p><h3>Next step</h3><p>{nextStep}</p></div></section></div>
 <aside><section><h2>Weekly record</h2><p className="fine screen">Choose a lesson to inspect its evidence.</p>
 {db.plan.map(p=><button key={p.id} className={'record '+(current.id===p.id?'selected':'')} onClick={()=>select(p,'report')}><span>{subjects[p.subject].topic}<small>{when(p)}</small><span className={db.reports[p.id]?'mint':'dim'}>{db.reports[p.id]?'Answer received':'No submission'}</span></span><ChevronRight size={17}/></button>)}</section>
 <section><h2>Provision review</h2><p>Named educator · Jaz</p><p>Review · 18 Dec at 14:00</p><hr/><small className="amber">Requires confirmation</small><p>Attendance, delivered hours and cost have not been verified. A submitted answer alone cannot establish attendance or welfare.</p></section></aside></div>
 <p className="fine">Sample weekly summary with evidence for the selected lesson. Local only. Nothing has been sent to a school or council.</p></>
}
function Discussion(){
 const questions=[
 ['A real placement','Could you walk us through the last home tuition package you arranged, from referral to review, without naming the pupil?'],
 ['Teaching and responsibility','Which parts could a pupil do with Laura? What human contact must remain, who provides it and who signs off the learning plan?'],
 ['A missed session','If Alex misses his 10 am lesson, who needs to know, by when, and what record would demonstrate the right action was taken?'],
 ['Useful evidence','Looking at Alex’s report, what would you accept as evidence of progress? Could we see a blank copy of your existing review form?'],
 ['Cost and access','How do you compare costs today? Who approves a trial, and what would you need to see before considering one?']
 ]
 return <><div className="heading"><small>Thursday · Conversation with Martin</small><h1>What would a council need?</h1><p>Our proposal assumes a named educator oversees short periods of AI-led practice. That model is open for discussion.</p></div>
 <div className="columns"><div className="stack">{questions.map(([q,a],i)=><section key={q}><small>0{i+1}</small><h2>{q}</h2><p>{a}</p></section>)}</div>
 <aside><section className="invite"><MessageCircle size={30}/><h2>One introduction</h2><p>Martin, could you introduce us to the person who commissions home tuition and someone who reviews placements?</p><p>We’d like 30 minutes to show Alex’s lesson, compare the report with their current process and hear where this approach would or wouldn’t work.</p></section>
 <section><h2>Decide afterwards</h2><p>Who employs the educator, which learners to start with, what to report and whether a college pilot would answer the council’s questions.</p></section></aside></div></>
}
createRoot(document.getElementById('root')).render(<App/>)
