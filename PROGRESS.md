# Progress — after session 3 (verified from project (3).zip)
- app/page.tsx now mounts Projects immediately after Hero, followed by Process, Pricing, Faq and Contact.
- components/projects/project-gallery.tsx implements CSS 3D row, fractional position, pointer drag, horizontal wheel, keyboard and arrow/dot navigation. Active card currently calls go(index), not an expanded view. Ver proyecto button has no handler.
- components/projects/previews.tsx registers only FormaConcept; Saldo, Norte and Órbita use fallback previews. Forma implementation is in components/projects/concepts/forma.tsx. BrowserFrame and concept CSS already exist.
- DECISIONS.md records the intended native dialog and concept scaling approach; dialog is planned, not implemented.
- User reports city now runs smoothly, but screenshot shows title overlapping architecture, tight labels, enlarged crop and weak text/image separation. Preserve current engine; future hero composition pass. Visible ambient effects still need review.
- Automations and About/ITBA are still absent from page.tsx.
- Next: implement automation gallery and individual scenes. Fictional concept completion and expanded project view deferred by owner. No independent runtime/build tests performed on this export.

# Progress — session 6 (automation scenes 2–6)
- Turnos (`scenes/turnos.tsx`): registered. Flat desk-planner week seen from above; requests hover, a cool availability band sweeps the days, requests settle into free slots with a ripple, the Mié booking lifts and slides to Jue 09:00 (label flips mid-slide), all three turn warm "Confirmado" and a summary card stands up. Verified frames at t=1.6/4.8/8 with SwiftShader on a temporary single-scene route (not committed).

# Progress — session 7
- Playback fix done (automation-gallery.tsx, automation-canvas.tsx). Verified on the homepage: clock stays at 0 while the stage is below the fold, advances once in view, settles at ~7.4s, restarts with a new key on reselection, pauses when scrolled away.
- Facturas (`scenes/facturas.tsx`): registered. Pile → scan bed with sweeping light gantry → fields peel off as chips into a "Registros" ledger → sheets archived into a neat stack → rows turn warm, "Registro listo". Duration 7.6s. Frames checked at t=1.75/2.35/3.2/end via /dev-scene.
- Tickets (`scenes/tickets.tsx`): registered. Inbox tray → belt → reader cone flashes category colour → diverted into Urgente/Normal/Baja lanes → urgent tickets "Asignado". Duration 7.3s. Frames checked at t=2.75/3.4/end.
- Stock (`scenes/stock.tsx`): registered. Slip → light thread to bay → count flips → boxes fly shelf → carton → flaps close, "Stock descontado"; Libreta 2→1 raises "Reponer pronto"; "Inventario al día". Duration 7.6s. Frames checked mid/end.
- Contenido (`scenes/contenido.tsx`): registered. Desk notes → guides draw on proof sheet → notes become headline/intro/image/sections/tone/CTA → body typesets → guides retract → "Para revisión" tab + warm light. Duration 7.0s. All six scenes now registered.
- Integrated pass (homepage carousel, 1440×900 and 390×844, SwiftShader): all six scenes mount, play from t=0 when selected, advance only with the stage in view, settle, and restart on reselection; no console errors (only three's own THREE.Clock deprecation warning from R3F). No horizontal overflow on mobile. Debug hook removed; /dev-scene returns 404 in production.
- Not verified here: real-GPU frame rate (headless SwiftShader is ~10fps and stalls on first shader compile), and prefers-reduced-motion (logic unchanged: clock starts past the end, demand frameloop).
- Known, pre-existing: a faint lighter band where the floor fades into fog can show at the top of tall (mobile/portrait) stages.

# Performance and playback refinement — project (6).zip
- City engine: grid 200×112 (22,713 vertices / 44,800 triangles); uint16 indices; two texture samples per fragment using precomputed RGB light mask; adaptive pixel ratio with 1.25 desktop/1 mobile cap and downscaling on sustained slow frames; no MSAA or moving backdrop blur. Existing parallax and ambient effects remain. Fixed train world-matrix invalidation and descending smoothstep. Added context-loss fallback.
- All six original scene files retained. Shared timeline loops forward with a 1.15s final hold and a 0.28s dissolve at each restart. Offscreen and hidden-tab pause and reduced-motion behavior retained. Ready callback waits until a scene frame has been drawn; playback begins once active scene is visible. Normal loading and swapping no longer show generic static posters; neutral backdrop until ready. Poster retained only for unavailable WebGL.
- Tests performed in this environment: six pure loop-timing tests (20 cycles per scene), TypeScript transpilation of 37 source files with zero syntax diagnostics. Full Next build and integrated WebGL browser testing not performed: npm registry DNS failed and Chromium could not create a WebGL2 context. No FPS claim. Test in actual deployment on real GPU, including city detail at lower resolution, looping, swapping, offscreen pause, reduced motion and WebGL fallback.
