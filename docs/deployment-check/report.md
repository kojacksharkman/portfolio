# Deployment readiness — 18 December 2026

**Ready for static deployment based on the local production checks.** Nothing has been published.

## Changes

- Replaced the catch-all HTML rewrite with an explicit Vercel build command, Other framework preset and `dist` output directory. The site navigates by hashes, so it does not need a SPA rewrite. Configuration follows [Vercel’s reference](https://vercel.com/docs/project-configuration/vercel-json).
- Added `.vercelignore`; review files, preserved prototypes and generated output stay out of source uploads.
- The build ships only the seven required runtime files. README and test artifacts are not included.
- Removed unused graph coordinates, edges, highlight/boundary data, a marker element, unused hover state, and empty Vite/linter configurations. Removed nine overridden CSS declarations. Computed-style comparisons confirmed the CSS deduplication itself preserved rendering before the intentional layout fixes.
- Archived obsolete review folders locally under ignored `docs/archive/legacy-reviews/` rather than discarding prior work.
- Fixed summary labels appearing under the sticky chapter bar; fixed component details and controls overflowing short landscape screens.
- Fixed summary keyboard trapping into hidden component controls; reduced-motion navigation now positions the scene directly.
- Added standard search/social metadata, a favicon, font connection hints and a readable no-JavaScript notice.
- Cached the canvas transform/pixel ratio once per artifact instead of querying layout for every component.

## Validation

- Clean isolated `npm ci`, lint, syntax checks and production build passed. Dependency audit: zero known vulnerabilities.
- Final production files were served by a plain static server, not the development server. All local assets returned 200 with appropriate content types. Missing files returned 404. The output file allowlist and a scan for private paths/credentials passed.
- Final Chrome, Firefox and Playwright WebKit checks covered all four project flows at desktop, phone and landscape viewport sizes: 36 project/browser/viewport combinations. All 23 component entries remained selectable, panels and keyboard exit worked, summaries cleared the navigation, and inspector panels/controls stayed in view.
- The initial review also covered a 320 × 568 viewport and the no-JavaScript fallback. Initial landscape failures are recorded for transparency and resolved in the final release verification.
- Automated Axe A/AA scans found no violations in tested main/contact, reading, summary and inspector views. This does not replace a full manual accessibility audit.
- Pointer-drag regression checks confirmed labels remain visible, have no connector lines, move smoothly, settle without overlaps and still select their matching components on desktop and phone.

## Output and deployment

`dist/` contains 90,073 bytes (about 90 KB), or approximately 26 KB when the individual files are gzip-compressed, excluding the externally hosted font. Publish the contents of `dist/`. The project needs no API keys, runtime environment variables or backend.

For Vercel, the checked-in configuration sets the build command and output directory. Other static hosts can serve the same output. Actual public-domain routing and HTTPS can only be verified after a deployment exists. No production deployment or repository push was performed.

Evidence: `clean-build.json`, `artifact-check.json`, `initial-review.json`, `release-verification.json`, `css-equivalence.json`, final screenshots in this directory, and `../floating-labels/verification.json`. Phone checks use browser viewports, not physical phones.
