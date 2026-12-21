import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Coordinates are in model space. The same layout is used for projection,
// picking, connection paths and the illustrated fallback.
export const plans = {
  geodispatch: {
    nodes: {
      terrain: [-1.87, 1.03, 0.05],
      coordination: [0, 1.04, -0.62],
      health: [1.87, 1.03, 0.1],
      metrics: [-1.87, -0.87, 0.35],
      logs: [0, -0.86, -0.18],
      recovery: [1.87, -0.91, 0.52],
    },
    edges: [
      ["terrain", "coordination"],
      ["coordination", "health"],
      ["coordination", "metrics"],
      ["coordination", "logs"],
      ["health", "recovery"],
    ],
  },
  webserv: {
    nodes: {
      input: [-2.04, 0.75, -0.46],
      parser: [-1.12, -0.82, 0.44],
      validator: [0, 0.86, -0.51],
      serializer: [1.13, -0.85, 0.36],
      output: [2.04, 0.72, -0.2],
    },
    edges: [
      ["input", "parser"],
      ["parser", "validator"],
      ["validator", "serializer"],
      ["serializer", "output"],
    ],
  },
  "ft-irc": {
    nodes: {
      commands: [-1.75, 1, -0.22],
      store: [1.77, 1, -0.45],
      bot: [0, 0, 0.55],
      public: [-1.75, -1, 0.18],
      private: [1.77, -1, 0.15],
    },
    edges: [
      ["commands", "bot"],
      ["bot", "store"],
      ["bot", "public"],
      ["bot", "private"],
    ],
  },
  inception: {
    nodes: {
      nginx: [-1.99, 1.29, 0.13],
      wordpress: [0, 1.36, -0.53],
      mariadb: [2, 1.23, 0.16],
      network: [0, 0, 0.24],
      portainer: [-2, -1.02, 0.56],
      volumes: [0, -1.44, -0.36],
      adminer: [2, -1.01, 0.58],
    },
    edges: [
      ["nginx", "wordpress"],
      ["wordpress", "mariadb"],
      ["network", "wordpress"],
      ["network", "portainer"],
      ["network", "volumes"],
      ["volumes", "mariadb"],
      ["mariadb", "adminer"],
      ["network", "adminer"],
    ],
  },
};

