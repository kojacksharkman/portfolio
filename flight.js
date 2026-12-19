// Deterministic routes make every reverse gesture retrace the same dimension.
(() => {
  const clamp = (value, min = 0, max = 1) =>
    Math.max(min, Math.min(max, value));
  const ease = (value) => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };
  const routes = [
    { x: 0.48, y: -0.2, bank: 0.036 },
    { x: -0.42, y: 0.23, bank: -0.04 },
    { x: 0.46, y: 0.18, bank: 0.03 },
    { x: -0.5, y: -0.18, bank: -0.036 },
    { x: 0.36, y: -0.25, bank: 0.038 },
    { x: -0.45, y: 0.16, bank: -0.028 },
    { x: 0.32, y: 0.2, bank: 0.03 },
  ];
  const route = (index) =>
    routes[((index % routes.length) + routes.length) % routes.length];
  function position(scroll, height, count) {
    const progress = Math.max(0, scroll / Math.max(1, height));
    // Lenis already smooths input; keep scene travel proportional to distance.
    return Math.min(count - 1, progress);
  }
  function station(index, current, reduced = false) {
    const delta = index - current;
    const distance = Math.abs(delta);
    const amount = ease((distance - 0.09) / 0.91);
    const entering = delta >= 0;
    const lane = route(entering ? index : index + 1);
    const sign = entering ? 1 : -1;
    return {
      distance,
      alpha: 1 - ease((distance - 0.18) / 0.82),
      textAlpha: reduced
        ? 1 - ease((distance - 0.24) / 0.32)
        : 1 - ease((distance - 0.18) / 0.32),
      x: reduced ? 0 : lane.x * sign * amount,
      y: reduced ? 0 : lane.y * sign * amount,
      scale: reduced ? 1 : entering ? 1 - 0.52 * amount : 1 + 0.22 * amount,
      yaw: reduced ? 0 : -lane.x * sign * amount * 0.9,
      pitch: reduced ? 0 : lane.y * amount * 0.4,
      roll: reduced ? 0 : lane.bank * sign * amount,
    };
  }
  function camera(current, reduced = false) {
    if (reduced) return { x: 0, y: 0, bank: 0, turn: 0 };
    const step = Math.floor(current);
    const turn = Math.sin((current - step) * Math.PI) ** 2;
    const lane = route(step + 1);
    return {
      x: lane.x * turn * 0.15,
      y: lane.y * turn * 0.18,
      bank: lane.bank * turn,
      turn,
    };
  }
  // Each pair of scenes shares one moving center. Both the card and the
  // star follow it through the fold, including when scrolling in reverse.
  const seams = [
    [0.7, -0.4],
    [0, 1],
    [1, -0.14],
    [-0.18, -1],
    [-1, 0.24],
    [0, -1],
  ];
  function fold(index, t) {
    if (t <= 0.09 || t === 0.5 || t >= 0.91) return { x: 0, y: 0 };
    const [dx, dy] = seams[index] ?? [0, 1];
    const u = clamp((t - 0.09) / 0.82);
    const wave = Math.sin(2 * Math.PI * u);
    const sweep = -0.13 * wave * Math.sin(Math.PI * u) ** 2;
    const arc = 0.045 * wave ** 2;
    return { x: sweep * dx - arc * dy, y: sweep * dy + arc * dx };
  }
  // Distant links skip the unseen sections at the exact center of the
  // fold. Both halves use the same renderer as neighboring pages.
  function passagePosition(state, passage) {
    if (!passage || passage.reduced || passage.phase === "connecting")
      return state;
    const { phase, progress, direction } = passage;
    const arriving = phase === "arriving";
    const edge = Math.round(state) + (arriving ? -direction : direction) * 0.5;
    if (phase === "covered") return edge;
    return state + (edge - state) * (arriving ? 1 - progress : progress);
  }
  function windowPose(index, current, reduced = false) {
    const delta = index - current;
    const distance = Math.abs(delta);
    const leg = delta > 0 ? index - 1 : index;
    const center = fold(leg, current - leg);
    const peel = reduced ? 0 : ease((distance - 0.09) / 0.41);
    return {
      x: reduced ? 0 : center.x * 100,
      y: reduced ? 0 : center.y * 100,
      scale: 1 - peel * 0.94,
      yaw: reduced ? 0 : -center.x * 150,
      pitch: reduced ? 0 : center.y * 135,
      alpha: reduced
        ? 1 - ease((distance - 0.24) / 0.32)
        : 1 - ease((distance - 0.385) / 0.105),
      peel,
      cut: reduced ? 0 : ease((distance - 0.215) / 0.285),
      copy: reduced ? 1 : 1 - ease((distance - 0.095) / 0.12),
    };
  }
  // A single clipped live article retains native links, focus and text.
  // Both edges of each strip are traced in reverse order for a closed path.
  function strips(count, vertical, bounds) {
    const front = [],
      back = [];
    const point = (a, b) =>
      vertical ? a + "% " + b + "%" : b + "% " + a + "%";
    for (let i = 0; i < count; i++) {
      const [lo, hi] = bounds(i);
      const u = (100 * i) / count,
        v = (100 * (i + 1)) / count;
      front.push(point(u, lo), point(v, lo));
      back.push(point(u, hi), point(v, hi));
    }
    return "polygon(" + front.concat(back.reverse()).join(",") + ")";
  }
  // Every mask contracts around the same point. Offsets only develop
  // between the two endpoints, so no detached fragments survive the fold.
  function aperture(index, cut, entering) {
    if (cut <= 0) return "none";
    const d = entering ? 1 : -1;
    const radius = 50 * (1 - cut);
    if (index === 2) {
      return "circle(" + 72 * (1 - cut) + "% at 50% 50%)";
    }
    if (index === 3) {
      // Interleaved request and response packets feed into the center.
      return strips(15, false, (i) => {
        const offset =
          d * (i % 2 ? 1 : -1) * Math.sin((cut * Math.PI) / 2) * radius * 0.92;
        return [50 - radius + offset, 50 + radius + offset];
      });
    }
    if (index === 4) {
      // The chat waveform gradually narrows to its baseline.
      return strips(61, true, (i) => {
        const wave =
          0.5 + 0.5 * Math.sin(i * 0.7 + d * cut * 5) * Math.cos(i * 0.31);
        const amp = radius * (1 + cut * (wave * 2.4 - 1));
        return [50 - amp, 50 + amp];
      });
    }
    // Four staggered container layers slide together.
    return strips(4, false, (i) => {
      const offset = d * (i - 1.5) * radius * cut;
      return [50 - radius + offset, 50 + radius + offset];
    });
  }
  function interpolate(a, b, t) {
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      size: a.size + (b.size - a.size) * t,
    };
  }
  function routeSignal(index, a, b, t, w, h) {
    const origin = t < 0.5 ? a : b;
    const distance = Math.min(t, 1 - t);
    if (distance <= 0.09) return origin;
    const center = fold(index, t);
    const target = {
      x: (0.5 + center.x) * w,
      y: (0.5 + center.y) * h,
      size: 1 + 0.15 * ease((distance - 0.36) / 0.14),
    };
    // Travel from the live marker to the center before the cut narrows.
    if (distance >= 0.33) return target;
    const u = (distance - 0.09) / 0.24;
    const p = interpolate(origin, target, ease(u));
    p.y -= Math.sin(Math.PI * u) ** 2 * h * 0.042;
    return p;
  }
  globalThis.FLIGHT = {
    interpolate,
    routeSignal,
    passagePosition,
    position,
    station,
    windowPose,
    aperture,
    camera,
  };
})();

