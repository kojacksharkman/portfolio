import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import "../flight.js";
import "../jumps.js";
import "../handoff.js";
const { position, panel, routeSignal, followPage, touchLanding } =
  globalThis.FLIGHT;

// Deliberate swipes can advance before halfway. Ignore jitter, respect
// reversals, and keep the native destination for long flings.
for (const direction of [-1, 1]) {
  const land = (pixels, speed = 0) =>
    touchLanding(1090, 1090 + direction * pixels, 545, direction * speed, 6);
  assert.equal(land(30, 2), 2);
  assert.equal(land(80), 2);
  assert.equal(land(80, 0.9), 2 + direction);
  assert.equal(land(165), 2 + direction);
  assert.equal(land(270), 2 + direction);
  assert.equal(land(165, -0.4), 2);
  assert.equal(land(1100), 2 + 2 * direction);
}
assert.equal(touchLanding(0, -180, 545, -1, 6), 0);
assert.equal(touchLanding(3270, 3450, 545, 1, 6), 6);
assert.equal(touchLanding(660, 800, 545, 0.8, 6), 1);
assert.equal(touchLanding(390, 482, 390, 0, 6), 2);

// No gaps, overlays or restarts on reversal. The two visible pieces of
// the strip always occupy exactly one viewport, even at fractional stops.
for (const spacing of [368, 549, 1240]) {
  let previous = 0;
  for (let pixel = -3; pixel <= 6 * spacing + 4; pixel += 3) {
    const progress = position(pixel, spacing, 7);
    assert.ok(progress >= previous && progress >= 0 && progress <= 6);
    previous = progress;
    const indices = Array.from({ length: 7 }, (_, i) => i);
    const visible = indices
      .map((i) => panel(i, progress))
      .filter((p) => p.visible);
    assert.ok(visible.length === 1 || visible.length === 2);
    const width = visible.reduce((sum, p) => sum + 1 - Math.abs(p.left), 0);
    assert.ok(Math.abs(1 - width) < 1e-10);
    if (visible.length === 2)
      assert.ok(Math.abs(visible[0].left + 1 - visible[1].left) < 1e-10);
    const reduced = indices
      .map((i) => panel(i, progress, true))
      .filter((p) => p.visible);
    assert.deepEqual(reduced, [{ visible: true, left: 0, drift: 0 }]);
  }
}
for (let i = 0; i < 7; i++) {
  assert.equal(position(i * 540, 540, 7), i);
  assert.deepEqual(panel(i, i), { visible: true, left: 0, drift: 0 });
  const positions = Array.from({ length: 201 }, (_, k) => i - 1 + k / 100);
  const poses = positions.map((p) => panel(i, p));
  assert.deepEqual(
    poses,
    positions
      .reverse()
      .map((p) => panel(i, p))
      .reverse(),
  );
  for (let k = 1; k < poses.length; k++) {
    assert.ok(Math.abs(poses[k].drift - poses[k - 1].drift) < 0.016);
  }
}

// The strip and guide use the same time-based response, including after
// a direction change. Neither should overshoot when the input stops.
for (const hz of [30, 60, 120]) {
  const dt = 1000 / hz;
  for (const spacing of [549, 1238]) {
    let current = 0;
    for (const target of [spacing, 0, spacing * 0.1]) {
      for (let j = 0; j < hz * 1.5; j++) {
        const next = followPage(current, target, spacing, dt);
        assert.ok(
          next >= Math.min(current, target) &&
            next <= Math.max(current, target),
        );
        assert.ok(Math.abs(next - current) <= (2.83 * spacing) / hz);
        current = next;
      }
      assert.equal(current, target);
    }
    const mid = followPage(0, spacing, spacing, dt);
    assert.ok(followPage(mid, 0, spacing, dt) < mid);
  }
}

