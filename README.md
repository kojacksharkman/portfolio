# Houssam’s multiverse portfolio

A static HTML, CSS and JavaScript portfolio adapted from the original `Desktop/houssam-portfolio` files. It includes GeoDispatch, Webserv, ft_irc and Inception, Houssam’s biography, and confirmed email, GitHub and LinkedIn links.

## Develop

Use Node.js compatible with the installed Vite version, then run:

```sh
npm ci
npm run dev -- --host 0.0.0.0
```

The local URL is normally `http://localhost:5173/`. Use the existing server if one is already running. No environment variables, backend or API keys are required.

## Contact messages

**Contact → Write a message** sends the visitor’s name, reply email and message to `houssamidrissi.leet@gmail.com` through [FormSubmit](https://formsubmit.co/). Its reply-to field lets you respond from Gmail. The form includes a hidden spam trap. If the service does not confirm acceptance, the draft remains in the form and visitors can open a prefilled email.

After deployment, submit a test message from the public site and click **Activate Form** in the confirmation email from FormSubmit. Check Spam if needed. Submit a second test and confirm receipt before sharing the form. No Vercel environment variables are needed. If the recipient changes, update the form action and direct contact link together and repeat activation.

## Verify and build

```sh
npm run lint
npm test
npm run build
npm run preview
```

`npm test` checks JavaScript syntax and the motion contracts: continuity, bounded transforms, reversible paths, readable copy and reduced motion. Browser interaction, layout and accessibility checks are recorded separately under `docs/deployment-check/`.

The build copies the runtime files and the `assets/` directory into `dist/`: `index.html`, `style.css`, `contact.js`, `projects.js`, `components.js`, `component-art.js`, `inspector.js`, `navigation.js`, `journey.js`, `flight.js`, `jumps.js`, `handoff.js`, `signals.js`, `script.js` and `favicon.svg`, plus the portrait, atmospheric textures and four monochrome project illustrations in `assets/` and the locally served Lenis runtime, stylesheet and MIT license in `vendor/`. The pinned npm dependency supplies those vendor files during the build; `npm run dev` prepares them automatically. Publish the **contents of `dist/`** to a static host. Relative asset URLs support hosting under a subdirectory. Navigation uses section hashes; server-side SPA rewrites are unnecessary.

`vercel.json` selects the Other framework preset, runs `npm run build` and serves `dist/`. `.vercelignore` excludes local review artifacts, preserved prototypes and generated output from source uploads. Vercel’s configuration reference: [build command and output directory](https://vercel.com/docs/project-configuration/vercel-json).

Archivo and its license are served locally. The share card, canonical URL and Person metadata use the public Vercel URL in index.html. Update those URLs and the portfolio link in the downloadable CV if the domain changes. With JavaScript disabled, the introduction, project summaries and contact links remain readable; interactive models require JavaScript.

## Files and interaction

- `index.html`: semantic sections, contact links and project dialog shell.
- `style.css`: shared responsive visual style.
- `contact.js` handles the message dialog, validation, submission and email fallback.
- `projects.js`: project chapters, contribution boundaries and flow labels.
- `components.js`: what each component is, how it works, why it is used and personal/team context.
- `signals.js` draws a map of the four projects on Home. Hover or focus a link to see the wave of characters form its project number. Drag the flying guide to a project or follow a named link. Tapping the source sends a pulse down each branch.
- `sculptures.js` renders the interactive model using a Three.js WebGL canvas. The build bundles it as a local ES module and includes the Three.js license in `vendor/`.
- `system-models.js` defines the solid geometry, materials, component layouts and connections. Without WebGL 2 the inspector projects the walkthrough illustrations onto the same rotating layout.
- `component-art.js` draws a monochrome SVG for each of the 23 components.
- `script.js`: canvas scenes, scroll transitions, project chapters and focus restoration.
- `inspector.js`: projection hit testing, pointer/keyboard controls, component selection and floating names.
- `navigation.js`: main section links, current-section state, responsive menu and visibility during travel/project views.
- `journey.js`: Lenis controllers for the page and project reader, advanced by the canvas animation clock.
- `flight.js`: horizontal layout, the signal curve and the perspective field.
- `handoff.js` ties component illustrations to scroll position. GeoDispatch uses radar sweeps, Webserv uses packet strips, ft_irc folds messages and Inception assembles layers. Each component and project summary has its own animated signal. Desktop and phone layouts use the same drawings. Selecting a distant component connects the two endpoints directly.
- `scripts/vendor-lenis.mjs`: copies the pinned Lenis runtime and its license for local development and production.

Each project has a full-screen preview with a monochrome illustration, a short description, my role and the tools used. Choose **See how it works** to scroll through its components. Each illustration stays beside its explanation on wide screens or sits above it on phones. Use the arrows or component selector to jump directly. **Inspect in 3D** opens the full system with the current component selected. The summary includes a plain-language walkthrough and a separate list of tools. The viewer loads Three.js on demand and shows the project illustration until the model is ready. Drag to rotate, pinch or use Shift with the wheel to zoom, and choose a component by name or shape. Zoom buttons are available too. Arrow keys rotate the focused canvas; plus/minus zoom. Names remain visible during rotation, move smoothly with the camera angle and can be toggled off. The lower-left **Back** button and Escape dismiss one layer per press. They close an open component list or details panel first, leave inspection, then return from the reader to the project gallery and its main navigation. Returning preserves the chapter position or the main project’s scroll position and focus.

The gallery and chapter picker share four transparent WebP miniatures in `assets/`. The source PNGs and generation prompts are saved locally in `output/project-miniatures/`. Each image uses a square canvas so the whole object stays visible as the layout changes. The interactive 3D models are separate. About uses an edited monochrome portrait with unobscured eyes. Personal contributions are separated from wider team capabilities. Project dates, performance metrics and repository/demo links have not been invented.

Prior prototypes and obsolete review artifacts are preserved locally in ignored `docs/archive/`. Nothing has been published by the verification process.

The About portrait uses `assets/about-portrait.webp` (960 × 1200) in a monochrome rectangular print. The current full-resolution edited original is `output/about/portrait-lighting-v2.png`; its built-in image-generation prompt is `output/about/prompt-lighting-v2.txt`. Both are saved locally in ignored `output/about/`. Generated originals and prompts are excluded from deployment source uploads.

Portrait layout and regression checks are recorded under `docs/about-portrait/`.

## Section navigation

On larger screens, Home, About, Projects and Contact sit in the four corners with a current-section marker. Phones and short screens use a compact Menu disclosure. Navigation fades during pointer scrolling and camera settling, while keyboard focus keeps it available for keyboard navigation. The main navigation is fully hidden and inert inside project reading, summaries and 3D inspection. The menu closes on selection, outside pointer input, scrolling or Escape; Escape returns focus to its trigger. Navigation handlers do not cancel wheel, touch or page scrolling. With JavaScript disabled, the section links remain available. Validation is recorded in `docs/navigation/`.

## Horizontal scrolling

[Lenis](https://github.com/darkroomengineering/lenis) smooths wheel and trackpad input on both axes. The native vertical document sets the position along one horizontal strip. Each section has a single scroll stop. Its offset from the viewport determines the panel translation, artwork parallax and letter positions. The canvas paints the light backgrounds along the same edges. The guide and the route use the same curve, with a solid path behind the guide and a dotted path ahead.

Wheel gestures allow free travel and align only when approaching a stop within 9% of its position. On touch screens, vertical swipes retain native momentum. Short swipes from a settled chapter use distance and release speed to decide whether to advance. A deliberate horizontal drag moves the strip directly. Project articles scroll freely on touch screens so readers can pause anywhere. Right and Down advance a chapter, Left and Up return to the previous one. Nearby links follow the strip. For longer jumps, the guide casts a signal toward the selected branch. `jumps.js` samples each local illustration and assembles it from the characters on Home. GeoDispatch uses map contours, Webserv uses packet lanes, ft_irc weaves two conversations and Inception stacks three layers. About resolves into portrait strips, Contact sends a wave and Home gathers a ribbon of type. **Return to origin** from Contact keeps its own flight past the four project illustrations in reverse order. The guide lands on the draggable source on Home and sends a pulse to the projects. Skip, Escape or a new scroll gesture lands immediately. Reduced motion bypasses the flight and switches directly between chapters.

Opening a project pauses the main page. The reader keeps ordinary vertical article flow so long explanations and the summary remain accessible. On larger screens the illustrations slide sideways in the display area. Inspecting a model pauses the underlying reader. Wheel zoom requires Shift, and phones support two-finger pinch. Closing each view restores position and focus. Keep the descriptions in `index.html` in sync with the summaries in `projects.js`.
