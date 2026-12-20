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
function fallback(view, ctx, rect, unit) {
  const { nodes, edges } = plans[view.project.slug];
  const rotation = new T.Euler(view.pitch, view.yaw, 0, "XYZ");
  const records = Object.entries(nodes)
    .map(([id, point]) => {
      const pos = new T.Vector3(...point).applyEuler(rotation);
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
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (const { id, x, y } of records) {
    const image = pictures.get(id),
      w = unit * (view.selected === id ? 1.77 : 1.48);
    if (image.naturalWidth)
      ctx.drawImage(image, x - w / 2, y - w * 0.395, w, w * 0.79);
  }
  ctx.restore();
  return records;
}
function inspect(view, ctx, rect, time) {
  const { width, height } = rect;
  const slug = view.project.slug;
  const unit =
    Math.min(
      width / 6.18,
      (height - 30) / (slug === "inception" ? 5.15 : 4.78),
    ) * view.zoom;
  lens(width, height, unit);
  camera.updateMatrixWorld();
  activeModel = renderer && !context.isContextLost();
  if (!activeModel) return fallback(view, ctx, rect, unit);
  mount(
    stage,
    width,
    height,
    Math.min(devicePixelRatio, innerWidth <= 1010 ? 1.5 : 2, 1650 / width),
  );
  if (assembly?.slug !== slug) {
    if (assembly) {
      studio.remove(assembly.group);
      assembly.group.traverse((o) => {
        if (o.isMesh) o.geometry.dispose();
      });
    }
    assembly = createSystem(slug, !stage.closest(".paper"));
    studio.add(assembly.group);
  }
  const { group, parts, links } = assembly;
  group.visible = true;
  group.rotation.set(view.pitch, view.yaw, 0, "XYZ");
  const rise = slug === "inception" ? -0.12 : 0;
  group.position.y = rise + 10 / unit;
  for (const part of parts) {
    const scale = part.id === view.selected ? 1.16 : 1;
    part.object.scale.setScalar(scale);
    part.shadow.scale.set(1.28 * scale, 0.245 * scale, 1);
    const offset = new T.Vector3(0, -0.57 * scale, -0.37).applyQuaternion(
      group.quaternion.clone().invert(),
    );
    part.shadow.position.copy(part.object.position).add(offset);
  }
  links.forEach(({ path, signal }, i) => {
    path.getPoint((time * 0.21 + i * 0.37 + 0.33) % 1, signal.position);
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
