import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import "../flight.js";
const { position, station, camera } = globalThis.FLIGHT;
// A long journey must remain monotonic, bounded and continuous at every border.
let previous = 0;
for (let px = 0; px <= 14000; px += 4) {
  const next = position(px, 1980, 7);
  assert.ok(next >= previous && next >= 0 && next <= 6);
  previous = next;
}
for (let step = 1; step < 6; step++) {
  for (const key of ["x", "y", "bank"])
    assert.ok(
      Math.abs(camera(step - 1e-5)[key] - camera(step + 1e-5)[key]) < 1e-6,
    );
}
for (let current = 0; current <= 6; current += 0.01) {
  const samples = Array.from({ length: 7 }, (_, i) => station(i, current));
  assert.ok(
    samples.reduce((sum, pose) => sum + pose.alpha, 0) > 0.85,
    "No blank gaps between dimensions",
  );
  assert.ok(
    samples.filter((pose) => pose.textAlpha > 0.01).length <= 1,
    "Project copy must not overlap during travel",
  );
  for (const pose of samples) {
    assert.ok(Object.values(pose).every(Number.isFinite));
    assert.ok(
      pose.alpha >= 0 &&
        pose.alpha <= 1 &&
        pose.scale >= 0.48 &&
        pose.scale <= 1.22,
    );
  }
}
// Only the star remains at the shared midpoint of two projects. At rest the
// current one is fully legible even after arriving from the other direction.
for (let i = 2; i <= 5; i++) {
  const atRest = FLIGHT.windowPose(i, i);
  assert.equal(atRest.alpha, 1);
  assert.equal(atRest.copy, 1);
  assert.equal(atRest.scale, 1);
  assert.equal(FLIGHT.aperture(i, atRest.cut, true), "none");
  const still = FLIGHT.windowPose(i, i - 0.3, true);
  assert.ok(!still.peel && !still.x && !still.yaw && still.scale === 1);
  if (i === 5) continue;
  for (let k = 0; k <= 100; k++) {
    const left = FLIGHT.windowPose(i, i + k / 100);
    const right = FLIGHT.windowPose(i + 1, i + k / 100);
    assert.equal(left.copy * right.copy, 0);
    assert.equal(left.alpha * right.alpha, 0, "No overlapping fragments");
    if (k < 39 || k > 61) assert.ok(left.alpha + right.alpha > 0.98);
    if (k === 50) assert.equal(left.alpha + right.alpha, 0);
    if (k >= 33 && k <= 67) {
      const star = FLIGHT.routeSignal(i, null, null, i + k / 100 - i, 100, 100);
      assert.ok(star.size >= 1, "The star carries the transition");
      for (const card of [left, right]) {
        assert.ok(Math.abs(50 + card.x - star.x) < 1e-6);
        assert.ok(Math.abs(50 + card.y - star.y) < 1e-6);
      }
    }
  }
}
for (const entering of [true, false]) {
  const masks = [2, 3, 4, 5].map((i) => FLIGHT.aperture(i, 0.5, entering));
  assert.equal(new Set(masks).size, 4);
  for (const mask of masks) assert.doesNotMatch(mask, /NaN|Infinity/);
}
for (let i = 2; i <= 5; i++) {
  const samples = Array.from({ length: 201 }, (_, k) => i - 1 + k * 0.01);
  const poses = samples.map((n) => FLIGHT.windowPose(i, n));
  assert.deepEqual(
    poses,
    [...samples]
      .reverse()
      .map((n) => FLIGHT.windowPose(i, n))
      .reverse(),
  );
  for (const [k, pose] of poses.entries()) {
    assert.ok(Object.values(pose).every(Number.isFinite));
    assert.equal(pose.cut * pose.copy, 0, "Never slice through readable text");
    if (k)
      assert.ok(
        Math.hypot(pose.x - poses[k - 1].x, pose.y - poses[k - 1].y) < 3,
      );
  }
}
// One screen of scrolling should advance most of a project, without a dead zone.
assert.ok(position(900, 1080, 7) >= 0.75);
assert.ok(position(100, 1080, 7) > 0.08);
// Direction is not an input: returning to the same position produces the same view.
for (let i = 0; i < 7; i++) {
  for (const key of Object.keys(station(i, i)))
    assert.ok(station(i, i)[key] === station(i, i, true)[key]);
  const points = [i - 0.8, i - 0.3, i, i + 0.3, i + 0.8];
  const forward = points.map((p) => station(i, p));
  const backward = [...points]
    .reverse()
    .map((p) => station(i, p))
    .reverse();
  assert.deepEqual(forward, backward);
}

