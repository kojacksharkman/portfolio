# Named component shapes

Replaced generic cuboids with shared spatial symbols for all four project previews, reading views and mouse-driven inspectors. Chart screens, database cylinders, chat bubbles, envelopes, document stacks, a validation shield, HTTPS gateway, bot and routing nodes convey each component's purpose.

All 23 component names are drawn directly beside the geometry with wrapped labels, leader lines and collision avoidance. Reading-view labels avoid chapter navigation and component controls. In the inspector, each visible label selects its matching explanation panel; component lists remain available for keyboard navigation. Labels hide while dragging and can be toggled off. The reading-view model is scaled to leave space for text and controls.

Validation:

- Build, lint and JavaScript syntax checks pass.
- Chrome at 1440 × 900 and 390 × 844: all 23 IDs have nonempty projected hulls and visible names; labels do not overlap one another in the default inspector view; every name opens its matching panel; rotation and label toggling work; no runtime errors or Axe A/AA findings.
- Three additional camera angles on both viewport sizes preserve all named component records.
- Separate browser/layout evidence is in `layout-browser-check.json`.

Screenshots in this folder cover previews, project chapters, inspectors and selected-component panels. These are illustrative component models rather than captures of the project applications. Phone viewport checks do not substitute for physical phone testing.
