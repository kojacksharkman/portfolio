// The document is the ruler for a single horizontal strip. At every scroll
// offset, neighbouring backgrounds share an edge, including on reversal.
(() => {
  const clamp = (n, max = 1) => Math.min(max, Math.max(0, n));
  function position(scroll, step, count) {
    return clamp(scroll / Math.max(1, step), count - 1);
  }

  // Follow the native scrollbar in sections per second. Smooth the last
  // few pixels, but let large native flings catch up without a long queue.
  function followPage(current, target, spacing, dt) {
    const gap = target - current;
    if (Math.abs(gap) < 0.15) return target;
    const distance = Math.abs(gap) / Math.max(1, spacing);
    const speed = 1.65 + 1.8 * Math.max(0, distance - 0.35);
    const limit = (speed * spacing * dt) / 1000;
    const step = gap * (1 - Math.exp(-dt / 62));
    return current + Math.max(-limit, Math.min(limit, step));
  }

  // A short, deliberate swipe from a settled panel should advance it. Use
  // the actual landing for long flings and gestures starting between panels.
  function touchLanding(start, end, spacing, speed, last) {
    const origin = Math.round(start / spacing);
    const delta = end - start;
    const direction = Math.sign(delta);
    const projected = Math.max(0, direction * speed);
    const threshold = Math.max(
      42,
      Math.min(122, spacing * 0.23) - projected * 60,
    );
    let index = Math.round(end / spacing);
    if (
      Math.abs(start - origin * spacing) < spacing * 0.1 &&
      index === origin &&
      Math.abs(delta) >= threshold &&
      speed * direction >= -0.18
    )
      index += direction;
    return clamp(index, last);
  }

  function panel(index, current, reduced = false) {
    const offset = index - current;
    const distance = Math.abs(offset);
    if (reduced) {
      return { left: 0, visible: Math.round(current) === index, drift: 0 };
    }
    return {
      left: offset,
      visible: distance < 1,
      // Slow the artwork relative to the chapter, with no lag on reversal.
      drift: Math.sin((offset * Math.PI) / 2),
    };
  }

  function interpolate(a, b, t) {
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      size: a.size + (b.size - a.size) * t,
    };
  }

  // Travel and drawing sample the same continuous curve. Its slope is zero
  // at each stop so a change in direction doesn't introduce a corner.
  function routeSignal(index, a, b, t, width, height) {
    const eased = t * t * (3 - 2 * t);
    const p = interpolate(a, b, eased);
    // The two anchors are on adjacent sheets. Keep the sheet translation
    // linear and ease only the guide's movement relative to the viewport.
    p.x += width * (t - eased);
    const amplitude = Math.min(height * 0.032, width * 0.044);
    const phase = Math.PI * t;
    const arc = Math.sin(phase) ** 2;
    const ripple =
      0.85 * Math.sin(phase * 2 + index * 1.7) +
      0.15 * Math.sin(phase * 4 - index);
    p.y += amplitude * arc * ripple;
    return p;
  }

  globalThis.FLIGHT = {
    position,
    followPage,
    touchLanding,
    panel,
    interpolate,
    routeSignal,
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
) => {
  if (reduced) {
    speed = 0;
    time = 0;
  }
  const travel = reduced ? 0 : depth * 0.3;
  const centerX = width * 0.5;
  const centerY = height * 0.43;
  const focal = 0.29;
  const fade = (value) => Math.max(0, Math.min(1, value));
  context.save();
  context.lineCap = "round";
  const tail = speed * 0.032;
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
    const px =
        (((centerX +
          sx / distance -
          (reduced ? 0 : (current * width * 0.24) / distance)) %
          width) +
          width) %
        width,
      py = centerY + sy / distance;
    const radius = 0.55 + (z % 1) ** 5 * 1.65;
    context.globalAlpha = opacity * (0.45 + 0.22 * speed);
    if (tail < 0.001) {
      context.fillRect(px - radius / 2, py - radius / 2, radius, radius);
    } else {
      context.lineWidth = radius;
      context.beginPath();
      context.moveTo(px, py);
      context.lineTo(px + (width * tail) / (distance + 1), py);
      context.stroke();
    }
  }
  context.restore();
};

