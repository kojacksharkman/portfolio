// Project links are the destinations. Only the light between them is drawn.
globalThis.createSignalMap = (root, shortcuts) => {
  const canvas = root.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const source = root.querySelector("button");
  const captions = [
    "Disaster response",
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
    pointer = { x: e.clientX, y: e.clientY };
    const hit = document
      .elementFromPoint(pointer.x, pointer.y)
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
  source.addEventListener("click", () => {
    if (JOURNEY.status.returning) return;
    pulse = 0;
    dirty = true;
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

  // Twist a sheet of filaments through a movable focus. Every outgoing
  // branch ends at the actual anchor, including at narrow aspect ratios.
  function stream(node, t, light) {
    const incoming = !node;
    const startX = incoming ? -40 : x,
      endX = incoming ? x : node.x;
    const startY = incoming ? h * 0.255 : y,
      endY = incoming ? y : node.y;
    const span = endX - startX;
    const count = incoming ? (light ? 42 : 78) : light ? 11 : 20;
    const steps = light ? 44 : 76;
    const power = incoming ? 1 : node.intensity;
    const strength = incoming
      ? Math.min(h * 0.178, w * 0.175)
      : Math.min(h * 0.042, Math.abs(span) * 0.12);
    const phase = incoming ? t * 0.48 : t * 0.65 + node.y * 0.012;
    const focus = pointer && drag == null ? clamp(pointer.x / w) - 0.5 : 0;
    ctx.strokeStyle = "#f3f6ff";
    for (let i = 0; i < count; i++) {
      const lane = (2 * i) / (count - 1) - 1;
      const twist = lane * 2.4 + phase;
      const flicker = (Math.cos(i * 319.55) + 1) * 0.5;
      const flow = (t * (0.19 + 0.17 * flicker) + i * 0.618) % 1;
      ctx.beginPath();
      for (let j = 0; j <= steps; j++) {
        const u = j / steps;
        const bend = u * u * (3 - 2 * u);
        const amp = incoming ? 1 - u * u : 4 * u * (1 - u);
        const px = startX + span * u;
        const py =
          startY +
          (endY - startY) * bend +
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
    if (!incoming && pulse >= 0) {
      glow(
        startX + span * pulse,
        startY + (endY - startY) * pulse * pulse * (3 - 2 * pulse),
        24,
        0.96,
      );
    }
  }
  let wasStill = false;
  function draw(t, dt, still, light, locked) {
    if (still && wasStill && !dirty) return;
    wasStill = still;
    dirty = false;
    if (still) t = 0;
    const mix = locked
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
    stream(null, t, light);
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
  function destination(target) {
    const node = nodes.find((n) => n.a.hash === "#" + target.id);
    const bounds = root.getBoundingClientRect();
    return { x: bounds.left + node.x, y: bounds.top + node.y, size: 0.65 };
  }
  // Park the source only once Home has faded. A drag should not leave
  // the source resting on top of a link on the next visit.
  function park() {
    if (x === originX && y === originY) return;
    x = originX;
    y = originY;
    pointer = null;
    pulse = -1;
    dirty = true;
  }
  return { draw, destination, park };
};

// The beacon stays outside the fading panels. Only its recent positions
// generate a trail, so it cannot appear from an unrelated edge of the screen.
globalThis.createGuide = (stages, map) => {
  const beacon = document.getElementById("signal-beacon");
  const trail = document.getElementById("signal-trail");
  const ink = trail.getContext("2d");
  const track = document.getElementById("reader-track");
  const stops = stages.map(({ panel }) =>
    panel.querySelector(".signal-source,.signal-stop"),
  );
  const history = [];
  let previous,
    jump,
    departure,
    node,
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
  function atPage(state, still, branch) {
    const i = Math.floor(state),
      t = state - i;
    if (still) return dock(Math.round(state));
    const a = t < 0.5 ? (branch ?? dock(i)) : null;
    const b = t >= 0.5 ? dock(i + 1) : null;
    return FLIGHT.routeSignal(i, a, b, t, innerWidth, innerHeight);
  }

  // Leave Home along the selected filament. After the connection, the
  // branch tip replaces the source as the first point on the same path.
  function shortcut(passage, state) {
    if (jump !== passage) {
      jump = passage;
      departure = previous ?? dock(0);
      node = map.destination(passage.target);
    }
    if (passage.phase !== "connecting") return atPage(state, false, node);
    const t = passage.progress;
    const p = mix(departure, node, t);
    p.y = departure.y + (node.y - departure.y) * t * t * (3 - 2 * t);
    return p;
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
  function draw(now, state, passage, reader, still) {
    let point =
      passage?.branch && passage.phase !== "arriving" && !still
        ? shortcut(passage, state)
        : atPage(state, still);
    if (reader) {
      const r = track.getBoundingClientRect();
      const progress = reader.depth / (reader.count - 1);
      track.style.setProperty("--progress", progress * 100 + "%");
      const target = {
        x: r.left + progress * r.width,
        y: r.top + r.height / 2,
        size: 0.36,
      };
      point = mix(point, target, reader.mix);
    }
    present(now, point, still, null);
  }
  // Follow the chosen part as the model turns. Fall back to the header
  // when its label is hidden or outside the viewport.
  function inspect(now, viewer, still) {
    const label =
      viewer.labels &&
      viewer.records.find((r) => r.id === viewer.selected)?.labelBounds;
    const element = document.getElementById(
      label ? "inspect-canvas" : "inspect-project",
    );
    const box = element.getBoundingClientRect();
    const point = label
      ? { x: box.left + label.left, y: box.top + label.top, size: 0.39 }
      : { x: box.left + 9, y: box.top + box.height / 2, size: 0.44 };
    present(now, point, still, label ? viewer.selected : "model");
  }
  let focus = null,
    transfer;
  function present(now, point, still, nextFocus) {
    if (focus !== nextFocus) {
      focus = nextFocus;
      transfer = previous && { from: previous, start: now };
    }
    if (transfer) {
      const t = Math.min(1, (now - transfer.start) / 310);
      if (still || t >= 1) transfer = null;
      else point = mix(transfer.from, point, t * t * (3 - 2 * t));
    }
    trace(point, now, still);
    beacon.style.transform =
      "translate3d(" +
      point.x +
      "px," +
      point.y +
      "px,0) translate(-50%,-50%) scale(" +
      point.size +
      ")";
    previous = point;
  }
  return { draw, inspect };
};
