# Thursday 17 December · Martin’s five-minute Learn demo

**Aim** — Ask Martin to arrange a 30-minute conversation with the council officer commissioning home tuition and a school or council colleague who reviews placements. Find out how they make decisions before investing in more features.

Open **Start Martin Demo.cmd** in this folder, or visit http://127.0.0.1:5306/pilot while the Learn server is running. Use one browser tab and fictional details only. Scroll to **Reset demo** and confirm before rehearsing or presenting. This resets the meeting preview in that browser.

## The story

1. **Jaz plans the week.** Alex is resitting GCSE Maths. He can halve an amount but sometimes confuses the discount with the final price. Use the left menu (☰ on a phone). The sun or moon changes theme. In **Subjects**, show Maths, English and Science. The latter two are short samples. The other three subjects are ideas. In **Weekly plan**, edit Maths, change 20 minutes to 25, show the suggested approach and the independent question, then **Assign to Alex**. The schedule and goal are editable. The examples and questions are fixed.
2. **Alex has a go.** Choose **View as Alex** and **Let’s begin**. Optional voice uses OpenAI credit. Try asking Laura “Why can’t I just pay £20?” The meeting route uses no avatar minutes. If showing the separate video demo, return here for the evidence. The separate session does not feed this report.
3. **Show the mistake.** With voice off, choose **Split into quarters**, tap a £20 block, then **Find the price**. Enter 20 as the price. Show the changed explanation. Try 20 again to see another approach, then enter 60. Use the on-screen controls to capture practice evidence.
4. **Check transfer.** Click **Independent check** at the top. Alex now has £68 trainers with 25% off. Enter **51** and “Half of 68 is 34. Half again is 17. I took £17 off £68.” Choose **Send to Jaz** and **Switch to Jaz’s report**. This is a fresh question without built-in assistance. We cannot verify who answered or rule out outside help.
5. **Jaz decides what happens next.** Contrast the supported practice with the new answer. Add “Alex explained the saving and the price correctly on one new example.” Set the next step to “Try a different price on Friday without the diagram.” Mark reviewed and show **Print / Save PDF**. On Overview, Sam’s missed session illustrates a separate follow-up decision. No real attendance, contact or alert is recorded.

## Close with Martin

Open **Council discussion** at the bottom. Ask “Could you introduce us to the person commissioning home tuition and someone who reviews it? Could they walk us through a recent anonymised placement and show us a blank reporting template?”

Ask what triggered the referral, who planned and supervised tuition, what happened after a missed session, and what evidence changed the next decision. Ask where AI-led practice would be unsuitable. Agree one outcome and a comparison with current practice before proposing a trial. A college trial could test engagement and tutor workload. Council acceptance and savings remain open questions.

## Review prompt for Geoff’s own Claude Code session

Please review the local Thursday meeting preview changes in frontend/learn-preview/pilot, the #alex path in frontend/learn-preview/maya/board.js, backend/scripts/pilot.cjs, the route in backend/scripts/maya-live.cjs, backend/scripts/check-meeting.cjs and the meeting launcher. Check plan and answer isolation, report accuracy, print, reset, mobile navigation, and regressions to the original board. Flag any claims stronger than the evidence. Read only. No live connections, model calls, microphone, avatar, credentials or real learner data. Give file and line references and prioritise demo blockers.

## Let Martin choose a topic

In the desktop Laura welcome window, select **Open topic** before starting video. Ask Martin for any GCSE Maths topic. Type it and press **Choose**, then start the call, or just start the call and tell Laura the topic aloud. In the voice-only browser use http://127.0.0.1:5306/board#maths and **Talk to Laura**. This uses voice credit. No avatar time is used in the browser.

Ask for a visual example and one question. Try “I’m stuck. Show me a different way.” Then “Give me a new question and let me explain my answer.” If the visual is unclear, ask for a table or a worked example. Diagrams are schematic and generated maths needs checking. This is live practice. It does not change the assigned jacket assessment or write a new report for another topic.

Review prompt for Geoff — Inspect maths.cjs, maths.js and the open-topic integration for safe expression parsing, maths accuracy, microphone and video boundaries, topic switches and layout. Use only the offline fixtures. Do not call models or start an avatar.
