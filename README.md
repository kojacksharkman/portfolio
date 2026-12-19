# Houssam’s multiverse portfolio

A static HTML, CSS and JavaScript portfolio adapted from the original `Desktop/houssam-portfolio` files. It includes GeoDispatch, Webserv, ft_irc and Inception, Houssam’s biography, and confirmed email, GitHub and LinkedIn links.

## Develop

Use Node.js compatible with the installed Vite version, then run:

```sh
npm ci
npm run dev -- --host 0.0.0.0
```

The local URL is normally `http://localhost:5173/`. Use the existing server if one is already running. No environment variables, backend or API keys are required.

## Verify and build

```sh
npm run lint
npm test
npm run build
npm run preview
```

`npm test` checks JavaScript syntax and the motion contracts: continuity, bounded transforms, reversible paths, readable copy and reduced motion. Browser interaction, layout and accessibility checks are recorded separately under `docs/deployment-check/`.

The build copies the runtime files and the `assets/` directory into `dist/`: `index.html`, `style.css`, `projects.js`, `components.js`, `component-art.js`, `inspector.js`, `navigation.js`, `journey.js`, `flight.js`, `signals.js`, `script.js` and `favicon.svg`, plus the portrait, atmospheric textures and four monochrome project illustrations in `assets/` and the locally served Lenis runtime, stylesheet and MIT license in `vendor/`. The pinned npm dependency supplies those vendor files during the build; `npm run dev` prepares them automatically. Publish the **contents of `dist/`** to a static host. Relative asset URLs support hosting under a subdirectory. Navigation uses section hashes; server-side SPA rewrites are unnecessary.

`vercel.json` selects the Other framework preset, runs `npm run build` and serves `dist/`. `.vercelignore` excludes local review artifacts, preserved prototypes and generated output from source uploads. Vercel’s configuration reference: [build command and output directory](https://vercel.com/docs/project-configuration/vercel-json).

The site uses Google Fonts with system-font fallbacks. With JavaScript disabled, the introduction, project summaries and contact links remain readable; interactive models require JavaScript.

## Files and interaction

- `index.html`: semantic sections, contact links and project dialog shell.
- `style.css`: shared responsive visual style.
- `projects.js`: project chapters, contribution boundaries and flow labels.
- `components.js`: what each component is, how it works, why it is used and personal/team context.
- `signals.js` draws a map of the four projects on Home. Drag the light to a project or follow a named link. Tapping the source sends a pulse down each branch.
- `sculptures.js` renders the interactive model using a Three.js WebGL canvas. The build bundles it as a local ES module and includes the Three.js license in `vendor/`.
- `system-models.js` defines the solid geometry, materials, component layouts and connections. Without WebGL 2 the inspector projects the walkthrough illustrations onto the same rotating layout.
- `component-art.js` draws a monochrome SVG for each of the 23 components.
- `script.js`: canvas scenes, scroll transitions, project chapters and focus restoration.
- `inspector.js`: projection hit testing, pointer/keyboard controls, component selection and floating names.
- `navigation.js`: main section links, current-section state, responsive menu and visibility during travel/project views.
- `journey.js`: Lenis controllers for the page and project reader, advanced by the canvas animation clock.
- `flight.js`: deterministic arrival/departure paths, perspective field and window poses.
- `scripts/vendor-lenis.mjs`: copies the pinned Lenis runtime and its license for local development and production.

Each project has a bright HTML preview with a monochrome illustration, a short description, my role and the tools used. Choose **See how it works** to scroll through its components. Each illustration stays beside its explanation on wide screens or sits above it on phones. Use the arrows or component selector to jump directly. **Inspect in 3D** opens the full system with the current component selected. The summary includes a plain-language walkthrough and a separate list of tools. Drag to rotate, use the mouse wheel or zoom buttons to zoom, and click a component or its name to open its explanation. Arrow keys rotate the focused canvas; plus/minus zoom. Names remain visible during rotation, move smoothly with the camera angle and can be toggled off. The lower-left **Back** button and Escape dismiss one layer per press. They close an open component list or details panel first, leave inspection, then return from the reader to the project gallery and its main navigation. Returning preserves the chapter position or the main project’s scroll position and focus.

The project models are illustrations. About uses an edited monochrome portrait with unobscured eyes. Personal contributions are separated from wider team capabilities. Project dates, performance metrics and repository/demo links have not been invented.

Prior prototypes and obsolete review artifacts are preserved locally in ignored `docs/archive/`. Nothing has been published by the verification process.

The About portrait uses `assets/about-portrait.webp` (960 × 1200) with a matching silhouette in `assets/portrait-mask.svg`. Update the mask if the crop or pose changes. The current full-resolution edited original is `output/about/portrait-lighting-v2.png`; its built-in image-generation prompt is `output/about/prompt-lighting-v2.txt`. Both are saved locally in ignored `output/about/`. Generated originals and prompts are excluded from deployment source uploads.

Portrait layout and regression checks are recorded under `docs/about-portrait/`.

## Section navigation

On larger screens, Home, About, Projects and Contact sit in the four corners with a current-section marker. Phones and short screens use a compact Menu disclosure. Navigation fades during pointer scrolling and camera settling, while keyboard focus keeps it available for keyboard navigation. The main navigation is fully hidden and inert inside project reading, summaries and 3D inspection. The menu closes on selection, outside pointer input, scrolling or Escape; Escape returns focus to its trigger. Navigation handlers do not cancel wheel, touch or page scrolling. With JavaScript disabled, the section links remain available. Validation is recorded in `docs/navigation/`.

## Dimensional scrolling

[Lenis](https://github.com/darkroomengineering/lenis) smooths wheel and trackpad input. Touch uses native momentum. Each main section spans 120vh. The component reader measures actual article positions so longer descriptions stay accessible. On each animation frame, the page and project reader share a clock with the canvas. The star field trails the document by about 52 ms. Measured scroll velocity controls streak length, fog speed and focus. A single light starts at the draggable Home source and follows a chosen project’s branch or the path between section markers. It tracks reading progress under the component picker and points to the selected label in the 3D view. Each project folds into the star and the next unfolds from the same moving point. A radar circle, request and response packets, a chat waveform and four container layers distinguish the four projects. At rest the star sits beside the project number. Keep the panel descriptions in `index.html` in sync with the summaries in `projects.js`. Scrolling backward retraces those paths. A row of named links allows direct travel between projects.

When a gesture ends within 21% of a section or component start and closer to it than the gesture began, the view drifts there over 740 ms. Fresh input cancels that movement. A main-page gesture ending in the middle of a transition continues toward the next readable section in the direction of travel. Right and Down advance a section or component. Left and Up go back. Open the component name between the arrows to browse the illustrated index. Hover, use the arrow keys or type an initial to preview a component. Enter or Space opens it, and Escape dismisses the index without changing the reading position. The 3D inspector keeps its rotation controls. Reduced motion disables smoothing, drift, streaks, blur and spatial transforms. Sustained slow frames disable grain and focus blur first.

Opening a project pauses the main page. Inspecting a model pauses the chapter reader so the wheel can zoom the model. Closing each view restores position and focus.

The journey ends at Contact, with an explicit **Return to origin** link. The return link briefly folds two dark silver planes over the view, changes position while fully concealed, then opens onto Home. It does not rewind the intermediate projects. Distant links use the same passage to skip intervening sections. Escape skips the passage, reduced motion uses a short crossfade, and focus returns to the Home heading. There is no forced jump from the bottom to the top. Browser checks, screenshots and a short motion preview are saved locally in ignored `docs/scroll-journey/`.
