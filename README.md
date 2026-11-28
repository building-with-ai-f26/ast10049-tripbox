# Tripbox

> Your trip, your taste, your favorite memories—sorted for sharing and keeping.

Tripbox helps turn camera-roll chaos into favorites for Instagram posts, Stories, photo books, and frames, without changing your original photos.

- **Builder:** Amanda Tripodi
- **Product page, living PRD, and build log:** [Visit Tripbox](https://building-with-ai-f26.github.io/ast10049-tripbox/)
- **Interactive prototype:** [Try Tripbox in your browser](https://building-with-ai-f26.github.io/ast10049-tripbox/prototype/)
- **Repository:** [ast10049-tripbox](https://github.com/building-with-ai-f26/ast10049-tripbox)

## Try the core workflow

1. Add your trip photos. Add style references in **My style** if you have past favorites.
2. When AI is available, allow preview sharing and choose **Create AI draft**. The model reviews up to 60 photos and six style references and returns ordered drafts for posts, Stories, a photo book, and frames.
3. Review and adjust the draft, or use the browser suggestions and manual review tools.
4. Choose **Download booklet (PDF)** for one copy of the drafts. For print, download the numbered book JPEGs or a frame JPEG and open the corresponding Shutterfly editor.

Trip photos and working selections stay in the current tab and clear on refresh. Saved account style references can be reused. The browser creates the booklet and the print downloads.

## Make postcards, thank-you notes, and invitations

1. Keep a photo in **Review picks**, then open **Make a card**.
2. Choose Postcard (6 × 4), Thank-you note (7 × 5), or Invitation (5 × 7).
3. Choose a kept photo and edit the heading/message. The preview preserves the whole photo.
4. Download the PNG; use **Copy card text** for editable text in another service.
5. Open the Canva template or Shutterfly cards link, sign in there, and upload manually.

Exports are 1800 × 1200, 2100 × 1500, or 1500 × 2100 pixels respectively, matching the listed sizes at 300 pixels/inch. They contain flattened text and have no bleed or mailing back. Check resolution, margins, and vendor templates before ordering. To edit separate elements in a provider, upload the original photo and paste the copied text into its template instead. Card text clears on refresh; download before leaving.

**No direct account connection is configured.** The links do not transmit photos, copy messages into provider accounts, order prints, or send invitations. Direct Canva OAuth requires a registered developer integration; Shutterfly currently uses manual upload. The card studio works on GitHub Pages as well as locally, with no additional model/API charge.

## AI and publishing

GitHub Pages serves the UI. The public app checks the separate Render backend for model access. In the AI workflow, the user approves a one-time request with small previews. The backend sends the request to OpenRouter and checks that every photo is accounted for and that ordered selections use valid group winners. Hosted mode accepts free model variants, and manual suggestions and drafts are available from the browser.

Shutterfly receives files when the user uploads them in its editor. The app creates a draft booklet PDF and separate JPEGs for the Shutterfly workflow.

The prototype includes responsive layouts, labeled controls, visible keyboard focus, status announcements, and reduced-motion support. In photo review, use **K** to keep, **S** to skip, **U** to undo, arrow keys to move, and **Escape** to close. Full keyboard, screen-reader, contrast, and mobile usability testing is still needed; these features are not a claim of complete accessibility.

## Run locally with OpenRouter

Use Python 3.10+ and a modern browser. No pip/npm dependencies are required.

1. Clone the repository (or pull your existing checkout).
2. If `.env` does not already exist, copy `.env.example` to `.env`.
3. Put your OpenRouter key after `OPENROUTER_API_KEY=` in `.env`. Never commit it or paste it into browser code.
4. Run the local server:


```sh
git clone https://github.com/building-with-ai-f26/ast10049-tripbox.git
cd ast10049-tripbox
python3 server.py
```

Open [the product page](http://127.0.0.1:8000/) or [the prototype](http://127.0.0.1:8000/prototype/). Stop with Ctrl+C. Restart after editing `.env`.

For the AI workflow: import a small JPEG/PNG batch, check the preview-sharing permission box, click **Ask AI for Post picks**, review the suggestions, then create drafts. Requests use the first 12 non-skipped photos in import order. The number of Post photos requested determines the AI count, capped at 6. Errors preserve your existing picks.

The default model is free at the provider’s listed token price; rate limits and availability still apply. The app has no paid fallback. You can change `OPENROUTER_MODEL` in `.env`, but check the new model’s image support and price first. `.env` stays outside GitHub Pages. `server.py` binds only to 127.0.0.1, serves only `docs/`, caps requests at 6 MB/800 output tokens, and permits one active request and 20 calls per server start. These controls do not replace a provider spending limit.

For the public-style static demo without AI, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs`.

## Build 2 status and evidence

The implementation includes the local AI endpoint, response validation, consent, PostHog on both surfaces, PRD v2, and local setup instructions. See [verification and remaining tasks](tests/build-2-verification.md) and [the Build 2 checklist](journal/build-02-plan.md). Implementation does not by itself prove the real model succeeded or that dashboard events/replay were received.

PostHog collects pageviews, masked click autocapture, `clicked_try_product`, and AI start/complete/failure events. Photo areas and input values are excluded from replay. The `phc_` project token in `docs/analytics.js` is public by design; the OpenRouter key is private. Pageviews, clicks, named launch/AI events, and masked replay playback were verified November 12. The private [Build 2 evidence dashboard](https://us.posthog.com/project/721209/dashboard/2344126) contains received test events. A dashboard screenshot is saved for submission; outside user evidence remains pending.

## Verification

```sh
python3 -m unittest discover -s tests -v
node --check docs/prototype/ai.js
node --check docs/analytics.js
node tests/test_analytics.cjs
node tests/test_cards.cjs
git diff --check
```

Tests reject oversized batches, remote image URLs, invalid IDs, and malformed AI selections. Follow the browser and PostHog checks in the verification notes for end-to-end evidence.

## Project map

| Path | Purpose |
| --- | --- |
| [`docs/index.html`](docs/index.html) | Public product page, living PRD, screenshots, and build log |
| [`docs/prototype/`](docs/prototype/) | Runnable HTML, CSS, and JavaScript prototype |
| [`server.py`](server.py) | Local-only OpenRouter backend; reads ignored `.env` |
| [`docs/prototype/cards.js`](docs/prototype/cards.js) | Local card previews, PNG exports, and provider handoffs |
| [`docs/prototype/ai.js`](docs/prototype/ai.js) | Consent, preview request, and editable AI picks |
| [`docs/analytics.js`](docs/analytics.js) | Public PostHog configuration and replay masking |
| [`docs/prototype/curation.js`](docs/prototype/curation.js) | Local photo matching and selection logic |
| [`docs/prototype/reference-store.js`](docs/prototype/reference-store.js) | Browser storage for saved style references |
| [`AGENTS.md`](AGENTS.md) | Coding-agent rules and project context |
| [`tests/`](tests/) | Verification and user-feedback guidance |
| [`Intent.md`](Intent.md), [`Plan.md`](Plan.md), [`journal/`](journal/) | Planning and build notes |
| [`SPONSOR_MEMO.md`](SPONSOR_MEMO.md) | Course sponsor memo |

Edit the prototype directly in `docs/prototype/` so future changes are included in the GitHub Pages deployment.

## Build 2 builder report — November 15

Amanda reported 5 hours and a $20/month coding subscription. Estimated allocation: ~$5/week using a four-week month (~$1/hour at 5 hours/week); this is not measured token spending. Verified free OpenRouter calls reported $0. Builder feedback: the workflow works well, but picks need to understand personal preferences better. Measured real-trip comparison, outside feedback, learning practice, and Icerynk submission remain pending.

## Render deployment

The free Render service runs `python server.py` and uses `/healthz` for health checks. Set `OPENROUTER_API_KEY` privately in Render’s environment settings. The GitHub Pages origin can request `/api/status` and `/api/draft`. The prototype’s `tripbox-draft-api` meta element identifies the deployed backend.
