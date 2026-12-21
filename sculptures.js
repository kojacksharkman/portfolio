import * as T from "three";
import { createSystem, plans } from "./system-models.js";

const stage = document.querySelector(".inspect-viewport");
const canvas = document.createElement("canvas");
canvas.className = "sculpture";
canvas.setAttribute("aria-hidden", "true");
const options = { alpha: true, antialias: true, powerPreference: "low-power" };
const context = canvas.getContext("webgl2", options);
const renderer =
  context && new T.WebGLRenderer({ canvas, context, ...options });
const camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 100);
camera.position.z = 16;
const studio = new T.Scene();
let assembly, savedWidth, savedHeight;

function mount(parent, w, h, ratio) {
  if (canvas.parentElement !== parent) {
    parent.prepend(canvas);
  }
  const width = Math.round(w * ratio),
    height = Math.round(h * ratio);
  if (width !== savedWidth || height !== savedHeight) {
    renderer.setSize(width, height, false);
    savedWidth = width;
    savedHeight = height;
  }
}
function lens(w, h, scale) {
  camera.right = w / (2 * scale);
  camera.left = -camera.right;
  camera.top = h / (2 * scale);
  camera.bottom = -camera.top;
  camera.updateProjectionMatrix();
}

canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  canvas.hidden = true;
});
canvas.addEventListener("webglcontextrestored", () => {
  canvas.hidden = false;
});

