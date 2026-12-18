# Interactive project component inspector

All four project reading views now offer **Inspect in 3D** and a named component key. The inspector presents the same spatial model with pointer-driven yaw/pitch, wheel zoom, touch-friendly zoom buttons, reset, keyboard rotation/zoom and click selection. It uses the existing perspective-projected 3D geometry and projected component hulls to identify visible parts, preserving the static Canvas 2D implementation.

Large project and chapter titles are hidden during inspection. Component names sit in a separate key beside the model (below it on phones); only small numbered markers occupy the viewport. Marker placement avoids overlap, hides during dragging and can be toggled. The camera does not rotate automatically while the visitor is inspecting it.

Selecting a component opens an adjacent information panel, with **What it is**, **How it works**, **Why it is used**, and **Contribution / context**. The copy distinguishes Houssam’s work from team application/server capabilities. Models are illustrative groupings, not exact infrastructure blueprints. There are 6 components for GeoDispatch, 5 for Webserv, 5 for ft_irc and 7 for Inception.

The side panel does not cover the model. On phones it occupies a separate scrollable area below the model. Escape closes the panel first and then inspection; Back to story restores the current chapter. Keyboard focus stays within inspection and returns to the entry control when leaving.

## Checks

Build, lint and JavaScript syntax checks pass. Production Chrome checks at 1440 × 900 and 390 × 844 exercised all 23 component descriptions, drag rotation, wheel zoom, reset, canvas picking and inspector exit for every project. No page errors were observed. Automated WCAG A/AA scans found no violations in the tested inspector/panel states. This is targeted automation, not a complete accessibility audit or physical-phone test.

A focused reduced-motion check also verified exact component picking, keyboard rotation, zoom buttons and chapter-position restoration across all four projects.

[Verification](verification.json) · [Desktop inspector](desktop-webserv-model.png) · [Component panel](desktop-webserv-panel.png) · [Phone component panel](phone-inception-panel.png)

A final smoke check also passed in Chrome, Firefox and Playwright WebKit for preview component names, inspector opening, component-panel selection and return to the story. [Browser smoke evidence](browser-smoke.json). Desktop previews now include the same numbered component key used by the reading view and inspector; narrow layouts keep the full key in the project/inspection view.
