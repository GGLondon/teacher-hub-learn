# Teacher Hub Learn | College home tutor pilot

**Handover from Geoff’s Teacher Hub chat, 25 November 2026.** Learn is a working localhost demo for the college learning hub. It shows a student practising at home and a tutor reviewing their work and opening the next task at college. It uses five fictional learners, scripted help and browser storage. It can be demonstrated without a Teacher Hub account or paid AI calls.

## What the college wants to explore

Martin discussed a pilot for four or five learners who find mainstream attendance difficult. The hub gives them face-to-face time to develop confidence and social skills. Jaz and Aya want home learning to support those visits. The agreed design is that a tutor unlocks new tasks during a visit, and everything already unlocked stays available for practice at home. In the demo, unlocking is a tutor action. The app does not verify physical attendance.

The activities need to follow a GCSE curriculum. The examples cover Maths for a resit learner and English reading skills. The full course, exam boards and sequence still need agreeing with the tutors. Geoff clarified that the earlier AI tutoring brief came from another AI chat. Martin’s own input came from their conversation.

## Run the demo

From the standalone Learn repository root in PowerShell:

```powershell
npm run dev:learn
```

Open **http://127.0.0.1:5286/learn/** on the same computer. If dependencies are missing on a fresh checkout, run `npm ci` at the project root first. If port 5286 is already in use, open the URL and check whether the existing Learn server is running. Keep the terminal open during the demo.

Use **Menu → Switch demo view**, or append `?as=alex`, `?as=jaz`, `?as=mia` or `?as=aya` to the URL. For a clean rehearsal, open a fresh private browsing session and use that same session for both tutor and student. An ordinary refresh keeps progress. The demo saves progress, feedback and display preferences in `teacherhub.learn.preview.v1` in local storage on that browser and origin. Separate devices do not share it.

## Two walkthroughs

| Pair | What to show |
| --- | --- |
| Alex and Jaz · Maths | Start as Alex and open **Percentage discounts**. Pick £10 on the £40 jacket question to show a common mistake. Try a hint, then answer £30. Switch to Jaz, open Alex, inspect his attempts and unlock **Percentage increases**. Switch back to Alex to see the newly available task. Previously opened work is under **My tasks**. |
| Mia and Aya · English | Start as Mia with **Choosing a quotation** and pick “counted to three”. As Aya, open Mia and unlock **Explaining word choice**. Switch back to Mia and type a sentence about “The gate groaned”. Return to Aya, read the actual answer, then **Accept response** or leave feedback and **Request another try**. Switch back to Mia to see the outcome. |

The student home has one prominent next action and a small line naming the next locked task and tutor. Students can pause mid-task, try scripted **Ask for help**, and deliberately share a question with their tutor. Tutor views show unit progress, individual attempts and written answers awaiting review. The demo also lets tutors compare a badge with a plain progress message, and try light and dark themes.

## Where to continue

- `frontend/learn-preview/main.jsx` handles role switching, home screens, saved demo state and tutor unlocks.
- `lessons.js` contains the fictional learners and the two three-task units. `HelpChat.jsx` supplies the scripted replies. `UnitProgress.jsx` shows answer history and tutor feedback. These files sit beside this handover.
- The demo was introduced in `bf22dd6` and extended in `7f0e1a5`. The launch command is in `package.json`.

**Next conversation with Jaz and Aya:** Pick one real Maths or English unit and walk through how they would introduce it at college, what the learner should practise at home, and what work they want to see before opening the next task. Record what they say before treating any demo choice as an agreed pilot requirement.

For a live pilot, the intended direction is a separate Learn login, college email for students, tutor-only dashboards for Jaz and Aya, and progress shared securely across college and home. Real authentication, server-side access controls and storage are still to build. Personalised AI, memory of earlier conversations and Anki-style spaced practice were discussed as future possibilities. Before introducing AI memory, agree with students and tutors what is remembered, who can see it and how it can be corrected or removed.
