import { copyFile, cp, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { build } from "vite";
import { copyLenis } from "./vendor-lenis.mjs";
const root = path.dirname(
  fileURLToPath(new URL("../package.json", import.meta.url)),
);
const output = path.join(root, "dist");
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const name of [
  "index.html",
  "style.css",
  "script.js",
  "contact.js",
  "projects.js",
  "components.js",
  "component-art.js",
  "inspector.js",
  "scenarios.js",
  "film.js",
  "story-art.js",
  "navigation.js",
  "journey.js",
  "flight.js",
  "jumps.js",
  "handoff.js",
  "signals.js",
  "favicon.svg",
  "robots.txt",
]) {
  await copyFile(path.join(root, name), path.join(output, name));
}
await mkdir(path.join(output, "inbox"), { recursive: true });
for (const name of ["index.html", "style.css"]) {
  await copyFile(
    path.join(root, "inbox", name),
    path.join(output, "inbox", name),
  );
}
await build({
  root,
  configFile: false,
  publicDir: false,
  build: {
    outDir: path.join(output, "inbox"),
    emptyOutDir: false,
    lib: {
      entry: path.join(root, "inbox/app.js"),
      formats: ["es"],
      fileName: () => "app.js",
    },
  },
});
await cp(path.join(root, "assets"), path.join(output, "assets"), {
  recursive: true,
});
await copyLenis(output);
// Bundle only the ES module and Three.js. Keep the rest of the static
// site and its relative URLs unchanged for subdirectory deployments.
await build({
  root,
  configFile: false,
  publicDir: false,
  build: {
    outDir: output,
    emptyOutDir: false,
    lib: {
      entry: path.join(root, "sculptures.js"),
      formats: ["es"],
      fileName: () => "sculptures.js",
    },
  },
});
await copyFile(
  path.join(root, "node_modules/three/LICENSE"),
  path.join(output, "vendor/three-LICENSE.txt"),
);
console.log("Built static portfolio files in dist/");