const ray = new T.Raycaster();
let activeModel = false;
const pictures = new Map();
function project(point, rect) {
  const screen = point.project(camera);
  return [
    ((screen.x + 1) * rect.width) / 2,
    ((1 - screen.y) * rect.height) / 2,
  ];
}
function pick(x, y) {
  if (!activeModel) return;
  const { width, height } = stage.getBoundingClientRect();
  ray.setFromCamera(
    new T.Vector2((2 * x) / width - 1, 1 - (2 * y) / height),
    camera,
  );
  return ray.intersectObjects(
    assembly.parts.map((part) => part.object),
    true,
  )[0]?.object.userData.part;
}
// Use the same eased framing for the WebGL scene and the illustrated fallback.
// The user's orbit and zoom stay intact when focus returns to the full system.
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
function frame(view, rect) {
  const now = performance.now();
  const motion = (view.motion ||= {
    center: new T.Vector3(),
    focus: 0,
    last: now,
  });
  const blend = reducedMotion.matches
    ? 1
    : 1 - Math.exp(-Math.min(80, now - motion.last) / 190);
  motion.last = now;
  const id = view.selected;
  const target = id
    ? new T.Vector3(...plans[view.project.slug].nodes[id])
    : new T.Vector3();
  motion.center.lerp(target, blend);
  motion.focus += ((id ? 1 : 0) - motion.focus) * blend;
  const spread = T.MathUtils.smoothstep(view.assembly, 0.12, 0.93);
  const rotation = new T.Euler(
    view.pitch,
    view.yaw + (1 - spread) * 0.82,
    0,
    "XYZ",
  );
  const scale = spread * 0.97 + 0.03;
  const offset = motion.center
    .clone()
    .multiplyScalar(-0.42 * motion.focus * scale)
    .applyEuler(rotation);
  const unit =
    Math.max(
      1,
      Math.min(
        rect.width / 6.18,
        (rect.height - 30) / (view.project.slug === "inception" ? 5.45 : 5.04),
      ),
    ) *
    view.zoom *
    (1 + motion.focus * 0.18);
  offset.y += (view.project.slug === "inception" ? -0.12 : 0) + 10 / unit;

  return { rotation, offset, unit, scale, blend, id };
}
function fallback(view, ctx, rect, framing) {
  const { rotation, offset, unit, scale, id: focus } = framing;
  const { nodes, edges } = plans[view.project.slug];

  const records = Object.entries(nodes)
    .map(([id, point]) => {
      const pos = new T.Vector3(...point)
        .multiplyScalar(scale)
        .applyEuler(rotation)
        .add(offset);
      const [x, y] = project(pos.clone(), rect);
      if (!pictures.has(id)) {
        const image = new Image();
        image.src = globalThis.componentImage(id);
        pictures.set(id, image);
      }
      const corners = [
        [-0.56, -0.44],
        [0.56, -0.44],
        [0.56, 0.44],
        [-0.56, 0.44],
      ].map(([a, b]) => [x + unit * a, y + unit * b]);
      return {
        id,
        x,
        y,
        depth: -pos.z,
        points: corners,
        polygon: corners,
        cameraYaw: view.yaw,
        cameraPitch: view.pitch,
      };
    })
    .sort((a, b) => b.depth - a.depth);
  ctx.save();
  ctx.strokeStyle = "#888";
  for (const edge of edges) {
    const [a, b] = edge.map((id) => records.find((r) => r.id === id));
    const active = edge.includes(focus);
    ctx.lineWidth = active ? 2 : 1;
    ctx.strokeStyle = active ? "#888" : "#8887";
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (const { id, x, y } of records) {
    const image = pictures.get(id),
      w = scale * unit * (focus === id ? 1.77 : 1.48);
    ctx.globalAlpha = focus && focus !== id ? 0.48 : 1;
    if (image.naturalWidth)
      ctx.drawImage(image, x - w / 2, y - w * 0.395, w, w * 0.79);
  }
  ctx.restore();
  return records;
}
function inspect(view, ctx, rect, time) {
  const { width, height } = rect;
  const slug = view.project.slug;
  const framing = frame(view, rect);
  const { rotation, offset, unit, scale: spread, blend, id: focus } = framing;
  lens(width, height, unit);
  camera.updateMatrixWorld();
  activeModel = renderer && !context.isContextLost();
  if (!activeModel) return fallback(view, ctx, rect, framing);
  mount(
    stage,
    width,
    height,
    Math.min(devicePixelRatio, innerWidth <= 1010 ? 1.5 : 2, 1650 / width),
  );
  if (assembly?.slug !== slug) {
    if (assembly) {
      studio.remove(assembly.group);
      for (const part of assembly.parts)
        for (const mat of part.finishes) mat.dispose();
      assembly.group.traverse((o) => {
        if (o.isMesh) o.geometry.dispose();
      });
    }
    assembly = createSystem(slug, !stage.closest(".paper"));
    // Materials in the original palette are shared. Fade only local copies.
    for (const part of assembly.parts) {
      const copies = new Map();
      part.object.traverse((mesh) => {
        if (!mesh.isMesh) return;
        const base = mesh.material;
        if (!copies.has(base)) copies.set(base, base.clone());
        mesh.material = copies.get(base);
      });
      part.finishes = [...copies.values()];
      part.weight = 0;
      part.rest = part.object.position.clone();
    }
    studio.add(assembly.group);
  }
  const { group, parts, links } = assembly;
  group.visible = true;
  group.rotation.copy(rotation);
  group.position.copy(offset);
  group.scale.setScalar(spread);
  group.updateMatrixWorld(true);
  for (const [index, part] of parts.entries()) {
    // Separate the pieces in depth, then align their sockets before the wires appear.
    const arrived = T.MathUtils.smoothstep(
      view.assembly,
      0.1 + index * 0.033,
      0.78 + index * 0.032,
    );
    part.object.position.copy(part.rest).multiplyScalar(0.24 + 0.76 * arrived);
    part.object.position.z +=
      (1 - arrived) * (index - (parts.length - 1) / 2) * 0.65;
    part.object.rotation.y = (1 - arrived) * (index % 2 ? 1 : -1) * 1.14;
    part.weight += ((part.id === focus ? 1 : 0) - part.weight) * blend;
    const scale = (1 + 0.14 * part.weight) * (0.7 + 0.3 * arrived);
    for (const mat of part.finishes) {
      mat.opacity +=
        ((focus && part.id !== focus ? 0.42 : 1) - mat.opacity) * blend;
      mat.transparent = mat.opacity < 0.995;
    }
    part.object.scale.setScalar(scale);
    part.shadow.scale.set(1.28 * scale, 0.245 * scale, 1);
    const offset = new T.Vector3(0, -0.57 * scale, -0.37).applyQuaternion(
      group.quaternion.clone().invert(),
    );
    part.shadow.position.copy(part.object.position).add(offset);
  }
  links.forEach(({ path, signal, wire, a, b }, i) => {
    const attached = T.MathUtils.smoothstep(view.assembly, 0.7, 1);
    wire.geometry.setDrawRange(
      0,
      Math.floor((wire.geometry.index.count / 3) * attached) * 3,
    );
    const adjacent = a === focus || b === focus;
    wire.visible = !focus || adjacent;
    signal.visible = view.assembly === 1 && wire.visible;
    if (!signal.visible) return;
    const t = (time * 0.21 + i * 0.37 + 0.33) % 1;
    const reverse = b === focus;
    path.getPoint(reverse ? 1 - t : t, signal.position);
    signal.scale.setScalar(focus ? 1.7 : 1);
  });
  renderer.render(studio, camera);
  return parts.map(({ object, id, corners }) => {
    const world = object.getWorldPosition(new T.Vector3());
    const depth = -world.z;
    const [x, y] = project(world, rect);
    const points = corners.map((point) =>
      project(point.clone().applyMatrix4(object.matrixWorld), rect),
    );
    return {
      id,
      x,
      y,
      points,
      polygon: globalThis.MODEL_VIEWER.modelHull(points),
      depth,
      cameraYaw: view.yaw,
      cameraPitch: view.pitch,
    };
  });
}
globalThis.SCULPTURES = { inspect, pick };
