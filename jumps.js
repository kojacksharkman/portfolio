// A long link folds the intervening spreads away. Sample the destination
// illustration once and use those same pixels as the guide's travelling type.
(() => {
  const mix = FLIGHT.interpolate;
  const tau = Math.PI * 2;
  const ramp = (t, a, b) => {
    const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  const masks = new WeakMap();
  function sample(image) {
    if (!image?.naturalWidth) return [];
    if (masks.has(image)) return masks.get(image);
    const canvas = document.createElement("canvas");
    const w = (canvas.width = 54);
    const h = (canvas.height = Math.round(
      (w * image.naturalHeight) / image.naturalWidth,
    ));
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0, w, h);
    let pixels;
    try {
      pixels = ctx.getImageData(0, 0, w, h).data;
    } catch (error) {
      // A cross-origin image can still display even if sampling is denied.
      if (error.name !== "SecurityError") throw error;
      masks.set(image, []);
      return [];
    }
    const marks = [];
    for (let i = 0; i < w * h; i++) {
      if (pixels[i * 4 + 3] < 100) continue;
      marks.push({
        x: ((i % w) + 0.5) / w - 0.5,
        y: (Math.floor(i / w) + 0.5) / h - 0.5,
        l: pixels[i * 4] / 255,
      });
    }
    masks.set(image, marks);
    return marks;
  }

  // Each route has its own intermediate formation. The same start and end
  // coordinates let the character hand the shape directly to its real image.
  function formation(kind, x, y, t, side) {
    switch (kind) {
      case "geodispatch": {
        // Contour lines radiate from an incident.
        const a = tau * (x + 0.25 * t);
        const r =
          (0.42 + y * 0.72) *
          (1 + 0.12 * Math.sin(4 * a + 6 * y) + 0.07 * Math.cos(7 * a));
        return [r * Math.cos(a), r * Math.sin(a) * 0.62 - y * 0.33];
      }
      case "webserv": {
        // Requests and responses on opposing lanes.
        const lane = Math.floor(y * 9);
        return [
          (lane % 2 ? 1 : -1) * (0.65 - t * 0.72) + x * 1.5,
          lane * 0.105 + y * 0.1,
        ];
      }
      case "ft-irc": {
        // Two conversations crossing.
        const a = x * tau + 3 * t;
        return [x * 1.6, side * 0.35 * Math.sin(a) + y * 0.2];
      }
      case "inception": {
        // Separate the three layers of the stack.
        const layer = Math.round(y * 3);
        return [
          x * 1.45 + layer * (0.92 - t * 1.2),
          layer * 0.3 + y * 0.55 - x * 0.17,
        ];
      }
      case "about":
        return [x + 0.42 * Math.sin(Math.floor(y * 12) * 7 + t * 4), y * 1.18];
      case "contact": // A transmission sent across the page.
        return [
          x * 2,
          (0.4 * Math.sin(11 * x - t * 8) + y * 0.5) * Math.cos(x * Math.PI),
        ];
      default:
        return [x * 1.9, 0.34 * Math.cos(x * 7 + t * 5 + y * 3) + 0.35 * y];
    }
  }

  // Follow the chosen branch, gather its signal, then peel away to the
  // destination's measured docking point while the marks settle behind us.
  function jumpVisibility(t) {
    return 1 - ramp(t, 0.12, 0.37) + ramp(t, 0.69, 0.96);
  }
  function jumpPose(t, from, aim, dock, w, h) {
    const takeoff = ramp(t, 0.05, 0.27);
    const point = mix(from, aim, takeoff);
    point.y = from.y + (aim.y - from.y) * ramp(takeoff, 0, 1);
    point.size += 0.2 * Math.sin(takeoff * tau);
    const hub = { x: w * 0.5, y: h * 0.46, size: 1.02 };
    const gather = mix(point, hub, ramp(t, 0.25, 0.43));
    const arrival = ramp(t, 0.44, 0.94);
    const pilot = mix(gather, dock, arrival);
    pilot.x -= Math.min(w, h) * 0.18 * Math.sin(arrival * Math.PI);
    return {
      pilot,
      hub,
      dock,
      energy: ramp(t, 0.015, 0.15) * (1 - ramp(t, 0.68, 0.92)),
    };
  }

  function drawCast(ctx, t, from, aim, unit, pilot) {
    const power = ramp(t, 0, 0.09) * (1 - ramp(t, 0.22, 0.38));
    if (!power) return;
    // A pair of tilted arcs wind up around the moving guide. Their tips
    // release into the chosen branch, even on a very short drag.
    ctx.save();
    ctx.translate(pilot.x, pilot.y);
    const radius = Math.min(63, Math.max(39, unit * 0.06)) * pilot.size;
    ctx.rotate(Math.atan2(aim.y - from.y, aim.x - from.x));
    for (let i = 0; i < 3; i++) {
      const angle = (i * tau) / 3 + t * 18;
      const rx = radius * (1.1 + 0.07 * i);
      const ry = radius * (0.55 + 0.12 * i);
      ctx.rotate(0.66);
      ctx.globalAlpha = power * 0.74;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, angle - 2.5 * power, angle);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx * Math.cos(angle), ry * Math.sin(angle), 2.4, 0, tau);
      ctx.fill();
    }
    ctx.restore();
    const lead = ramp(t, 0, 0.21);
    for (let i = 0; i < 16; i++) {
      const phase = (i * tau) / 16;
      ctx.beginPath();
      ctx.globalAlpha = power * (0.14 + 0.36 * (i % 4 === 0));
      ctx.lineWidth = i % 4 === 0 ? 1.6 : 0.7;
      for (let j = 0; j <= 36; j++) {
        const a = (lead * j) / 36;
        const spread = unit * 0.045 * Math.sin(a * Math.PI);
        const x =
          from.x +
          (aim.x - from.x) * a +
          spread * Math.cos(phase + 7 * a + t * 9);
        const y =
          from.y +
          (aim.y - from.y) * ramp(a, 0, 1) +
          spread * Math.sin(phase + 7 * a + t * 9);
        if (!j) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  // Sweep the contrast change across the marks so they never all pass
  // through middle grey in the same frame.
  function drawPaper(ctx, kind, color, t, w, h) {
    const progress = ramp(t, 0.49, 0.82);
    if (!progress) return;
    const edge = 1.5 * progress - 0.25;
    const vertical = kind === "inception";
    const slant = kind === "geodispatch" ? -Math.min(0.32, (0.32 * w) / h) : 0;
    const start = w * (edge - 0.25);
    const finish = w * (edge + 0.25);
    const field = vertical
      ? ctx.createLinearGradient(0, h * (1.25 - edge), 0, h * (0.75 - edge))
      : ctx.createLinearGradient(start, h / 2, finish, h / 2 + slant * w * 0.5);
    field.addColorStop(0, color);
    field.addColorStop(1, color + "00");
    ctx.fillStyle = progress === 1 ? color : field;
    ctx.fillRect(0, 0, w, h);
  }

  // A charging point travels the same contours that carry the loose type.
  function drawFilaments(ctx, kind, t, hub, spread) {
    const power = ramp(t, 0.27, 0.45) * (1 - ramp(t, 0.55, 0.69));
    if (!power) return;
    ctx.save();
    ctx.translate(hub.x, hub.y);
    for (let row = 0; row < 14; row++) {
      const y = (row + 0.5) / 14 - 0.5;
      const side = row % 2 ? 1 : -1;
      const head = (t * 2.7 + row * 0.38197) % 1;
      const point = (p) => formation(kind, side * (p - 0.5), y, t, side);
      ctx.beginPath();
      for (let j = 0; j <= 72; j++) {
        const [x, z] = point(j / 72);
        ctx.lineTo(x * spread * power, z * spread * power);
      }
      ctx.lineWidth = row % 4 === 0 ? 1.35 : 0.75;
      ctx.globalAlpha = power * (row % 4 === 0 ? 0.56 : 0.27);
      ctx.stroke();
      const [x, z] = point(head);
      ctx.globalAlpha = power;
      ctx.beginPath();
      ctx.arc(x * spread * power, z * spread * power, 1.8, 0, tau);
      ctx.fill();
    }
    ctx.restore();
  }
  function drawJump(ctx, pose, flight, t, w, h, atlas, compact) {
    const unit = Math.min(w, h);
    const { kind, from, aim, art } = flight;
    ctx.save();
    ctx.globalCompositeOperation = "difference";
    ctx.fillStyle = ctx.strokeStyle = "#f6f5ef";
    drawCast(ctx, t, from, aim, unit, pose.pilot);
    if (t > 0.19 && pose.energy > 0) {
      const marks = sample(art);
      const rect = art && t >= 0.38 ? art.getBoundingClientRect() : null;
      const aspect = art?.naturalHeight
        ? art.naturalWidth / art.naturalHeight
        : 1;
      const span = rect ? Math.min(rect.width, rect.height * aspect) : 0;
      const targetX = rect ? rect.x + rect.width / 2 : pose.dock.x;
      const targetY = rect ? rect.y + rect.height / 2 : pose.dock.y;
      const count = marks.length || 1152;
      const glyphSize = Math.min(16, Math.max(8, unit * 0.017));
      const spread =
        Math.min(w * 0.46, h * 0.72) * (kind === "geodispatch" ? 1.08 : 1);
      drawFilaments(ctx, kind, t, pose.hub, spread);
      for (let i = 0; i < count; i += compact ? 2 : 1) {
        const mark = marks[i];
        const x = mark ? mark.x : (i % 72) / 72 - 0.5;
        const y = mark ? mark.y : Math.floor(i / 72) / 16 - 0.5;
        const jitter = (i * 0.61803399) % 1;
        const unfold = ramp(t, 0.19 + jitter * 0.09, 0.4 + jitter * 0.06);
        if (!unfold) continue;
        const order =
          kind === "inception"
            ? 0.5 - y
            : kind === "webserv"
              ? x + 0.5
              : jitter;
        const settle = ramp(t, 0.55 + order * 0.065, 0.73 + order * 0.07);
        const [u, v] = formation(kind, x, y, t, i % 5 < 2 ? 1 : -1);
        const sx =
          pose.pilot.x + (pose.hub.x + spread * u - pose.pilot.x) * unfold;
        const sy =
          pose.pilot.y + (pose.hub.y + spread * v - pose.pilot.y) * unfold;
        const px = sx + (targetX + x * span - sx) * settle;
        const py = sy + (targetY + (y * span) / aspect - sy) * settle;
        const value = mark ? (flight.paper ? 1 - mark.l : mark.l) : jitter;
        const size = glyphSize * (0.54 + 0.64 * jitter);
        ctx.globalAlpha = pose.energy * unfold * (0.38 + 0.62 * value);
        if (i % 3 === 0) ctx.fillRect(px, py, size * 0.24, size * 0.24);
        else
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
    ctx.restore();
  }
  Object.assign(globalThis.FLIGHT, {
    ramp,
    sample,
    formation,
    jumpPose,
    jumpVisibility,
    drawJump,
    drawPaper,
  });
})();
