import React, { useEffect, useRef, useState } from 'react';
import { Bookmark, Check, MessageCircle, Send, X } from 'lucide-react';

// Follow-ups are written for the six demo activities and run entirely in the browser.
const scripts = {
  'Percentage discounts': {
    prompt: 'I got £10. Why?',
    matches: /(?:£?10\b|ten pounds|discount amount)/i,
    reply: '£10 is the amount you save. Imagine handing over £40 and getting the discount back. What is £40 minus £10?',
    example: 'Try a £20 jumper with 25% off. A quarter of £20 is £5, so you pay £15. Can you use those same steps for the jacket?'
  },
  'Percentage increases': {
    prompt: 'Is £5 the answer?',
    matches: /(?:£?5\b|five pounds|add|increase)/i,
    reply: '£5 is the increase. The ticket already cost £50. Which two amounts would you add to find its new price?',
    example: 'A £20 ticket with a 10% increase goes up by £2 to £22. Try the same two steps with £50.'
  },
  'Comparing offers': {
    prompt: 'How can I compare them?',
    matches: /compar|saving|offer|16\b/i,
    reply: 'Put both discounts in pounds first. What is 20% of £80? Compare that saving with £18.',
    example: 'For a £50 coat, 20% saves £10. An offer of £12 off saves more. Try comparing the savings on the £80 coat.'
  },
  'Choosing a quotation': {
    prompt: 'What does hesitation mean?',
    matches: /hesitat|pause|counted/i,
    reply: 'Hesitation is a pause before you act. Read the line again. Which words show Leah waiting before she pushes?',
    example: 'In “He reached for the bell, waited, then rang it”, the word “waited” shows hesitation. Where can you spot a similar pause in Leah’s actions?'
  },
  'Explaining word choice': {
    prompt: 'What does groaned suggest?',
    matches: /groan|sound|verb/i,
    reply: 'Say “groaned” aloud if you like. What sort of sound do you imagine as the gate moves?',
    example: 'If a door “whispers” open, you might imagine a soft sound. What different impression do you get when the gate “groaned”?'
  },
  'Reading for contrast': {
    prompt: 'What is contrast?',
    matches: /contrast|different|sound/i,
    reply: 'A contrast puts two different things alongside each other. Listen in your imagination to each place. How loud is each one?',
    example: 'Compare “The playground roared” with “The library fell silent”. Which two sounds are set against each other in your passage?'
  }
};

export default function HelpChat({lesson, tutor, saved, onSave, onSupport}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState([]);
  const trigger = useRef(null);
  const input = useRef(null);
  const log = useRef(null);
  const script = scripts[lesson.title];
  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => {
    if (open && log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [turns, open]);
  function send(value) {
    const question = value.trim();
    if (!question) return;
    let reply;
    if (/example|another way|different way/i.test(question)) reply = script?.example;
    else if (script?.matches.test(question)) reply = script.reply;
    else if (/hint|start|stuck|help|explain|first step/i.test(question)) reply = lesson.hint;
    if (reply) onSupport();
    else reply = 'I don’t have a scripted answer for that question. You can save it for '+tutor+' or ask me for a worked example.';
    setTurns(previous => [...previous, {question, reply}]);
    setDraft('');
    input.current?.focus();
  }
  function close() { setOpen(false); trigger.current?.focus(); }
  return <div className="taskHelp">
    <button className="helpTrigger" ref={trigger} aria-expanded={open} aria-controls="task-help-panel" onClick={() => setOpen(!open)}><MessageCircle size={17}/>Ask for help</button>
    {open && <section className="chatPanel" id="task-help-panel" aria-label="Task help" onKeyDown={e => { if (e.key === 'Escape') close(); }}>
      <div className="chatHeading"><div><h2>Ask for help</h2><small>Scripted practice · {lesson.title}</small></div><button className="closeChat" onClick={close} aria-label="Close help"><X size={18}/></button></div>
      <p className="chatIntro">What would you like help with? Choose a question or write your own.</p>
      <div className="chatLog" ref={log} role="log" aria-label="Help conversation" aria-live="polite" aria-relevant="additions">
        {turns.map(({question,reply},i) => <div className="chatTurn" key={i}>
          <div className="chatQuestion"><small>You</small><p>{question}</p></div>
          <div className="chatReply"><small>Learn</small><p>{reply}</p></div>
          <button className="saveQuestion" disabled={saved.includes(question)} onClick={() => onSave(question)}>
            {saved.includes(question) ? <><Check size={15}/>Shared with {tutor}</> : <><Bookmark size={15}/>Share this question with {tutor}</>}
          </button>
        </div>)}
      </div>
      <div className="chatPrompts">{[script?.prompt || 'Where do I start?', 'Show me an example'].map(q => <button key={q} onClick={() => send(q)}>{q}</button>)}</div>
      <form className="chatForm" onSubmit={e => {e.preventDefault(); send(draft);}}>
        <input ref={input} aria-label="Your question" placeholder="Write your question…" maxLength={500} value={draft} onChange={e => setDraft(e.target.value)}/>
        <button className="primary" disabled={!draft.trim()} aria-label="Send question"><Send size={17}/></button>
      </form>
    </section>}
  </div>;
}
