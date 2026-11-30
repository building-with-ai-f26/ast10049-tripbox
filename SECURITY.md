# Build 3 security review

## My kind of app
TripBox is a GitHub Pages prototype that processes photos in the browser. Build 3 used a local Python server for optional OpenRouter calls. Build 4 added the hosted draft service described below. Google sign-in is live; on November 18 a real Google sign-in returned to the deployed app, and Amanda reported sign-in and sign-out working. Account-backed style-reference previews and selected style preferences are live; the style-library table uses owner-scoped RLS. Birthday storage is not implemented.

## What I checked
- On November 17, 2026, searched the local working copy's `docs/` and `server.py` text source for common secret-key markers, including Supabase secret and service-role keys. This narrow pattern search returned no matches; it is not a full secret or history scan.
- Reviewed the local AI server's request validation and local-only host/origin restrictions. Its in-memory request limit is not a sufficient public deployment control.
- Ran the JavaScript account UI, analytics and card tests. Account authentication was mocked; an OAuth callback-code suppression check passed. All six server tests passed, including loopback HTTP tests for rejected cross-origin requests and request limits; the provider response in that test was mocked.

- On November 18, checked the style-library table: RLS is enabled, three owner-scoped policies exist, and the anonymous role has no SELECT grant. An HTTP request using the publishable key without a user session returned 401 with permission denied. A rollback-only SQL test simulated the two actual user IDs and found that the second could neither read nor update the first user's synthetic row. The live app was also tested by saving a synthetic reference in the NYU account, signing out and back in, then switching to the personal account; the NYU reference was not shown there. This UI check does not replace direct adversarial API testing with both sessions.

## What I found and fixed
- The proposed Google sign-in flow could put an OAuth code in the callback URL while analytics starts. The app suppresses analytics on callback URLs including authorization codes and error details; this still needs a real browser privacy review.
- Amanda reported that a classmate completed the live phone workflow and created a draft. This was a functional check. Google sign-in was verified on the live site, and Amanda reported that sign-out also works.

- A repeat read-only anonymous HTTP request on November 18, using the publishable key without a user session, returned HTTP 401 and PostgreSQL permission-denied code 42501 for the style-library table. The actual response was saved locally as submission evidence; it does not replace a two-session adversarial API test.
- A current redesigned dashboard replay showed masked text and an account area hidden from recording. A replay of populated photo-review and typed-input areas remains to be checked.

## November 18 follow-up
- Reviewed the current repository’s Supabase migration: owner-only read, insert and update policies are defined, with no anonymous grant and an 8 MiB payload limit. This is a source review; the live settings and prior tests are described above.
- Reviewed analytics settings: input and text masking and blocking for images, canvases and marked photo regions are configured. A synthetic image and a test phrase were used in the live app, but the corresponding populated review and input moments were not located in playback, so those protections are not yet confirmed in a live replay.
- Re-ran account, card, workspace, and analytics checks against the local staged copy; these are automated checks, and the account test uses mocked authentication. They are not a full production security audit.

## Repository and dependency follow-up
- On November 18, cloned GitHub main at commit `5346ca996bb883521b1a85c0f4c87c205b6316ab` and scanned its reachable patch history for OpenAI-style, OpenRouter, Supabase secret-key and private-key-header patterns. The only OpenAI-style match was an example placeholder in `.env.example`; no other matches were found for those patterns. This is a narrow pattern scan, not proof that history contains no secrets.
- Fetched the pinned Supabase JavaScript dependency from its CDN and independently computed its SHA-384; it matched the integrity value in the app. The PostHog analytics script is loaded from a remote, unpinned URL and remains a third-party supply-chain dependency.
- On that clean checkout, six Python server tests passed after allowing a loopback port; the provider was mocked. Account, account-library, library-session, cards, workspace and analytics JavaScript tests also passed. Authentication and database service tests were mocked where indicated by the test output.

## Source review follow-up
- Searched JavaScript in the clean checkout's app and analytics source for `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, and `window.open`; no uses were found. This targeted search does not prove the absence of cross-site scripting or other vulnerabilities.
- Compared the checked-out app entry point, main app script, analytics configuration, and style-library migration to the then-current GitHub files by blob hash; they matched. Other published assets and dependencies still need review.

## Phone and cross-device check
- Amanda reported that she signed in on her phone, saved style carried over to her computer, and she added and reviewed a photo on the phone. This is a builder-reported functional check, not a direct adversarial API test or a full phone security review.

## November 19 anonymous-access recheck
- Repeated a read-only GET for the style-library revision using only the public publishable key and no user session. Supabase returned HTTP 401 with permission denied. This confirms anonymous table access was refused at the time of this test; it does not establish isolation between two authenticated users.
- PostHog's recordings page remained accessible, but the populated photo-review and typed-input moments have not been verified in playback. Do not treat replay privacy as passed until both are observed.

## November 19 published-source follow-up
- Compared Git blob hashes for the prototype HTML, analytics configuration, account, curation, reference store, account library, AI, cards and workspace scripts against current GitHub main; the inspected local copies matched. Reviewed their script origins: Supabase is version-pinned with an integrity attribute, and PostHog loads a remote unpinned script. External card links use `noopener noreferrer`. This is a targeted source review, not proof that the CDN-delivered files are safe or that all published assets have been audited.
- Session replay listed recent prototype activity, but the specific populated review and typed-input moments were not verified in playback; the privacy check remains open.

