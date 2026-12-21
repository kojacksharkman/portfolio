const PROJECTS = globalThis.PORTFOLIO_PROJECTS;
const $ = (s) => document.querySelector(s),
  c = $("#c"),
  projectDialog = $("#project-dialog"),
  inside = $("#inside");
const g = c.getContext("2d");
const paperColor =
  getComputedStyle(document.documentElement)
    .getPropertyValue("--paper")
    .trim() || "#e7e6e2";
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const stars = Array.from({ length: 320 }, () => [
  rnd() * 6 - 3,
  rnd() * 6 - 3,
  rnd() * 4,
]);
let W,
  H,
  state = 0,
  time = 0,
  last = 0;
function size() {
  const d = Math.min(devicePixelRatio, innerWidth <= 700 ? 1.5 : 2);
  W = innerWidth;
  H = innerHeight;
  c.width = W * d;
  c.height = H * d;
  g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
}
addEventListener("resize", () => {
  size();
  lastState = NaN;
});
size();
const clamp = (t, min = 0, max = 1) => Math.max(min, Math.min(max, t));
let activeProject = PROJECTS[0],
  returnButton = null;
let detailMix = 0,
  detailTarget = 0,
  lastChapter = -1;
const mainPanels = [...document.querySelectorAll("main > section > .hold")];
const fog = $("#fog");
const stages = mainPanels.map((panel) => {
  panel.classList.add("journey-scene");
  const card = panel.querySelector(".project-window");
  if (!panel.querySelector(".signal-source, .signal-stop")) {
    const stop = element("i", "", panel);
    stop.className = "signal-stop";
    stop.setAttribute("aria-hidden", "true");
  }
  if (card) {
    const title = card.querySelector("h2");
    const name = title.textContent;
    title.setAttribute("aria-label", name);
    title.replaceChildren();
    for (const char of name) {
      const letter = element("span", char, title);
      letter.className = "display-letter";
      letter.setAttribute("aria-hidden", "true");
    }
  }
  return {
    panel,
    card,
    letters: card?.querySelectorAll(".display-letter"),
    button: card?.querySelector("[data-project]"),
    paper: panel.parentElement.classList.contains("paper"),
  };
});
// A tab stop can belong to a partially visible neighbour. Bring it into
// view for keyboard users without moving the page on pointer focus.
$("main").addEventListener("focusin", (event) => {
  if (!event.target.matches("a:focus-visible, button:focus-visible")) return;
  const bounds = event.target.getBoundingClientRect();
  if (bounds.left < 0 || bounds.right > innerWidth) {
    JOURNEY.scrollPage(event.target.closest("section").offsetTop, {
      immediate: calm.matches,
      duration: 0.5,
    });
  }
});
const picker = $("#project-picker");
const shortcuts = stages
  .filter((stage) => stage.card)
  .map(({ panel, card }) => {
    const anchor = element("a", card.querySelector("h2").textContent, picker);
    anchor.href = "#" + panel.parentElement.id;
    return anchor;
  });
