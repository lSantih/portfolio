# ITBA detail and header refinement

Based on project (10).zip. Scope: About/ITBA and the site header only.

- Added folded leaf mesh silhouettes, separate vine meshes, timber material with baked grain/bump, concrete bump texture, lighter/slimmer facade screen, secondary curtain wall mullions, lobby glazing details, terrace rails and paving seams. Existing building remains procedural and instanced.
- Principal campus volumes use aspect-aware perspective fitting; the distant context tower is allowed to leave frame. Removed negative figure margins and reduced edge mask. Assembly duration remains 7.3s; after a short final camera drift, demand rendering resumes.
- Header uses equal side tracks around centered navigation, responsive mobile menu, scroll-aware active section and focus/escape handling. Existing branding, links and CTA remain intact.
- No dependency changes. Hero, gallery and all six automation scenes unchanged.

Validation in the editing environment:
- TypeScript transpile/syntax diagnostics on all 46 source files: no syntax errors. This is not a complete type check or Next.js build.
- Executed the original and revised pure model generators: 1,581 and 2,058 parts respectively. All revised part positions, dimensions and timings are finite and valid; all assembly/light events fit the existing duration. Deterministic generation checked.
- Numerically checked the final camera fit for the principal architectural bounds across six aspect ratios.
- Tested the actual header CSS with equivalent markup in an isolated Chromium page at widths 320, 375, 768, 899, 900, 1024, 1296, 1440 and 1920: no horizontal overflow; desktop nav centers within one CSS pixel. The full React navigation behavior is not browser-tested.
- Full app build and WebGL visual confirmation remain pending: npm registry DNS resolution failed in this environment. No rendered comparison or FPS claim is made.

Run locally with the existing dependency manager: `pnpm install`, `pnpm dev`. Check About with normal motion and reduced motion, desktop and mobile; check header anchors and active section. Use `pnpm build` and `pnpm start` for production testing.
