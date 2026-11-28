# Build 4 · Test & Improve

Due Monday, November 30, 2026 at noon New York time. The [public Build 4 log](https://building-with-ai-f26.github.io/ast10049-tripbox/#build-4) is the submission record.

## What shipped

[PR #27](https://github.com/building-with-ai-f26/ast10049-tripbox/pull/27) fixed review position, added a direct path from picks to drafts, and explained how to use original photos for Instagram. [PR #28](https://github.com/building-with-ai-f26/ast10049-tripbox/pull/28) added tester feedback. [PR #29](https://github.com/building-with-ai-f26/ast10049-tripbox/pull/29) documented the link and replay checks. [PR #30](https://github.com/building-with-ai-f26/ast10049-tripbox/pull/30) added photo import previews and a clear count, labeled gallery pagination, and clarified the similar-shot review message. Commits landed on November 25, 26, and 28 in New York time.

## Track B evidence

Amanda reported three testers. Two November 25 replays were reviewed. Amanda confirmed that the November 28 tester was outside class, worked without coaching, and received the recording notice. That tester saw a disabled model-powered AI control and repeated scenes in automatic suggestions. They wanted photos visible after import, one booklet for all outputs, and Shutterfly for the book and frame. The likely 5:25 p.m. New York time replay shows two launches from the Product Page. The later findings come from the tester’s feedback. A masked screenshot of the replay and synthetic before-and-after screenshots were saved for submission.

A desktop and phone-sized Chrome comparison reproduced the empty file-picker message after 40 imports and verified the new count and thumbnails. A second batch brought the visible total to 42 and identified one unreadable file. Screenshot crops from the reported repeated scene exceeded the browser matcher’s similarity cutoff.

## What changed in PRD v4

AI should pick, group, and order photos for the first draft using visual quality, style examples, and a mix of people and scenery. Review comes after the draft. The combined booklet and Shutterfly print workflow are product requirements.

## Work and spend

Amanda supplied the test feedback and product decisions. Codex reproduced the issues, implemented the shipped fixes, and ran local and deployed browser checks. Amanda reported about five hours. The estimated allocation from the previously reported $20 monthly subscription is about $5. Additional spend remains unconfirmed. The December 1 pod check-in is a separate assignment.
