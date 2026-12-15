# Review prompt for Geoff

For the latest voice-only change, include backend/scripts/writing.cjs and frontend/learn-preview/maya/writing.js. Trace “What if the jacket cost £120?”, an interruption during division, a change to 20%, a request for another method and a return to the original £80 exercise. Check the tool outputs, rounding, caption timing, interruption handling and preservation of Alex’s notes. Flag stale or premature answers. Use only local static inspection.

Review the Learn voice-only whiteboard and turn timing changes in backend/scripts/maya-live.cjs, backend/scripts/check-maya-board.cjs, frontend/learn-preview/maya/{board.js,board.css,live.js,mic.js,laura.js} and output/learn-preview/Start Whiteboard.cmd. Include untracked files. Read only. Do not launch services, run AI or make any external calls.

Check whether practice can ever start a call, whether the voice-only route can reach Laura, and whether drawing snapshots are sent only on explicit request. Trace a pause, interruption and delayed board command through both voice and video. Check timing estimates, board state, maths, accessibility and mobile layout. Report concrete issues by severity with file and line references, reproduction steps and suggested fixes. Identify any remaining checks Geoff should perform manually.