picker.style.setProperty("--half-step", 50 / shortcuts.length + "%");
const signalMap = globalThis.createSignalMap($("#signal-map"), shortcuts);
const guide = globalThis.createGuide(stages);
function updatePicker(open) {
  const show = !open && state >= 1.65 && state <= PROJECTS.length + 1.35;
  if (picker.hidden === show) picker.hidden = !show;
  if (!show) return;
  const step = calm.matches ? Math.round(state) : state;
  const progress = clamp((step - 2) / Math.max(1, shortcuts.length - 1));
  picker.style.setProperty("--progress", progress * 100 + "%");
  shortcuts.forEach((anchor, i) => {
    const current = Math.round(state) === i + 2;
    if (current !== anchor.hasAttribute("aria-current")) {
      if (current) anchor.setAttribute("aria-current", "location");
      else anchor.removeAttribute("aria-current");
    }
  });
}
let fogTime = 0;
let slowFrames = 0;
let lightEffects = false;
let lastState = NaN;
let lastCalm;
// Panels and their fields travel in the same coordinate system. Paint the
// paper under the artwork so the path can run across both light and dark.
function drawStrip(position, opacity = 1) {
  const still = calm.matches;
  if (position !== lastState || still !== lastCalm) {
    lastState = position;
    lastCalm = still;
    stages.forEach(({ panel, letters }, index) => {
      const { left, visible, drift } = FLIGHT.panel(index, position, still);
      panel.inert = !visible;
      panel.style.visibility = visible ? "visible" : "hidden";
      // Keep neighbours positioned even just offscreen for the route curve.
      if (Math.abs(index - position) > 2 && !still) return;
      panel.style.transform = "translate3d(" + left * W + "px,0,0)";
      if (!visible) return;
      panel.style.setProperty("--drift", drift);
      if (letters) {
        // The aperture is reversible and tracks the same position as the type.
        panel.style.setProperty(
          "--shutter",
          still ? 0 : FLIGHT.ramp(Math.abs(index - position), 0.08, 0.86),
        );
        letters.forEach((glyph, i) => {
          const phase = i / Math.max(1, letters.length - 1);
          const lift = Math.sin(phase * Math.PI * 2 + drift * 2.4) * drift ** 3;
          glyph.style.transform = "translateY(" + lift * 0.32 + "em)";
        });
      }
    });
  }
  // The reader wipes in over the strip. Keep the exposed paper opaque.
  if (detailMix === 1 || opacity === 0) return;
  g.save();
  g.globalAlpha = opacity;
  g.fillStyle = paperColor;
  stages.forEach(({ paper }, index) => {
    if (!paper) return;
    const pose = FLIGHT.panel(index, position, still);
    if (!pose.visible) return;
    const scale = c.width / W;
    const edge = Math.round(pose.left * c.width) / scale;
    g.fillRect(edge, 0, W, H);
  });
  g.restore();
}
// Keep motion responsive on slower devices. Disable costly compositing first.
function updateAtmosphere(dt, speed) {
  if (!lightEffects && !document.hidden && dt < 120) {
    slowFrames = Math.max(0, slowFrames + (dt > (W < 700 ? 34 : 21) ? 1 : -1));
    if (slowFrames > 14) {
      lightEffects = true;
      document.body.classList.add("light-effects");
      lastState = NaN;
    }
  }
  if (!calm.matches) fogTime += (Math.min(dt, 50) * (1 + speed * 8)) / 1000;
  fog.style.transform = `translate3d(${Math.sin(fogTime * 0.09) * 6}%,${Math.cos(fogTime * 0.06) * 5}%,0)`;
}
function element(tag, text, parent) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
function loadProject(project, stage) {
  projectDialog.classList.toggle("paper", stage.paper);
  activeProject = project;
  prepareInspector(project);
  lastChapter = -1;
  projectDialog.setAttribute("aria-label", project.name);
  const content = $("#project-content");
  content.replaceChildren();
  $("#reader-name").textContent = project.name;
  const walk = element("div", "", content);
  walk.id = "walkthrough";
  const plate = element("div", "", walk);
  plate.className = "display-plate";
  plate.setAttribute("aria-hidden", "true");
  const notes = element("div", "", walk);
  notes.id = "component-notes";
  readerSteps = componentData().map((item, i) => {
    const number = String(i + 1).padStart(2, "0");
    const section = element("section", "", notes);
    section.dataset.component = item.id;
    const image = element("img", "", plate);
    image.src = componentImage(item.id);
    image.alt = "";
    image.className = "part-art";
    const mobile = element("div", "", section);
    mobile.className = "mobile-plate";
    mobile.append(image.cloneNode());
    element(
      "p",
      "Component " +
        number +
        "  /  " +
        String(componentData().length).padStart(2, "0"),
      section,
    ).className = "chapter-label";
    const heading = element("h2", item.name, section);
    heading.id = "part-" + item.id;
    section.setAttribute("aria-labelledby", heading.id);
    element("p", item.what, section).className = "definition";
    for (const [label, field] of [
      ["How it works", "how"],
      ["Why it matters", "why"],
    ]) {
      element("h3", label, section);
      element("p", item[field], section);
    }
    element("p", item.scope, section).className = "part-scope";
    return { section, image, mobile, id: item.id, number, caption: item.name };
  });
  const overview = element("article", "", notes);
  overview.id = "summary";
  overview.tabIndex = -1;
  // The project illustration is the final stop on the same stage.
  const mobile = element("div", "", overview);
  mobile.className = "mobile-plate";
  const thumbnail = stage.card.querySelector(".window-art").cloneNode();
  thumbnail.className = "part-art";
  mobile.append(thumbnail);
  const artwork = thumbnail.cloneNode();
  plate.append(artwork);
  const summary = element("div", "", overview);
  overview.setAttribute("aria-label", project.name);
  overview.setAttribute("aria-description", artwork.alt);
  const { caseStudy } = project;
  $("#skip").textContent = caseStudy ? "Case study ↘" : "Summary ↘";
  element(
    "p",
    project.name + (caseStudy ? " / CASE STUDY" : " / SUMMARY"),
    summary,
  ).className = "chapter-label";
  element("h2", project.name, summary);
  element("p", project.overview, summary);
  if (caseStudy) element("h3", "The problem", summary);
  element("p", project.context, summary);
  if (caseStudy) {
    element("h3", "What we built", summary);
    element("p", caseStudy.solution, summary);
  }
  element("h3", caseStudy ? "My contribution" : "My part", summary);
  element("p", project.role, summary);
  const list = document.createElement("ul");
  project.contributions.forEach((text) => element("li", text, list));
  summary.append(list);
  if (caseStudy) {
    element("h3", "What the prototype demonstrates", summary);
    element("p", caseStudy.outcome, summary);
    element("h3", "Current limits", summary);
    element("p", caseStudy.limitations, summary);
  }
  const technical = document.createElement("details");
  element("summary", "Technical details and tools", technical);
  if (caseStudy) {
    const decisions = element("ul", "", technical);
    caseStudy.decisions.forEach((text) => element("li", text, decisions));
  }
  const technologies = element("dl", "", technical);
  element("dt", "My role", technologies);
  element("dd", project.technicalRole, technologies);
  project.technologies.forEach(([label, text]) => {
    element("dt", label, technologies);
    element("dd", text, technologies);
  });
  element(
    "p",
    "The animated diagram is a simplified illustration of this project.",
    summary,
  ).className = "diagram-note";
  const story = element("details", "", summary);
  element(
    "summary",
    caseStudy
      ? "From earthquake alert to rescue task"
      : "Read the project walkthrough",
    story,
  );
  for (const chapter of project.chapters) {
    element("h3", chapter.title, story);
    element("p", chapter.text, story);
    element(
      "p",
      chapter.path.map((index) => project.nodes[index]).join(" → "),
      story,
    ).className = "flow";
  }
  summary.append(technical);
  readerSteps.push({
    section: overview,
    image: artwork,
    id: project.slug,
    mobile,
    number: "↗",
    caption: project.name,
  });
  renderParts = FLIGHT.createHandoff(
    plate,
    readerSteps,
    project.slug,
    signalMap.atlas,
  );
  chapterPicker.build(project, componentData(), artwork.src);
  sizes.observe(walk);
  sizes.observe($("#bar"));
}
let renderParts,
  previousDepth = 0,
  readerSteps = [],
  stops = [];