// In screen coordinates the guide follows the curve while the chapter
// beneath it travels left by exactly one screen width.
for (const [width, height] of [
  [320, 568],
  [1440, 900],
]) {
  for (let i = 0; i < 6; i++) {
    const a = { x: 0.21 * width, y: 0.32 * height, size: 1 };
    const b = { x: 0.52 * width, y: 0.15 * height, size: 0.6 };
    const point = (t) =>
      routeSignal(
        i,
        { ...a, x: a.x - t * width },
        { ...b, x: b.x + (1 - t) * width },
        t,
        width,
        height,
      );
    assert.deepEqual(point(0), a);
    assert.ok(Math.abs(point(0.001).x - a.x) < width * 0.000002);
    assert.ok(Math.abs(point(0.999).x - b.x) < width * 0.000002);
    assert.ok(Math.hypot(point(1).x - b.x, point(1).y - b.y) < 1e-8);
    for (let k = 1; k <= 200; k++) {
      const u = point((k - 1) / 200),
        v = point(k / 200);
      assert.ok(Math.hypot(v.x - u.x, v.y - u.y) < 0.006 * width);
      assert.ok(v.x >= u.x);
    }
  }
}

// Contact and Home share one beacon. The hidden midpoint is safe for swapping
// the underlying spreads, including on narrow screens.
for (const [w, h] of [
  [390, 844],
  [1440, 900],
]) {
  const from = { x: w * 0.5, y: h * 0.31, size: 0.88 };
  const to = { x: w * 0.24, y: h * 0.34, size: 1 };
  const pose = (t) => globalThis.FLIGHT.returnPose(t, from, to, w, h);
  let previous = pose(0);
  assert.deepEqual(previous.point, from);
  for (let i = 0; i <= 240; i++) {
    const t = i / 240;
    const frame = pose(t);
    assert.ok(frame.distance >= previous.distance);
    assert.ok(frame.spread >= 0 && frame.spread <= 1);
    if (t >= 0.2 && t <= 0.75) assert.equal(frame.spread, 0);
    assert.ok(
      Math.hypot(
        frame.point.x - previous.point.x,
        frame.point.y - previous.point.y,
      ) <
        0.02 * Math.max(w, h),
    );
    previous = frame;
  }
  assert.ok(
    Math.hypot(previous.point.x - to.x, previous.point.y - to.y) < 1e-8,
  );
  assert.equal(previous.point.size, 1);
  assert.equal(previous.field, 0);
  assert.equal(previous.spread, 1);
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

// Long links can swap the real scene only while the strip is invisible.
// Its dock changes at the swap. That must not change the guide's position.
for (const [w, h] of [
  [390, 844],
  [1440, 900],
]) {
  const start = { x: w * 0.46, y: h * 0.31, size: 1 };
  const aim = { x: w * 0.8, y: h * 0.65, size: 0.56 };
  const end = { x: w * 0.33, y: h * 0.08, size: 0.58 };
  const { jumpPose, jumpVisibility } = globalThis.FLIGHT;
  const sample = (t) => jumpPose(t, start, aim, t < 0.38 ? start : end, w, h);
  assert.deepEqual(sample(0).pilot, start);
  assert.equal(jumpVisibility(0), 1);
  assert.equal(jumpVisibility(1), 1);
  assert.equal(jumpVisibility(0.38), 0);
  let previous = start;
  for (let i = 1; i <= 500; i++) {
    const t = i / 500;
    const { pilot, energy } = sample(t);
    assert.ok(
      energy >= 0 &&
        energy <= 1 &&
        jumpVisibility(t) >= 0 &&
        jumpVisibility(t) <= 1,
    );
    assert.ok(
      Math.hypot(pilot.x - previous.x, pilot.y - previous.y) <
        Math.max(w, h) * 0.015,
    );
    assert.ok(pilot.size > 0);
    previous = pilot;
  }
  assert.ok(Math.hypot(previous.x - end.x, previous.y - end.y) < 1e-7);
  assert.equal(sample(1).energy, 0);
}

// A parked component should be identical on either side of a scroll stop.
const pose = FLIGHT.componentPose;
assert.deepEqual(pose(0).from, pose(1).to);
assert.equal(pose(0).power, 0);
assert.equal(pose(1).power, 0);
for (let i = 0; i <= 200; i++) {
  const t = i / 200;
  const { from, to, power } = pose(t);
  assert.ok(power >= 0 && power <= 1);
  assert.ok(from.alpha + to.alpha >= 1 - 1e-8);
  assert.ok(Math.abs(from.alpha - pose(1 - t).to.alpha) < 1e-8);
  for (const part of [from, to]) {
    assert.ok(part.scale > 0 && part.scale <= 1);
    assert.ok(part.x >= 0.47 * part.scale && part.x <= 1 - 0.47 * part.scale);
    assert.ok(part.y >= 0.43 * part.scale && part.y <= 1 - 0.43 * part.scale);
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
// Sharing and accessibility metadata must also work in the static HTML.
const person = JSON.parse(
  markup.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
);
assert.equal(person["@type"], "Person");
assert.ok(
  markup.includes('property="og:url"') && person.url.startsWith("https://"),
);
const share = markup.match(/property="og:image"\s+content="([^"]+)"/)[1];
assert.equal(new URL(share).origin, new URL(person.url).origin);
assert.equal(
  markup.match(/name="twitter:image"\s+content="([^"]+)"/)[1],
  share,
);
const preview = await readFile(
  new URL(".." + new URL(share).pathname, import.meta.url),
);
assert.equal(preview.readUInt32BE(16), 1200);
assert.equal(preview.readUInt32BE(20), 675);
const cv = markup.match(/href="([^"]+\.pdf)"\s+download/)[1];
assert.equal(
  (await readFile(new URL("../" + cv, import.meta.url))).toString(
    "ascii",
    0,
    5,
  ),
  "%PDF-",
);
assert.doesNotMatch(markup, /<script[^>]*src="[^"]*sculptures\.js"/);
const images = [...markup.matchAll(/<img\s+class="window-art"[^>]*>/g)];
assert.equal(images.length, PORTFOLIO_PROJECTS.length);
for (const [tag] of images) assert.match(tag, /alt="[^"]+\S"/);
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