// Reduced motion keeps the perspective field still even while the document scrolls.
const paths = [];
const context = {
  save() {},
  restore() {},
  translate() {},
  rotate() {},
  fillRect(...rect) {
    paths.push(rect);
  },
  beginPath() {},
  stroke() {},
  moveTo(...point) {
    paths.push(point);
  },
  lineTo(...point) {
    paths.push(point);
  },
};
globalThis.FLIGHT.drawSpace(context, [[1, 1, 1]], 1440, 900, 0, 1, 0, 0, true);
const still = [...paths];
paths.length = 0;
globalThis.FLIGHT.drawSpace(
  context,
  [[1, 1, 1]],
  1440,
  900,
  0,
  4,
  2000,
  3,
  true,
);
assert.deepEqual(paths, still);

console.log(
  "Motion continuity, bounds, reversibility and reduced-motion contracts pass.",
);

// Every leg starts at the outgoing light, passes continuously through
// the fold and lands on the incoming marker, even with different layouts.
for (const [w, h] of [
  [375, 740],
  [1440, 900],
]) {
  const a = { x: 0.28 * w, y: 0.32 * h, size: 1 },
    b = { x: 0.15 * w, y: 0.25 * h, size: 0.34 };
  for (let i = 0; i < 6; i++) {
    const point = (t) => FLIGHT.routeSignal(i, a, b, t, w, h);
    assert.deepEqual(point(0), a);
    assert.deepEqual(point(1), b);
    assert.deepEqual(point(0.5), { x: w / 2, y: h / 2, size: 1.15 });
    for (let k = 1; k <= 200; k++) {
      const u = point((k - 1) / 200),
        v = point(k / 200);
      assert.ok(Math.hypot(v.x - u.x, v.y - u.y) < 0.02 * Math.max(w, h));
    }
  }
}
// A shortcut skips whole sections with the same light on both sides.
for (const [start, end] of [
  [0, 2],
  [1, 5],
  [5, 2],
  [6, 0],
]) {
  const direction = Math.sign(end - start);
  const point = (n, phase, progress) =>
    FLIGHT.passagePosition(n, { phase, progress, direction });
  assert.equal(point(start, "departing", 0), start);
  assert.equal(point(end, "arriving", 1), end);
  for (const position of [
    point(start, "departing", 1),
    point(start, "covered", 0),
    point(end, "arriving", 0),
  ]) {
    const i = Math.floor(position);
    assert.equal(position - i, 0.5);
    assert.deepEqual(FLIGHT.routeSignal(i, null, null, 0.5, 400, 800), {
      x: 200,
      y: 400,
      size: 1.15,
    });
  }
}

// A component must have an illustration, readable details and a unique target
// in the walkthrough and the interactive inspector.
await import("../projects.js");
await import("../components.js");
await import("../component-art.js");
const markup = await readFile(
  new URL("../index.html", import.meta.url),
  "utf8",
);
const previews = [
  ...markup.matchAll(/<p class="project-description">([^<]+)<\/p>/g),
].map((m) => m[1].trim().replace(/\s+/g, " "));
assert.deepEqual(
  previews,
  PORTFOLIO_PROJECTS.map((p) => p.overview),
);
for (const {
  slug,
  overview,
  technicalRole,
  chapters,
  nodes,
} of PORTFOLIO_PROJECTS) {
  assert.ok(overview && technicalRole);
  for (const chapter of chapters)
    assert.ok(
      chapter.path.every((i) => nodes[i]),
      chapter.title,
    );
  const components = PORTFOLIO_COMPONENTS[slug];
  assert.ok(components.length);
  assert.equal(
    new Set(components.map((item) => item.id)).size,
    components.length,
  );
  for (const item of components) {
    for (const key of ["name", "what", "how", "why", "scope"])
      assert.ok(item[key]?.trim());
    const svg = decodeURIComponent(componentImage(item.id));
    assert.ok(svg.includes("<svg") && !svg.includes("undefined"), item.id);
  }
}

const { createSystem } = await import("../system-models.js");
for (const { slug } of PORTFOLIO_PROJECTS) {
  const { parts, links } = createSystem(slug);
  const expected = PORTFOLIO_COMPONENTS[slug].map((part) => part.id);
  assert.deepEqual(parts.map((part) => part.id).sort(), expected.sort());
  assert.ok(links.length > 0);
  for (const { id, object, corners } of parts) {
    assert.ok(
      corners.every((point) => point.toArray().every(Number.isFinite)),
      id,
    );
    assert.ok(corners[7].z > corners[0].z, id + " has depth");
    let surfaces = 0;
    object.traverse((child) => {
      if (!child.isMesh) return;
      surfaces++;
      assert.equal(child.userData.part, id);
      assert.ok(!child.material.wireframe);
      assert.ok(
        child.geometry.attributes.position.array.every(Number.isFinite),
      );
    });
    assert.ok(surfaces > 0, id);
  }
}
console.log("Each walkthrough component has a solid, selectable model.");
