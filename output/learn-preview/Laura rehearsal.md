# Teacher Hub Learn — Laura rehearsal

Run **Start Laura.cmd** on Geoff’s laptop. Leave the launcher open. Use the separate Learn desktop window. The older browser demo and offline file still use the local portraits.

The desktop demo needs the Wingsy project, its saved Laura selection and LiveKit settings, the Learn OpenAI test account and an internet connection. Launching checks availability. The microphone and the two live AI services start only when you choose **Start video call** and the microphone is available. Use fictional details and headphones. The voice uses OpenAI API credit. LiveKit and Beyond Presence have separate usage limits.

Try saying “Why is a quarter the same as 25 per cent?” Interrupt with “Hang on, is that what I save or what I pay?” Then ask “Can we compare the two shops?” Select **End call** when finished. The whiteboard accepts pen marks locally. Maya cannot see those marks.

The window allows five rehearsal starts across restarts. At 11.30 am UK time on 17 December 2026 a separate allocation of four presentation starts opens. A slot is recorded before asking Beyond Presence to start, including failed attempts. The timer stops the session after 165 seconds including setup. Opening an empty room does not use a slot.

The counter is local. It cannot reserve account credits against other apps or guarantee provider uptime. Check Beyond Presence before the meeting. Keep the offline Maya.html file available.

## Review prompt for Geoff

Review backend/scripts/laura, backend/scripts/maya-live.cjs and frontend/learn-preview/maya for credential isolation, one-click session startup, early speech interruption, sync of 24 kHz Marin audio with LiveKit video, session cleanup and the persistent limit across restarts. Check that other Learn modes are unchanged. Use local fixtures only. Do not call AI services or start an avatar session.
