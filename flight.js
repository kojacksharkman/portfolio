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
  // The two sides of each cut share a seam. Send the old scene to one
  // side of it while the next scene develops on the opposite side.
  const seams = [
    [0, 1],
    [1, -0.14],
    [-0.18, -1],
    [-1, 0.24],
    [0, -1],
  ];
  function windowPose(index, current, reduced = false) {
    const delta = index - current;
    const distance = Math.abs(delta);
    const entering = delta >= 0;
    const [dx, dy] = seams[index - (entering ? 2 : 1)];
    const peel = reduced ? 0 : ease((distance - 0.085) / 0.565);
    const travel = peel * (entering ? 1 : -1);
    const alpha = reduced
      ? 1 - ease((distance - 0.24) / 0.32)
      : 1 - ease((distance - 0.31) / 0.37);
    return {
      x: dx * travel * 32,
      y: dy * travel * 34,
      scale: 1 - peel * (index === 3 ? 0.29 : 0.46),
      yaw: -dx * travel * 23,
      pitch: dy * travel * 21,
      alpha,
      peel,
      cut: reduced ? 0 : ease((distance - 0.27) / 0.36),
      copy: reduced ? 1 : 1 - ease((distance - 0.11) / 0.16),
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
  function aperture(index, peel, entering) {
    if (peel <= 0) return "none";
    const d = entering ? 1 : -1;
    if (index === 2) {
      // A radar return expands from the locator in the terrain.
      const r = 104 * (1 - peel);
      return "ellipse(" + r + "% " + r * 1.16 + "% at var(--locator, 76% 42%))";
    }
    if (index === 3) {
      // Request and response fragments arrive in alternating packets.
      return strips(15, false, (i) => {
        const cut =
          100 * clamp(1.32 * peel - 0.32 * (0.5 + 0.5 * Math.sin(i * 1.55)));
        return i % 2 === (entering ? 0 : 1) ? [cut, 100] : [0, 100 - cut];
      });
    }
    if (index === 4) {
      // Grow the waveform into the whole page, then mute it in reverse.
      return strips(53, true, (i) => {
        const wave =
          0.5 + 0.5 * Math.sin(i * 0.7 + d * peel * 5) * Math.cos(i * 0.31);
        const amp = 50 * clamp((1 - peel) * (1 + peel * (wave * 2.4 - 1)));
        return [50 - amp, 50 + amp];
      });
    }
    // The container stack separates into four offset layers.
    return strips(4, false, (i) => {
      const shift = 100 * clamp(1.6 * peel - 0.2 * (entering ? i : 3 - i));
      return entering ? [shift, 100] : [0, 100 - shift];
    });
  }
  // Carry the Home signal across each cut. Its location and trail are
  // functions of scroll distance, so a reversal also rewinds the pulse.
  function handoff(g, w, h, state) {
    const page = Math.floor(state);
    const t = clamp((state - page - 0.21) / 0.58);
    if (!t || t >= 1) return;
    const [dx, dy] = seams[page - 1] ?? [1, 0.1];
    const alpha = Math.sin(Math.PI * t) ** 2;
    const span = Math.hypot(dx * w, dy * h);
    const spread = Math.min(w, h);
    g.save();
    g.translate(w * 0.5, h * 0.5);
    g.rotate(Math.atan2(dy * h, dx * w));
    const x = (t - 0.5) * span;
    g.globalCompositeOperation = "lighter";
    g.strokeStyle = "white";
    for (let i = 0; i < 26; i++) {
      const angle = i * 0.31;
      const y = spread * Math.sin(angle);
      g.beginPath();
      g.moveTo(-span * 0.64, y * 0.21);
      g.bezierCurveTo(-span * 0.26, -y * 0.39, x - span * 0.1, y * 0.08, x, 0);
      g.bezierCurveTo(
        x + span * 0.12,
        -y * 0.08,
        span * 0.28,
        y * 0.38,
        span * 0.64,
        -y * 0.23,
      );
      g.globalAlpha = alpha * (0.035 + 0.065 * Math.cos(i * 3) ** 4);
      g.stroke();
    }
    g.translate(x, 0);
    g.globalAlpha = alpha;
    const r = spread * 0.22;
    const halo = g.createRadialGradient(0, 0, 0, 0, 0, r);
    halo.addColorStop(0, "white");
    halo.addColorStop(0.08, "#ffffff73");
    halo.addColorStop(0.4, "#ffffff20");
    halo.addColorStop(1, "#ffffff00");
    g.fillStyle = halo;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.fillStyle = "white";
    g.beginPath();
    g.moveTo(-r * 0.46, 0);
    g.lineTo(0, -3);
    g.lineTo(r * 0.46, 0);
    g.lineTo(0, 3);
    g.fill();
    g.restore();
  }
  globalThis.FLIGHT = {
    handoff,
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
