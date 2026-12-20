const INSPECTOR = {
  active: false,
  dragging: false,
  labels: true,
  yaw: -0.2,
  pitch: 0.36,
  zoom: 1,
  selected: null,
  records: [],
  project: null,
};
function modelHull(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (sorted.length < 3) return sorted;
  const cross = (o, a, b) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [],
    upper = [];
  for (const p of sorted) {
    while (lower.length > 1 && cross(lower.at(-2), lower.at(-1), p) <= 0)
      lower.pop();
    lower.push(p);
  }
  for (const p of [...sorted].reverse()) {
    while (upper.length > 1 && cross(upper.at(-2), upper.at(-1), p) <= 0)
      upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}
function polygonContains(polygon, x, y) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i],
      b = polygon[j];
    if (
      a[1] > y !== b[1] > y &&
      x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]
    )
      inside = !inside;
  }
  return inside;
}
function componentData() {
  return globalThis.PORTFOLIO_COMPONENTS[INSPECTOR.project.slug];
}
const componentLabelLayouts = new WeakMap();
function drawComponentMarkers(records, context) {
  if (!INSPECTOR.labels) return;
  const slug = INSPECTOR.project.slug;
  const components = componentData();
  const bounds = context.canvas.getBoundingClientRect(),
    compact = bounds.width < 600;
  const now = performance.now();
  let layouts = componentLabelLayouts.get(context.canvas);
  if (!layouts)
    componentLabelLayouts.set(context.canvas, (layouts = new Map()));
  const key = slug;
  let layout = layouts.get(key);
  if (
    !layout ||
    layout.width !== bounds.width ||
    layout.height !== bounds.height ||
    now - layout.time > 200
  ) {
    layout = {
      width: bounds.width,
      height: bounds.height,
      time: now,
      labels: new Map(),
    };
    layouts.set(key, layout);
  }
  // Time-based damping keeps labels attached without snapping between placements.
  const elapsed = Math.min(50, now - layout.time);
  const blend = calm.matches ? 1 : 1 - Math.exp(-elapsed / 85);
  layout.time = now;
  context.save();
  context.font = `500 ${bounds.width > 1100 ? 14 : 12}px Archivo, sans-serif`;
  context.textAlign = "left";
  context.textBaseline = "middle";
  const occupied = [],
    gap = compact ? 4 : 8,
    maxWidth = compact ? 105 : 165;
  {
    const hint = document
      .querySelector(".inspect-hint")
      .getBoundingClientRect();
    occupied.push({
      left: hint.left - bounds.left - 4,
      right: hint.right - bounds.left + 4,
      top: hint.top - bounds.top - 4,
      bottom: hint.bottom - bounds.top + 4,
    });
  }
  const extents = records.map((r) => ({
    left: Math.min(...r.points.map((p) => p[0])),
    right: Math.max(...r.points.map((p) => p[0])),
    top: Math.min(...r.points.map((p) => p[1])),
    bottom: Math.max(...r.points.map((p) => p[1])),
  }));
  const overlap = (a, b) =>
    Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
    Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  records.forEach((record, i) => {
    // Clear the previous frame's hit target, including when labels are offscreen.
    record.labelBounds = null;
    const data = components.find((item) => item.id === record.id);
    if (
      !data ||
      record.x < 0 ||
      record.x > bounds.width ||
      record.y < 0 ||
      record.y > bounds.height
    )
      return;
    const lines = [];
    for (const word of data.name.split(" ")) {
      const last = lines.at(-1);
      if (last && context.measureText(last + " " + word).width <= maxWidth)
        lines[lines.length - 1] += " " + word;
      else lines.push(word);
    }
    const padding = compact ? 5 : 8;
    const width =
      Math.ceil(Math.max(...lines.map((l) => context.measureText(l).width))) +
      2 * padding;
    const height = lines.length * 14 + (compact ? 5 : 8),
      shape = extents[i];
    const previous = layout.labels.get(record.id);
    const centerX = (shape.left + shape.right) / 2,
      centerY = (shape.top + shape.bottom) / 2;
    const radiusX = (shape.right - shape.left + width) / 2 + gap;
    const radiusY = (shape.bottom - shape.top + height) / 2 + gap;
    // The preferred side travels continuously around the projected component
    // with the camera angle; collision avoidance can gently steer it away.
    const angle =
      (record.y > bounds.height * 0.56 ? Math.PI / 2 : -Math.PI / 2) +
      record.cameraYaw * (compact ? 0.48 : 1) +
      record.cameraPitch * 0.2 +
      ((i % 3) - 1) * (compact ? 0.04 : 0.15);
    const candidates = [];
    for (const offset of [
      0,
      0.3,
      -0.3,
      0.65,
      -0.65,
      1.1,
      -1.1,
      1.6,
      -1.6,
      2.2,
      -2.2,
      Math.PI,
    ]) {
      const a = angle + offset,
        dx = Math.cos(a),
        dy = Math.sin(a);
      const radius = Math.min(
        radiusX / Math.max(0.001, Math.abs(dx)),
        radiusY / Math.max(0.001, Math.abs(dy)),
      );
      for (const distance of [0, height + gap, 2 * (height + gap)])
        candidates.push({
          left: centerX + dx * (radius + distance) - width / 2,
          top: centerY + dy * (radius + distance) - height / 2,
          offset,
          distance,
        });
    }
    let best = null;
    for (const { left, top, offset, distance } of candidates) {
      const x = Math.max(8, Math.min(bounds.width - width - 8, left));
      const y = Math.max(8, Math.min(bounds.height - height - 8, top));
      const rect = { left: x, top: y, right: x + width, bottom: y + height };
      const score =
        occupied.reduce((sum, r) => sum + overlap(rect, r) * 1000, 0) +
        extents.reduce((sum, r) => sum + overlap(rect, r) * 4, 0) +
        Math.abs(offset) * 22 +
        distance * 0.7 +
        // A small history bias stops near-equal placements alternating per frame.
        (previous
          ? Math.hypot(x - previous.targetX, y - previous.targetY) * 0.35
          : 0);
      if (!best || score < best.score) best = { ...rect, score };
    }
    const deltaX = previous ? best.left - previous.x : 0;
    const deltaY = previous ? best.top - previous.y : 0;
    // Bound travel speed when a crowded view requires a different label side.
    const follow = calm.matches
      ? 1
      : Math.min(
          blend,
          ((compact ? 400 : 650) * elapsed) /
            1000 /
            Math.max(1, Math.hypot(deltaX, deltaY)),
        );
    const x = previous ? previous.x + deltaX * follow : best.left;
    const y = previous ? previous.y + deltaY * follow : best.top;
    layout.labels.set(record.id, {
      x,
      y,
      targetX: best.left,
      targetY: best.top,
    });
    occupied.push({
      left: best.left - 4,
      right: best.right + 4,
      top: best.top - 4,
      bottom: best.bottom + 4,
    });
    record.labelBounds = {
      left: x,
      top: y,
      right: x + width,
      bottom: y + height,
    };
    record.labelX = x + width / 2;
    record.labelY = y + height / 2;
    const selected = record.id === INSPECTOR.selected;
    context.lineWidth = 1;
    context.fillStyle = "#080808";
    context.fillRect(x, y, width, height);
    context.strokeStyle = selected ? "#ddd" : "#333";
    context.strokeRect(x, y, width, height);
    context.fillStyle = selected ? "#fff" : "#ddd";
    lines.forEach((text, row) =>
      context.fillText(text, x + padding, y + (compact ? 9.5 : 11) + row * 14),
    );
  });
  context.restore();
}
function prepareInspector(project) {
  INSPECTOR.project = project;
  INSPECTOR.selected = null;
  document.getElementById("component-panel").hidden = true;
  const index = document.getElementById("component-index");
  index.replaceChildren();
  globalThis.PORTFOLIO_COMPONENTS[project.slug].forEach((item, i) => {
    const label = String(i + 1).padStart(2, "0") + " " + item.name;
    const button = document.createElement("button");
    button.textContent = label;
    button.dataset.component = item.id;
    button.setAttribute("aria-pressed", "false");
    button.onclick = () => selectComponent(item.id);
    index.append(button);
  });
  document.getElementById("inspect-project").textContent =
    project.name + " / Inspect";
}
const touches = new Map();
const poster = document.getElementById("inspect-poster");
const modelHint = document.querySelector(".inspect-hint");
const controlsHint = modelHint.textContent.trim();
const mobileInspector = matchMedia("(max-width: 1010px)");
function updateHint() {
  document.getElementById("component-copy").tabIndex = mobileInspector.matches
    ? 0
    : -1;
  if (poster.hidden)
    modelHint.textContent = mobileInspector.matches
      ? "Drag to rotate · Pinch to zoom · Tap a part"
      : controlsHint;
}
mobileInspector.addEventListener("change", updateHint);

