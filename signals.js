// Project links are the destinations. Only the light between them is drawn.
globalThis.createSignalMap = (root, shortcuts) => {
  const canvas = root.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const source = root.querySelector("button");
  const captions = [
    "Earthquake alerts",
    "Web server",
    "Group chat",
    "Website hosting",
  ];
  root.hidden = false;
  const nodes = shortcuts.map((link, i) => {
    const a = link.cloneNode(true);
    const title = document.createElement("span");
    title.textContent = a.textContent;
    a.replaceChildren(title);
    const small = document.createElement("small");
    small.textContent = captions[i];
    a.append(small);
    root.append(a);
    return { a, x: 0, y: 0, intensity: 0 };
  });

  let w,
    h,
    originX,
    originY,
    x,
    y,
    pointer,
    drag,
    selected,
    pulse = -1,
    dirty = true;
  const clamp = (n) => Math.max(0, Math.min(1, n));
  function resize() {
    w = root.clientWidth;
    h = root.clientHeight;
    const d = Math.min(1.6, devicePixelRatio);
    canvas.width = w * d;
    canvas.height = h * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const portrait = w / h < 1.08;
    const compact = h < 520;
    x = originX = w * (portrait ? 0.24 : 0.46);
    y = originY = h * (portrait ? 0.34 : compact ? 0.25 : 0.31);
    const coords = portrait
      ? [
          [0.47, 0.145],
          [0.62, 0.27],
          [0.55, 0.415],
          [0.43, 0.55],
        ]
      : [
          [0.675, 0.145],
          [0.792, 0.322],
          [0.705, 0.5],
          [0.811, 0.687],
        ];
    nodes.forEach(({ a }, i) => {
      const node = nodes[i];
      node.x = Math.min(w - a.offsetWidth - 18, w * coords[i][0]);
      if (compact && i === 0)
        node.x = Math.min(node.x, w - a.offsetWidth - 106);
      node.y = Math.max(i === 0 && portrait ? 79 : 0, h * coords[i][1]);
      a.style.left = node.x + "px";
      a.style.top = node.y + "px";
    });
    dirty = true;
  }
  new ResizeObserver(resize).observe(root);
  document.fonts.ready.then(resize);
  resize();

  function highlight(node) {
    if (node === selected) return;
    selected?.a.classList.remove("lit");
    selected = node;
    selected?.a.classList.add("lit");
    dirty = true;
  }
  nodes.forEach((node) => {
    node.a.addEventListener("focus", () => highlight(node));
    node.a.addEventListener("blur", () => highlight(null));
  });
  function track(e) {
    if (drag != null && e.pointerId !== drag) return;
    const bounds = root.getBoundingClientRect();
    pointer = { x: e.clientX - bounds.left, y: e.clientY - bounds.top };
    const hit = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest("#signal-map a");
    highlight(
      nodes.find(
        (n) =>
          n.a === hit ||
          (drag != null && Math.hypot(pointer.x - n.x, pointer.y - n.y) < 38),
      ),
    );
    dirty = true;
  }
  root.addEventListener("pointermove", track);
  root.addEventListener("pointerleave", () => {
    if (drag == null) {
      pointer = null;
      highlight(null);
    }
  });
  source.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    drag = e.pointerId;
    source.setPointerCapture(drag);
    root.classList.add("routing");
    track(e);
  });
  function release(e) {
    if (drag !== e.pointerId) return;
    if (e.type === "pointerup") {
      track(e);
      selected?.a.click();
    }
    pointer = null;
    drag = null;
    root.classList.remove("routing");
    highlight(null);
  }
  source.addEventListener("lostpointercapture", release);
  source.addEventListener("pointerup", release);
  function sendPulse() {
    pulse = 0;
    dirty = true;
  }
  source.addEventListener("click", () => {
    sendPulse();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      nodes[0].a.focus();
  });

  // Cache the falloff once. All filaments can reuse this light every frame.
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 192;
  const paint = sprite.getContext("2d");
  const light = paint.createRadialGradient(96, 96, 0, 96, 96, 96);
  light.addColorStop(0, "white");
  light.addColorStop(0.12, "#ffffff70");
  light.addColorStop(0.4, "#ffffff19");
  light.addColorStop(1, "#ffffff00");
  paint.fillStyle = light;
  paint.fillRect(0, 0, 192, 192);
  function glow(px, py, r, alpha) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(sprite, px - r, py - r, 2 * r, 2 * r);
  }

  // A sheet of type collapses into the source. When a link is in focus,
  // unfold the same marks into its index, even while the guide is being dragged.
  const glyphs = "01+./:=<>#";
  const atlas = document.createElement("canvas");
  atlas.width = glyphs.length * 32;
  atlas.height = 32;
  const type = atlas.getContext("2d");
  type.fillStyle = "#fff";
  type.font = "500 28px monospace";
  type.textAlign = "center";
  glyphs.split("").forEach((glyph, i) => type.fillText(glyph, i * 32 + 16, 25));

  // Sample each number once. No font measurements or pixel reads during travel.
  const stamp = document.createElement("canvas");
  stamp.width = 36;
  stamp.height = 22;
  const ink = stamp.getContext("2d", { willReadFrequently: true });
  ink.textAlign = "center";
  ink.font = "900 27px Arial, sans-serif";
  const indices = nodes.map((_, i) => {
    ink.clearRect(0, 0, 36, 22);
    ink.fillText(String(i + 1).padStart(2, "0"), 18, 21);
    return ink.getImageData(0, 0, 36, 22).data;
  });
  let reveal = 0;
  let index = -1;
  function weave(t, mix, light) {
    const target = nodes.indexOf(selected);
    if (target !== -1) index = target;
    reveal += mix * ((target === -1 ? 0 : 1) - reveal);
    const mask = indices[index];
    // On phones the ribbon descends from above. Keep the symbols clear
    // of the links, and leave the space below the guide for the drag hint.
    const vertical = w / h < 1.08;
    const columns = light || vertical || w < 800 ? 36 : 54;
    const height = vertical ? Math.min(w * 0.16, originY * 0.31) : h * 0.175;
    const pitch = vertical
      ? Math.min(w * 0.0105, originY / 32)
      : Math.min(originX / 46, height / 12);
    const size = Math.min(
      15,
      Math.max(8, ((vertical ? originY : originX) / columns) * 1.1),
    );
    const turn = t * 0.57;
    const anchorX = vertical ? originX * 0.95 : originX * 0.43;
    const anchorY = vertical ? originY * 0.54 : originY;
    for (let i = 0; i < columns; i++) {
      const u = i / columns;
      const bend = u * u * (3 - 2 * u);
      const taper = 1 - u * u;
      const phase = u * 6.7 - turn;
      const axis = vertical
        ? originX + (x - originX) * bend
        : originY + (y - originY) * bend;
      const col = Math.floor(u * 36);
      const tx = anchorX + (u - 0.5) * 36 * pitch;
      for (let j = 0; j < 22; j++) {
        const lane = j / 21 - 0.5;
        const twist = phase + lane * 3.7;
        const depth = (1 + Math.cos(twist)) / 2;
        const wave =
          0.59 * Math.sin(twist) +
          1.1 * lane +
          0.25 * Math.sin(phase * 1.6 - lane * 2.4 + turn);
        const along =
          (vertical ? y : x) * u +
          lane * height * 0.22 * taper * Math.sin(phase);
        const across = axis + height * taper * wave;
        const px = vertical ? across : along;
        const py = vertical ? along : across;
        const mark = mask ? mask[(j * 36 + col) * 4 + 3] / 255 : 0;
        const scale = size * (0.62 + 0.55 * depth) * (1 - 0.55 * u * u);
        const s = scale + (pitch * 1.2 - scale) * reveal;
        const sx = px + (tx - px) * reveal - s / 2;
        const sy = py + (anchorY + (j - 10.5) * pitch - py) * reveal - s / 2;
        const glyph = (i * 29 + j * 17 + i * j) % glyphs.length;
        const ridge = (0.13 + 0.78 * depth ** 2) * (0.5 + 0.5 * taper);
        ctx.globalAlpha = ridge * (1 - reveal) + (0.05 + mark * 0.95) * reveal;
        ctx.drawImage(atlas, glyph * 32, 0, 32, 32, sx, sy, s, s);
      }
    }
  }

  // Each branch terminates at the actual anchor, even on narrow screens.
  function stream(node, t, light) {
    const span = node.x - x;
    const count = light ? 11 : 20;
    const steps = light ? 44 : 76;
    const power = node.intensity;
    const strength = Math.min(h * 0.042, Math.abs(span) * 0.12);
    const phase = t * 0.65 + node.y * 0.012;
    const focus = pointer && drag == null ? clamp(pointer.x / w) - 0.5 : 0;
    ctx.strokeStyle = "#f1f0ed";
    for (let i = 0; i < count; i++) {
      const lane = (2 * i) / (count - 1) - 1;
      const twist = lane * 2.4 + phase;
      const flicker = (Math.cos(i * 319.55) + 1) * 0.5;
      const flow = (t * (0.19 + 0.17 * flicker) + i * 0.618) % 1;
      ctx.beginPath();
      for (let j = 0; j <= steps; j++) {
        const u = j / steps;
        const bend = u * u * (3 - 2 * u);
        const amp = 4 * u * (1 - u);
        const px = x + span * u;
        const py =
          y +
          (node.y - y) * bend +
          strength *
            amp *
            (0.58 * Math.sin(u * 7 + twist) +
              0.29 * Math.cos(u * 8.2 - phase + lane * 1.9) +
              0.25 * lane +
              focus * Math.sin(u * Math.PI) +
              0.055 * (flicker - 0.5));
        if (j === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        if (j === Math.round(flow * steps))
          glow(px, py, 2 + flicker * 4, 0.14 + power * 0.5);
      }
      ctx.globalAlpha = (0.038 + 0.19 * flicker ** 4) * (0.44 + 0.6 * power);
      ctx.lineWidth = 0.58 + flicker * 0.55;
      ctx.stroke();
    }
    if (pulse >= 0) {
      glow(
        x + span * pulse,
        y + (node.y - y) * pulse * pulse * (3 - 2 * pulse),
        24,
        0.96,
      );
    }
  }
  let wasStill = false;
  let elapsed = 0;
  function draw(t, dt, still, light, locked) {
    if (still && wasStill && !dirty) return;
    light ||= w < 760;
    // Idle filaments can run at half rate. Keep the guide and input at full rate.
    elapsed += dt;
    if (
      light &&
      !dirty &&
      !still &&
      !locked &&
      drag == null &&
      pulse < 0 &&
      elapsed < 32
    )
      return;
    dt = elapsed;
    elapsed = 0;
    wasStill = still;
    dirty = false;
    if (still) t = 0;
    const mix =
      locked && drag == null
        ? 0
        : still || !dt
          ? 1
          : 1 - Math.exp(-dt / (drag != null ? 32 : 175));
    const steer = pointer ? (drag != null ? 1 : still ? 0 : 0.12) : 0;
    x += mix * (originX + ((pointer?.x ?? originX) - originX) * steer - x);
    y += mix * (originY + ((pointer?.y ?? originY) - originY) * steer - y);
    source.style.transform =
      "translate3d(" + x + "px," + y + "px,0) translate(-50%,-50%)";
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    weave(t, locked || still || !dt ? mix : 1 - Math.exp(-dt / 95), light);
    for (const node of nodes) {
      node.intensity +=
        mix * ((node === selected ? 1 : selected ? 0 : 0.36) - node.intensity);
      stream(node, t, light);
      glow(
        node.x,
        node.y,
        10 + 20 * node.intensity,
        0.45 + node.intensity * 0.48,
      );
    }

    if (pulse >= 0) {
      pulse += dt / 680;
      if (pulse > 1 || still) pulse = -1;
    }
    ctx.globalAlpha = 1;
  }
  // Reset the source once Home leaves the viewport. A drag should not leave
  // the source resting on top of a link on the next visit.
  function park() {
    if (x === originX && y === originY && !reveal && !selected) return;
    highlight(null);
    reveal = 0;
    x = originX;
    y = originY;
    source.style.transform =
      "translate3d(" + x + "px," + y + "px,0) translate(-50%,-50%)";
    pointer = null;
    pulse = -1;
    dirty = true;
  }
  return {
    draw,
    park,
    sendPulse,
    atlas,
    get gaze() {
      return selected || pointer;
    },
    get dragging() {
      return drag != null;
    },
    get origin() {
      return { x: originX, y: originY, size: 1 };
    },
  };
};