// Shared perspective field; only camera direction and depth change, never random seeds.
globalThis.FLIGHT.drawSpace = (
  context,
  stars,
  width,
  height,
  time,
  current,
  speed,
  depth,
  reduced,
  progress = current,
) => {
  const view = globalThis.FLIGHT.camera(current + depth * 0.12, reduced);
  if (reduced) speed = 0;
  const travel = reduced ? 0 : progress * 1.25 + depth * 0.3;
  const centerX = width * (0.5 + view.x);
  const centerY = height * (0.43 + view.y);
  const focal = 0.29;
  const fade = (value) => Math.max(0, Math.min(1, value));
  context.save();
  context.translate(width / 2, height / 2);
  context.rotate(view.bank);
  context.translate(-width / 2, -height / 2);
  context.lineCap = "round";
  const tail = speed * 0.16;
  const color = "rgb(245,245,245)";
  context.strokeStyle = color;
  context.fillStyle = color;
  for (const [x, y, z] of stars) {
    const distance = ((((z - time * 0.045 - travel) % 4) + 4) % 4) + 0.55;
    const opacity =
      fade((distance - 0.55) / 0.35) *
      fade((4.55 - distance) / 0.6) *
      Math.min(0.75, 0.8 / distance);
    const sx = x * width * focal,
      sy = y * height * focal;
    const px = centerX + sx / distance,
      py = centerY + sy / distance;
    const radius = 0.55 + (z % 1) ** 5 * 1.65;
    context.globalAlpha = opacity * (0.55 + 0.35 * speed);
    if (tail < 0.001) {
      context.fillRect(px - radius / 2, py - radius / 2, radius, radius);
    } else {
      context.lineWidth = radius;
      context.beginPath();
      context.moveTo(px, py);
      context.lineTo(
        centerX + sx / (distance + tail),
        centerY + sy / (distance + tail),
      );
      context.stroke();
    }
  }
  context.restore();
};
