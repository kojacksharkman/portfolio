const PROJECTS = globalThis.PORTFOLIO_PROJECTS;
const $ = (s) => document.querySelector(s),
  c = $("#c"),
  inside = $("#inside");
let g = c.getContext("2d");
const calm = matchMedia("(prefers-reduced-motion: reduce)"),
  TAU = Math.PI * 2;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const stars = Array.from({ length: 320 }, () => [
  rnd() * 6 - 3,
  rnd() * 6 - 3,
  rnd() * 4,
]);
let W,
  H,
  U,
  state = 0,
  time = 0,
  last = 0,
  al = 1;
function size() {
  const d = Math.min(devicePixelRatio, 2);
  W = innerWidth;
  H = innerHeight;
  U = Math.min(W * 0.42, H * 0.27);
  c.width = W * d;
  c.height = H * d;
  g.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener("resize", size);
size();
const clamp = (t, min = 0, max = 1) => Math.max(min, Math.min(max, t)),
  ease = (t) => t * t * (3 - 2 * t);
const ink = (a) =>
  (g.strokeStyle = g.fillStyle = "rgba(255,255,255," + a * al + ")");
const line = (...p) => {
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.stroke();
};
const oval = (x, y, a, b) => {
  g.beginPath();
  g.ellipse(x, y, a, b, 0, 0, TAU);
  g.stroke();
};
const dust = Array.from({ length: 1100 }, (_, i) => {
  const t = rnd();
  return [
    t * 1.7 + 0.03,
    t * 7 + ((i % 3) * TAU) / 3 + (rnd() - 0.5) * 0.8,
    rnd(),
    (rnd() - 0.5) * 0.08,
  ];
});
function galaxy() {
  for (const [r, a, b, y] of dust) {
    const q = a + time * 0.06,
      s = b * 0.016 + 0.004;
    ink(0.25 + b * 0.75 * (1 - r / 2.2));
    g.fillRect(
      Math.cos(q) * r,
      Math.sin(q) * r * 0.42 + y + Math.cos(q) * r * 0.14,
      s,
      s,
    );
  }
  for (let i = 1; i < 9; i++) {
    ink(0.5 - i * 0.055);
    oval(0, 0, i * 0.035, i * 0.022);
  }
}
function person(dx, a) {
  ink(a);
  for (let y = -0.95; y < 1.15; y += 0.045) {
    const w =
      y < -0.05
        ? Math.sqrt(Math.max(0, 0.22 - (y + 0.5) ** 2)) * 0.85
        : y < 0.15
          ? 0.17
          : Math.min(0.95, 0.2 + Math.sqrt(y - 0.15) * 0.85);
    if (w) line(dx - w, y, dx + w, y);
  }
}
function about() {
  for (let i = 1; i < 7; i++) {
    const t = (time * 0.18 + i / 6) % 1,
      s = i % 2 ? 1 : -1;
    person(s * (2.6 - t * 2.6), 0.13 * Math.sin(t * Math.PI));
  }
  person(0, 0.85);
}
// Project artifacts: small spatial models of what each project does.
function projectArtifact(slug, layer = 0, unfold = 0) {
  const focusMaps = {
    geodispatch: [
      [1, 1, 1, 0.35],
      [1, 1, 1, 0.25],
      [0.2, 1, 0.5, 0.2],
      [0.15, 0.4, 1, 0.2],
      [0.15, 0.2, 0.25, 1],
      [0.65, 0.8, 0.8, 0.8],
    ],
    webserv: [
      [1, 1, 1],
      [1, 0.18, 0.18],
      [0.25, 1, 0.25],
      [0.18, 0.3, 1],
      [1, 1, 1],
    ],
    "ft-irc": [
      [1, 1, 1],
      [1, 0.25, 0.25],
      [0.5, 1, 0.5],
      [0.4, 0.4, 1],
      [0.3, 1, 1],
    ],
    inception: [
      [1, 1, 1],
      [0.6, 1, 0.25],
      [1, 0.5, 0.25],
      [0.25, 0.6, 1],
      [0.6, 1, 0.3],
    ],
  };
  let group = 0;
  const maps = focusMaps[slug],
    at = Math.min(maps.length - 1, Math.floor(layer)),
    t = ease(clamp(layer - at));
  const strength = () => {
    const a = maps[at][group] ?? 1,
      b = maps[Math.min(at + 1, maps.length - 1)][group] ?? 1;
    return INSPECTOR.drawing ? 1 : 1 - unfold + unfold * (a + (b - a) * t);
  };
  const interactive = INSPECTOR.drawing;
  const yaw = interactive
      ? INSPECTOR.yaw
      : -0.42 + unfold * 0.22 + Math.sin(time * 0.09) * 0.035,
    pitch = interactive ? INSPECTOR.pitch : 0.48 - unfold * 0.12;
  const records = new Map();
  const projectionTransform = g.getTransform();
  const pixelRatio = g.canvas.width / g.canvas.getBoundingClientRect().width;
  let componentId = null;
  const mark = (id, vertices) => {
    if (!id) return;
    const transform = projectionTransform,
      ratio = pixelRatio;
    const record = records.get(id) || { id, points: [], depth: 0, count: 0 };
    vertices.forEach((vertex) => {
      const p = point(vertex);
      record.points.push([
        (transform.a * p[0] + transform.c * p[1] + transform.e) / ratio,
        (transform.b * p[0] + transform.d * p[1] + transform.f) / ratio,
      ]);
      record.depth += p.depth;
      record.count++;
    });
    records.set(id, record);
  };
  const point = ([x, y, z]) => {
    y += (group - 1) * unfold * 0.06;
    const rx = x * Math.cos(yaw) + z * Math.sin(yaw),
      rz = -x * Math.sin(yaw) + z * Math.cos(yaw);
    const ry = y * Math.cos(pitch) - rz * Math.sin(pitch),
      depth = y * Math.sin(pitch) + rz * Math.cos(pitch);
    const perspective = 4 / (4 + depth);
    const projected = [rx * perspective, ry * perspective];
    projected.depth = depth;
    return projected;
  };
  const path = (vertices, opacity = 0.35) => {
    ink(
      opacity *
        strength() *
        (interactive && INSPECTOR.selected
          ? componentId === INSPECTOR.selected
            ? 1
            : 0.35
          : 1),
    );
    line(...vertices.flatMap(point));
  };
  // Every icon is built from spatial vertices, so it keeps its form on rotation.
  const symbol = (kind, id, x, y, z, size = 1) => {
    componentId = id;
    const vertices = [];
    const stroke = (points, opacity = 0.75) => {
      const world = points.map(([a, b, c = 0]) => [
        x + a * size,
        y + b * size,
        z + c * size,
      ]);
      vertices.push(...world);
      path(world, opacity);
    };
    const ring = (height, radius = 0.3) =>
      stroke(
        Array.from({ length: 33 }, (_, i) => {
          const angle = (i / 32) * TAU;
          return [Math.cos(angle) * radius, height, Math.sin(angle) * radius];
        }),
        0.65,
      );
    const frame = (outline, depth = 0.07) => {
      stroke([...outline, outline[0]]);
      stroke(
        [...outline, outline[0]].map(([a, b]) => [a, b, depth]),
        0.3,
      );
      outline.forEach(([a, b]) =>
        stroke(
          [
            [a, b, 0],
            [a, b, depth],
          ],
          0.35,
        ),
      );
    };
    const rows = (count = 3) => {
      for (let i = 0; i < count; i++)
        stroke(
          [
            [-0.2, -0.12 + i * 0.12, -0.01],
            [i % 2 ? 0.1 : 0.2, -0.12 + i * 0.12, -0.01],
          ],
          0.5,
        );
    };
    if (kind === "database" || kind === "storage") {
      [-0.3, -0.1, 0.1, 0.3].forEach((h) => ring(h));
      [-1, 1].forEach((side) =>
        stroke([
          [side * 0.3, -0.3, 0],
          [side * 0.3, 0.3, 0],
        ]),
      );
      if (kind === "storage")
        stroke(
          [
            [-0.15, 0.42, 0],
            [0.15, 0.42, 0],
          ],
          0.5,
        );
    } else if (kind === "gateway") {
      frame(
        [
          [-0.32, 0.3],
          [-0.32, -0.3],
          [0.32, -0.3],
          [0.32, 0.3],
          [0.17, 0.3],
          [0.17, -0.12],
          [-0.17, -0.12],
          [-0.17, 0.3],
        ],
        0.22,
      );
      stroke([
        [-0.11, -0.37],
        [-0.11, -0.49],
        [0, -0.56],
        [0.11, -0.49],
        [0.11, -0.37],
        [-0.11, -0.37],
      ]);
      stroke([
        [-0.11, -0.37],
        [-0.11, -0.23],
        [0.11, -0.23],
        [0.11, -0.37],
      ]);
    } else if (kind === "validator") {
      frame(
        [
          [-0.32, -0.32],
          [0.32, -0.32],
          [0.32, 0.02],
          [0, 0.38],
          [-0.32, 0.02],
        ],
        0.1,
      );
      stroke(
        [
          [-0.17, -0.02, -0.02],
          [-0.04, 0.1, -0.02],
          [0.18, -0.15, -0.02],
        ],
        1,
      );
    } else if (kind === "bot") {
      frame(
        [
          [-0.3, -0.23],
          [0.3, -0.23],
          [0.3, 0.25],
          [-0.3, 0.25],
        ],
        0.22,
      );
      [-0.13, 0.13].forEach((a) =>
        stroke(
          [
            [a, -0.1, -0.01],
            [a, 0, -0.01],
          ],
          1,
        ),
      );
      stroke([
        [-0.12, 0.13, -0.01],
        [0.12, 0.13, -0.01],
      ]);
      stroke([
        [0, -0.23],
        [0, -0.4],
        [0.08, -0.4],
      ]);
      [-1, 1].forEach((a) =>
        stroke([
          [a * 0.3, -0.08],
          [a * 0.4, -0.08],
          [a * 0.4, 0.12],
          [a * 0.3, 0.12],
        ]),
      );
    } else if (kind === "router") {
      ring(0, 0.14);
      [
        [-0.34, -0.28],
        [0.34, -0.28],
        [-0.34, 0.28],
        [0.34, 0.28],
      ].forEach(([a, b]) => {
        stroke([
          [0, 0, 0],
          [a, b, 0],
        ]);
        stroke([
          [a - 0.06, b - 0.06],
          [a + 0.06, b - 0.06],
          [a + 0.06, b + 0.06],
          [a - 0.06, b + 0.06],
          [a - 0.06, b - 0.06],
        ]);
      });
    } else if (kind === "chat") {
      frame(
        [
          [-0.34, -0.24],
          [0.34, -0.24],
          [0.34, 0.16],
          [-0.08, 0.16],
          [-0.24, 0.32],
          [-0.24, 0.16],
          [-0.34, 0.16],
        ],
        0.08,
      );
      rows(2);
    } else if (kind === "document" || kind === "logs" || kind === "response") {
      if (kind === "logs") {
        stroke(
          [
            [-0.17, -0.4, 0.08],
            [0.35, -0.4, 0.08],
            [0.35, 0.22, 0.08],
          ],
          0.4,
        );
        stroke(
          [
            [-0.12, -0.45, 0.16],
            [0.4, -0.45, 0.16],
            [0.4, 0.17, 0.16],
          ],
          0.25,
        );
      }
      frame([
        [-0.27, -0.34],
        [0.1, -0.34],
        [0.27, -0.17],
        [0.27, 0.34],
        [-0.27, 0.34],
      ]);
      stroke([
        [0.1, -0.34],
        [0.1, -0.17],
        [0.27, -0.17],
      ]);
      rows();
      if (kind === "response")
        stroke(
          [
            [0.05, 0.22, -0.02],
            [0.22, 0.22, -0.02],
            [0.14, 0.15, -0.02],
          ],
          1,
        );
    } else if (kind === "packet") {
      frame(
        [
          [-0.34, -0.2],
          [0.34, -0.2],
          [0.34, 0.2],
          [-0.34, 0.2],
        ],
        0.12,
      );
      stroke([
        [-0.34, -0.2, -0.01],
        [0, 0.05, -0.01],
        [0.34, -0.2, -0.01],
      ]);
    } else {
      // A screen with browser chrome and actual chart/content marks.
      frame(
        [
          [-0.38, -0.28],
          [0.38, -0.28],
          [0.38, 0.23],
          [-0.38, 0.23],
        ],
        0.1,
      );
      stroke(
        [
          [-0.38, -0.16, -0.01],
          [0.38, -0.16, -0.01],
        ],
        0.45,
      );
      [-0.29, -0.22, -0.15].forEach((a) =>
        stroke([
          [a, -0.22, -0.01],
          [a + 0.025, -0.22, -0.01],
        ]),
      );
      if (kind === "dashboard") {
        stroke(
          [
            [-0.28, 0.12, -0.01],
            [-0.13, -0.03, -0.01],
            [0, 0.06, -0.01],
            [0.2, -0.09, -0.01],
            [0.29, -0.02, -0.01],
          ],
          1,
        );
        stroke(
          [
            [-0.28, -0.07, -0.01],
            [-0.28, 0.16, -0.01],
            [0.29, 0.16, -0.01],
          ],
          0.4,
        );
      } else rows(2);
      stroke(
        [
          [0, 0.23, 0.05],
          [0, 0.37, 0.05],
          [-0.2, 0.37, 0.05],
          [0.2, 0.37, 0.05],
        ],
        0.55,
      );
    }
    mark(id, vertices);
    componentId = null;
  };
  const packet = (a, b, offset = 0) => {
    const t = calm.matches ? 0.5 : (time * 0.22 + offset) % 1,
      p = a.map((v, i) => v + (b[i] - v) * t),
      [x, y] = point(p);
    ink(0.9 * strength());
    g.fillRect(x - 0.018, y - 0.018, 0.036, 0.036);
  };
  if (slug === "geodispatch") {
    const height = (x, z) =>
      0.4 -
      0.35 * Math.exp(-((x + 0.45) ** 2 + (z - 0.2) ** 2) * 3) -
      0.2 * Math.exp(-((x - 0.6) ** 2 + (z + 0.45) ** 2) * 5);
    componentId = "terrain";
    for (let row = 0; row <= 12; row++) {
      const v = -1.2 + row * 0.2;
      path(
        Array.from({ length: 25 }, (_, i) => {
          const x = -1.2 + i * 0.1;
          return [x, height(x, v), v];
        }),
        0.22,
      );
      path(
        Array.from({ length: 25 }, (_, i) => {
          const z = -1.2 + i * 0.1;
          return [v, height(v, z), z];
        }),
        0.22,
      );
    }
    mark("terrain", [
      [-1.2, 0.4, -1.2],
      [1.2, 0.4, -1.2],
      [1.2, 0.4, 1.2],
      [-1.2, 0.4, 1.2],
    ]);
    componentId = null;
    group = 1;
    const sites = [
      [-0.8, -0.35, 0.15, "dashboard", "metrics"],
      [0.1, -0.45, -0.65, "logs", "logs"],
      [0.9, -0.3, 0.55, "gateway", "health"],
    ];
    sites.forEach(([x, y, z, kind, id], i) => {
      symbol(kind, id, x, y, z, 0.65);
      const start = [x, y + 0.25, z],
        end = [0, -0.95, 0];
      group = 2;
      path([start, end], 0.3);
      packet(start, end, i * 0.27);
      group = 1;
    });
    group = 2;
    symbol("router", "coordination", 0, -0.95, 0, 0.65);
    group = 3;
    symbol("database", "recovery", 0, 0.85, 0.4, 0.85);
  } else if (slug === "webserv") {
    const stages = [-0.85, 0, 0.85];
    stages.forEach((x, i) => {
      group = i;
      symbol(
        ["document", "validator", "response"][i],
        ["parser", "validator", "serializer"][i],
        x,
        0,
        0,
        0.85,
      );
      if (i < 2) {
        const a = [x + 0.3, 0, 0],
          b = [stages[i + 1] - 0.3, 0, 0];
        path([a, b], 0.45);
        packet(a, b, i * 0.4);
      }
    });
    group = 0;
    symbol("packet", "input", -1.45, -0.55, 0.1, 0.55);
    path(
      [
        [-1.45, -0.4, 0.1],
        [-1.45, 0, 0],
        [-1.1, 0, 0],
      ],
      0.4,
    );
    packet([-1.45, -0.4, 0.1], [-1.1, 0, 0]);
    group = 2;
    symbol("packet", "output", 1.45, 0.55, 0.1, 0.55);
    path(
      [
        [1.1, 0, 0],
        [1.45, 0, 0],
        [1.45, 0.4, 0.1],
      ],
      0.4,
    );
    packet([1.1, 0, 0], [1.45, 0.4, 0.1], 0.6);
  } else if (slug === "ft-irc") {
    symbol("bot", "bot", 0, 0, 0, 0.9);
    const peers = [
      [-1, -0.7, 0.3, "chat", "public"],
      [0.95, -0.65, -0.25, "chat", "private"],
      [-0.95, 0.55, -0.35, "router", "commands"],
      [0.9, 0.6, 0.45, "database", "store"],
    ];
    peers.forEach(([x, y, z, kind, id], i) => {
      group = 2;
      symbol(kind, id, x, y, z, 0.65);
      group = 1;
      path(
        [
          [x, y, z],
          [0, 0, 0],
        ],
        0.25,
      );
      if (i % 2) packet([0, 0, 0], [x, y, z], i * 0.18);
      else packet([x, y, z], [0, 0, 0], i * 0.18);
    });
  } else {
    const services = [
      [-0.85, -0.6, -0.35, "gateway", "nginx"],
      [0.3, -0.6, -0.35, "application", "wordpress"],
      [-0.85, 0.2, -0.35, "database", "mariadb"],
      [0.25, 0.2, -0.35, "application", "adminer"],
      [0.85, -0.25, 0.65, "dashboard", "portainer"],
    ];
    services.forEach(([x, y, z, kind, id], i) => {
      group = i < 3 ? 0 : 1;
      symbol(kind, id, x, y, z, 0.75);
      const a = [x, y + 0.2, z],
        b = [0, 0.75, 0.3];
      group = 1;
      path([a, b], 0.22);
      packet(a, b, i * 0.17);
    });
    symbol("router", "network", -0.8, 0.8, 0.65, 0.65);
    group = 2;
    symbol("storage", "volumes", 0.4, 0.95, 0.5, 0.8);
  }
  return [...records.values()].map((record) => ({
    ...record,
    cameraYaw: yaw,
    cameraPitch: pitch,
    polygon: modelHull(record.points),
    x: record.points.reduce((sum, p) => sum + p[0], 0) / record.count,
    y: record.points.reduce((sum, p) => sum + p[1], 0) / record.count,
    depth: record.depth / record.count,
  }));
}
const scenes = [
  galaxy,
  about,
  ...PROJECTS.map((project) => () => projectArtifact(project.slug)),
  null,
  galaxy,
];
let activeProject = PROJECTS[0],
  returnButton = null;
let detailMix = 0,
  detailTarget = 0,
  detailLayer = 0,
  lastChapter = -1;
const modes = {
  geodispatch: ["Detect", "Observe", "Recover"],
  webserv: ["Parse", "Validate", "Serialize"],
  "ft-irc": ["Receive", "Route", "Reply"],
  inception: ["Build", "Connect", "Persist"],
};
function show1(n, scale, a) {
  if (a < 0.01 || !scenes[n]) return;
  al = a;
  g.save();
  g.translate(W / 2, H * 0.37);
  const fit = W < 700 && n >= 2 && n < PROJECTS.length + 2 ? 0.78 : 1;
  g.scale(U * scale * fit, U * scale * fit);
  g.lineWidth = 1 / (U * scale * fit);
  const records = scenes[n](n);
  g.restore();
  if (records && a > 0.95 && scale < 1.15)
    drawComponentMarkers(records, g, PROJECTS[n - 2].slug, "preview");
  al = 1;
}
// The same artifact becomes an exploded, highlighted model inside the project.
function system(layer, unfold) {
  // Leave room for the chapter rail above and the component controls below.
  const fit = W < 700 ? 0.46 : 0.58;
  g.save();
  g.translate(W / 2, H * (0.35 - 0.01 * unfold));
  g.scale(U * fit, U * fit);
  g.lineWidth = 1 / (U * fit);
  const records = projectArtifact(activeProject.slug, layer, unfold);
  g.restore();
  drawComponentMarkers(records, g);
}
function element(tag, text, parent) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
function loadProject(project) {
  activeProject = project;
  prepareInspector(project);
  lastChapter = -1;
  inside.setAttribute("aria-label", project.name);
  const content = $("#project-content");
  content.replaceChildren();
  project.chapters.forEach((chapter, i) => {
    const section = document.createElement("section"),
      hold = document.createElement("div");
    hold.className = "hold";
    element(
      "p",
      project.name + " / " + String(i + 1).padStart(2, "0"),
      hold,
    ).className = "chapter-label";
    element("h2", chapter.title, hold);
    element("p", chapter.text, hold);
    if (i === 0)
      element("p", "My role: " + project.role, hold).className = "role";
    const trail = element("ol", "", hold);
    trail.className = "chapter-flow";
    trail.setAttribute("aria-label", "Active system flow");
    chapter.path.forEach((index) => element("li", project.nodes[index], trail));
    section.append(hold);
    content.append(section);
  });
  const summary = document.createElement("div");
  summary.id = "summary";
  summary.tabIndex = -1;
  element("p", project.name + " / SUMMARY", summary).className =
    "chapter-label";
  element("h2", project.name, summary);
  element("p", project.overview, summary);
  element("p", project.context, summary);
  element("h3", "My role", summary);
  element("p", project.role, summary);
  element("h3", "My contribution", summary);
  const list = document.createElement("ul");
  project.contributions.forEach((text) => element("li", text, list));
  summary.append(list);
  element("h3", "Technologies & tools", summary);
  const technologies = document.createElement("dl");
  project.technologies.forEach(([label, text]) => {
    element("dt", label, technologies);
    element("dd", text, technologies);
  });
  summary.append(technologies);
  element(
    "p",
    "The animated diagram is a simplified illustration of this project.",
    summary,
  ).className = "diagram-note";
  content.append(summary);
  const chapterNav = $("#chapter-nav");
  chapterNav.replaceChildren();
  project.chapters.forEach((chapter, i) => {
    const button = element(
      "button",
      String(i + 1).padStart(2, "0") + " " + chapter.title,
      chapterNav,
    );
    button.onclick = () => goToChapter(i);
  });
}
loadProject(activeProject);
function draw(now) {
  const dt = Math.min(now - last, 50);
  last = now;
  if (!calm.matches && !INSPECTOR.dragging) time += dt / 1000;
  const response = calm.matches ? 1 : 1 - Math.exp(-dt / 110);
  detailMix += (detailTarget - detailMix) * response;
  if (
    detailTarget === 0 &&
    detailMix < 0.003 &&
    inside.style.display === "block"
  )
    finishClose();
  document.documentElement.style.setProperty("--detail-mix", String(detailMix));
  const s = scrollY / $("#home").offsetHeight,
    n = Math.floor(s),
    want = Math.min(scenes.length - 1, n + ease(clamp((s - n - 0.4) / 0.6)));
  if (detailTarget === 0 && detailMix < 0.01)
    state =
      calm.matches || Math.abs(want - state) > 2
        ? want
        : state + (want - state) * (1 - Math.exp(-dt / 100));
  if (INSPECTOR.active) {
    renderInspector();
    requestAnimationFrame(draw);
    return;
  }
  g.fillStyle = "#000";
  g.fillRect(0, 0, W, H);
  const open = inside.style.display === "block",
    depth = open ? inside.scrollTop / $("#inside section").offsetHeight : 0;
  // Flying forward: stars stretch and spatial fragments drift past.
  const fly = calm.matches ? 0 : Math.min(0.7, Math.abs(want - state) * 1.6);
  g.lineWidth = 1;
  for (const [x, y, z] of stars) {
    const d =
        ((((z - time * 0.08 - state * 2 - depth * 0.5) % 4) + 4) % 4) + 0.25,
      at = (k) => [W / 2 + (x / k) * W * 0.25, H / 2 + (y / k) * H * 0.25];
    ink(Math.min(0.9, 1.1 / d));
    line(...at(d), ...at(d + fly + 0.008));
  }
  // Quiet rectangular fragments reinforce depth without orbital decorations.
  for (let i = 0; i < 7; i++) {
    const d =
      ((((i * 0.61 - state * 2 - time * 0.025 - depth * 0.5) % 4) + 4) % 4) +
      0.25;
    const fade = clamp((d - 0.25) / 0.35) * clamp((4.25 - d) / 0.5);
    const x = W / 2 + ((i % 2 ? 1 : -1) * W * (0.25 + i * 0.018)) / d,
      y = H / 2 + ((i - 3) * H * 0.07) / d,
      w = (U * 0.045) / d,
      h = w * 0.55;
    ink(0.18 * fade);
    line(x - w, y - h, x + w, y - h, x + w, y + h);
    line(x + w, y + h, x - w, y + h, x - w, y - h);
  }
  if (detailMix < 0.999) {
    const savedAlpha = 1 - detailMix;
    const a = Math.min(scenes.length - 2, Math.floor(state)),
      m = state - a;
    if (calm.matches) {
      show1(a, 1, (1 - m) * savedAlpha);
      show1(a + 1, 1, m * savedAlpha);
    } else if (a < scenes.length - 2) {
      show1(a, Math.pow(14, m), (1 - clamp((m - 0.45) / 0.5)) * savedAlpha);
      show1(a + 1, Math.pow(14, m - 1), clamp(m * 1.6) * savedAlpha);
    } else {
      show1(
        scenes.length - 2,
        Math.pow(14, -m),
        (1 - clamp((m - 0.45) / 0.5)) * savedAlpha,
      );
      show1(
        scenes.length - 1,
        Math.pow(14, 1 - m),
        clamp(m * 1.6) * savedAlpha,
      );
    }
  }
  if (open) {
    const sum = $("#summary").getBoundingClientRect().top < H * 0.65;
    const layer = clamp(depth, 0, activeProject.chapters.length - 1);
    detailLayer = calm.matches
      ? layer
      : detailLayer + (layer - detailLayer) * (1 - Math.exp(-dt / 80));
    const step = Math.round(layer);
    inside.querySelectorAll(".hold").forEach((panel, i) => {
      const weight = sum
        ? 0
        : 1 - ease(clamp((Math.abs(layer - i) - 0.2) / 0.3));
      panel.classList.toggle("now", weight > 0.01);
      panel.style.opacity = String(weight);
      panel.inert = weight < 0.8;
    });
    $("#count").textContent = sum
      ? activeProject.name + " / Summary"
      : activeProject.name +
        " · " +
        (step + 1) +
        " of " +
        activeProject.chapters.length;
    $("#next").hidden = sum;
    $("#chapter-nav")
      .querySelectorAll("button")
      .forEach((button, i) =>
        button.setAttribute(
          "aria-current",
          !sum && i === step ? "step" : "false",
        ),
      );
    if (!sum && step !== lastChapter) {
      const nav = $("#chapter-nav"),
        button = nav.querySelectorAll("button")[step];
      nav.scrollTo({
        left: Math.max(0, button.offsetLeft - nav.clientWidth * 0.3),
        behavior: calm.matches ? "auto" : "smooth",
      });
      lastChapter = step;
    }
    $("#model-legend").hidden = sum;
    $("#inspect-actions").hidden = sum;
    if (!sum) {
      al = detailMix;
      system(detailLayer, detailMix);
      al = 1;
    }
  }
  document.querySelectorAll("main [data-project]").forEach((button, i) => {
    const panel = button.closest(".hold"),
      distance = Math.abs(state - (i + 2));
    panel.style.setProperty(
      "--preview-alpha",
      String(1 - ease(clamp((distance - 0.1) / 0.75))),
    );
  });
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
addEventListener(
  "scroll",
  () => {
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
      scrollTo(0, 0);
      state = 0;
    }
  },
  { passive: true },
);
function finishClose() {
  if (INSPECTOR.active) closeInspector();
  inside.style.display = "none";
  $("main").inert = $("nav").inert = false;
  document.documentElement.style.overflow = "";
  detailMix = 0;
  returnButton?.focus({ preventScroll: true });
}
function show(on, project = activeProject, opener = returnButton) {
  if (on) {
    returnButton = opener;
    loadProject(project);
    detailLayer = 0;
    detailTarget = 1;
    inside.style.display = "block";
    inside.scrollTop = 0;
    $("main").inert = $("nav").inert = true;
    document.documentElement.style.overflow = "hidden";
    $("#back").focus({ preventScroll: true });
  } else {
    detailTarget = 0;
    if (calm.matches) finishClose();
  }
}
function goToChapter(index) {
  inside.scrollTo({
    top: index * $("#inside section").offsetHeight,
    behavior: calm.matches ? "auto" : "smooth",
  });
}
$("#next").onclick = () => {
  const h = $("#inside section").offsetHeight,
    k = Math.round(inside.scrollTop / h) + 1;
  if (k >= activeProject.chapters.length) $("#skip").click();
  else
    inside.scrollTo({ top: k * h, behavior: calm.matches ? "auto" : "smooth" });
};
document.querySelectorAll("main [data-project]").forEach((button, i) => {
  const project = PROJECTS[i],
    hold = button.closest(".hold");
  hold.classList.add("project-preview");
  if (!hold.querySelector(".project-number")) {
    const number = element("p", "01 / DISASTER RESPONSE", hold);
    number.className = "project-number";
    hold.prepend(number);
  }
  const role = element("p", "My role / " + project.role, hold);
  role.className = "preview-role";
  hold.insertBefore(role, button);
  const flow = element("div", "", hold);
  flow.className = "preview-flow";
  modes[project.slug].forEach((label) => element("span", label, flow));
  hold.insertBefore(flow, button);
  const key = element("ol", "", hold);
  key.className = "preview-component-key";
  key.setAttribute("aria-label", project.name + " components");
  globalThis.PORTFOLIO_COMPONENTS[project.slug].forEach((item) =>
    element("li", item.name, key),
  );
  button.textContent = "Explore the system ↗";
});
document.querySelectorAll("[data-project]").forEach((button) => {
  button.onclick = () =>
    show(
      true,
      PROJECTS.find((project) => project.slug === button.dataset.project),
      button,
    );
});
$("#back").onclick = () => show(false);
$("#skip").onclick = () => {
  $("#summary").scrollIntoView();
  $("#summary").focus({ preventScroll: true });
};
addEventListener("keydown", (event) => {
  if (inside.style.display !== "block") return;
  if (event.key === "Escape") {
    if (INSPECTOR.active) {
      if (INSPECTOR.selected) closeComponent();
      else closeInspector();
    } else show(false);
    return;
  }
  if (event.key === "Tab") {
    if (INSPECTOR.active) {
      trapInspectorFocus(event);
      return;
    }
    const controls = [
        ...inside.querySelectorAll(
          "#bar button:not([hidden]), #chapter-nav button, #inspect-open, #model-legend button",
        ),
      ].filter(
        (node) =>
          !node.closest("[hidden]") &&
          node.getClientRects().length &&
          getComputedStyle(node).visibility !== "hidden",
      ),
      first = controls[0],
      last = controls.at(-1);
    if (
      event.shiftKey &&
      (document.activeElement === first ||
        !controls.includes(document.activeElement))
    ) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      (document.activeElement === last ||
        !controls.includes(document.activeElement))
    ) {
      event.preventDefault();
      first.focus();
    }
  }
});
