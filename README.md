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

`npm test` checks JavaScript syntax. Browser interaction, layout and accessibility checks are recorded separately under `docs/deployment-check/`.

The build copies the runtime files and the `assets/` directory into `dist/`: `index.html`, `style.css`, `projects.js`, `components.js`, `inspector.js`, `navigation.js`, `script.js` and `favicon.svg`, plus the optimized About portrait in `assets/`. Publish the **contents of `dist/`** to a static host. Relative asset URLs support hosting under a subdirectory. Navigation uses section hashes; server-side SPA rewrites are unnecessary.

`vercel.json` selects the Other framework preset, runs `npm run build` and serves `dist/`. `.vercelignore` excludes local review artifacts, preserved prototypes and generated output from source uploads. Vercel’s configuration reference: [build command and output directory](https://vercel.com/docs/project-configuration/vercel-json).

The site uses Google Fonts with system-font fallbacks. With JavaScript disabled, the introduction, project summaries and contact links remain readable; interactive models require JavaScript.

## Files and interaction

- `index.html`: semantic sections, contact links and project dialog shell.
- `style.css`: shared responsive visual style.
- `projects.js`: project chapters, contribution boundaries and flow labels.
- `components.js`: what each component is, how it works, why it is used and personal/team context.
- `script.js`: canvas scenes, scroll transitions, project chapters and focus restoration.
- `inspector.js`: projection hit testing, pointer/keyboard controls, component selection and floating names.
- `navigation.js`: main section links, current-section state, responsive menu and visibility during travel/project views.

Each preview shares its spatial component model with the project reading view and inspector. Drag to rotate, use the mouse wheel or zoom buttons to zoom, and click a component or its name to open its explanation. Arrow keys rotate the focused canvas; plus/minus zoom. Names remain visible during rotation, move smoothly with the camera angle and can be toggled off. Escape closes the component panel, then inspection, then the project. Returning preserves the chapter position or the main project’s scroll position and focus.

The project models are illustrations. About uses an edited monochrome portrait with unobscured eyes. Personal contributions are separated from wider team capabilities. Project dates, performance metrics and repository/demo links have not been invented.

Prior prototypes and obsolete review artifacts are preserved locally in ignored `docs/archive/`. Nothing has been published by the verification process.

The public About portrait is `assets/about-portrait.webp` (960 × 1200). The current full-resolution edited original is `output/about/portrait-lighting-v2.png`; its built-in image-generation prompt is `output/about/prompt-lighting-v2.txt`. Both are saved locally in ignored `output/about/`. Generated originals and prompts are excluded from deployment source uploads.

Portrait layout and regression checks are recorded under `docs/about-portrait/`.

## Section navigation

On larger screens, Home, About, Projects and Contact sit in the four corners with a current-section marker. Phones and short screens use a compact Menu disclosure. Navigation fades during pointer scrolling and camera settling, while keyboard focus keeps it available for keyboard navigation. The main navigation is fully hidden and inert inside project reading, summaries and 3D inspection. The menu closes on selection, outside pointer input, scrolling or Escape; Escape returns focus to its trigger. Navigation handlers do not cancel wheel, touch or page scrolling. With JavaScript disabled, the section links remain available. Validation is recorded in `docs/navigation/`.
