import React, { useState } from 'react';

export function completedTasks(record, lessons) {
  return lessons.filter((_, i) => record.completed[i]).length;
}

export function UnitProgress({title, lessons, record}) {
  const count = completedTasks(record, lessons);
  return <section className="unitProgress" aria-label="Unit progress">
    <h2>{title}</h2>
    <p>{count === lessons.length && <strong>Unit complete · </strong>}{count} of {lessons.length} tasks complete</p>
    <progress aria-label={title+' progress'} max={lessons.length} value={count}/>
  </section>;
}

export function TutorTask({lesson, record, index, tutor, onReview}) {
  const [feedback, setFeedback] = useState('');
  const history = record.responses?.[index] || [];
  const pending = history.at(-1)?.outcome === 'pending';
  const attempt = record.attempts[index] || {};
  const entry = record.completed[index];
  const by = record.unlockedBy[index];
  const status = pending ? 'Ready for tutor review' : attempt.started ? (entry ? 'Practising again' : 'In progress') :
    entry ? (entry.supported ? 'Completed with support' : 'Answered independently') : 'Ready to start';
  return <section className="tutorTask">
    <div className="row"><span><strong>{lesson.title}</strong><small>Unlocked by {by}</small></span>
      <span className="detail">{status}
        {attempt.hint && <small>Used a hint</small>}
        {attempt.chatHelp && <small>Used task help</small>}
        {entry?.shared && <small>Chosen to show {tutor}</small>}
      </span>
    </div>
    {history.length > 0 && <details className="answerHistory">
      <summary>Answer history · {history.length} {history.length === 1 ? 'answer' : 'answers'}{lesson.type !== 'written' && ' · '+history.filter(a => a.outcome === 'incorrect').length+' incorrect'}</summary>
      <p>{lesson.question}</p>
      {lesson.type !== 'written' && <small>Correct answer: {lesson.type === 'money' ? '£'+lesson.correctValue : lesson.answers[lesson.correct]}</small>}
      <ol>{history.map((answer, i) => <li key={i}><strong>{answer.text}</strong> · {{correct:'Correct', incorrect:'Incorrect', pending:'Awaiting review', revise:'Try again', accepted:'Accepted'}[answer.outcome]}
        {answer.hint && ' · After a hint'}{answer.chatHelp && ' · After task help'}
        {answer.reviewer && <small>{answer.reviewer}{answer.feedback && ': '+answer.feedback}</small>}
      </li>)}</ol>
    </details>}
    {pending && <div className="writingReview">
      <small>Latest written response</small><p>{history.at(-1).text}</p>
      <label>Feedback for the student<textarea rows={2} maxLength={500} value={feedback} onChange={e => setFeedback(e.target.value)}/></label>
      <div className="personRow">
        <button onClick={() => {onReview(index,history.at(-1).id,'accepted',feedback.trim()); setFeedback('');}}>Accept response</button>
        <button disabled={!feedback.trim()} onClick={() => {onReview(index,history.at(-1).id,'revise',feedback.trim()); setFeedback('');}}>Request another try</button>
      </div>
    </div>}
    {history.length === 0 && entry && <small className="historyNote">Completed before answer history was available.</small>}
  </section>;
}
