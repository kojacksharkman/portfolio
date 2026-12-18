# Floating component names

Removed the label-to-component connector paths. Names now use each component's projected extent and the current camera yaw/pitch to choose a nearby position around its silhouette. Placement history discourages alternating between equivalent slots; time-based easing with a bounded travel speed softens changes when components crowd together. Labels remain upright and visible during mouse/touch rotation, with the existing label toggle available.

Preview, reading and inspection modes keep separate histories. Layout resets after resizing or a stale view, and reduced-motion mode positions names directly. Label hit targets follow their rendered positions so clicking a moving name still selects the correct component panel. Keyboard component lists remain available.

Validation artifacts: `verification.json` records real pointer drags on all four projects at desktop and phone viewport sizes. Instrumented label draws confirm zero connector line segments, visible names throughout dragging, movement with the changing angle, no overlapping names after settling, and successful name selection. Screenshots show both dragging and resting states. Build, lint and syntax checks pass.
