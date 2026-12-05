# Decisions
- Preserve existing Next.js project and commercial components; extend instead of restarting.
- Current pass prioritizes the missing projects gallery. City performance, automations and ITBA remain separate tasks.
- V19 screenshots establish direction, not implementation limits. Agent retains autonomy over exact techniques.
- Avoid new image generation unless essential; reuse local concept assets.
Append consequential decisions and concise rationale here as they are made.

## Projects gallery (session 3)
- **Real DOM + CSS 3D, no WebGL.** Previews are live HTML so the active one stays sharp at any size and costs nothing when idle. Three/R3F are not used by the gallery.
- **One CSS variable drives the stage.** `--p` (fractional position) on `.gallery-stage`; every card derives translate/rotate/shade from `--i - --p` in `app/globals.css`. Dragging writes `--p` straight to the DOM (no React re-render per frame); releasing restores the transition.
- **Row, not a loop.** Four screens in a line with disabled arrows at the ends. A circular carousel needs teleporting cards and hides where you are; a row matches the reference and keeps position obvious.
- **Concave arrangement** (neighbours face the centre, inner edge tucked behind the active card) with real depth sorting via `preserve-3d`, as in the reference.
- **Virtual canvas for previews.** Inside `.concept-canvas`, Tailwind's `--spacing` and `--text-*` are redefined in container units: 1 spacing unit = 4 design px of a 1280px page (480px page when the frame is narrower than 36rem). Concepts are written with ordinary Tailwind classes and scale with their frame, with a real compact layout on phones via `@xl:` container variants. `fs-<n>` is a custom utility for off-scale font sizes.
- **Fold aspect lives in CSS** (`.concept-fold`: 4/5 compact, 16/10 wide) so card height, layout and scale switch together from a single container query.
- **No hijacked scrolling.** `touch-action: pan-y` keeps vertical page scroll native; only horizontal-dominant wheel gestures move the gallery. No auto-advance.
- **Expanded view = native `<dialog>`** (focus trap, Escape and focus return for free). It shows the same live preview larger, scrollable, with one extra section per concept, plus an honest description and a CTA that pre-selects the matching plan in the contact form.
- **Concepts are labelled as concepts** in the caption, the browser bar (`.demo`, never linked) and the dialog note. `Project.status`, `href` and `image` exist so a real project can be added from `lib/site.ts` alone.
- **Concept palettes are scoped tokens** (`.concept-<id>` sets `--c-*`, exposed as `bg-c-bg`, `text-c-ink`…) so the portfolio theme stays untouched. Norte uses a sans headline on purpose so the four concepts do not share a typographic voice.

## Session 4 scope
- Retain the existing gallery and city engine; finish the three unregistered concepts and implement the planned expanded view. Native dialog is a candidate, not mandatory. Latest city performance improvement is user-reported, not independently measured.

## Updated owner priority
- Supersedes previous session scope: defer fictional website concepts and dialog; preserve existing gallery for eventual real projects. Build automation showcase now, with independent scene registration and persistent incremental notes.

## Automation showcase (session 5)
- **One shared WebGL canvas, overlaid on the active card only.** The DOM track of six equal cards slides horizontally; a single R3F `<Canvas>` sits above the active card's visual slot and swaps scenes (fade out → remount scene → fade in). One GL context for the whole section, never one per card.
- **Lazy and paused.** The canvas chunk (three/R3F/drei) loads via `next/dynamic` only when the section is within ~400px of the viewport. Frameloop is `always` only while the section is on screen, the tab is visible and the active scene is still playing; otherwise `demand`. Once a scene reaches its final state (≈7s) rendering stops completely, so the city hero never competes with it.
- **Scenes are timeline functions.** Each scene reads a shared clock `t` (seconds, accumulated only from rendered frames, so it pauses offscreen) and maps it through `seg()`/easing to transforms. No loops: every scene ends in a readable resting state. A gentle camera dolly is part of each timeline and also stops.
- **Reduced motion** renders the same scene directly at its final state (clock starts past the end, demand frameloop). **No WebGL / context failure** shows a DOM poster built from per-case before/after items; inactive peek cards use the same poster.
- **Registry for future cases.** `components/automations/scenes/index.ts` maps case id → `{ Scene, duration, camera }`. A new real case only needs a `lib/site.ts` entry plus poster items; registering a scene is optional (falls back to the poster).
- **Materials:** RoundedBox geometry with clearcoated physical "dark glass" and matte paper, lit by a frames=1 Lightformer environment (no HDR download), soft contact shadows and a fading floor grid. No transmission (avoids an extra render pass), no bloom, warm `--warm` is the only "resolved" accent, cool `--cool` marks in-progress.
- **Text in scenes uses local Geist TTF** (`public/fonts`, copied from the Geist family) so troika does not fetch a CDN font.
- Navigation: arrows, indicator bars, ArrowLeft/Right/Home/End, horizontal swipe (pan-y kept native) and horizontal trackpad wheel. No auto-advance.