function loadModel() {
  if (globalThis.SCULPTURES) return;
  const art = document
    .querySelector('[data-project="' + INSPECTOR.project.slug + '"]')
    .closest(".project-window")
    .querySelector(".window-art");
  poster.src = art.src;
  poster.alt = art.alt;
  poster.hidden = false;
  modelHint.textContent = "Loading 3D model…";
  import("./sculptures.js").catch(() => {
    modelHint.textContent =
      "Model unavailable. Choose a component to read its details.";
  });
}

function openInspector(id = null) {
  INSPECTOR.records = [];
  loadModel();
  updateHint();
  globalThis.JOURNEY.suspendReader();
  INSPECTOR.active = true;
  INSPECTOR.yaw = -0.2;
  INSPECTOR.pitch = 0.36;
  INSPECTOR.zoom = 1;
  touches.clear();
  INSPECTOR.dragging = false;
  document.getElementById("inside").classList.add("inspection-open");
  document.getElementById("inspector").hidden = false;
  document.getElementById("inspector").classList.remove("component-selected");
  document.getElementById("component-panel").hidden = true;
  INSPECTOR.selected = null;
  if (id) selectComponent(id);
  document.getElementById("inspect-canvas").focus({ preventScroll: true });
}
function closeInspector() {
  INSPECTOR.active = false;
  touches.clear();
  INSPECTOR.dragging = false;
  document.getElementById("inspector").hidden = true;
  document.getElementById("inside").classList.remove("inspection-open");
  document.getElementById("inspector").classList.remove("is-dragging");
  globalThis.JOURNEY.resumeReader();
  document.getElementById("inspect-open").focus({ preventScroll: true });
}
function selectComponent(id) {
  const data = componentData().find((item) => item.id === id);
  if (!data) return;
  INSPECTOR.selected = id;
  document.getElementById("component-title").textContent = data.name;
  const copy = document.getElementById("component-copy");
  copy.replaceChildren();
  for (const [title, key] of [
    ["What it is", "what"],
    ["How it works", "how"],
    ["Why it matters", "why"],
    ["My part", "scope"],
  ]) {
    const heading = document.createElement("h3"),
      paragraph = document.createElement("p");
    heading.textContent = title;
    paragraph.textContent = data[key];
    copy.append(heading, paragraph);
  }
  document.getElementById("component-panel").hidden = false;
  document.getElementById("inspector").classList.add("component-selected");
  document.querySelectorAll("#component-index button").forEach((button) => {
    const selected = button.dataset.component === id;
    button.setAttribute("aria-pressed", String(selected));
    if (selected && mobileInspector.matches) {
      const rail = button.parentElement;
      rail.scrollTo({
        left: button.offsetLeft + (button.offsetWidth - rail.clientWidth) / 2,
        behavior: calm.matches ? "instant" : "smooth",
      });
    }
  });
  copy.scrollTop = 0;
  document.getElementById("component-panel").scrollTop = 0;
}
function closeComponent() {
  INSPECTOR.selected = null;
  document.getElementById("component-panel").hidden = true;
  document.getElementById("inspector").classList.remove("component-selected");
  document
    .querySelectorAll("#component-index button")
    .forEach((button) => button.setAttribute("aria-pressed", "false"));
  document.getElementById("inspect-canvas").focus({ preventScroll: true });
}
function renderInspector(time) {
  const canvas = document.getElementById("inspect-canvas"),
    context = canvas.getContext("2d"),
    rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const ratio = Math.min(devicePixelRatio, mobileInspector.matches ? 1.65 : 2),
    width = Math.round(rect.width * ratio),
    height = Math.round(rect.height * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, rect.width, rect.height);
  if (!globalThis.SCULPTURES) return;
  INSPECTOR.records = globalThis.SCULPTURES.inspect(
    INSPECTOR,
    context,
    rect,
    time,
  );
  if (!poster.hidden) {
    poster.hidden = true;
    updateHint();
  }
  drawComponentMarkers(INSPECTOR.records, context);
  canvas.dataset.rotation =
    INSPECTOR.yaw.toFixed(3) + "," + INSPECTOR.pitch.toFixed(3);
  canvas.dataset.zoom = INSPECTOR.zoom.toFixed(2);
}
function hitComponent(x, y) {
  // A visible name is an explicit selection target, even over another hull.
  if (INSPECTOR.labels && !INSPECTOR.dragging) {
    const label = INSPECTOR.records.find((record) => {
      const r = record.labelBounds;
      return r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    });
    if (label) return label;
  }
  const id = globalThis.SCULPTURES?.pick(x, y);
  if (id) return INSPECTOR.records.find((record) => record.id === id);
  return INSPECTOR.records
    .filter((record) => polygonContains(record.polygon, x, y))
    .sort((a, b) => a.depth - b.depth)[0];
}
function trapInspectorFocus(event) {
  const candidates = [
    ...document.querySelectorAll(
      '#back, #inspector button, #inspect-canvas, #component-copy[tabindex="0"]',
    ),
  ].filter((node) => !node.closest("[hidden]") && node.getClientRects().length);
  const first = candidates[0],
    last = candidates.at(-1);
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

document.getElementById("component-close").onclick = closeComponent;
document.getElementById("inspect-reset").onclick = () => {
  INSPECTOR.yaw = -0.2;
  INSPECTOR.pitch = 0.36;
  INSPECTOR.zoom = 1;
};
document.getElementById("inspect-labels").onclick = () => {
  INSPECTOR.labels = !INSPECTOR.labels;
  const button = document.getElementById("inspect-labels");
  button.textContent = INSPECTOR.labels ? "Labels on" : "Labels off";
  button.setAttribute("aria-pressed", String(INSPECTOR.labels));
};
const inspectCanvas = document.getElementById("inspect-canvas");
inspectCanvas.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  inspectCanvas.setPointerCapture(event.pointerId);
  touches.set(event.pointerId, {
    x: event.clientX,
    y: event.clientY,
    startX: event.clientX,
    startY: event.clientY,
    moved: touches.size > 0,
  });
  if (touches.size > 1) {
    for (const point of touches.values()) point.moved = true;
  }
  INSPECTOR.dragging = true;
  document.getElementById("inspector").classList.add("is-dragging");
});
inspectCanvas.addEventListener("pointermove", (event) => {
  const pointer = touches.get(event.pointerId);
  if (touches.size > 1) {
    if (!pointer) return;
    const [a, b] = touches.values();
    const before = Math.hypot(a.x - b.x, a.y - b.y);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    const after = Math.hypot(a.x - b.x, a.y - b.y);
    if (before > 4 && after > 4) {
      INSPECTOR.zoom = Math.max(
        0.55,
        Math.min(2.4, (INSPECTOR.zoom * after) / before),
      );
    }
    return;
  }
  if (pointer) {
    // Finger jitter on a tap should neither rotate the model nor dismiss
    // a selection. Pinching already marks both pointers as moved.
    if (
      !pointer.moved &&
      event.pointerType === "touch" &&
      Math.hypot(
        event.clientX - pointer.startX,
        event.clientY - pointer.startY,
      ) < 7
    )
      return;
    INSPECTOR.yaw += (event.clientX - pointer.x) * 0.008;
    INSPECTOR.pitch = Math.max(
      -1.15,
      Math.min(1.15, INSPECTOR.pitch + (event.clientY - pointer.y) * 0.008),
    );
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (
      Math.hypot(
        event.clientX - pointer.startX,
        event.clientY - pointer.startY,
      ) > 5
    )
      pointer.moved = true;
  } else {
    const rect = inspectCanvas.getBoundingClientRect();
    inspectCanvas.style.cursor = hitComponent(
      event.clientX - rect.left,
      event.clientY - rect.top,
    )
      ? "pointer"
      : "grab";
  }
});
function endPointer(event) {
  const pointer = touches.get(event.pointerId);
  if (!pointer) return;
  touches.delete(event.pointerId);
  if (touches.size) return;
  INSPECTOR.dragging = false;
  document.getElementById("inspector").classList.remove("is-dragging");
  if (event.type === "pointerup" && !pointer.moved) {
    const rect = inspectCanvas.getBoundingClientRect(),
      hit = hitComponent(event.clientX - rect.left, event.clientY - rect.top);
    if (hit) selectComponent(hit.id);
  }
}
inspectCanvas.addEventListener("pointerup", endPointer);
inspectCanvas.addEventListener("pointercancel", endPointer);
inspectCanvas.addEventListener("lostpointercapture", endPointer);
inspectCanvas.addEventListener(
  "wheel",
  (event) => {
    if (!event.shiftKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    INSPECTOR.zoom = Math.max(
      0.55,
      Math.min(
        2.4,
        INSPECTOR.zoom * Math.exp(-(event.deltaY || event.deltaX) * 0.001),
      ),
    );
  },
  { passive: false },
);
inspectCanvas.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const move = {
    ArrowLeft: [-0.1, 0],
    ArrowRight: [0.1, 0],
    ArrowUp: [0, -0.1],
    ArrowDown: [0, 0.1],
  }[event.key];
  if (move) {
    event.preventDefault();
    INSPECTOR.yaw += move[0];
    INSPECTOR.pitch = Math.max(
      -1.15,
      Math.min(1.15, INSPECTOR.pitch + move[1]),
    );
  }
  if (["+", "=", "-"].includes(event.key)) {
    event.preventDefault();
    INSPECTOR.zoom = Math.max(
      0.55,
      Math.min(2.4, INSPECTOR.zoom * (event.key === "-" ? 0.9 : 1.1)),
    );
  }
});
// Shared by the story renderer without rebuilding the canvas or project data.
globalThis.MODEL_VIEWER = {
  modelHull,
  prepareInspector,
  openInspector,
  closeComponent,
  closeInspector,
  renderInspector,
  trapInspectorFocus,
};

document.getElementById("inspect-zoom-out").onclick = () => {
  INSPECTOR.zoom = Math.max(0.55, INSPECTOR.zoom * 0.85);
};
document.getElementById("inspect-zoom-in").onclick = () => {
  INSPECTOR.zoom = Math.min(2.4, INSPECTOR.zoom * 1.15);
};