// Paint a studio reflection map from surface normals. Broad windows light
// the silver faces, with slim catchlights along the bevels.
function finish(base, reflection) {
  const size = 256,
    data = new Uint8Array(size * size * 4);
  const band = (v, w) => Math.exp(-((v / w) ** 2));
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = i / 127.5 - 1,
        y = j / 127.5 - 1,
        z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
      const diffuse = 0.44 + 0.44 * y - 0.22 * x + 0.18 * z;
      const strip =
        0.7 * band(x - 0.43 * y + 0.49, 0.21) +
        0.45 * band(x - 0.4 * y - 0.66, 0.085) +
        0.8 * band(y + 0.66, 0.12) +
        0.55 * band(y - 0.64, 0.25) +
        0.48 * (1 - z) ** 3;
      const tone = Math.min(
        255,
        Math.max(6, base * diffuse + reflection * strip),
      );
      data.set([tone, tone, tone, 255], 4 * (j * size + i));
    }
  const map = new T.DataTexture(data, size, size);
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return new T.MeshMatcapMaterial({ matcap: map });
}
const palette = {
  silver: finish(135, 197),
  pearl: finish(290, 80),
  steel: finish(69, 110),
  ink: finish(25, 59),
  glass: finish(18, 44),
  white: new T.MeshBasicMaterial({ color: 0xffffff }),
  black: new T.MeshBasicMaterial({ color: 0x171717 }),
  wire: new T.MeshBasicMaterial({ color: 0x858585 }),
};
const v = (xyz) => new T.Vector3(...xyz);
function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(
    geometry,
    typeof material === "string" ? palette[material] : material,
  );
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
function block(parent, mat, w, h, d, x = 0, y = 0, z = 0, r = 0.026) {
  return add(
    parent,
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
    mat,
    x,
    y,
    z,
  );
}
function disc(parent, mat, r, h, x, y, z, front = false) {
  const o = add(parent, new T.CylinderGeometry(r, r, h, 48), mat, x, y, z);
  if (front) o.rotation.x = Math.PI / 2;
  return o;
}
function ink(parent, mat, points, r = 0.018) {
  const path = new T.CurvePath();
  for (let i = 1; i < points.length; i++)
    path.add(new T.LineCurve3(v(points[i - 1]), v(points[i])));
  return add(
    parent,
    new T.TubeGeometry(path, Math.max(12, points.length * 5), r, 8, false),
    mat,
  );
}
function plate(parent, coords, mat, depth, z) {
  const shape = new T.Shape(coords.map(([x, y]) => new T.Vector2(x, y)));
  return add(
    parent,
    new T.ExtrudeGeometry(shape, {
      depth,
      bevelThickness: 0.021,
      bevelSize: 0.018,
      bevelSegments: 3,
    }),
    mat,
    0,
    0,
    z,
  );
}
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function lock(parent) {
  const g = group(parent, 0.34, -0.11, 0.41);
  add(
    g,
    new T.TorusGeometry(0.119, 0.028, 10, 28, Math.PI),
    "silver",
    0,
    0.088,
  );
  for (const x of [-0.119, 0.119]) disc(g, "silver", 0.028, 0.115, x, 0.04, 0);
  block(g, "ink", 0.38, 0.3, 0.14, 0, -0.108, 0, 0.04);
  disc(g, "white", 0.039, 0.013, 0, -0.083, 0.072, true);
  block(g, "white", 0.032, 0.083, 0.014, 0, -0.13, 0.074);
}
function monitor(g, id) {
  const bot = id === "bot",
    terminal = id === "commands";
  const head = group(g, 0, bot || terminal ? 0 : 0.096, 0);
  if (!bot && !terminal) {
    block(g, "silver", 0.57, 0.055, 0.34, 0, -0.397, 0);
    block(g, "silver", 0.16, 0.33, 0.1, 0, -0.25, -0.035);
  }
  block(head, "silver", 1.14, 0.728, 0.152, 0, 0, 0, 0.071);
  block(head, "glass", 1.074, 0.665, 0.026, 0, 0, 0.079, 0.025);
  block(head, "ink", 0.36, 0.042, 0.02, 0, 0, -0.078);
  const paint = (pts, r = 0.012) =>
    ink(
      head,
      "white",
      pts.map(([x, y]) => [x, y, 0.101]),
      r,
    );
  if (bot) {
    disc(g, "steel", 0.021, 0.22, 0, 0.412, 0);
    add(g, new T.SphereGeometry(0.062, 16, 12), "ink", 0, 0.55);
    for (const x of [-0.18, 0.18])
      disc(head, "white", 0.064, 0.018, x, 0.03, 0.101, true);
    block(head, "white", 0.2, 0.021, 0.014, 0, -0.152, 0.102);
  } else if (terminal) {
    paint(
      [
        [-0.31, 0.157],
        [-0.126, 0],
        [-0.31, -0.157],
      ],
      0.032,
    );
    paint(
      [
        [-0.014, -0.155],
        [0.27, -0.155],
      ],
      0.032,
    );
  } else if (id === "metrics") {
    for (let j = -2; j <= 2; j++)
      block(head, "steel", 0.921, 0.009, 0.008, 0, j * 0.097, 0.096, 0);
    paint([
      [-0.46, -0.105],
      [-0.34, 0.018],
      [-0.22, -0.05],
      [-0.08, 0.15],
      [0.04, -0.042],
      [0.136, 0.056],
      [0.227, 0],
      [0.34, 0.197],
      [0.462, 0.127],
    ]);
    disc(head, "white", 0.03, 0.024, 0.34, 0.197, 0.107, true);
  } else if (id === "portainer") {
    [0.12, 0.18, 0.31, 0.25, 0.34, 0.42, 0.2, 0.31, 0.47].forEach((h, i) =>
      block(
        head,
        "pearl",
        0.061,
        h,
        0.023,
        (i - 4) * 0.1,
        h / 2 - 0.23,
        0.102,
        0.005,
      ),
    );
  } else {
    for (let i = 0; i < 3; i++)
      disc(head, "white", 0.018, 0.012, -0.435 + i * 0.056, 0.246, 0.103, true);
    paint(
      [
        [-0.47, 0.184],
        [0.47, 0.184],
      ],
      0.008,
    );
    block(head, "pearl", 0.27, 0.34, 0.018, -0.31, -0.053, 0.105);
    for (let j = 0; j < 4; j++)
      block(
        head,
        "pearl",
        j === 3 ? 0.3 : 0.53,
        0.03,
        0.01,
        j === 3 ? 0.06 : 0.175,
        0.1 - 0.098 * j,
        0.1,
      );
  }
}
function badge(root, id) {
  const g = group(root, 0.31, -0.19, 0.389);
  const forward = id === "output",
    col = forward ? "black" : "white";
  disc(g, forward ? "pearl" : "ink", 0.204, 0.074, 0, 0, 0, true);
  const mark = (points) =>
    ink(
      g,
      col,
      points.map(([x, y]) => [x, y, 0.05]),
      0.018,
    );
  if (forward) {
    mark([
      [-0.105, 0],
      [0.103, 0],
    ]);
    mark([
      [0.018, 0.087],
      [0.105, 0],
      [0.018, -0.087],
    ]);
  } else if (id === "recovery") {
    add(
      g,
      new T.TorusGeometry(0.109, 0.016, 8, 36, 5.28),
      "white",
      0,
      0,
      0.05,
    ).rotation.z = -2.38;
    mark([
      [-0.101, 0.107],
      [-0.105, 0.028],
      [-0.024, 0.045],
    ]);
  } else
    mark([
      [-0.117, 0],
      [-0.04, -0.077],
      [0.112, 0.09],
    ]);
}
function storage(g, id) {
  if (id === "nginx" || id === "volumes") {
    const shell = group(g);
    shell.rotation.y = -0.41;
    for (let i = -1; i <= 1; i++) {
      const y = i * 0.286;
      block(shell, "silver", 0.91, 0.235, 0.69, 0, y, 0, 0.038);
      block(shell, "ink", 0.86, 0.18, 0.033, 0, y, 0.343);
      for (let j = 0; j < 10; j++)
        block(
          shell,
          "steel",
          0.02,
          0.096,
          0.018,
          -0.35 + j * 0.043,
          y,
          0.36,
          0,
        );
      disc(shell, "white", 0.016, 0.02, 0.34, y, 0.362, true);
    }
    if (id === "nginx") lock(g);
    return;
  }
  for (let i = -1; i <= 1; i++) {
    const y = i * 0.294;
    disc(g, "silver", 0.409, 0.239, 0, y, 0);
    disc(g, "pearl", 0.408, 0.013, 0, y + 0.119, 0);
    disc(g, "ink", 0.398, 0.02, 0, y - 0.119, 0);
    disc(g, "white", 0.017, 0.023, 0.22, y, 0.343, true);
  }
  if (id === "recovery") badge(g, id);
  if (id === "adminer") {
    const glass = group(g, 0.245, -0.1, 0.422);
    disc(glass, "ink", 0.206, 0.043, 0, 0, 0, true);
    disc(glass, "pearl", 0.165, 0.022, 0, 0, 0.024, true);
    for (let i = -1; i <= 1; i++)
      block(glass, "black", 0.234, 0.014, 0.011, 0, i * 0.065, 0.041);
    block(glass, "black", 0.014, 0.248, 0.011, -0.041, 0, 0.041);
    block(glass, "ink", 0.06, 0.273, 0.06, 0.219, -0.219, 0).rotation.z = 0.785;
  }
}
function envelope(root, x, y, z, scale) {
  const g = group(root, x, y, z);
  g.scale.setScalar(scale);
  block(g, "silver", 0.96, 0.63, 0.098);
  block(g, "ink", 0.912, 0.586, 0.027, 0, 0, 0.055);
  const seam = (points) =>
    ink(
      g,
      "white",
      points.map(([a, b]) => [a, b, 0.079]),
      0.012,
    );
  seam([
    [-0.434, 0.261],
    [0, -0.062],
    [0.434, 0.261],
  ]);
  for (const sign of [-1, 1])
    seam([
      [sign * 0.431, -0.256],
      [sign * 0.146, 0.042],
    ]);
}
function documentStack(g, id) {
  if (id === "input") {
    for (let i = -1; i <= 1; i++)
      envelope(g, i * 0.292, i * 0.19, i * 0.15, 0.57);
  } else if (id === "output") {
    envelope(g, 0, 0, 0, 1.045);
    badge(g, id);
  } else {
    const count = id === "logs" ? 3 : id === "validator" ? 1 : 2;
    for (let i = 0; i < count; i++) {
      const d = i - (count - 1) / 2;
      const sheet = group(g, d * 0.254, d * 0.097, d * 0.156);
      block(sheet, "pearl", 0.63, 0.826, 0.066);
      if (id === "parser" && i === 1) {
        for (const side of [-1, 1])
          ink(
            sheet,
            "black",
            [
              [side * 0.064, 0.149, 0.044],
              [side * 0.201, 0, 0.044],
              [side * 0.064, -0.149, 0.044],
            ],
            0.021,
          );
      } else {
        [0.2, 0.46, 0.34, 0.44, 0.29, 0.4].forEach((w, j) =>
          block(
            sheet,
            "ink",
            w,
            0.026,
            0.014,
            -0.232 + w / 2,
            0.263 - j * 0.102,
            0.04,
          ),
        );
      }
    }
    if (id === "validator") badge(g, id);
    if (id === "serializer") envelope(g, -0.13, -0.237, 0.222, 0.712);
  }
}
function network(g, id) {
  const n = id === "network" ? 6 : 5;
  const hub = group(g);
  hub.rotation.x = 0.58;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI + 0.25;
    const x = 0.464 * Math.cos(a),
      z = 0.456 * Math.sin(a);
    block(hub, "silver", 0.235, 0.156, 0.216, x, 0, z);
    ink(
      hub,
      "steel",
      [
        [0, 0, 0],
        [x, 0, z],
      ],
      0.021,
    );
  }
  block(hub, "ink", 0.34, 0.205, 0.34);
  block(hub, "pearl", 0.206, 0.045, 0.206, 0, 0.121, 0);
}
export function makePart(id) {
  const g = new T.Group();
  g.name = id;
  switch (id) {
    case "metrics":
    case "wordpress":
    case "portainer":
    case "bot":
    case "commands":
      monitor(g, id);
      break;
    case "mariadb":
    case "recovery":
    case "adminer":
    case "nginx":
    case "volumes":
      storage(g, id);
      break;
    case "logs":
    case "input":
    case "output":
    case "parser":
    case "serializer":
    case "validator":
      documentStack(g, id);
      break;
    case "coordination":
    case "network":
      network(g, id);
      break;
    case "terrain": {
      for (let i = 0; i < 4; i++)
        block(
          g,
          i === 3 ? "pearl" : "steel",
          0.81,
          0.052,
          0.81,
          0,
          -0.352 + i * 0.119,
          0,
        ).rotation.y = -0.51;
      const pin = group(g, 0, 0.35, 0.078);
      const outline = new T.Shape();
      outline.moveTo(0, -0.287);
      outline.quadraticCurveTo(0.14, -0.1, 0.14, 0);
      outline.absarc(0, 0, 0.14, 0, Math.PI, false);
      outline.quadraticCurveTo(-0.14, -0.1, 0, -0.287);
      add(
        pin,
        new T.ExtrudeGeometry(outline, {
          depth: 0.044,
          bevelThickness: 0.012,
          bevelSize: 0.012,
          bevelSegments: 3,
        }),
        "ink",
        0,
        0,
        -0.022,
      );
      disc(pin, "white", 0.058, 0.012, 0, 0, 0.036, true);
      break;
    }
    case "health":
      block(g, "silver", 0.792, 0.061, 0.632, 0, -0.451, 0);
      plate(
        g,
        [
          [-0.36, 0.294],
          [0, 0.45],
          [0.36, 0.294],
          [0.345, 0],
          [0.275, -0.151],
          [0.16, -0.271],
          [0, -0.35],
          [-0.16, -0.271],
          [-0.275, -0.151],
          [-0.345, 0],
        ],
        "ink",
        0.157,
        -0.08,
      );
      ink(
        g,
        "white",
        [
          [-0.265, 0.04, 0.113],
          [-0.125, 0.04, 0.113],
          [-0.061, 0.177, 0.113],
          [0.047, -0.086, 0.113],
          [0.106, 0.04, 0.113],
          [0.25, 0.04, 0.113],
        ],
        0.018,
      );
      break;
    case "store":
      block(g, "silver", 0.97, 0.067, 0.64, 0, -0.399, 0);
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 0.139;
        block(g, i % 2 ? "steel" : "ink", 0.133, 0.77, 0.455, x, 0.035, 0);
        for (const y of [-0.26, 0.251, 0.319])
          block(g, "pearl", 0.086, 0.018, 0.01, x, y, 0.23);
      }
      break;
    case "public":
    case "private":
      for (const i of id === "public" ? [-1, 1] : [-1]) {
        const bubble = group(g, i * 0.153, -i * 0.12, i * 0.117);
        plate(
          bubble,
          [
            [-0.387, 0.21],
            [0.387, 0.21],
            [0.387, -0.21],
            [-0.147, -0.21],
            [-0.29, -0.342],
            [-0.29, -0.21],
            [-0.387, -0.21],
          ],
          i === 1 ? "ink" : "pearl",
          0.107,
          -0.053,
        );
        for (const x of [-0.159, 0, 0.159])
          disc(
            bubble,
            i === 1 ? "white" : "ink",
            0.039,
            0.021,
            x,
            0,
            0.075,
            true,
          );
      }
      if (id === "private") lock(g);
      break;
    default:
      throw new Error("Unknown component " + id);
  }
  return g;
}
// Feathered shadows stay below the components as the user orbits.
function shadowMaterial() {
  const size = 128,
    pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const distance = Math.hypot(x - 63.5, y - 63.5) / 64;
      pixels[(y * size + x) * 4 + 3] = Math.round(
        66 * Math.max(0, 1 - distance) ** 1.4,
      );
    }
  const map = new T.DataTexture(pixels, size, size);
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return new T.SpriteMaterial({ map, depthWrite: false });
}
const softShade = shadowMaterial();
export function createSystem(slug, dark = false) {
  const { nodes, edges } = plans[slug];
  const root = new T.Group();
  const parts = Object.entries(nodes).map(([id, xyz]) => {
    const object = makePart(id);
    const bounds = new T.Box3().setFromObject(object);
    object.position.copy(v(xyz));
    object.traverse((child) => {
      child.userData.part = id;
    });
    root.add(object);
    const corners = [];
    for (const x of [bounds.min.x, bounds.max.x])
      for (const y of [bounds.min.y, bounds.max.y])
        for (const z of [bounds.min.z, bounds.max.z])
          corners.push(new T.Vector3(x, y, z));
    const shadow = new T.Sprite(softShade);
    root.add(shadow);
    return { id, object, corners, shadow };
  });
  const links = edges.map(([a, b]) => {
    const from = v(nodes[a]),
      to = v(nodes[b]);
    const path = new T.QuadraticBezierCurve3(
      from,
      from
        .clone()
        .lerp(to, 0.5)
        .add(new T.Vector3(0, 0, -0.55)),
      to,
    );
    const wire = add(
      root,
      new T.TubeGeometry(path, 30, 0.011, 8, false),
      "wire",
    );
    const signal = add(
      root,
      new T.SphereGeometry(0.046, 12, 8),
      dark ? "white" : "ink",
    );
    return { path, signal, wire, a, b };
  });
  return { group: root, parts, links, slug };
}