const sizes = new ResizeObserver(measureSteps);
function measureSteps() {
  if (!inside.clientHeight) return;
  // The browser may have already clamped scrollTop after a rotation.
  const oldStops = stops;
  const top = inside.getBoundingClientRect().top + $("#bar").offsetHeight;
  stops = readerSteps.map(({ section }) =>
    Math.round(section.getBoundingClientRect().top - top + inside.scrollTop),
  );
  JOURNEY.setReaderStops(stops.slice(0, -1));
  if (oldStops.length && oldStops.some((value, i) => value !== stops[i])) {
    const depth =
      Math.abs(previousDepth - Math.round(previousDepth)) < 0.08
        ? Math.round(previousDepth)
        : previousDepth;
    const step = Math.floor(depth);
    if (step + 1 < stops.length) {
      JOURNEY.scrollReader(
        stops[step] + (stops[step + 1] - stops[step]) * (depth - step),
        { immediate: true, force: true },
      );
    } else {
      JOURNEY.scrollReader(Math.max(inside.scrollTop, stops[step]), {
        immediate: true,
        force: true,
      });
    }
  }
}
function readerPosition(scroll) {
  const next = stops.findIndex((top) => top > scroll);
  if (next === -1) return stops.length - 1;
  if (next === 0) return 0;
  const start = stops[next - 1];
  return next - 1 + (scroll - start) / Math.max(1, stops[next] - start);
}
function updateReader(depth, transfer) {
  previousDepth = depth;
  const from = transfer?.from ?? Math.floor(depth);
  const to = transfer?.to ?? Math.min(from + 1, readerSteps.length - 1);
  const t = transfer?.progress ?? depth - from;
  const step = t < 0.5 ? from : to;
  if (step !== lastChapter) {
    lastChapter = step;
    chapterPicker.current(step);
    $("#previous").disabled = step === 0;
    $("#next").disabled = step === stops.length - 1;
    $("#skip").disabled = step === stops.length - 1;
    $("#next").ariaLabel =
      step === stops.length - 2
        ? activeProject.caseStudy
          ? "Go to case study"
          : "Go to summary"
        : "Next component";
  }
  const shift = calm.matches
    ? 0
    : FLIGHT.ramp(t, 0.33, 0.67) - (t >= 0.5 ? 1 : 0);
  $("#chapter-nav").style.setProperty("--turn", shift);
  if (transfer?.overlay) {
    transfer.overlay.render(0, 1, t, false, lightEffects);
    renderParts(step, step, 0, true, lightEffects);
  } else renderParts(from, to, t, calm.matches, lightEffects);
  return calm.matches ? 0 : FLIGHT.componentPose(t).power;
}
// Long links and the return share a clock, focus handling and one guide.
// Move the real scrollbar only once, after the destination is already visible.
const strip = $("main");
const skipReturn = $("#skip-return");
const memories = [...strip.querySelectorAll(".window-art")].reverse();
let flight = null;

JOURNEY.setShortcutHandler((anchor, target) => {
  if (flight || !guide.position) return false;
  const index = stages.findIndex(
    (stage) => stage.panel.parentElement === target,
  );
  if (index < 0) return false;
  const stage = stages[index];
  const origin = index === 0 && Math.round(state) === stages.length - 1;
  const rect = anchor.getBoundingClientRect();
  const branch = anchor.closest("#signal-map");
  const aim = { x: W * (index > state ? 0.69 : 0.31), y: H * 0.37 };
  if (branch) {
    aim.x = rect.left + 14;
    aim.y = rect.top + rect.height / 2;
  } else if (picker.contains(anchor)) {
    aim.x = rect.left + rect.width / 2;
    aim.y = rect.top - Math.min(70, H * 0.1);
  }
  flight = {
    start: performance.now(),
    from: guide.position,
    scene: state,
    index,
    origin,
    target,
    kind: stage.button?.dataset.project || target.id,
    paper: stage.paper,
    art: target.querySelector(".window-art,.about-portrait img"),
    aim: { ...aim, size: 0.56 },
    duration: origin ? 3100 : branch ? 1780 : 1490,
  };
  JOURNEY.pausePage();
  document.documentElement.classList.add("returning");
  SECTION_NAVIGATION.hide();
  picker.hidden = true;
  strip.inert = true;
  skipReturn.hidden = false;
  skipReturn.focus({ preventScroll: true });
  return true;
});

