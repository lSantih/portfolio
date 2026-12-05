# Current handoff — automation showcase
Continue the third-session codebase. Premium dark architectural portfolio for web development and AI automation in Argentine Spanish. Preserve existing city, gallery, commercial sections and native scrolling. The owner plans to replace fictional websites with real work; unfinished concept previews and the project dialog are intentionally deferred. Current task: automation showcase only. Read START_PROMPT.md for scope.

## Current code state
- app/page.tsx mounts Hero, Projects, Process, Pricing, Faq and Contact. Insert Automations after Projects.
- lib/site.ts already defines six typed automation cases with titles, descriptions, before/after copy.
- Existing Three.js, R3F and Drei dependencies; app/globals.css contains the theme.
- references/03-automations.jpg shows the approved cinematic large-format approach.
- City performance is user-reported smooth in latest export; do not regress it. No independent runtime tests performed for this package.
- Keep all demonstrations honestly labelled, no fictitious client outcomes.

## Backlog / historical technical context


1. City composition and visible life. Latest screenshot shows headline overlapping ITBA, tight labels, tight crop and weak fade. Preserve the current smooth rendering. Earlier user reported severe lag; latest user reports smooth rendering. The following performance observations refer to the older export and must be rechecked before changes. Code currently has dense mesh (~90k vertices), pixel ratio up to 2, expensive fragment shader (~13 texture reads), continuous RAF and DOM label updates. Time delta capped at 50ms may slow animations at low FPS. Train exists (four cars), radial shader pulse and window variation exist, road cars absent. These are static code observations, not profiled bottlenecks. Profile before/after; consider adaptive DPR, lower geometry density, precomputed masks, cheaper shader, offscreen pausing, independent animation time, label update throttling. Improve train visibility, route-following pulses and add small road vehicles where convincing. Preserve depth/anchors and visual fidelity, reduced-motion/static fallback. Reference `references/01-hero.jpg`, coordinate guide `references/city-grid.webp`. No new depth estimation unless needed. Do not claim full 3D from a single depth map.
2. Automations: `references/03-automations.jpg`; six equal large-format cinematic cases using `lib/site.ts` data. One active at a time, no auto-advance, automatic before-to-after narrative, distinct geometry per scene (phone/messages, calendar/appointments, invoices/extraction, tickets/sorting, stock/orders, content/draft). Shared canvas with lazy mounting and offscreen pausing is a candidate, not a requirement. No technical dashboards, run buttons, input forms, generic repeated modules or debugging controls. Meaningful visible animation, short Spanish copy, accessible gallery controls. Add #automatizaciones.
3. About/ITBA: `references/04-itba.jpg`; detailed architectural model, automatic physical assembly once on entering viewport, stays assembled, gentle pointer interaction, no slider/replay/percentage. Add #sobre-mi. Match hero architectural materials.
4. Integrate, test mobile, reduced motion, navigation, performance, and build. Existing price values and commercial sections are already established; don't rewrite gratuitously.



Current scope overrides historical tasks. Implement automations only; other items remain future work.
