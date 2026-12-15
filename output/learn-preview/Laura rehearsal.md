# Teacher Hub Learn — Laura rehearsal

Run **Start Laura.cmd** on Geoff’s laptop. Leave the launcher open. Use the separate Learn desktop window. The older browser demo and offline file still use the local portraits.

The desktop demo needs the Wingsy project, its saved Laura selection and LiveKit settings, the Learn OpenAI test account and an internet connection. Launching checks availability. The microphone and the two live AI services start only when you choose **Start video call** and the microphone is available. Use fictional details and headphones. The voice uses OpenAI API credit. LiveKit and Beyond Presence have separate usage limits.

Try saying “Why is a quarter the same as 25 per cent?” Interrupt with “Hang on, is that what I save or what I pay?” Then ask “Can we compare the two shops?” Select **End call** when finished. The whiteboard accepts pen marks locally. Laura cannot see those marks.

The window allows five rehearsal starts across restarts. At 11.30 am UK time on 17 December 2026 a separate allocation of four presentation starts opens. A slot is recorded before asking Beyond Presence to start, including failed attempts. The timer stops the session after 165 seconds including setup. Opening an empty room does not use a slot.

The counter is local. It cannot reserve account credits against other apps or guarantee provider uptime. Check Beyond Presence before the meeting. Keep the offline Maya.html file available.

## Avatar diagnostics

The standalone video app appends event metadata to `tmp/laura-diagnostics.jsonl` during calls. Group by session and speech, then use turn to identify each generated reply. A whiteboard action may trigger another reply for the same speech. Check reply.end, writing.tool, board.tool, interrupt and audio.heard together. The local log excludes recordings, captions, written answers and tool arguments.

For audio.heard, endpointMs estimates the wait from the last above-threshold microphone packet to the speech-stop notification. ReplyMs (stored as `replyMs`) runs from that notification to first incoming audio, including network and any board work. AvatarMs (stored as `avatarMs`) covers the time until audible return audio is detected. Missing values are unknown. Repetition flags compare generated captions, including phrases of five consecutive words. A match can be intentional or interrupted before playback.

## Review prompt for Geoff

Check the avatar diagnostics with special attention to missing timings, interruptions, multiple replies after a board change, and whether any user content can reach the log. Inspect backend/scripts/laura/check-diagnostics.cjs and the avatar fixture. Keep all tests offline.

Review backend/scripts/laura, backend/scripts/maya-live.cjs and frontend/learn-preview/maya for credential isolation, one-click session startup, early speech interruption, sync of 24 kHz Marin audio with LiveKit video, session cleanup and the persistent limit across restarts. Check that other Learn modes are unchanged. Use local fixtures only. Do not call AI services or start an avatar session.