function endFlight(arrived = true) {
  if (!flight) return;
  const { index, target } = flight;
  flight = null;
  guide.clearTrail();
  document.documentElement.classList.remove("returning");
  strip.style.removeProperty("opacity");
  for (const scene of [mainPanels[0], mainPanels.at(-1)]) {
    scene.style.removeProperty("scale");
    scene.style.removeProperty("transform-origin");
  }
  strip.inert = false;
  skipReturn.hidden = true;
  JOURNEY.resumePage(arrived ? target : null);
  if (arrived) {
    state = index;
    drawStrip(index);
    const heading = target.querySelector("h1,h2");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    if (!calm.matches && index === 0) signalMap.sendPulse();
  }
}
skipReturn.onclick = () => endFlight();
// A fresh gesture always hands navigation back to the visitor.
for (const type of ["wheel", "touchstart"]) {
  addEventListener(
    type,
    (event) => {
      if (flight && !skipReturn.contains(event.target)) endFlight();
    },
    { capture: true, passive: true },
  );
}
addEventListener("popstate", () => endFlight(false));
calm.addEventListener("change", () => endFlight());
addEventListener(
  "keydown",
  (event) => {
    if (
      !flight ||
      ![
        "Escape",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "Home",
        "End",
        "PageUp",
        "PageDown",
      ].includes(event.key)
    )
      return;
    event.preventDefault();
    endFlight();
  },
  true,
);

function drawShortcut(now, dt, t) {
  const { index, scene, from, aim, paper } = flight;
  const arriving = t >= 0.38;
  const frame = arriving ? index : scene;
  if (frame < 1) signalMap.draw(time, dt, false, lightEffects, true);
  else signalMap.park();
  g.clearRect(0, 0, W, H);
  FLIGHT.drawSpace(g, stars, W, H, time, frame, 0, 0, false);
  const samePaper =
    paper && stages[Math.floor(scene)].paper && stages[Math.ceil(scene)].paper;
  const visibility = FLIGHT.jumpVisibility(t);
  strip.style.opacity = visibility;
  drawStrip(frame, samePaper ? 1 : arriving ? 0 : visibility);
  if (arriving && paper && !samePaper)
    FLIGHT.drawPaper(g, flight.kind, paperColor, t, W, H);
  const dock = guide.atPage(frame, false, g, visibility);
  const pose = FLIGHT.jumpPose(t, from, aim, dock, W, H);
  FLIGHT.drawJump(
    g,
    pose,
    flight,
    t,
    W,
    H,
    signalMap.atlas,
    lightEffects || W < 700,
  );
  guide.travel(
    now,
    pose.pilot,
    t < 0.27 ? aim : t < 0.55 ? pose.hub : dock,
    t < 0.32,
  );
}

function drawFlight(now, dt) {
  const t = clamp((now - flight.start) / flight.duration);
  if (t === 1) {
    endFlight();
    return;
  }
  if (!flight.origin) return drawShortcut(now, dt, t);
  const arriving = t >= 0.5;
  const scene = arriving ? 0 : flight.scene;
  const target = signalMap.origin;
  const pose = FLIGHT.returnPose(t, flight.from, target, W, H);
  const panel = arriving ? mainPanels[0] : mainPanels.at(-1);
  const anchor = arriving ? target : flight.from;
  strip.style.opacity = pose.spread;
  panel.style.transformOrigin = anchor.x + "px " + anchor.y + "px";
  panel.style.scale = 1 - (arriving ? 0.14 : 0.38) * (1 - pose.spread);
  g.clearRect(0, 0, W, H);
  if (pose.spread > 0) {
    drawStrip(scene, pose.spread);
    if (arriving) signalMap.draw(time, dt, false, lightEffects, true);
    FLIGHT.drawSpace(g, stars, W, H, time, scene, 0, 0, false);
    guide.atPage(scene, false, g, pose.spread);
  }
  FLIGHT.drawReturn(g, pose, stars, memories, W, H, lightEffects || W < 700);
  guide.travel(now, pose.point);
}

