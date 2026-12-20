// A component's incoming signal is the same drawing in either scroll direction.
// Each score returns a point on a moving shape in a local -1 … 1 space.
(() => {
  const { ramp, sample } = FLIGHT;
  const mix = (a, b, t) => a + (b - a) * t;
  const tau = Math.PI * 2;
  const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  const path = (points, u) => {
    const n = u * (points.length - 1),
      k = Math.min(Math.floor(n), points.length - 2);
    const [x, y] = points[k],
      [a, b] = points[k + 1];
    return [mix(x, a, n - k), mix(y, b, n - k)];
  };
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1],
  ];
  function box(u, x, y, w, h) {
    const [a, b] = path(corners, u);
    return [x + a * w, y + b * h];
  }
  function layer(u, y, w) {
    const [x, z] = path(
      [
        [0, -0.46],
        [1, 0],
        [0, 0.46],
        [-1, 0],
        [0, -0.46],
      ],
      u,
    );
    return [x * w, y + z * w];
  }

  // Bearing of the two objects, number of strokes, then their choreography.
  // u runs along one stroke, j identifies it, v is the scroll-driven clock.
  const scores = {
    // GeoDispatch: locate, dispatch, measure, trace, recover and verify.
    terrain: [
      32,
      6,
      (u, j, v) => {
        const a = u * tau,
          r =
            (0.23 + 0.14 * j) *
            (1 + 0.13 * Math.sin(3 * a + v * 5) + 0.09 * Math.sin(7 * a));
        const [x, y] = polar(r, a);
        return [x, y * 0.73];
      },
    ],
    coordination: [
      43,
      5,
      (u, j, v) => {
        if (j === 4) return polar(u, tau * (v - 0.6));
        return polar(0.14 + 0.24 * j + 0.12 * v, tau * u);
      },
    ],
    metrics: [
      153,
      21,
      (u, j, v) => {
        const x = j / 10 - 1;
        const beat = Math.cos(7 * x - 8 * v) * 0.5 + 0.5;
        return [x, (2 * u - 1) * (0.09 + 0.81 * beat * (1 - x * x))];
      },
    ],
    logs: [
      7,
      9,
      (u, j, v) => {
        const read = ramp(v, j * 0.057, 0.54 + j * 0.057);
        return [
          -0.86 + u * (1.1 + 0.57 * Math.cos(j * 4)) + 0.5 * (1 - read),
          (j - 4) * 0.17 + 0.22 * (1 - read),
        ];
      },
    ],
    recovery: [
      67,
      4,
      (u, j, v) => layer(u, (j - 1.5) * (0.53 - 0.29 * v), 0.82 - 0.05 * j),
    ],
    health: [
      135,
      2,
      (u, j, v) =>
        j === 0
          ? path(
              [
                [-0.36, 0],
                [-0.09, 0.29],
                [0.43, -0.31],
              ],
              u * ramp(v, 0, 0.55),
            )
          : path(
              [
                [0, -0.92],
                [0.76, -0.62],
                [0.68, 0.27],
                [0.46, 0.66],
                [0, 0.94],
                [-0.46, 0.66],
                [-0.68, 0.27],
                [-0.76, -0.62],
                [0, -0.92],
              ],
              u,
            ),
    ],
    geodispatch: [
      21,
      5,
      (u, j, v) => {
        if (!j) return polar(0.9, u * tau);
        const a = (u - 0.5) * (1.05 + 0.34 * Math.sin(v * Math.PI)),
          b = ((j % 2) - 0.5) * 0.18;
        return j < 3 ? [a, b] : [b, a];
      },
    ],

    // Webserv: chunks collect into a request, pass a gate and leave as a reply.
    input: [
      112,
      3,
      (u, j, v) => [
        2 * u - 1,
        (j - 1) * (0.7 - 0.62 * ramp(u, 0.04, 0.96)) +
          0.09 * Math.sin(tau * (u - v)),
      ],
    ],
    parser: [
      15,
      8,
      (u, j, v) =>
        box(
          u,
          ((j % 4) - 1.5) * 0.47 + (j < 4 ? 1 : -1) * 0.44 * (1 - v),
          j < 4 ? -0.23 : 0.23,
          0.158,
          0.153,
        ),
    ],
    validator: [
      143,
      3,
      (u, j, v) => {
        if (j === 2)
          return path(
            [
              [-0.36, -0.02],
              [-0.08, 0.27],
              [0.41, -0.3],
            ],
            u * ramp(v, 0.11, 0.64),
          );
        const side = j ? 1 : -1;
        return path(
          [
            [0.5, -0.68],
            [0.78, -0.68],
            [0.78, 0.68],
            [0.5, 0.68],
          ],
          u,
        ).map((n, i) => (i ? n : side * (n + 0.48 * (1 - v) ** 2)));
      },
    ],
    serializer: [
      62,
      6,
      (u, j, v) =>
        j === 0
          ? box(u, 0, 0, 0.65, 0.86)
          : [
              -0.45 + (0.55 + 0.21 * (j % 2)) * u * ramp(v, 0, 0.24 + j * 0.1),
              -0.82 + j * 0.268,
            ],
    ],
    output: [
      157,
      3,
      (u, j, v) =>
        path(
          [
            [-0.92, -0.65],
            [-0.28, 0],
            [-0.92, 0.65],
          ],
          u,
        ).map((n, i) => (i ? n : n + j * 0.51 + 0.48 * v)),
    ],
    webserv: [
      37,
      4,
      (u, j, v) => {
        const a = u * tau;
        return j === 3
          ? [1.8 * u - 0.9, 0]
          : [
              0.9 * Math.cos(a) * Math.cos(Math.PI * (j / 3 + v)),
              0.9 * Math.sin(a),
            ];
      },
    ],

    // ft_irc: typed commands, a spinning record, broadcast and sealed message.
    bot: [
      35,
      3,
      (u, j, v) =>
        polar(
          0.095 + 0.075 * Math.sin(Math.PI * (v * 2 - j * 0.32)) ** 2,
          tau * u,
        ).map((n, i) => (i ? n : n + 0.52 * (j - 1))),
    ],
    commands: [
      166,
      2,
      (u, j, v) =>
        j
          ? [0.04 + 0.75 * u * ramp(v, 0.08, 0.6), 0.45]
          : path(
              [
                [-0.75, -0.5],
                [-0.24, 0],
                [-0.75, 0.5],
              ],
              u,
            ),
    ],
    store: [
      48,
      6,
      (u, j, v) =>
        polar(j === 0 ? 0.14 : 0.29 + j * 0.12, u * 5.56 + v * tau + 0.16 * j),
    ],
    public: [
      91,
      7,
      (u, j, v) => {
        if (j === 6) return polar(0.19, tau * u);
        return polar(
          0.18 + u * (0.35 + 0.48 * ramp(v, 0, 0.62)),
          (j * tau) / 6 + 0.37 * (1 - u) + 0.4 * v,
        );
      },
    ],
    private: [
      26,
      2,
      (u, j, v) =>
        j === 0
          ? box(u, 0, 0.15, 0.85, 0.55)
          : path(
              [
                [-0.85, -0.4],
                [0, mix(-0.96, 0.27, ramp(v, 0, 0.64))],
                [0.85, -0.4],
              ],
              u,
            ),
    ],
    "ft-irc": [
      142,
      2,
      (u, j, v) => {
        const a = 2 * u - 1;
        return [a, (j ? 1 : -1) * 0.55 * Math.sin(tau * (u - 0.56 * v))];
      },
    ],

    // Inception: isolated paths, lock, page layout, records and storage.
    network: [
      65,
      4,
      (u, j, v) =>
        layer(u, (j - 1.5) * 0.32, 0.78 + 0.15 * Math.cos(v * tau + j)),
    ],
    nginx: [
      149,
      3,
      (u, j, v) => {
        if (j === 0) return box(u, 0, 0.28, 0.63, 0.48);
        if (j === 1) return [0, 0.12 + 0.34 * u];
        const a = Math.PI * (1 + u);
        return [
          0.4 * Math.cos(a),
          -0.18 + 0.51 * Math.sin(a) - 0.32 * (1 - ramp(v, 0.12, 0.55)),
        ];
      },
    ],
    wordpress: [
      18,
      4,
      (u, j, v) => {
        const size = ramp(v, 0.025 * j, 0.47 + 0.08 * j);
        return j === 0
          ? box(u, 0, -0.54, 0.81 * size, 0.19)
          : box(u, (j - 2) * 0.58, 0.27, 0.222, 0.43 * size);
      },
    ],
    mariadb: [
      115,
      5,
      (u, j, v) => {
        const a = u * tau;
        return [
          0.72 * Math.cos(a),
          0.26 * Math.sin(a) + (j - 2) * (0.46 - 0.21 * v),
        ];
      },
    ],
    volumes: [
      39,
      3,
      (u, j, v) => {
        const [x, y] = layer(u, (j - 1) * 0.39, 0.64);
        return [x + (j - 1) * (0.18 + 0.26 * v), y];
      },
    ],
    adminer: [
      170,
      2,
      (u, j, v) => {
        const x = 0.45 * (v - 1);
        if (j) return [x + 0.27 + u * 0.56, 0.24 + u * 0.56];
        const [a, b] = polar(0.6, tau * u);
        return [x - 0.14 + a, b - 0.18];
      },
    ],
    portainer: [
      55,
      6,
      (u, j, v) => {
        const k = (j % 3) - 1,
          x = k * 0.61;
        const y = 0.5 * Math.sin(v * 5 + k * 2);
        return j < 3 ? [x, 1.6 * u - 0.8] : box(u, x, y, 0.16, 0.085);
      },
    ],
    inception: [
      145,
      3,
      (u, j, v) => {
        const a = (j * tau) / 3 + (0.5 - v) * 0.84;
        const [x, y] = layer(u, -0.46, 0.8);
        return [
          x * Math.cos(a) - y * Math.sin(a),
          x * Math.sin(a) + y * Math.cos(a),
        ];
      },
    ],
  };

  // Use the same material for both halves of a cut. A radar scan sweeps
  // outwards, request fragments travel in lanes, messages unfold and
  // container layers rise from below.
  const materials = {
    geodispatch: "scan",
    webserv: "packets",
    "ft-irc": "fold",
    inception: "stack",
  };

  function reveal(point, material) {
    const { alpha, x, y } = point;
    if (alpha === 1 || !alpha) return "none";
    if (material === "scan") {
      return (
        "circle(" +
        alpha * 106 +
        "% at " +
        (x > 0.5 ? 23 : 77) +
        "% " +
        (y > 0.49 ? 25 : 75) +
        "%)"
      );
    }
    if (material === "fold") return "none";

    // A stepped clipping edge keeps the original SVG sharp at every size.
    const packets = material === "packets";
    const n = packets ? 8 : 5;
    const vertex = (a, b) =>
      packets
        ? (x > 0.5 ? a : 100 - a) + "% " + b + "%"
        : b + "% " + (100 - a) + "%";
    const points = [vertex(0, 0)];
    for (let i = 0; i < n; i++) {
      const lag = packets ? ((i * 5) % n) / n : Math.abs(i - 2) / 3;
      const length = 100 * ramp(alpha, 0.33 * lag, 0.67 + 0.33 * lag);
      points.push(
        vertex(length, (100 * i) / n),
        vertex(length, (100 * (i + 1)) / n),
      );
    }
    points.push(vertex(0, 100));
    return "polygon(" + points.join(",") + ")";
  }

  function pose(t, bearing = 43, wide = false, material = "scan") {
    const a = (bearing * Math.PI) / 180;
    const power = ramp(t, 0.06, 0.42) * (1 - ramp(t, 0.58, 0.94));
    function endpoint(s, side) {
      const spread = ramp(s, 0.015, 0.45);
      const arc = material === "scan" ? 0.86 : material === "fold" ? -0.46 : 0;
      const angle = a + arc * (1 - spread) * side;
      const dx = wide
        ? Math.sign(Math.cos(a)) * 0.298
        : Math.cos(angle) * 0.286;
      const dy = wide ? Math.cos(a) * 0.18 : Math.sin(angle) * 0.267;
      // Leave enough room for the two objects and the signal between them.
      const small = wide ? 0.59 : 0.5 - 0.087 * Math.abs(Math.cos(2 * a));
      const alpha = 1 - ramp(s, 0.51, 0.84);
      const bend = Math.sin(spread * Math.PI);
      return {
        x: 0.5 + side * dx * spread,
        y: 0.49 + side * dy * spread,
        scale: 1 - (1 - small) * spread,
        alpha,
        turn: spread === 0 ? 0 : side * bend * arc * 12,
        hinge: material === "fold" && alpha < 1 ? side * 78 * (1 - alpha) : 0,
        pitch: material === "stack" && spread > 0 ? side * bend * 28 : 0,
      };
    }
    return { from: endpoint(t, -1), to: endpoint(1 - t, 1), power };
  }

  const compact = globalThis.matchMedia?.(
    "(max-width: 780px) and (orientation: portrait), (max-width: 560px)",
  );
  function createHandoff(plate, parts, kind, atlas, floating = false) {
    const material = materials[kind];
    const canvas = document.createElement("canvas");
    canvas.className = "transfer";
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");
    const labels = ["outgoing", "incoming"].map((position) => {
      const label = document.createElement("div");
      label.className = "transfer-label " + position;
      plate.append(label);
      return label;
    });
    // On phones the incoming article owns the transition. Reuse a single
    // outgoing image, keeping the text in ordinary, touch-scrollable flow.
    const echo = document.createElement("img");
    echo.alt = "";
    echo.className = "part-art";

    function place(image, point) {
      image.style.opacity = Math.sqrt(point.alpha);
      image.style.clipPath = reveal(point, material);
      const x = ((point.x - 0.5) * 100) / 0.94;
      const y = ((point.y - 0.49) * 100) / 0.86;
      image.style.transform =
        "translate(" +
        x +
        "%, " +
        y +
        "%) perspective(720px) rotateY(" +
        point.hinge +
        "deg) rotateX(" +
        point.pitch +
        "deg) rotate(" +
        point.turn +
        "deg) scale(" +
        point.scale +
        ")";
    }

    function drawSignal(host, score, a, b, t, p, light) {
      if (canvas.parentElement !== host) host.prepend(canvas);
      canvas.hidden = false;
      const w = host.clientWidth,
        h = host.clientHeight;
      const ratio = Math.min(devicePixelRatio, compact.matches ? 1.4 : 1.65);
      const width = Math.round(w * ratio),
        height = Math.round(h * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const span = Math.min(w * 0.94, (h * 0.86 * 380) / 300);
      const radius = Math.min(w * 0.107, h * 0.126) * (0.55 + 0.45 * p.power);
      const [bearing, lines, trace] = score;
      const v = ramp(t, 0.18, 0.82);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.translate(w / 2, 0.49 * h);
      ctx.strokeStyle = ctx.fillStyle = "#fff";
      ctx.lineCap = ctx.lineJoin = "round";

      // Draw and erase the strokes in order, leaving a short readable hold
      // when the reader pauses between chapters.
      ctx.lineWidth = Math.max(1.2, radius * 0.042);
      for (let j = 0; j < lines; j++) {
        const delay = (0.075 * j) / lines;
        const start = ramp(t, 0.53 + delay, 0.78 + delay);
        const end = ramp(t, 0.14 + delay, 0.39 + delay);
        if (start >= end) continue;
        ctx.globalAlpha = p.power * (0.68 + 0.24 * Math.cos(j * 1.6 - 5 * v));
        ctx.beginPath();
        for (let i = 0; i <= 56; i++) {
          const [x, y] = trace(mix(start, end, i / 56), j, v);
          ctx.lineTo(x * radius, y * radius);
        }
        ctx.stroke();
      }

      // Home's stream of type condenses into the diagram, then rebuilds the
      // destination. Each mark follows a fixed course even during reversals.
      const src = sample(a),
        dest = sample(b);
      if (!src.length || !dest.length) return;
      const count = light || compact.matches ? 152 : 284;
      const pts = [p.from, p.to].map((point, k) => {
        const image = k ? b : a;
        const aspect = image.naturalWidth / image.naturalHeight;
        const width = Math.min(w * 0.94, h * 0.86 * aspect) * point.scale;
        return {
          x: (point.x - 0.5) * w,
          y: (point.y - 0.49) * h,
          width,
          height: width / aspect,
        };
      });
      const tilt = (tau * bearing) / 360;
      for (let i = 0; i < count; i++) {
        const q = (i * 0.75487766) % 1,
          u = (i * 0.5698403) % 1;
        const [mx, my] = trace(u, i % lines, v);
        const gather = ramp(t, 0.075 + q * 0.23, 0.395 + q * 0.18);
        const depart = ramp(t, 0.425 + q * 0.18, 0.695 + q * 0.23);
        const x = mx * radius,
          y = my * radius;
        const l = src[Math.floor(u * src.length)],
          r = dest[Math.floor(u * dest.length)];
        const bend =
          Math.sin((gather + depart) * Math.PI) *
          span *
          (0.048 + 0.12 * q) *
          Math.cos(tau * u);
        const px =
          mix(
            mix(pts[0].x + l.x * pts[0].width, x, gather),
            pts[1].x + r.x * pts[1].width,
            depart,
          ) -
          Math.sin(tilt) * bend;
        const py =
          mix(
            mix(pts[0].y + l.y * pts[0].height, y, gather),
            pts[1].y + r.y * pts[1].height,
            depart,
          ) +
          Math.cos(tilt) * bend;
        const fly = Math.abs(Math.sin((gather + depart) * Math.PI));
        const size = Math.min(15, 6 + 0.014 * span) * (1 + 0.3 * u);
        ctx.globalAlpha = p.power * (0.12 + 0.54 * fly);
        if (i % 3 === 0 || fly < 0.18) {
          ctx.fillRect(px - 1, py - 1, 1.6 + u, 1.6 + u);
        } else {
          ctx.drawImage(
            atlas,
            (i % (atlas.width / 32)) * 32,
            0,
            32,
            32,
            px - size / 2,
            py - size / 2,
            size,
            size,
          );
        }
      }
    }

    let lastKey, lastMobile;
    return function render(from, to, progress, still, light) {
      const phone = compact.matches && !floating;
      const key = [
        from,
        to,
        progress,
        still,
        phone,
        innerWidth,
        innerHeight,
      ].join("/");
      if (key === lastKey) return;
      lastKey = key;
      const a = parts[from],
        b = parts[to];
      const moving = !still && from !== to;
      const host = phone ? b.mobile : plate;
      // A tall article may push the next illustration below the viewport.
      // Keep the reveal in the portion of its travel that can actually be seen.
      let t = progress;
      if (phone && moving) {
        const top = document
          .getElementById("bar")
          .getBoundingClientRect().bottom;
        const bottom = document
          .getElementById("inside")
          .getBoundingClientRect().bottom;
        const reveal =
          (bottom - host.getBoundingClientRect().top) /
          Math.max(1, bottom - top);
        t = ramp(reveal, 0.08, 0.79);
      }
      const score = scores[b.id] ?? scores[kind] ?? scores.input;
      const wide = phone && host.clientWidth > host.clientHeight * 1.55;
      const p = pose(t, score[0], wide, material);
      const energy = moving ? p.power : 0;
      const nextMobile =
        phone && moving && t < 1 ? host.lastElementChild : null;
      if (lastMobile && lastMobile !== nextMobile)
        lastMobile.removeAttribute("style");
      lastMobile = nextMobile;
      plate.style.setProperty("--split", energy);
      for (const [i, part] of parts.entries()) {
        if (!phone) {
          if (moving && i === from) place(part.image, p.from);
          else if (moving && i === to) place(part.image, p.to);
          else {
            part.image.style.opacity =
              !moving && i === (t < 0.5 ? from : to) ? 1 : 0;
            part.image.style.transform = "none";
            part.image.style.clipPath = "none";
          }
        }
        if (part.section) {
          const rise = moving && i === to ? 1 - ramp(t, 0.25, 0.83) : 0;
          part.section.style.setProperty("--rise", rise);
        }
      }
      if (lastMobile) {
        if (echo.parentElement !== host) host.prepend(echo);
        if (echo.src !== a.image.src) echo.src = a.image.src;
        place(echo, p.from);
        place(lastMobile, p.to);
      } else echo.remove();

      for (const [i, label] of labels.entries()) {
        const part = i ? b : a;
        label.style.opacity = phone ? 0 : ramp(energy, 0.17, 0.84);
        if (!energy || phone) continue;
        if (label.dataset.number !== part.number) {
          label.dataset.number = part.number;
          label.textContent = part.caption;
        }
        const right = i === 1 ? score[0] < 90 : score[0] >= 90;
        label.style.justifyContent = right ? "end" : "start";
        label.style.transform =
          "translateX(" + (right ? 1 : -1) * (1 - energy) * 18 + "px)";
      }
      if (energy) drawSignal(host, score, a.image, b.image, t, p, light);
      else canvas.hidden = true;
    };
  }
  // Direct jumps skip the intervening articles. Use the same destination
  // score in the centred phone overlay as on the sticky desktop stage.
  function floatingHandoff(host, from, to, kind, atlas) {
    if (!compact.matches) return null;
    const plate = document.createElement("div");
    plate.className = "display-plate floating";
    plate.setAttribute("aria-hidden", "true");
    const pair = [from, to].map(({ image, id, number, caption }) => {
      const copy = image.cloneNode();
      copy.removeAttribute("style");
      plate.append(copy);
      return { image: copy, id, number, caption };
    });
    host.append(plate);
    const render = createHandoff(plate, pair, kind, atlas, true);
    return { plate, render };
  }
  Object.assign(FLIGHT, {
    createHandoff,
    floatingHandoff,
    componentPose: pose,
    componentScores: scores,
    componentMaterials: materials,
  });
})();