## Build 3 submission findings

- **Signed-in isolation.** In the November 19 My style screenshots, a synthetic reference appeared in the first signed-in account. After refresh, the second signed-in account showed a different saved reference and the first account's synthetic reference was absent. Together with the rollback-only SQL test described above, this supports owner isolation in the observed UI and database tests. The anonymous HTTP 401 was a separate check.
- **Deployment and storage scope.** The submitted prototype is static. Ordinary trip photos are processed in the browser. Saved style-reference previews and preferences use a Postgres row protected by RLS. Object-storage bucket controls and a public paid AI route are outside the Build 3 application flow. The optional AI server ran locally at submission.
- **Write limits and backups.** The checked-in migration caps a style-library payload at 8 MiB. A production database trigger now limits each signed-in account to 60 successful style-library writes in a one-minute window. See the November 21 verification below for the manual backup result.
- **Dependency advisory review.** The [Supabase JavaScript security page](https://github.com/supabase/supabase-js/security) showed no published repository advisories when reviewed. The app pins Supabase JS to 2.119.0 and the earlier integrity check matched. The [PostHog JavaScript security page](https://github.com/PostHog/posthog-js/security) lists a historical XSS advisory. On November 21, the CDN script identified itself as PostHog JS 1.453.2, above the advisory’s patched version of 1.57.2. A fresh temporary npm lockfile using PostHog JS 1.453.2 and Supabase JS 2.119.0 was audited and npm returned zero known advisories. This covers the npm-resolved dependency tree for those versions. The unpinned CDN can change, and separately loaded replay assets were outside this audit.

## November 21 verification

- Compared 13 live HTML, CSS and JavaScript files byte-for-byte with GitHub main at `a9e08913eea5af95f942c1343cf960385dea49af`. All matched. A filename-only scan of 39 tracked text files and the 13 live files returned no matches for the six assignment key patterns. Actual private key values were unavailable for exact matching.
- Re-ran six JavaScript suites and six Python tests against `95e7b45`. All passed. Account and database services and the AI provider were mocked where applicable.
- A read-only manual export of production completed on November 21. The local archive was readable, had owner-only permissions, and listed the TripBox style-library data and row-level security entries. A restore was not tested. The archive is kept outside the repository.

## November 21 write limit and replay follow-up

- Tested the rate-limit migration in a local PostgreSQL engine. It accepted 60 writes and rejected write 61 with the PostgREST 429 error code, preserved the existing revision on rejection, ignored attempted counter overrides, and reset after the window elapsed. A second authenticated account retained a separate quota and could not read the first account’s row. The trigger is enabled in production and row-level security remains enabled. The burst test ran locally.
- In a desktop replay of the live prototype, the synthetic trip name was hidden at the input event and the populated review gallery hid the synthetic image. Phone playback and the real OAuth callback remain open.

## Open verification

- Verify phone events and replay masking, and privacy during a real OAuth callback.
- Test restoration in a separate environment. Direct signed-in API isolation and existing-browser style import remain unverified.
- Continue the production abuse review for the hosted AI service. The workspace spending cap is documented below.

## November 28 hosted AI preparation

- The Render health endpoint responded successfully. The status endpoint reported that the model key still needs configuration at the time of the check.
- AI drafting requires a user action and sends numbered JPEG sheets through Render to OpenRouter. The app bounds payload size and photo count, checks the browser origin, and validates group membership and output IDs before applying a draft. The render service reads its provider key from its environment.
- Hosted mode only accepts free model variants, uses a cooldown, allows one in-flight call, and limits calls per running process. The local counter resets on a free Render restart. OpenRouter applies its separate free-account limits. The origin check is a browser rule rather than authentication.
- Synthetic model-response tests checked a multi-sheet draft and the local exports. After Amanda set the key privately, Render deployed main at `e7c61ba`. The live prototype completed real free-model drafts with six and 40 synthetic photos. A production abuse review and physical-phone checks remain open.

## November 30 OpenRouter spending cap

- OpenRouter enforces a hard **$5 USD monthly credit budget** for the TripBox workspace. This is a shared limit across the workspace’s API keys. It resets on the first of the month at midnight UTC. OpenRouter rejects workspace requests once the budget is reached. The existing $4 daily budget also applies. [OpenRouter workspace budget documentation](https://learn.openrouter.ai/courses/openrouter-for-admins/set-up-workspaces)
- Saved the budget and reloaded the OpenRouter workspace settings on November 30, 2026. The dashboard still showed **Monthly** and **$0.00 / $5.00** in current period spend.
- Local AI picks read `OPENROUTER_API_KEY` from the environment or a private `.env` file. Use a key from the TripBox workspace for the workspace cap to apply. The key entry in the local setup returned HTTP 401 during verification, so a local model run remains unverified.
- A separate hosted check returned a valid draft from the free model for a synthetic JPEG after the budget save. The hosted response included picks for all four formats.