// The return flight has its own clock. Page positions only change at the
// midpoint, when both spreads are fully hidden behind the star field.
(() => {
  function ramp(t, a, b) {
    const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return u * u * (3 - 2 * u);
  }

  function returnPose(t, start, end, w, h) {
    const launch = ramp(t, 0.06, 0.235);
    const land = ramp(t, 0.73, 1);
    const speed = ramp(t, 0.04, 0.32) * (1 - ramp(t, 0.65, 0.96));
    const distance = ramp(t, 0.035, 0.965);
    const bend = Math.sin(distance * Math.PI * 2);
    const center = {
      x: w * (0.5 + 0.092 * bend),
      y: h * (0.47 - 0.075 * Math.sin(distance * Math.PI * 3)),
      size: 0.88 + 0.57 * Math.sin(launch * Math.PI) - speed * 0.26,
    };
    const mix = FLIGHT.interpolate;
    return {
      point: mix(mix(start, center, launch), end, land),
      distance,
      speed,
      bank: 0.23 * speed * bend,
      field: ramp(t, 0, 0.19) * (1 - ramp(t, 0.76, 0.995)),
      spread: 1 - ramp(t, 0, 0.16) + ramp(t, 0.8, 1),
    };
  }

  // Project particles at two depths along the same ray. Long exposures get
  // longer near the lens and contract as the camera brakes.
  function drawReturn(ctx, pose, stars, images, w, h, compact) {
    const { point, distance, speed, bank, field } = pose;
    if (!field) return;
    const unit = Math.min(w, h);
    const span = Math.hypot(w, h);
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(bank);
    ctx.globalCompositeOperation = "lighter";
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, unit * 0.68);
    glow.addColorStop(0, "#fffdf3b0");
    glow.addColorStop(0.04, "#eeeae359");
    glow.addColorStop(0.2, "#eae7de1c");
    glow.addColorStop(1, "#eae7de00");
    ctx.globalAlpha = field * (0.55 + 0.35 * speed);
    ctx.fillStyle = glow;
    ctx.fillRect(-unit, -unit, unit * 2, unit * 2);
    // Anamorphic spill from the beacon brightens with acceleration.
    ctx.save();
    ctx.scale(1 + speed, 0.018);
    ctx.globalAlpha = field * speed * 0.56;
    ctx.fillRect(-unit, -unit, unit * 2, unit * 2);
    ctx.restore();
    ctx.strokeStyle = "#faf8f1";
    ctx.lineCap = "round";
    const count = compact ? 1 : 2;
    for (let layer = 0; layer < count; layer++) {
      for (const [x, y, z] of stars) {
        const angle = x * 2.1 + layer * 1.83;
        const radius = (0.055 + (y + 3) * 0.043) * span;
        const depth = 0.08 + ((z + 16 + layer * 1.7 - distance * 14) % 4);
        const scale = radius / depth;
        const tail = radius / (depth + 0.002 + speed * (0.09 + (z % 1) * 0.18));
        const dx = Math.cos(angle),
          dy = Math.sin(angle);
        const px = dx * scale,
          py = dy * scale;
        if (Math.abs(px) > span || Math.abs(py) > span) continue;
        const light = field * ramp(depth, 4.07, 2.4) * ramp(depth, 0.08, 0.32);
        ctx.globalAlpha = light * (0.12 + 0.56 * (z % 1) ** 3);
        ctx.lineWidth = Math.max(0.48, Math.min(2.1, (0.45 + (z % 1)) / depth));
        ctx.beginPath();
        ctx.moveTo(dx * tail, dy * tail);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
    }

    // Two twisting sheets of pinpoints echo the character wave on Home.
    const columns = compact ? 62 : 104;
    ctx.fillStyle = "#ede9e1";
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < columns; i++) {
        const depth = 0.17 + ((i / columns + 3 - distance * 2.4) % 1) * 3;
        const a = 1.75 + 1.28 * depth + 3.6 * distance;
        const radius = (span * 0.195) / depth;
        const r = Math.min(2.5, 1.15 / depth);
        const light = field * ramp(depth, 3.16, 1.46) * ramp(depth, 0.17, 0.5);
        for (let j = -6; j <= 6; j++) {
          const theta = a + j * (0.035 + 0.019 * Math.cos(4 * depth));
          ctx.globalAlpha = light * (0.7 - 0.093 * Math.abs(j));
          ctx.fillRect(
            side * Math.cos(theta) * radius,
            side * Math.sin(theta) * radius,
            r,
            r,
          );
        }
      }
    }
    ctx.globalCompositeOperation = "source-over";
    // Reverse order, far to near. Each miniature disappears past an edge,
    // leaving the point of light unobstructed even on a portrait display.
    for (let i = images.length - 1; i >= 0; i--) {
      const image = images[i];
      if (!image.naturalWidth) continue;
      const pass = 0.245 + (0.595 * i) / Math.max(1, images.length - 1);
      const depth = 1 + (pass - distance) * 7.7;
      if (depth < 0.18 || depth > 2.9) continue;
      const angle = i * 2.48 + 0.48;
      const size = Math.min(unit * 0.37, w * 0.33) / depth;
      ctx.save();
      ctx.globalAlpha =
        field * 0.9 * ramp(depth, 2.9, 1.35) * ramp(depth, 0.2, 0.74);
      ctx.translate(
        (Math.cos(angle) * w * 0.31) / depth,
        (Math.sin(angle) * h * 0.34) / depth,
      );
      ctx.rotate(-bank + Math.sin(angle) * (depth - 1) * 0.2);
      ctx.drawImage(image, -size / 2, -size / 2, size, size);
      ctx.restore();
    }
    ctx.restore();
  }

  Object.assign(globalThis.FLIGHT, { returnPose, drawReturn });
})();