const mobileScreen = matchMedia("(max-width: 980px) and (pointer: coarse)");
let lastPaint = -Infinity;
function draw(now) {
  const frameTime = last ? now - last : 0;
  const dt = Math.min(frameTime, 50);
  last = now;
  if (!calm.matches && !INSPECTOR.dragging) time += dt / 1000;
  if (flight) {
    drawFlight(now, dt);
    if (flight) {
      requestAnimationFrame(draw);
      return;
    }
  }
  const journey = globalThis.JOURNEY.tick(now);
  const response = calm.matches ? 1 : 1 - Math.exp(-dt / 110);
  detailMix += (detailTarget - detailMix) * response;
  if (detailTarget === 0 && detailMix < 0.003 && !projectDialog.hidden)
    finishClose();
  if (Math.abs(detailTarget - detailMix) < 0.001) detailMix = detailTarget;
  document.documentElement.style.setProperty("--detail-mix", String(detailMix));
  projectDialog.classList.toggle("revealed", detailMix === 1);
  if (detailTarget === 0 && detailMix < 0.01)
    state = globalThis.FLIGHT.position(
      journey.page,
      $("#home").offsetHeight,
      stages.length,
    );
  globalThis.SECTION_NAVIGATION.update(
    state,
    journey.moving,
    !projectDialog.hidden || detailTarget === 1,
  );
  updatePicker(detailTarget === 1 || !projectDialog.hidden);
  // Keep input and the scroll camera at full speed. Cap only ambient
  // painting on touch screens, including an idle WebGL scene.
  const open = !projectDialog.hidden;
  const idle =
    !journey.moving &&
    !journey.speed &&
    !readerTransfer &&
    detailMix === detailTarget &&
    !INSPECTOR.dragging &&
    !signalMap.dragging &&
    !strip.classList.contains("panning");
  if (
    mobileScreen.matches &&
    idle &&
    state === lastState &&
    calm.matches === lastCalm &&
    now - lastPaint < 32
  ) {
    requestAnimationFrame(draw);
    return;
  }
  const paintDt =
    mobileScreen.matches && Number.isFinite(lastPaint)
      ? Math.min(50, now - lastPaint)
      : dt;
  lastPaint = now;
  if (INSPECTOR.active) {
    renderInspector(time);
    if (INSPECTOR.active && INSPECTOR.mode !== "watch")
      guide.inspect(now, INSPECTOR, calm.matches);
    requestAnimationFrame(draw);
    return;
  }
  if (!open || detailMix < 1) {
    updateAtmosphere(frameTime, journey.speed);
    if (state < 1)
      signalMap.draw(time, paintDt, calm.matches, lightEffects, state > 0.015);
    else signalMap.park();
    g.clearRect(0, 0, W, H);
  }
  const transfer = open ? advanceTransfer(now) : null;
  const depth = open ? readerPosition(inside.scrollTop) : 0;
  const guideDepth = transfer
    ? transfer.from +
      (transfer.to - transfer.from) * FLIGHT.ramp(transfer.progress, 0, 1)
    : depth;
  if (!open || detailMix < 1)
    globalThis.FLIGHT.drawSpace(
      g,
      stars,
      W,
      H,
      time,
      state,
      journey.speed,
      transfer ? guideDepth : open ? readerPosition(journey.cameraReader) : 0,
      calm.matches,
    );
  const handoff = open ? updateReader(depth, transfer) : 0;
  drawStrip(state);
  guide.draw(
    now,
    state,
    g,
    open
      ? { handoff, depth: guideDepth, count: stops.length, mix: detailMix }
      : null,
    calm.matches,
    state < 0.02 ? signalMap.gaze : null,
  );
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
function finishClose() {
  if (INSPECTOR.active) MODEL_VIEWER.closeInspector();
  projectDialog.hidden = true;
  globalThis.JOURNEY.closeProject();
  $("main").inert = $("nav").inert = false;
  document.documentElement.style.overflow = "";
  detailMix = 0;
  returnButton?.focus({ preventScroll: true });
}
function show(on, project = activeProject, opener = returnButton) {
  finishTransfer();
  if (on) {
    globalThis.SECTION_NAVIGATION.hide();
    returnButton = opener;
    sizes.disconnect();
    stops = [];
    previousDepth = 0;
    loadProject(
      project,
      stages.find((stage) => stage.button?.dataset.project === project.slug),
    );

    detailTarget = 1;
    projectDialog.hidden = false;
    globalThis.JOURNEY.openProject();
    measureSteps();
    updateReader(0);
    $("main").inert = $("nav").inert = true;
    document.documentElement.style.overflow = "hidden";
    $("#back").focus({ preventScroll: true });
  } else {
    if (INSPECTOR.active) globalThis.storyPlayer.close();
    chapterPicker.close(false);
    globalThis.JOURNEY.suspendReader();
    detailTarget = 0;
    if (calm.matches) finishClose();
  }
}
// Keep the intended stop during a flight so quick taps and reversals work
// even before Lenis has crossed the halfway point.
let landing = null;
function forgetLanding() {
  landing = null;
}
for (const type of [
  "wheel",
  "pointerdown",
  "touchstart",
  "popstate",
  "resize",
  "click",
])
  addEventListener(type, forgetLanding, { capture: true, passive: true });
const arrows = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
addEventListener("keydown", (event) => {
  const direction = Object.hasOwn(arrows, event.key) && arrows[event.key];
  if (!direction) {
    if (
      ["Escape", "Tab", "Home", "End", "PageDown", "PageUp", " "].includes(
        event.key,
      )
    )
      forgetLanding();
    return;
  }
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    INSPECTOR.active ||
    event.target.isContentEditable ||
    event.target.closest?.("dialog,select,input,textarea,[role=slider]")
  )
    return;
  event.preventDefault();
  if (event.repeat) return;
  const reading = !projectDialog.hidden;
  if (reading && !detailTarget) return;
  const current = reading ? inside.scrollTop : state * $("#home").offsetHeight;
  const points = reading
    ? stops
    : stages.map(({ panel }) => panel.parentElement.offsetTop);
  const lastIndex = points.length - 1;
  // A long summary can occupy several screens, especially on phones.
  if (
    reading &&
    event.key !== "ArrowLeft" &&
    event.key !== "ArrowRight" &&
    (current > points[lastIndex] + 2 ||
      (current >= points[lastIndex] - 2 && direction > 0))
  ) {
    forgetLanding();
    JOURNEY.scrollReader(
      Math.max(
        points[lastIndex],
        current + direction * inside.clientHeight * 0.78,
      ),
      { duration: 0.55, immediate: calm.matches },
    );
    return;
  }
  const nearest = points.reduce(
    (best, top, i) =>
      Math.abs(top - current) < Math.abs(points[best] - current) ? i : best,
    0,
  );
  const between =
    !reading &&
    current < points[lastIndex] &&
    Math.abs(points[nearest] - current) > $("#home").offsetHeight * 0.09;
  const base = between
    ? points.findIndex((top) => top > current) - (direction > 0 ? 1 : 0)
    : nearest;
  const from = landing?.reading === reading ? landing.index : base;
  const index = clamp(from + direction, 0, lastIndex);
  if (index === from && landing) return;
  const target = { reading, index };
  landing = target;
  const move = reading ? JOURNEY.scrollReader : JOURNEY.scrollPage;
  move(points[index], {
    duration: reading
      ? 0.78
      : 1.1 + 0.44 * Math.max(0, Math.abs(index - state) - 1),
    easing: (t) => 0.5 - 0.5 * Math.cos(Math.PI * t),
    immediate: calm.matches,
    onComplete: () =>
      requestAnimationFrame(() => {
        if (landing !== target) return;
        forgetLanding();
        const heading = reading
          ? readerSteps[index].section
          : stages[index].panel.querySelector("h1,h2");
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }),
  });
});

