# Review prompt for Geoff

Check the visual percentage methods in percentage.mjs, writing.js and board.js alongside the teach_percentage tool in backend/scripts. Trace halving £80 twice, confusing £20 saved with £20 paid, a second wrong answer, spoken versus typed answers, and switching to 15% off £120. Verify that the teaching prompts preserve the current numbers and the original exercise. No calls to live services.

Check the returning-student opening. Alex speaking or typing first should cancel the one-second greeting timer. Verify the 300 ms silence setting and 400 ms fallback, and that Laura avoids self-introductions and invented lesson memories.

Check the latest Laura turn-taking changes in backend/scripts/maya-live.cjs, frontend/learn-preview/maya/live.js and backend/scripts/laura/diagnostics.cjs. Trace pauses, interruptions, silent tool calls and calls after speech. Check the fallback to the original silence detector, false positives in maths concept matching, and the separate voice-only timing estimates in tmp/laura-voice.jsonl. Use static inspection and local fixtures only. Do not start live sessions.

For the latest voice-only change, include backend/scripts/writing.cjs and frontend/learn-preview/maya/writing.js. Trace “What if the jacket cost £120?”, an interruption during division, a change to 20%, a request for another method and a return to the original £80 exercise. Check the tool outputs, rounding, caption timing, interruption handling and preservation of Alex’s notes. Flag stale or premature answers. Use only local static inspection.

Review the Learn voice-only whiteboard and turn timing changes in backend/scripts/maya-live.cjs, backend/scripts/check-maya-board.cjs, frontend/learn-preview/maya/{board.js,board.css,live.js,mic.js,laura.js} and output/learn-preview/Start Whiteboard.cmd. Include untracked files. Read only. Do not launch services, run AI or make any external calls.

Check whether practice can ever start a call, whether the voice-only route can reach Laura, and whether drawing snapshots are sent only on explicit request. Trace a pause, interruption and delayed board command through both voice and video. Check timing estimates, board state, maths, accessibility and mobile layout. Report concrete issues by severity with file and line references, reproduction steps and suggested fixes. Identify any remaining checks Geoff should perform manually.
