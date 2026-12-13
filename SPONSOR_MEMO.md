# TripBox Sponsor Memo

Amanda Tripodi · December 13, 2026 · [Live app](https://building-with-ai-f26.github.io/ast10049-tripbox/prototype/)

## Continue for 30 days

I recommend a small pilot focused on turning a messy trip camera roll into one editable booklet. A tester asked for a single combined download. On December 4, a tester used browser suggestions, made drafts, and exported a card unassisted. PostHog recorded the export at 3:54. The next question is whether TripBox saves people time on their own camera rolls. [User feedback](https://building-with-ai-f26.github.io/ast10049-tripbox/#build-4) · [Live test](https://building-with-ai-f26.github.io/ast10049-tripbox/#build-5-peer-test)

## What the tests showed

On one fictional concert set, the model grouped repeats and picked the clear selfie over blurred and thumb-blocked takes. A separate 40-photo synthetic run produced ordered drafts. A tester’s iPhone HEIC photos failed to import. I added browser decoding and retested imports and exports. [Photo-pick check](https://building-with-ai-f26.github.io/ast10049-tripbox/#build-5-photo-pick-check) · [Import fix](https://github.com/building-with-ai-f26/ast10049-tripbox/pull/38)

## Costs

- **Through Build 5** — About **28 reported builder hours** and **$25.60** allocated from my coding subscription. Verified free-model requests reported **$0** in API charges. [Build log](https://building-with-ai-f26.github.io/ast10049-tripbox/#build-log)
- **Fixed** — **$20/month** for the coding subscription, or **$60 over three months**. Budget **$0** for the existing GitHub Pages address, Render hosting, and Supabase and PostHog within their free allowances. [Render](https://render.com/docs/free) · [Supabase](https://supabase.com/pricing) · [PostHog](https://posthog.com/pricing)
- **Per completed draft** — One call to the evaluated **NVIDIA Nemotron 3.5 Super VL** free route costs **$0 for preview and prompt input and $0 for model output**. Browser review and PDF export add $0 in API fees. The OpenRouter workspace has a **$5/month cap**. [Model pricing](https://openrouter.ai/nvidia/nemotron-3.5-super-vl:free) · [Cap verification](https://github.com/building-with-ai-f26/ast10049-tripbox/blob/main/SECURITY.md#november-30-openrouter-spending-cap)

## Next 30 days and sponsor ask

For the pilot, I’ll use browser-only suggestions on real rolls and synthetic photos for hosted tests. NVIDIA’s free endpoint excludes personal data such as faces. I’ll test an on-device ranker for similar shots and compare its top picks with travelers’ premarked favorites. [Free endpoint terms](https://openrouter.ai/nvidia/nemotron-3.5-super-vl:free)

I’d budget **10 builder hours**. I’d like an introduction to a **photo-book production lead at a local print lab** to review crop, resolution, and the print-file handoff. I’ll have five travelers try TripBox on their own photos. Continue if **four of five export a booklet unassisted** and **median sorting time drops at least 30%** versus their usual process.