// A selection several chapters away gets one handoff. Switch the native
// scroll position while the notes are hidden, leaving the plate in place.
let readerTransfer = null;
function focusChapter(index) {
  if (!detailTarget || INSPECTOR.active) return;
  const target = readerSteps[index].section;
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
}
function finishTransfer(focus = false) {
  if (!readerTransfer) return;
  const { to, switched, overlay } = readerTransfer;
  readerTransfer = null;
  if (!switched)
    JOURNEY.scrollReader(stops[to], { immediate: true, force: true });
  JOURNEY.resumeReader();
  overlay?.plate.remove();
  inside.classList.remove("transferring", "floating-transfer");
  inside.style.removeProperty("--notes-alpha");
  inside.style.removeProperty("--plate-shift");
  updateReader(to);
  if (focus) focusChapter(to);
}
function advanceTransfer(now) {
  if (!readerTransfer) return null;
  const move = readerTransfer;
  const t = clamp((now - move.start) / 1120);
  move.progress = t;
  if (t >= 1) {
    finishTransfer(true);
    return null;
  }
  // Clear the copy before the stage crosses its gutter. The two clocks
  // mirror one another so the caption never sweeps over the next paragraph.
  const edge = Math.min(t, 1 - t);
  const alpha = 1 - FLIGHT.ramp(edge, 0.04, 0.27);
  inside.style.setProperty("--plate-shift", FLIGHT.ramp(edge, 0.21, 0.49));
  inside.style.setProperty("--notes-alpha", alpha);
  if (t >= 0.5 && !move.switched) {
    JOURNEY.scrollReader(stops[move.to], { immediate: true, force: true });
    move.switched = true;
  }
  return move;
}
// Release the reader before the next gesture, even if a shortcut is in flight.
for (const event of ["wheel", "pointerdown", "touchstart", "keydown", "resize"])
  addEventListener(event, () => finishTransfer(), {
    capture: true,
    passive: true,
  });
