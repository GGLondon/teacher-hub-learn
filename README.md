# Teacher Hub Learn

This is the standalone local Learn project. Open this directory as the workspace for future development. Teacher Hub does not have to be running. The original Thursday demo is still available through the existing Laura shortcut. Keep the two video demos closed when using the other one.

## Thursday 17 December 2026 at noon UK time

Double-click **Start Learn.cmd** in this folder. Use headphones and fictional details. Have option 3 available before the meeting.

1. **Laura video** opens a desktop window. Wait for availability before starting the call. Ask Laura why a quarter equals 25 per cent. Interrupt to ask whether £20 is the saving or the price. Ask to compare the two shops. End the call. Try asking Laura to write out the discount on a £120 jacket.
2. **Whiteboard** opens http://127.0.0.1:5306/board for Alex. It works locally before you choose Talk to Laura. Try taking away a quarter, entering £60 and comparing the offers. Shop B saves £2 more. This mode uses voice only. Drawings are shared only via Show Laura my working.
3. **Offline Laura** opens output/learn-preview/Maya.html with recorded audio and local portraits. No server, account or internet needed.
4. **Jaz** opens http://127.0.0.1:5286/learn/?as=jaz for the college walkthrough. See frontend/learn-preview/HANDOVER.md for Alex, Jaz, Mia and Aya. The separate port gives this copy its own browser progress. Old progress remains on the original browser origin. The pilot and voice demos do not exchange progress.
5. **Portrait comparison** uses http://127.0.0.1:5306/ for live voice with local portraits.

If video is unavailable use option 2. If the network fails use option 3. Opening the whiteboard does not start a call. Allow microphone access for the new origin if prompted. Live voice uses OpenAI credit. Laura also uses Beyond Presence and LiveKit. Check output/learn-preview/Laura rehearsal.md for the local limits. Both installations use the same Windows counter. This does not guarantee provider minutes.

## Development

Use Node 22 from the project root. Run npm ci on a fresh checkout. npm run dev:learn starts the pilot. npm run build builds the React pilot only. npm run voice starts the local voice server. npm run build:laura compiles the video adapters without launching them. npm run laura opens the desktop app on port 5316. npm run build:offline regenerates the recorded lesson.

Voice needs OPENAI_TEST_API_KEY in the environment or backend/.env.ai-test. Never commit it. Video still uses the Wingsy Electron installation and its saved provider settings on this Windows account. WINGSY_ROOT can point to that installation. Local references, build outputs, secrets and test files under tmp are excluded from Git. No cloud deployment or shared sign-in is configured.

Run node backend/scripts/check-pilot.cjs with the pilot running, npm run test:board with the voice server running, and node backend/scripts/laura/check.cjs after building the adapters. The browser tests require Edge. They use local fixtures and recorded playback. They cannot establish live quality or provider availability.

## Review prompt for Geoff

Review this standalone Learn repository read-only. Compare the launch paths, asset coverage, test fixtures and local counters with the original Teacher Hub preview. Check the new ports, dependency lock, treatment of browser progress, credential isolation, offline fallback, and protection of the Thursday allowance. Report issues in order of severity with file locations. Do not read secrets, make network calls, start an AI or avatar session, change files or consume a slot.