// The guide travels independently of the panels. Only its recent positions
// generate a trail, so it cannot appear from an unrelated edge of the screen.
globalThis.createGuide = (stages) => {
  const beacon = document.getElementById("signal-beacon");
  const trail = document.getElementById("signal-trail");
  const ink = trail.getContext("2d");
  const track = document.getElementById("reader-track");
  const stops = stages.map(({ panel }) =>
    panel.querySelector(".signal-source,.signal-stop"),
  );
  const face = beacon.querySelector(".face");
  const history = [];
  let previous,
    painted = false;
  const mix = FLIGHT.interpolate;

  function resize() {
    const ratio = Math.min(1.5, devicePixelRatio);
    trail.width = innerWidth * ratio;
    trail.height = innerHeight * ratio;
    ink.setTransform(ratio, 0, 0, ratio, 0, 0);
    history.length = 0;
    painted = false;
  }
  resize();
  addEventListener("resize", resize);

  function dock(i) {
    const r = stops[i].getBoundingClientRect();
    const size =
      i === 0 ? 1 : i === 1 ? 0.68 : i === stops.length - 1 ? 0.88 : 0.58;
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, size };
  }
  // The line is part of the landscape. Dashes ahead of the guide turn
  // solid under it. Adjacent spans meet exactly at each chapter marker.
  function atPage(state, still, ctx, opacity) {
    if (still) return dock(Math.round(state));
    const last = stops.length - 1;
    const leg = Math.min(last - 1, Math.floor(state));
    const width = innerWidth,
      height = innerHeight;
    const point = FLIGHT.routeSignal(
      leg,
      dock(leg),
      dock(leg + 1),
      state - leg,
      width,
      height,
    );
    if (opacity <= 0 || state <= 0) return point;
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#949494";
    ctx.lineCap = "round";
    const alpha = Math.min(1, state * 3) * opacity;
    const steps = Math.ceil(innerWidth / 5);
    for (let i = Math.max(0, leg - 1); i <= Math.min(last - 1, leg + 1); i++) {
      const a = dock(i);
      const b = dock(i + 1);
      if (b.x < 0 || a.x > innerWidth) continue;
      const head = Math.min(1, Math.max(0, state - i));
      for (const [start, end, past] of [
        [0, head, true],
        [head, 1, false],
      ]) {
        if (end <= start) continue;
        ctx.globalAlpha = alpha * (past ? 0.84 : 0.58);
        ctx.setLineDash(past ? [] : [2, 5]);
        ctx.beginPath();
        const count = Math.ceil((end - start) * steps);
        for (let k = 0; k <= count; k++) {
          const t = start + ((end - start) * k) / count;
          const p = FLIGHT.routeSignal(i, a, b, t, width, height);
          if (k) ctx.lineTo(p.x, p.y);
          else ctx.moveTo(p.x, p.y);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
    return point;
  }
  function trace(point, now, still) {
    if (painted) ink.clearRect(0, 0, innerWidth, innerHeight);
    painted = false;
    if (still) {
      history.length = 0;
      return;
    }
    const newest = history.at(-1);
    if (!newest || Math.hypot(newest.x - point.x, newest.y - point.y) > 0.8)
      history.push({ ...point, now });
    while (history.length && now - history[0].now > 220) history.shift();
    if (history.length < 2) return;
    painted = true;
    ink.lineCap = "round";
    ink.strokeStyle = "white";
    ink.globalCompositeOperation = "lighter";
    for (let i = 1; i < history.length; i++) {
      const a = history[i - 1],
        b = history[i];
      const strength = (1 - (now - a.now) / 220) ** 2;
      const dx = b.x - a.x,
        dy = b.y - a.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 0.1) continue;
      const width = Math.min(6, distance * 0.09) * strength;
      for (const scale of [5, 1, 0.25]) {
        ink.globalAlpha =
          strength * (scale === 5 ? 0.055 : scale === 1 ? 0.29 : 0.84);
        ink.lineWidth = Math.max(0.4, width * scale);
        ink.beginPath();
        ink.moveTo(a.x, a.y);
        ink.lineTo(b.x, b.y);
        ink.stroke();
      }
    }
  }
  function draw(now, state, ctx, reader, still, gaze) {
    let point =
      reader?.mix === 1
        ? null
        : atPage(state, still, ctx, 1 - (reader?.mix ?? 0));
    if (reader) {
      const r = track.getBoundingClientRect();
      const progress = reader.depth / (reader.count - 1);
      track.style.setProperty("--progress", progress * 100 + "%");
      const target = {
        x: r.left + progress * r.width,
        y: r.top + r.height / 2,
        size: 0.26 + 0.045 * reader.handoff,
      };
      point = point ? mix(point, target, reader.mix) : target;
    }
    present(now, point, still, null, gaze, reader?.handoff > 0.45);
  }
  // Follow the chosen part as the model turns. Fall back to the header
  // when its label is hidden or outside the viewport.
  function inspect(now, viewer, still) {
    const id = viewer.selected;
    const label =
      viewer.labels && viewer.records.find((r) => r.id === id)?.labelBounds;
    const element = document.getElementById(
      label ? "inspect-canvas" : "inspect-project",
    );
    const box = element.getBoundingClientRect();
    const point = label
      ? {
          x: box.left + (label.left < 33 ? label.right + 14 : label.left - 14),
          y: box.top + label.top,
          size: 0.28,
        }
      : { x: box.left + 9, y: box.top + box.height / 2, size: 0.27 };
    present(now, point, still, label ? id : "model", null, false);
  }
  let focus = null,
    transfer;
  let tilt = 0,
    lookX = 0,
    lookY = 0,
    lastTime;
  function present(now, point, still, nextFocus, gaze, casting = false) {
    if (focus !== nextFocus) {
      focus = nextFocus;
      transfer = previous && { from: previous, start: now };
    }
    if (transfer) {
      const t = Math.min(1, (now - transfer.start) / 400);
      if (still || t >= 1) transfer = null;
      else point = mix(transfer.from, point, t * t * (3 - 2 * t));
    }
    // Bank into motion, then follow the pointer or the selected destination.
    const dt = Math.max(1, Math.min(50, now - lastTime || 16));
    lastTime = now;
    const smooth = still ? 1 : 1 - Math.exp(-dt / 115);
    const vx = previous ? (point.x - previous.x) / dt : 0;
    const vy = previous ? (point.y - previous.y) / dt : 0;
    const dx = gaze ? (gaze.x - point.x) / 95 : vx * 2;
    const dy = gaze ? (gaze.y - point.y) / 95 : vy * 2;
    tilt +=
      smooth * ((still ? 0 : Math.tanh(vx) * 13 + Math.tanh(dy) * 4) - tilt);
    lookX += smooth * (Math.tanh(dx) * 4 - lookX);
    lookY += smooth * (Math.tanh(dy) * 3 - lookY);
    face.setAttribute("transform", "translate(" + lookX + " " + lookY + ")");
    beacon.classList.toggle("casting", casting);
    beacon.classList.toggle("tiny", point.size < 0.33);
    trace(point, now, still);
    beacon.style.transform =
      "translate3d(" +
      point.x +
      "px," +
      point.y +
      "px,0) translate(-50%,-50%) scale(" +
      point.size +
      ") rotate(" +
      tilt +
      "deg)";
    previous = point;
  }
  return {
    draw,
    inspect,
    get position() {
      return previous;
    },
    atPage,
    clearTrail() {
      history.length = 0;
    },
    travel(now, point, gaze, casting) {
      present(now, point, false, null, gaze, casting);
    },
  };
};