calm.addEventListener("change", () => finishTransfer());
function goToChapter(index, restoring = false) {
  if (index < 0 || index >= stops.length) return;
  finishTransfer();
  // A deliberate jump to the case study or summary is a page visit.
  // Ordinary scrolling and replaying browser history must not add entries.
  if (!restoring && index === stops.length - 1 && index !== lastChapter) {
    const reader = { ...history.state, view: "reader", summary: false };
    history.replaceState({ ...reader, chapter: lastChapter }, "");
    history.pushState({ ...reader, summary: true, chapter: index }, "");
  }
  if (!calm.matches && Math.abs(index - lastChapter) > 1) {
    JOURNEY.suspendReader();
    const overlay = FLIGHT.floatingHandoff(
      inside,
      readerSteps[lastChapter],
      readerSteps[index],
      activeProject.slug,
      signalMap.atlas,
    );
    inside.classList.toggle("floating-transfer", !!overlay);
    readerTransfer = {
      from: lastChapter,
      to: index,
      start: performance.now(),
      switched: false,
      overlay,
    };
    inside.classList.add("transferring");
    return;
  }
  JOURNEY.scrollReader(stops[index], {
    immediate: calm.matches,
    onComplete: () => focusChapter(index),
  });
}
// Preview a destination independently of the reader's scroll position.
const chapterPicker = (() => {
  const trigger = $("#chapter-nav");
  const panel = $("#chapter-panel");
  const list = $("#chapter-list");
  const preview = $("#chapter-preview");
  const content = $("#project-content");
  const number = (i) => String(i + 1).padStart(2, "0");
  let cursor = -1;

  function build(project, components, artwork) {
    list.replaceChildren();
    preview.replaceChildren();
    cursor = -1;
    const entries = components.map((part, i) => ({
      name: part.name,
      src: readerSteps[i].image.src,
      description: part.what,
    }));
    entries.push({
      name: project.slug === "geodispatch" ? "Case study" : "Project summary",
      src: artwork,
      description: project.overview,
    });
    entries.forEach(({ name, src, description }, i) => {
      const summary = i === components.length;
      const row = element("div", "", list);
      row.id = "chapter-choice-" + i;
      row.setAttribute("role", "option");
      row.setAttribute("aria-label", name);
      row.setAttribute("aria-description", description);
      row.style.setProperty("--order", i);
      element("span", summary ? "↗" : number(i), row).className =
        "choice-number";
      const thumbnail = element("img", "", row);
      thumbnail.src = src;
      thumbnail.alt = "";
      thumbnail.draggable = false;
      element("span", name, row).className = "choice-label";
      const figure = element("figure", "", preview);
      const plate = element("div", "", figure);
      plate.append(thumbnail.cloneNode());
      element("figcaption", description, figure);
      row.addEventListener("pointermove", (e) => {
        if (e.pointerType === "mouse" && !panel.inert) point(i);
      });
      row.addEventListener("click", () => choose(i));
    });
  }

  function current(i) {
    const count = list.children.length - 1; // Last option is the summary.
    const summary = i === count;
    const name = list.children[i].getAttribute("aria-label");
    $("#step-title").textContent = summary
      ? ""
      : number(i) + " / " + String(count).padStart(2, "0");
    $("#step-name").textContent = name;
    trigger.title = "Choose a component";
    for (const row of list.children)
      row.setAttribute("aria-selected", String(row === list.children[i]));
  }

  function point(i, reveal = false) {
    const row = list.children[i];
    if (cursor !== i) {
      cursor = i;
      list.setAttribute("aria-activedescendant", row.id);
      for (let j = 0; j < list.children.length; j++) {
        list.children[j].classList.toggle("pointed", j === i);
        preview.children[j].style.setProperty("--offset", Math.sign(j - i));
      }
    }
    if (reveal) {
      if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
      else if (
        row.offsetTop + row.offsetHeight >
        list.scrollTop + list.clientHeight
      )
        list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
    }
  }

  function open() {
    JOURNEY.suspendReader();
    content.inert = true;
    inside.classList.add("choosing");
    panel.inert = false;
    trigger.setAttribute("aria-expanded", "true");
    point(lastChapter, true);
    list.focus({ preventScroll: true });
  }
  function close(restore = true) {
    if (panel.inert) return;
    trigger.setAttribute("aria-expanded", "false");
    if (restore) trigger.focus({ preventScroll: true });
    panel.inert = true;
    content.inert = false;
    inside.classList.remove("choosing");
    JOURNEY.resumeReader();
  }
  function choose(i) {
    close();
    goToChapter(i);
  }
  trigger.onclick = () => (panel.inert ? open() : close());
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (
        !panel.inert &&
        !$("#back").contains(e.target) &&
        !trigger.contains(e.target) &&
        !panel.contains(e.target)
      )
        close();
    },
    true,
  );
  // A click on the preview must not move focus back to the reader.
  panel.addEventListener("mousedown", (e) => e.preventDefault());
  document.addEventListener("keydown", (e) => {
    if (panel.inert || e.metaKey || e.ctrlKey || e.altKey) return;
    const last = list.children.length - 1;
    switch (e.key) {
      case "Tab": {
        close(false);
        const buttons = [
          ...projectDialog.querySelectorAll("#back, #bar button:enabled"),
        ];
        const next = buttons.indexOf(trigger) + (e.shiftKey ? -1 : 1);
        buttons[next].focus({ preventScroll: true });
        break;
      }
      case "Enter":
      case " ":
        choose(cursor);
        break;
      case "Home":
        point(0, true);
        break;
      case "End":
        point(last, true);
        break;
      case "ArrowDown":
      case "ArrowRight":
        point(Math.min(cursor + 1, last), true);
        break;
      case "ArrowUp":
      case "ArrowLeft":
        point(Math.max(cursor - 1, 0), true);
        break;
      default: {
        if (e.key.length !== 1 || e.isComposing) return;
        // Preserve quick lookup by initial, cycling through repeated initials.
        for (let n = 1; n <= list.children.length; n++) {
          const i = (cursor + n) % list.children.length;
          const name = list.children[i].getAttribute("aria-label");
          if (name.toLowerCase().startsWith(e.key.toLowerCase())) {
            point(i, true);
            break;
          }
        }
      }
    }
    e.preventDefault();
    e.stopPropagation();
  });
  return { build, current, close };
})();

