// The reader uses the same type and routes as the long jumps. All positions
// depend on one fraction, so pausing and reversing preserve the composition.
(() => {
  const { ramp, sample, formation } = FLIGHT;
  const mix = (a, b, t) => a + (b - a) * t;
  function pose(t) {
    const leave = ramp(t, 0.06, 0.53);
    const enter = ramp(t, 0.47, 0.94);
    return {
      from: {
        x: 0.5 - 0.23 * leave,
        y: 0.49 - 0.235 * leave,
        scale: 1 - 0.44 * leave,
        alpha: 1 - ramp(t, 0.42, 0.78),
      },
      to: {
        x: 0.5 + 0.23 * (1 - enter),
        y: 0.49 + 0.235 * (1 - enter),
        scale: 0.56 + 0.44 * enter,
        alpha: ramp(t, 0.22, 0.58),
      },
      power: ramp(t, 0.12, 0.43) * (1 - ramp(t, 0.57, 0.88)),
    };
  }
  // Curves are pinned to the centres of the two illustrations. Their
  // separation changes with the available room, including short screens.
  function strand(kind, p, u, lane, phase) {
    const arc = Math.sin(Math.PI * u);
    const { from, to } = p;
    let x = mix(from.x, to.x, u);
    let y = mix(from.y, to.y, u);
    const wave = Math.sin(u * Math.PI * 2);
    let bend;
    switch (kind) {
      case "geodispatch":
        bend = 0.087 * wave + 0.05 * lane * arc;
        break;
      case "webserv":
        bend = 0.09 * lane * arc;
        break;
      case "ft-irc":
        bend =
          (lane < 0 ? -1 : 1) *
            0.13 *
            arc *
            Math.sin(u * Math.PI * 2 + phase * 2) +
          lane * 0.055 * arc;
        break;
      default: // Three tiers linked by short ramps.
        x += 0.035 * Math.sin(u * 6 * Math.PI) + lane * 0.06 * arc;
        y -= 0.022 * Math.sin(u * 6 * Math.PI) + lane * 0.06 * arc;
        return [x, y];
    }
    return [x + bend, y - bend];
  }
  function drawThreads(ctx, kind, p, t, w, h) {
    ctx.strokeStyle = ctx.fillStyle = "white";
    for (let i = 0; i < 9; i++) {
      const lane = (i - 4) / 4;
      ctx.globalAlpha = p.power * (i % 4 === 0 ? 0.73 : 0.27);
      ctx.lineWidth = i % 4 === 0 ? 1.25 : 0.7;
      ctx.beginPath();
      for (let j = 0; j <= 60; j++) {
        const [x, y] = strand(kind, p, j / 60, lane, t);
        ctx.lineTo(x * w, y * h);
      }
      ctx.stroke();
      const u = ramp(t, 0.15 + 0.15 * lane, 0.85 + 0.15 * lane);
      const [x, y] = strand(kind, p, u, lane, t);
      ctx.beginPath();
      ctx.arc(x * w, y * h, i === 4 ? 3.3 : 1.7, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  const compact = globalThis.matchMedia?.(
    "(max-width: 780px) and (orientation: portrait), (max-width: 560px)",
  );
  function createHandoff(plate, parts, kind, atlas, floating = false) {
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

    let lastKey;
    function prepare(host) {
      if (canvas.parentElement !== host) host.prepend(canvas);
      const w = host.clientWidth,
        h = host.clientHeight;
      const ratio = Math.min(devicePixelRatio, 1.5);
      const width = Math.round(w * ratio),
        height = Math.round(h * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      canvas.hidden = false;
      return { w, h };
    }
    function mark(i, x, y, size, alpha) {
      ctx.globalAlpha = alpha;
      ctx.drawImage(
        atlas,
        (i % (atlas.width / 32)) * 32,
        0,
        32,
        32,
        x - size / 2,
        y - size / 2,
        size,
        size,
      );
    }
    function place(image, point) {
      image.style.opacity = point.alpha;
      // Translations are percentages of the image's own 94% by 86% box.
      image.style.transform =
        "translate(" +
        ((point.x - 0.5) * 100) / 0.94 +
        "%," +
        ((point.y - 0.49) * 100) / 0.86 +
        "%) scale(" +
        point.scale +
        ")";
    }
    function relay(a, b, t, p, light) {
      const { w, h } = prepare(plate);
      drawThreads(ctx, kind, p, t, w, h);
      const left = sample(a),
        right = sample(b);
      if (!left.length || !right.length) return;
      const span = Math.min(w * 0.94, (h * 0.86 * 380) / 300);
      const count = light ? 200 : 390;
      for (let i = 0; i < count; i++) {
        const q = (i * 0.754877666) % 1;
        const s = left[Math.floor(q * left.length)],
          d = right[Math.floor(q * right.length)];
        const lane = ((i * 0.569840291) % 1) * 2 - 1;
        const u = ramp(t, 0.11 + q * 0.43, 0.46 + q * 0.43);
        const [x, y] = strand(kind, p, u, lane, t);
        const spread = Math.abs(2 * u - 1) ** 3;
        const px =
          x * w + mix(s.x * p.from.scale, d.x * p.to.scale, u) * span * spread;
        const py =
          y * h +
          (mix(s.y * p.from.scale, d.y * p.to.scale, u) * span * spread * 300) /
            380;
        mark(
          i,
          px,
          py,
          8 + (i % 7),
          p.power * (0.32 + 0.64 * Math.sin(Math.PI * u)),
        );
      }
    }
    // On phones the two illustrations live in different scrollable articles.
    // Reconstruct the incoming drawing locally, never paint over its copy.
    function assemble(part, t) {
      const { w, h } = prepare(part.mobile);
      const marks = sample(part.image);
      const span = Math.min(w, (h * 380) / 300);
      const fade = 1 - ramp(t, 0.58, 1);
      for (let i = 0; i < marks.length; i += 2) {
        const { x, y } = marks[i];
        const [u, v] = formation(kind, x, y, t, i % 5 < 2 ? 1 : -1);
        const k = ramp(t, 0.04 + ((i * 0.618034) % 1) * 0.27, 0.79);
        mark(
          i,
          w / 2 + mix(u * w * 0.42, x * span, k),
          h / 2 + mix(v * h * 0.65, (y * span * 300) / 380, k),
          7 + (i % 4),
          fade * 0.75,
        );
      }
    }
    return function render(from, to, t, still, light) {
      const phone = compact.matches && !floating;
      const key = [from, to, t, still, phone, innerWidth, innerHeight].join(
        "/",
      );
      if (lastKey === key) return;
      lastKey = key;
      canvas.hidden = true;
      const p = pose(t);
      const both = parts[from] && parts[to] && from !== to;
      const strength = both && !phone && !still ? p.power : 0;
      plate.style.setProperty("--split", strength);
      if (strength) {
        for (const [j, i] of [from, to].entries()) {
          const label = labels[j];
          if (label.dataset.step !== String(i)) {
            label.dataset.step = i;
            label.textContent = parts[i].caption;
          }
          label.style.opacity = ramp(strength, 0.4, 1);
        }
      } else for (const label of labels) label.style.opacity = 0;
      for (const [i, { image, mobile }] of parts.entries()) {
        if (phone) {
          mobile.lastElementChild.style.opacity = 1;
          continue;
        }
        if (still || from === to) {
          image.style.opacity = i === (t < 0.5 ? from : to) ? 1 : 0;
          image.style.transform = "none";
        } else if (!both) {
          image.style.opacity =
            i === from
              ? 1 - ramp(t, 0.15, 0.68)
              : i === to
                ? ramp(t, 0.32, 0.85)
                : 0;
          image.style.transform = "none";
        } else if (i === from) place(image, p.from);
        else if (i === to) place(image, p.to);
        else image.style.opacity = 0;
      }
      if (still || !parts[to] || from === to) return;
      if (phone) {
        const part = parts[to];
        const k = ramp(t, 0.13, 0.84);
        if (k > 0 && k < 1) assemble(part, k);
        part.mobile.lastElementChild.style.opacity = ramp(k, 0.2, 0.75);
      } else if (both && p.power)
        relay(parts[from].image, parts[to].image, t, p, light);
    };
  }
  // A phone has no sticky plate. The summary also lives outside that
  // plate. Keep both endpoints visible during a direct jump between them.
  function floatingHandoff(host, from, to, kind, atlas) {
    if (!compact.matches && from.mobile && to.mobile) return null;
    const plate = document.createElement("div");
    plate.className = "display-plate floating";
    plate.setAttribute("aria-hidden", "true");
    const pair = [from, to].map(({ image, caption }) => {
      const copy = image.cloneNode();
      copy.removeAttribute("style");
      plate.append(copy);
      return { image: copy, caption };
    });
    host.append(plate);
    const render = createHandoff(plate, pair, kind, atlas, true);
    return { plate, render };
  }
  Object.assign(FLIGHT, {
    createHandoff,
    floatingHandoff,
    componentPose: pose,
  });
})();
