import { copyFile, cp, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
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
  "projects.js",
  "components.js",
  "inspector.js",
  "navigation.js",
  "favicon.svg",
]) {
  await copyFile(path.join(root, name), path.join(output, name));
}
await cp(path.join(root, "assets"), path.join(output, "assets"), {
  recursive: true,
});
console.log("Built static portfolio files in dist/");
