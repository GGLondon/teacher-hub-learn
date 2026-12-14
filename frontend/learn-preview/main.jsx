import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowLeft, ArrowRight, Award, BookOpen, Check, ChevronRight, GraduationCap, Leaf, Lock, Menu, Moon, PanelTop, Unlock, Users, X } from 'lucide-react';
import { courses, learners, unitTitles } from './lessons';
import { completedTasks, TutorTask, UnitProgress } from './UnitProgress';
import HelpChat from './HelpChat';
import './style.css';

const storageKey = 'teacherhub.learn.preview.v1';
const people = [...learners.map(p => p.name), 'Jaz', 'Aya'];
function locationRole() {
  const requested = new URLSearchParams(location.search).get('as');
  return people.find(name => name.toLowerCase() === requested?.toLowerCase()) || 'Alex';
}
function readRecords() {
  try { return JSON.parse(localStorage.getItem(storageKey)) || {}; } catch { return {}; }
}
function learnerRecord(records, p) {
  return records[p.name] || { unlockedBy: [p.tutor], attempts: {}, completed: {}, current: 0 };
}
function Brand() {
  return <span className="brand"><span className="brandIcon"><BookOpen size={21}/></span>Teacher Hub<span className="brandRule"/>Learn</span>;
}
function App() {
  const [role, setRole] = useState(locationRole);
  const [records, setRecords] = useState(readRecords);
  const [page, setPage] = useState('home');
  const [menu, setMenu] = useState(false);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  const [openTask, setOpenTask] = useState(null);
  const menuRef = useRef(null);
  const menuButton = useRef(null);
  const isTutor = ['Jaz', 'Aya'].includes(role);
  const learner = learners.find(p => p.name === (isTutor ? selected : role));
  const record = learner && learnerRecord(records, learner);
  const lessons = learner && courses[learner.subject];
  const index = !isTutor && ['task','result'].includes(page) && openTask !== null ? openTask : record?.current ?? 0;
  const lesson = lessons?.[index];
  const nextLockedLesson = lessons?.[record.unlockedBy.length];
  const attempt = record?.attempts[index] || {};
  const result = record?.completed[index];
  const latestResponse = record?.responses?.[index]?.at(-1);
  const pending = latestResponse?.outcome === 'pending';
  const unitComplete = learner && completedTasks(record, lessons) === lessons.length;
  const badge = records.progressStyle !== 'plain';
  const darkMode = records.theme === 'dark';
  const questions = (record?.questions || []).filter(q => q.tutor === (isTutor ? role : learner?.tutor));

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content =
      getComputedStyle(document.documentElement).getPropertyValue('--page').trim();
  }, [darkMode]);
  useEffect(() => {
    const sync = e => { if (e.key === storageKey) setRecords(readRecords()); };
    const back = () => { setRole(locationRole()); setPage('home'); setSelected(null); setMenu(false); setNotice(''); };
    window.addEventListener('storage', sync); window.addEventListener('popstate', back);
    return () => { window.removeEventListener('storage', sync); window.removeEventListener('popstate', back); };
  }, []);
  useEffect(() => {
    if (!menu) return;
    const outside = e => { if (!menuRef.current?.contains(e.target)) setMenu(false); };
    const escape = e => { if (e.key === 'Escape') { setMenu(false); menuButton.current?.focus(); } };
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [menu]);
  function save(update) {
    const next = update(readRecords());
    localStorage.setItem(storageKey, JSON.stringify(next));
    setRecords(next);
  }
  function change(update) {
    save(all => ({ ...all, [learner.name]: update(learnerRecord(all, learner)) }));
  }
  function go(next) { setPage(next); setMenu(false); setNotice(''); }
  function switchRole(name) {
    history.pushState({}, '', '?as='+encodeURIComponent(name.toLowerCase()));
    setRole(name); setSelected(null); go('home');
  }
  function start(i) {
    setOpenTask(i);
    change(r => ({...r, current: i, attempts: {...r.attempts, [i]: {...r.attempts[i], started:true}}}));
    go('task');
  }
  function setAttempt(patch) {
    change(r => ({...r, attempts: {...r.attempts, [index]: {...r.attempts[index], ...patch}}}));
  }
  function saveQuestion(text) {
    change(r => {
      const prior = r.questions || [];
      if (prior.some(q => q.task === index && q.text === text && q.tutor === learner.tutor)) return r;
      return {...r, questions: [...prior, {task:index, tutor:learner.tutor, text}]};
    });
  }
  function answer(text, outcome, choice) {
    change(r => {
      const history = r.responses?.[index] || [];
      if (history.at(-1)?.outcome === 'pending') return r;
      const current = r.attempts[index] || {};
      const response = {id:crypto.randomUUID(), text, outcome, hint:!!current.hint, chatHelp:!!current.chatHelp};
      const updated = {...r, responses:{...r.responses, [index]:[...history,response]}};
      if (outcome === 'correct') {
        return {...updated, attempts:{...r.attempts,[index]:{}}, completed:{...r.completed,
          [index]:{...r.completed[index], supported:!!(current.hint || current.retry || current.chatHelp)}}};
      }
      return {...updated, attempts:{...r.attempts,[index]:{...current, started:true, retry:outcome==='incorrect' || current.retry, choice}}};
    });
    if (outcome !== 'incorrect') go('result');
  }
  function submitTyped(e) {
    e.preventDefault();
    const text = (attempt.draft || '').trim();
    if (!text) return;
    if (lesson.type === 'written') { answer(text,'pending'); return; }
    const amount = /^£?\s*(\d+(?:\.\d{1,2})?)(?:\s*(?:pounds?|GBP))?$/i.exec(text);
    answer(text, amount && Number(amount[1]) === lesson.correctValue ? 'correct' : 'incorrect');
  }
  function review(task, id, outcome, feedback) {
    change(r => {
      const history = r.responses?.[task] || [];
      const last = history.at(-1);
      if (last?.id !== id || last.outcome !== 'pending') return r;
      const reviewed = {...last,outcome,reviewer:role,feedback};
      const current = r.attempts[task] || {};
      return {...r, responses:{...r.responses,[task]:[...history.slice(0,-1),reviewed]},
        attempts:{...r.attempts,[task]:outcome==='accepted' ? {} : {...current,retry:true}},
        completed:outcome==='accepted' ? {...r.completed,[task]:{...r.completed[task], supported:!!(current.hint || current.retry || current.chatHelp)}} : r.completed};
    });
  }
  function unlock() {
    const nextIndex = record.unlockedBy.length;
    change(r => r.unlockedBy.length !== nextIndex || nextIndex >= lessons.length ? r :
      {...r, unlockedBy: [...r.unlockedBy, role], current: nextIndex});
    setNotice(lessons[nextIndex].title+' is now available at home.');
  }
  const primary = (title, action) => <button className="primary" onClick={action}>{title}<ArrowRight size={18}/></button>;
  const back = (title, action) => <button className="back" onClick={action}><ArrowLeft size={16}/>{title}</button>;
  const eyebrow = title => <div className="eyebrow"><span className="dot"/>{title}</div>;
  const progressLine = (i, entry) => <div className={'milestone '+(badge ? 'withBadge' : '')}>
    {badge && <span className="medal"><Award size={23}/></span>}
    <div><strong>{lessons[i].skill}</strong><small>{entry.supported ? 'Completed with support' : 'Answered independently'}</small></div>
  </div>;
  return <div className="shell">
    <header><button className="homeButton" aria-label="Learn home" onClick={() => { setSelected(null); go('home'); }}><Brand/></button>
      <div ref={menuRef} className="menuWrap"><button className="menuButton" ref={menuButton} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X size={17}/> : <Menu size={17}/>}Menu</button>
        {menu && <nav aria-label="Learn menu"><small>{role} · {isTutor ? 'Tutor' : 'Student'}</small>
          <button onClick={() => { setSelected(null); go('home'); }}><PanelTop size={17}/>{isTutor ? 'My students' : 'Home'}</button>
          {!isTutor && <><button onClick={() => go('tasks')}><BookOpen size={17}/>My tasks</button><button onClick={() => go('progress')}><Award size={17}/>My progress</button></>}
          <button role="switch" aria-checked={darkMode} onClick={() => save(all => ({...all, theme: all.theme === 'dark' ? 'light' : 'dark'}))}><Moon size={17} aria-hidden="true"/>Dark mode<span className="themeSwitch" aria-hidden="true"/></button>
          <button onClick={() => go('preview')}><Users size={17}/>Switch demo view</button>
        </nav>}
      </div>
    </header>
    {page === 'preview' ? <main className="panel">
      {back('Home', () => go('home'))}{eyebrow('Local prototype')}<h1>Choose a view</h1><p className="lead">Explore the pilot as a tutor or a student using sample accounts.</p>
      <h2>Tutors</h2><div className="personRow">{['Jaz','Aya'].map(n => <button key={n} onClick={() => switchRole(n)}><GraduationCap size={18}/>{n}<ChevronRight size={15}/></button>)}</div>
      <h2>Students</h2><div className="personRow">{learners.map(p => <button key={p.name} onClick={() => switchRole(p.name)}>{p.name}<ChevronRight size={15}/></button>)}</div>
      <h2>Progress display</h2><div className="personRow">{['badge','plain'].map(v => <button aria-pressed={(v==='badge')===badge} key={v} onClick={() => save(all => ({...all,progressStyle:v}))}>{(v==='badge')===badge && <Check size={16}/>} {v==='badge'?'Badge and message':'Plain message'}</button>)}</div>
    </main> : isTutor ? <main className="dashboard">
      {selected && back('All students', () => { setSelected(null); setNotice(''); })}
      {eyebrow(role+'’s tutor workspace')}<h1>{selected || 'My students'}</h1>
      {selected ? <>
        <p className="lead">GCSE {learner.subject} · Usually works with {learner.tutor}</p>
        <UnitProgress title={unitTitles[learner.subject]} lessons={lessons} record={record}/>
        {questions.length > 0 && <section aria-label="Saved questions"><h2>Questions for {role}</h2><div className="rows">
          {questions.map(q => <div key={q.task+'-'+q.text} className="tutorQuestion"><small>{lessons[q.task].title}</small><p>{q.text}</p></div>)}
        </div></section>}
        <h2>Unlocked tasks</h2><div className="rows">{record.unlockedBy.map((_,i) =>
          <TutorTask key={learner.name+'-'+i} lesson={lessons[i]} record={record} index={i} tutor={learner.tutor} onReview={review}/>
        )}</div>
        {nextLockedLesson && <section className="unlock"><Lock size={20}/><div><small>Next task · Unlock together at college</small><strong>{nextLockedLesson.title}</strong></div><button className="primary" onClick={unlock}><Unlock size={16}/>Unlock task</button></section>}
        <p role="status" className="positive">{notice}</p>
      </> : <><p className="lead">Review home practice and choose the next task together.</p><div className="rows">{learners.map(p => {
        const r=learnerRecord(records,p), unit=courses[p.subject], completed=completedTasks(r,unit);
        const needsReview=Object.values(r.responses || {}).some(list => list.at(-1)?.outcome==='pending');
        const count=(r.questions || []).filter(q => q.tutor === role).length;
        return <button className="row student" key={p.name} onClick={() => { setSelected(p.name); setNotice(''); }}>
          <span className="avatar">{p.name[0]}</span><span><strong>{p.name}</strong><small>GCSE {p.subject} · {p.tutor}</small>{count > 0 && <small className="positive">{count} saved {count === 1 ? 'question' : 'questions'}</small>}{needsReview && <small>Written response to review</small>}</span><span className="rowEnd">{completed===unit.length?'Unit complete':completed+' of '+unit.length+' tasks complete'}<ChevronRight size={17}/></span>
        </button>;
      })}</div></>}
    </main> : page === 'home' ? <main className="studentHome">
      <div className="subject"><BookOpen size={15}/>GCSE {learner.subject}</div>
      <p className="greeting">{unitComplete ? 'Unit complete' : 'Welcome back, '+role+'.'}</p><h1>{unitComplete ? unitTitles[learner.subject] : lesson.title}</h1>
      {pending ? <p className="homeIntro">Your written response is saved for tutor review.</p> : result ? progressLine(index,result) : <p className="homeIntro">{lesson.intro}</p>}
      {latestResponse?.feedback && <p className="hint">{latestResponse.reviewer}: {latestResponse.feedback}</p>}
      {primary(unitComplete?'View my tasks':pending?'View response':result?'Practise again':'Continue', () => unitComplete ? go('tasks') : start(index))}
      {nextLockedLesson && <p className="tutorNote"><Lock size={15} aria-hidden="true"/><span>Next at college with {learner.tutor}: <strong>{nextLockedLesson.title}</strong></span></p>}
    </main> : <main className="panel">{back('Home', () => go('home'))}
      {page==='tasks' ? <>{eyebrow('GCSE '+learner.subject)}<h1>My tasks</h1><p className="lead">Every task you open at college stays here to practise.</p>
        <div className="rows">{record.unlockedBy.map((by,i) => <button className="row" key={i} onClick={() => start(i)}><span><strong>{lessons[i].title}</strong><small>Unlocked by {by}</small></span><ArrowRight size={17}/></button>)}
          {nextLockedLesson && <div className="row lockedTask"><span><strong>{nextLockedLesson.title}</strong><small>Locked · Unlock with your tutor at college.</small></span><Lock size={17} aria-hidden="true"/></div>}
        </div>
      </> : page==='progress' ? <>{eyebrow('GCSE '+learner.subject)}<h1>My progress</h1>
        <UnitProgress title={unitTitles[learner.subject]} lessons={lessons} record={record}/>
        {Object.keys(record.completed).length ? Object.entries(record.completed).map(([i,r]) => <section key={i}>{progressLine(i,r)}</section>) : <p className="lead">Finish an activity and you’ll see what you practised here.</p>}
      </> : pending ? <>{eyebrow(lesson.title)}<h1>Ready for tutor review</h1><p className="lead">Your answer is saved. Your tutor can read it and give you feedback.</p>
        <blockquote className="tutorQuestion">{latestResponse.text}</blockquote>{primary('Finish', () => go('home'))}
      </> : page==='result' && result && latestResponse?.outcome!=='revise' ? <>{eyebrow(unitComplete?'Unit complete':'Task complete')}<h1>{unitComplete ? unitTitles[learner.subject]+' complete' : 'Nicely done, '+role+'.'}</h1>
        <p className="lead">{lesson.explanation}</p>{progressLine(index,result)}
        {latestResponse?.feedback && <p>{latestResponse.reviewer}: {latestResponse.feedback}</p>}
        <p>Progress saved · {completedTasks(record,lessons)} of {lessons.length} tasks complete</p>{primary('Finish', () => go('home'))}
      </> : <><div className="taskTop">{eyebrow('GCSE '+learner.subject+' · '+lesson.title)}
        <button className="pause" onClick={() => go('home')}>Pause and come back</button>
      </div><h1 className="question">{lesson.question}</h1>
        {lesson.type ? <form className="typedAnswer" onSubmit={submitTyped}>
          {latestResponse?.reviewer && <p className="hint">{latestResponse.reviewer}: {latestResponse.feedback || 'Response accepted.'}</p>}
          <label>{lesson.type==='money'?'Your answer in pounds':'Your written response'}
            {lesson.type==='money' ? <input inputMode="decimal" maxLength={40} value={attempt.draft || ''} onChange={e=>setAttempt({draft:e.target.value})}/> :
              <textarea rows={4} maxLength={2000} value={attempt.draft || ''} onChange={e=>setAttempt({draft:e.target.value})}/>}
          </label><button className="primary" disabled={!attempt.draft?.trim()}>{lesson.type==='written'?'Submit for tutor review':'Check answer'}</button>
        </form> : <div className="answers">{lesson.answers.map((a,i) => <button className={attempt.choice===i?'tried':''} key={a} onClick={() => answer(a,i===lesson.correct?'correct':'incorrect',i)}>{a}<ChevronRight size={17}/></button>)}</div>}
        {attempt.retry && lesson.type!=='written' && <p role="status">Try another answer. You can use a hint below.</p>}
        {attempt.hint ? <p className="hint" role="status">{lesson.hint}</p> : <button className="textButton" onClick={() => setAttempt({hint:true})}>Give me a hint</button>}
        <HelpChat key={learner.name+'-'+index} lesson={lesson} tutor={learner.tutor}
          saved={questions.filter(q => q.task === index).map(q => q.text)} onSave={saveQuestion} onSupport={() => setAttempt({chatHelp:true})}/>
      </>}
    </main>}
    <footer><span><Leaf size={14}/>Teacher Hub Learn</span><button onClick={() => go('preview')}><span className="dot"/>Local preview · {role}<ChevronRight size={14}/></button></footer>
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
