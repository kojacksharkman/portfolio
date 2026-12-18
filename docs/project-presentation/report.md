# Connected project presentation

The scrolling preview and inner chapter view now use the same `projectArtifact` renderer. Entering blends its scale, angle and emphasis into a reading composition without replacing the canvas or model. Chapters progressively emphasize different parts of that model; reversing the chapter scroll restores the preceding emphasis. Exit reverses the blend and restores the preview position and focus.

Main previews have a consistent hierarchy: project category, title, idea, confirmed personal role, three-stage flow and “Explore the system”. Their visibility follows the shared scroll state. The inner view adds chapter navigation, a current-step marker and an HTML flow trail drawn from each chapter’s existing data. The chapter rail follows the current item horizontally on small screens. Camera/model drift is restrained and reduced motion uses immediate handovers.

Existing summaries retain all supplied project contributions and technologies. The canvas is illustrative; HTML carries the explanations. No claims or project metrics were added.

Build, lint and JavaScript syntax checks passed. Browser checks exercised every chapter of all four projects at 1440 × 900 and 390 × 844, plus summary access, entry/exit, focus and exact return-position restoration. Reduced-motion entry, chapter navigation and Escape also passed. No runtime errors or horizontal overflow were recorded. Automated WCAG A/AA scans found no violations in the tested summaries; this is not a full accessibility conformance audit.

[Raw verification](verification.json) · [GeoDispatch preview](desktop-geodispatch-preview.png) · [GeoDispatch chapter](desktop-geodispatch-layer.png) · [Webserv chapter](desktop-webserv-layer.png) · [Phone preview](phone-geodispatch-preview.png) · [Phone chapter](phone-webserv-layer.png)
