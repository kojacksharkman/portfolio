import { copyFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = fileURLToPath(new URL("../", import.meta.url));
export async function copyLenis(destination) {
  const directory = path.join(destination, "vendor");
  await mkdir(directory, { recursive: true });
  for (const [source, target] of [
    ["dist/lenis.min.js", "lenis.min.js"],
    ["dist/lenis.css", "lenis.css"],
    ["LICENSE", "lenis-LICENSE.txt"],
  ])
    await copyFile(
      path.join(root, "node_modules/lenis", source),
      path.join(directory, target),
    );
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  await copyLenis(root);