$("#previous").onclick = () => goToChapter(lastChapter - 1);
$("#next").onclick = () => goToChapter(lastChapter + 1);
// Keep the reader mounted so browser Back and the on-screen control agree.
$("#inspect-open").onclick = () => {
  history.pushState(
    { ...history.state, view: "explore", fromReader: true },
    "",
  );
  MODEL_VIEWER.openInspector();
};
function switchViewer(view) {
  if (MODEL_VIEWER.leaving || view === INSPECTOR.mode) return;
  if (view === "watch" && history.state?.fromStory) {
    history.back();
    return;
  }
  const next = { ...history.state, view };
  if (view === "explore") history.pushState({ ...next, fromStory: true }, "");
  else history.replaceState(next, "");
  MODEL_VIEWER.mode(view, true);
}
for (const button of document.querySelectorAll("#inspector button[data-mode]"))
  button.onclick = () => switchViewer(button.dataset.mode);
$("#film-explore").onclick = () => switchViewer("explore");
// Keep the gallery card beneath its reader, including after a shared link reloads.
function openRoute(stage, view, opener = stage.button, play = false) {
  const project = PROJECTS.find(
    (item) => item.slug === stage.button.dataset.project,
  );
  // A shared URL can open before the first frame has positioned the strip.
  state = stages.indexOf(stage);
  JOURNEY.resumePage(stage.panel.parentElement);
  show(true, project, opener);
  const chapter = history.state?.chapter;
  if (Number.isInteger(chapter) && stops[chapter] !== undefined) {
    JOURNEY.scrollReader(stops[chapter], { immediate: true });
    updateReader(chapter);
  }
  if (view === "watch" || view === "explore") {
    if (history.state?.fromStory) MODEL_VIEWER.openInspector("watch");
    MODEL_VIEWER.openInspector(view, play);
  }
}

function visitProject(button, view) {
  const stage = stages.find(({ card }) => card?.contains(button));
  const slug = stage.button.dataset.project;
  history.replaceState(null, "", "#" + stage.panel.parentElement.id);
  history.pushState({ portfolioReader: true, view }, "", "#projects/" + slug);
  openRoute(stage, view, button, true);
}

document.querySelectorAll("[data-project]").forEach((button) => {
  button.onclick = () => visitProject(button, "reader");
});
document.querySelectorAll(".watch-model").forEach((button) => {
  button.onclick = () => visitProject(button, "watch");
});
function restoreRoute() {
  const stage = stages.find(
    ({ button }) =>
      button && location.hash === "#projects/" + button.dataset.project,
  );
  if (stage) {
    const view = history.state?.view;
    if (detailTarget && activeProject.slug === stage.button.dataset.project) {
      if (view === "watch" && INSPECTOR.mode === "explore" && INSPECTOR.active)
        MODEL_VIEWER.fold(true);
      else if (view === "explore" || view === "watch")
        MODEL_VIEWER.openInspector(view);
      else if (INSPECTOR.active) MODEL_VIEWER.fold();
      else if (Number.isInteger(history.state?.chapter)) {
        chapterPicker.close(false);
        goToChapter(history.state.chapter, true);
      }
      return;
    }
    if (!projectDialog.hidden) {
      finishTransfer();
      chapterPicker.close(false);
      finishClose();
    }
    openRoute(
      stage,
      view,
      !history.state?.fromReader &&
        (view === "watch" || history.state?.fromStory)
        ? stage.card.querySelector(".watch-model")
        : stage.button,
    );
  } else if (detailTarget) {
    show(false);
  }
}
addEventListener("popstate", restoreRoute);
restoreRoute();

function leaveProject() {
  if (history.state?.portfolioReader) history.back();
  else {
    const card = returnButton.closest("section");
    history.replaceState(null, "", "#" + card.id);
    show(false);
  }
}
// The same control stays in reach until the main navigation returns.
function stepBack(escape = false) {
  if (!detailTarget || MODEL_VIEWER.leaving) return;
  if (!$("#chapter-panel").inert) chapterPicker.close();
  else if (escape && INSPECTOR.active && INSPECTOR.selected)
    MODEL_VIEWER.closeComponent();
  else if (
    INSPECTOR.active &&
    (history.state?.fromReader || history.state?.fromStory)
  )
    history.back();
  else if (history.state?.summary) history.back();
  else if (!INSPECTOR.active && lastChapter === stops.length - 1)
    goToChapter(lastChapter - 1);
  else leaveProject();
}
$("#back").onclick = () => {
  stepBack();
  if (detailTarget) $("#back").focus({ preventScroll: true });
};
$("#skip").onclick = () => goToChapter(stops.length - 1);
addEventListener("keydown", (event) => {
  if (projectDialog.hidden) return;
  if (event.key === "Escape") {
    event.preventDefault();
    if (!event.repeat) stepBack(true);
    return;
  }
  if (event.key === "Tab") {
    if (INSPECTOR.active) {
      trapInspectorFocus(event);
      return;
    }
    if (readerSteps.some(({ section }) => section === document.activeElement)) {
      event.preventDefault();
      (event.shiftKey ? $("#back") : $("#inspect-open")).focus({
        preventScroll: true,
      });
      return;
    }
    const controls = [
        ...projectDialog.querySelectorAll(
          "#back, #bar button:enabled, #summary summary, #summary a",
        ),
      ].filter(
        (node) =>
          (!node.closest("#summary") || lastChapter === stops.length - 1) &&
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