## Session 7 — playback fix
- **Root cause of "animations not playing":** the clock started when 15% of the whole gallery intersected. On desktop the section heading fills the first ~500px, so the ~7s timeline mostly ran while the stage was still below the fold; users arrived at the resting state. Playback was correct in isolation.
- **Playback is gated on the stage itself.** An IntersectionObserver on the canvas overlay plays when ≥60% of the stage (or of the viewport, if taller) is visible and pauses below 30% (hysteresis). The clock only advances in frames rendered while `running`; the first frame after a pause adds no time.
- **Every selection replays.** The gallery keeps `{index, gen}`; `gen` increments on each change and the scene is keyed by `id:gen`, so A→B→A always restarts A, even within the swap delay.
- **Frameloop is a controlled Canvas prop** (`always` only while running and not settled for the current play key) instead of being set imperatively from inside the scene.

## Facturas y datos (session 7)
- **Desk-level 3/4 view, paper as the protagonist.** Unlike the upright phone (ventas) and the top-down planner (turnos), this scene is a physical desk: a messy pile, a scan bed with a gantry, a leaning ledger. Paper uses the matte `paper` material so it reads as a physical object against the glass UI pieces.
- **The scan is real light.** The gantry carries an additive light sheet, a line on the paper and a cool `pointLight` whose intensity follows the sweep, so the sheet is actually lit as the beam passes. Field highlights fire at the exact moment the beam crosses each field (inverse of the sweep easing).
- **Extraction is a physical hand-off.** Each highlighted field peels off as a cool glass chip, slerps from flat to the ledger's orientation along an arc, and the ledger cell pops when it lands. Ledger targets are precomputed from a fixed matrix (the ledger only animates before the first chip).
- **Spatial reorganisation as outcome.** Scanned sheets are squared into a neat archive stack behind the bed; the messy pile disappears. Resting state: empty bed, neat stack, three warm rows and "Registro listo".

## Tickets y seguimiento (session 7)
- **A sorting line, not a list.** Inbox tray → moving belt (slats driven by an integrated belt offset that coasts to a stop) → overhead reader → diverted into three lanes. Priority is spatial: Urgente is the lane closest to the viewer, Baja the farthest.
- **Classification is a light event.** The reader's additive cone, lens and a coloured `pointLight` take the category colour of the ticket under it at that instant; the ticket's stripe and tag appear at the same moment. Lane entry pads flash the same colour as each ticket enters.
- **Tickets are `raised` (lighter) slabs** on `recess` lanes for legibility; the scene adds one soft key light because the composition is low-contrast without paper. Flat floor labels must be wrapped in a `rotation-x={-π/2}` group (`Label` has no rotation prop).
- Resting state: 2 tickets queued per lane, urgent ones carry a warm "Asignado" badge (replacing the ticket number) and the urgent lane gets a warm edge line.

## Pedidos y stock (session 7)
- **Physical goods carry the relationship.** Product boxes on a shelf use matte `paper` (light, tangible); cartons use `warmDeep` (reads as kraft); UI pieces stay glass. The same box visibly leaves the shelf and lands in the carton, so "order ↔ stock" needs no diagram.
- **Sync thread.** Each slip draws a cool `TubeGeometry` thread to its bay label (`setDrawRange` progress plus a travelling pulse); the bay count flips (two pre-rendered labels, scaleY swap) as the thread lands, then the boxes fly. Threads fade once the carton closes.
- **Cartons fold shut** with hinged flaps (back then front). The bay that drops to 1 unit raises a warm "Reponer pronto" above its stack; the inventory panel ends on "Inventario al día".

## Contenido asistido (session 7)
- **Editorial proof on a stand.** Loose paper notes lie on the desk; an upright portrait proof sheet is the stage. Cool editorial guides (margins, centre column, baselines) draw onto the sheet first and retract at the end — the composition step is visible, then gets out of the way.
- **Each note becomes its role.** A note flies (slerp flat → page orientation) and, on landing, the matching typeset element pops: Idea → headline, Público → intro, clipping → image, Estructura → three section heads, Tono → margin tab, Cierre → CTA. Body copy then sets line by line (scale-x "typesetting").
- **Human review is the outcome, not "done".** A warm "Para revisión" tab rises from behind the sheet and a warm point light comes up on the page, signalling the hand-off to a person.

## Playback/performance refinement
Use one forward-only repeating timeline per active automation, not reverse playback or auto-advance. Hold the outcome briefly, dissolve and restart. During normal scene loading, use the existing neutral stage background rather than an unrelated poster. Keep the static poster for WebGL-unavailable fallback only. Preserve individual scene geometry and choreography. Optimize city fragment cost using offline light masks and resolution scaling rather than replacing the depth-reconstructed scene; trade off some mesh detail and antialiasing for responsiveness, pending real-device validation.