// Every destination, including the first component on a return jump and
// the project summary, needs a distinct drawing and a continuous landing.
const shapes = new Set();
for (const { slug } of PORTFOLIO_PROJECTS) {
  const material = FLIGHT.componentMaterials[slug];
  assert.ok(material, slug);
  for (const { id } of [...PORTFOLIO_COMPONENTS[slug], { id: slug }]) {
    const [bearing, lines, trace] = FLIGHT.componentScores[id];
    const points = [];
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      for (let j = 0; j < lines; j++) {
        const point = trace(t, j, 0.5);
        assert.ok(point.every(Number.isFinite), id);
        points.push(point);
      }
    }
    const shape = JSON.stringify(points);
    assert.ok(!shapes.has(shape), id);
    shapes.add(shape);
    for (const wide of [true, false]) {
      const frame = (t) => pose(t, bearing, wide, material);
      assert.deepEqual(frame(0).from, frame(1).to);
      for (let i = 0; i <= 100; i++) {
        const { from, to } = frame(i / 100);
        assert.ok(from.alpha + to.alpha >= 1 - 1e-8, id);
        for (const object of [from, to]) {
          assert.ok(Object.values(object).every(Number.isFinite), id);
          assert.ok(
            object.x > 0 && object.x < 1 && object.y > 0 && object.y < 1,
            id,
          );
        }
      }
    }
  }
}
console.log(
  shapes.size + " distinct component and summary transitions verified.",
);

await import("../scenarios.js");
const { createSystem } = await import("../system-models.js");
for (const { slug } of PORTFOLIO_PROJECTS) {
  const { parts, links } = createSystem(slug);
  const expected = PORTFOLIO_COMPONENTS[slug].map((part) => part.id);
  assert.deepEqual(parts.map((part) => part.id).sort(), expected.sort());
  assert.ok(links.length > 0);
  const { duration, scenes } = globalThis.PORTFOLIO_STORIES[slug];
  const audio = await readFile(
    new URL("../assets/stories/" + slug + ".mp3", import.meta.url),
  );
  assert.ok(audio.length > 10000 && scenes.length >= 5);
  scenes.forEach(([title, caption, time], index) => {
    assert.ok(title && caption && time < duration);
    assert.ok(time > (scenes[index - 1]?.[2] ?? -1));
  });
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
