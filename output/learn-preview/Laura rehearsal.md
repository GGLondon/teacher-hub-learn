# Teacher Hub Learn — Laura rehearsal

For the online demo, sign in at [Teacher Hub Learn](https://teacherhublearn.com) and choose **Continue as Alex**. **Talk to Laura** starts voice only. For live video choose **Start video call** and confirm. Two online starts unlock on 17 December 2026 at 11.30 am UK time and expire at midnight. Refresh the page if it was open before deployment. For the desktop backup, run **Start Laura.cmd** on Geoff’s laptop. Leave the launcher open. Use the separate Learn desktop window. The older browser demo and offline file still use the local portraits.

The desktop demo needs the Wingsy project, its saved Laura selection and LiveKit settings, the Learn OpenAI test account and an internet connection. Launching checks availability. The microphone and the two live AI services start only when you choose **Start video call** and the microphone is available. Use fictional details and headphones. The voice uses OpenAI API credit. LiveKit and Beyond Presence have separate usage limits.

Try saying “Why is a quarter the same as 25 per cent?” Interrupt with “Hang on, is that what I save or what I pay?” Then ask “Can we compare the two shops?” Select **End call** when finished. The whiteboard accepts pen marks locally. Laura cannot see those marks.

The window allows five rehearsal starts across restarts. At 11.30 am UK time on 17 December 2026 two desktop presentation starts unlock alongside the two independent online starts. A slot is recorded before asking Beyond Presence to start, including failed attempts. At 165 seconds including setup Learn stops video and continues by voice. A video drop also switches to voice automatically. Keep talking when the Voice only badge appears. The same microphone and whiteboard stay active. Press End call when finished. The voice connection has a 15-minute maximum in total and uses OpenAI credit. An internet outage or voice-service failure can still end the call. Opening an empty room does not use a slot.

The desktop counter is local. The online counter is held in Learn’s Supabase database. It cannot reserve account credits against other apps or guarantee provider uptime. Check Beyond Presence before the meeting. Keep the offline Maya.html file available.

## Avatar diagnostics

The standalone video app appends event metadata to `tmp/laura-diagnostics.jsonl` during calls. Group by session and speech, then use turn to identify each generated reply. A whiteboard action may trigger another reply for the same speech. Check reply.end, writing.tool, board.tool, interrupt and audio.heard together. The local log excludes recordings, captions, written answers and tool arguments.

For audio.heard, endpointMs estimates the wait from the last above-threshold microphone packet to the speech-stop notification. ReplyMs (stored as `replyMs`) runs from that notification to first incoming audio, including network and any board work. AvatarMs (stored as `avatarMs`) covers the time until audible return audio is detected. Missing values are unknown. Repetition flags compare generated captions, including phrases of five consecutive words. A match can be intentional or interrupted before playback.

## Review prompt for Geoff

Check the avatar diagnostics with special attention to missing timings, interruptions, multiple replies after a board change, and whether any user content can reach the log. Inspect backend/scripts/laura/check-diagnostics.cjs and the avatar fixture. Keep all tests offline.

Review backend/scripts/laura, backend/scripts/maya-live.cjs and frontend/learn-preview/maya for credential isolation, one-click session startup, early speech interruption, sync of 24 kHz Marin audio with LiveKit video, session cleanup and the persistent limit across restarts. Check that other Learn modes are unchanged. Use local fixtures only. Do not call AI services or start an avatar session.

## If a call ends unexpectedly

Leave the call ended. No extra start is needed to inspect the evidence. In tmp/laura-calls.jsonl group rows by start (UTC epoch milliseconds). The firstStop field gives the first observed stop signal, including video-only stops. Look for voice.continued and voice.playback after this signal. These indicate fallback and locally scheduled audio. Later rows can reflect cleanup. Compare reserved and voice.ready to distinguish setup time from conversation time. Cross-check tmp/laura-diagnostics.jsonl by session timestamp for the last speech event and any voice errors.

- timer.avatar means Learn reached its local time allowance. timer.setup means the initial connection never became ready in time.
- avatar.clear.failed means the interruption request failed. avatar.left indicates a lost video or audio track. avatar.disconnected means the LiveKit room disconnected. The latter two alone cannot establish a provider limit.
- voice.closed or voice.error came from the upstream voice connection. local.closed or socket.closed alone may be ambiguous. Code 4000 is Learn’s explicit local close.
- user.hangup, page.exit and window.close describe local actions.

Review prompt for Geoff’s Claude Code session — Check the call-end logging changes in desktop, preload, diagnostics, maya-live and live.js. Verify event order, no raw error strings or personal content in new logs, no change to slot limits and no live calls. Use only local simulated events.

Review prompt for Geoff — Check the Learn-only empty-room timeout adjustment, the unchanged video budget, audio handover, interruption behaviour, explicit hang-up and the mocked tests in backend/scripts/laura/check.cjs. Use fixtures only and leave Molly unchanged.

## Whiteboard rehearsal

Try “Switch to geometry and give me an area question.” Expect a labelled rectangle and a question. Answer it, then ask “Can you draw a triangle with two known angles and one missing angle?” The diagrams are schematic. Ask for the discount exercise again or use Back to exercise. Use voice-only for testing.

Review prompt for Geoff — Check the desktop percentage module import, bounded continuation after a spoken offer, genuine question pauses, geometry labels, caption fallback and interrupt handling. Run local fixtures only. Do not start a call or invoke any model.
