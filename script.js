const PROJECTS = globalThis.PORTFOLIO_PROJECTS;
const $ = (s) => document.querySelector(s),
  c = $("#c"),
  inside = $("#inside");
const g = c.getContext("2d");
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
  g.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener("resize", size);
size();
const clamp = (t, min = 0, max = 1) => Math.max(min, Math.min(max, t)),
  ease = (t) => t * t * (3 - 2 * t);
let activeProject = PROJECTS[0],
  returnButton = null;
let detailMix = 0,
  detailTarget = 0,
  lastChapter = -1;
const mainPanels = [...document.querySelectorAll("main > section > .hold")];
const fog = $("#fog");
const stages = mainPanels.map((panel) => {
  panel.classList.add("journey-scene");
  return {
    panel,
    card: panel.querySelector(".project-window"),
    button: panel.querySelector("[data-project]"),
  };
});
const picker = $("#project-picker");
const shortcuts = stages
  .filter((stage) => stage.card)
  .map(({ panel, card }) => {
    const anchor = element("a", card.querySelector("h2").textContent, picker);
    anchor.href = "#" + panel.parentElement.id;
    return anchor;
  });
const signalMap = globalThis.createSignalMap($("#signal-map"), shortcuts);
const guide = globalThis.createGuide(stages, signalMap);
function updatePicker(open) {
  const show = !open && state >= 1.65 && state <= PROJECTS.length + 1.35;
  if (picker.hidden === show) picker.hidden = !show;
  if (!show) return;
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
function updateStages(position) {
  if (lastState === position && lastCalm === calm.matches) return;
  lastState = position;
  lastCalm = calm.matches;
  stages.forEach(({ panel, card, button }, index) => {
    const pose = card
      ? FLIGHT.windowPose(index, position, calm.matches)
      : FLIGHT.station(index, position, calm.matches);
    const alpha = card ? pose.alpha : pose.textAlpha;
    if (alpha < 0.001 && panel.inert && panel.style.visibility === "hidden")
      return;
    const active = alpha > 0.65 && (!card || pose.copy > 0.65);
    panel.inert = !active;
    panel.style.visibility = alpha < 0.001 ? "hidden" : "visible";
    panel.style.opacity = String(alpha);
    if (card) {
      button.disabled = !active;
      card.style.transform = calm.matches
        ? "none"
        : `perspective(1400px) translate3d(${pose.x}vw,${pose.y}vh,0) rotateY(${pose.yaw}deg) rotateX(${pose.pitch}deg) scale(${pose.scale})`;
      card.style.clipPath = FLIGHT.aperture(index, pose.cut, index >= position);
      card.style.setProperty("--halo", pose.copy);
      card.style.setProperty("--copy", pose.copy);
      card.style.setProperty("--magnify", 1 + pose.peel * 0.45);
    } else {
      panel.style.transform = calm.matches
        ? "none"
        : `translate3d(${pose.x * 16}px,${pose.y * 14}px,0)`;
    }
  });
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
  const blur =
    lightEffects || speed < 0.05
      ? "none"
      : `blur(${(speed * 1.2).toFixed(2)}px)`;
  document.body.style.setProperty("--type-focus", blur);
}
function element(tag, text, parent) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
function loadProject(project) {
  activeProject = project;
  prepareInspector(project);
  lastChapter = -1;
  inside.setAttribute("aria-label", project.name);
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
    const mobileArt = image.cloneNode();
    section.append(mobileArt);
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
    return { section, image };
  });
  const summary = document.createElement("div");
  summary.id = "summary";
  summary.tabIndex = -1;
  element("p", project.name + " / SUMMARY", summary).className =
    "chapter-label";
  element("h2", project.name, summary);
  element("p", project.overview, summary);
  element("p", project.context, summary);
  element("h3", "My part", summary);
  element("p", project.role, summary);
  const list = document.createElement("ul");
  project.contributions.forEach((text) => element("li", text, list));
  summary.append(list);
  const technical = document.createElement("details");
  element("summary", "Technical details and tools", technical);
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
  element("summary", "Read the project walkthrough", story);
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
  content.append(summary);
  readerSteps.push({ section: summary });
  chapterPicker.build(project, componentData());
  sizes.observe(walk);
  sizes.observe($("#bar"));
}
let previousDepth = 0,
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
function updateReader(depth) {
  previousDepth = depth;
  const step = Math.round(depth);
  if (step !== lastChapter) {
    lastChapter = step;
    chapterPicker.current(step);
    $("#previous").disabled = step === 0;
    $("#next").disabled = step === stops.length - 1;
    $("#skip").disabled = step === stops.length - 1;
    $("#next").ariaLabel =
      step === stops.length - 2 ? "Go to summary" : "Next component";
  }
  readerSteps.forEach(({ image }, i) => {
    if (!image) return;
    const delta = i - depth;
    const alpha = 1 - ease(clamp((Math.abs(delta) - 0.26) / 0.48));
    if (!alpha && image.style.opacity === "0") return;
    image.style.opacity = String(alpha);
    image.style.transform = calm.matches
      ? "none"
      : `translateY(${delta * 24}%) rotate(${delta * 8}deg) scale(${0.88 + 0.12 * alpha})`;
  });
}
function draw(now) {
  const journey = globalThis.JOURNEY.tick(now);
  const frameTime = last ? now - last : 0;
  const dt = Math.min(frameTime, 50);
  last = now;
  if (!calm.matches && !INSPECTOR.dragging) time += dt / 1000;
  const response = calm.matches ? 1 : 1 - Math.exp(-dt / 110);
  detailMix += (detailTarget - detailMix) * response;
  if (
    detailTarget === 0 &&
    detailMix < 0.003 &&
    inside.style.display === "block"
  )
    finishClose();
  if (Math.abs(detailTarget - detailMix) < 0.001) detailMix = detailTarget;
  document.documentElement.style.setProperty("--detail-mix", String(detailMix));
  if (detailTarget === 0 && detailMix < 0.01)
    state = globalThis.FLIGHT.position(
      journey.page,
      $("#home").offsetHeight,
      stages.length,
    );
  globalThis.SECTION_NAVIGATION.update(
    state,
    journey.moving,
    inside.style.display === "block" || detailTarget === 1 || journey.returning,
  );
  updatePicker(
    detailTarget === 1 || inside.style.display === "block" || journey.returning,
  );
  if (INSPECTOR.active) {
    renderInspector(time);
    guide.inspect(now, INSPECTOR, calm.matches);
    requestAnimationFrame(draw);
    return;
  }
  updateAtmosphere(frameTime, journey.speed);
  if (state < 0.51)
    signalMap.draw(
      time,
      dt,
      calm.matches,
      lightEffects,
      journey.returning || state > 0.015,
    );
  else signalMap.park();
  g.clearRect(0, 0, W, H);
  const open = inside.style.display === "block",
    depth = open ? readerPosition(inside.scrollTop) : 0;
  globalThis.FLIGHT.drawSpace(
    g,
    stars,
    W,
    H,
    time,
    FLIGHT.position(journey.cameraPage, $("#home").offsetHeight, stages.length),
    journey.speed,
    open ? readerPosition(journey.cameraReader) : 0,
    calm.matches,
    journey.cameraPage / $("#home").offsetHeight,
  );
  if (open) updateReader(depth);
  const position = FLIGHT.passagePosition(state, journey.passage);
  updateStages(position);
  guide.draw(
    now,
    position,
    journey.passage,
    open ? { depth, count: stops.length, mix: detailMix } : null,
    calm.matches,
  );
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
function finishClose() {
  if (INSPECTOR.active) MODEL_VIEWER.closeInspector();
  inside.style.display = "none";
  globalThis.JOURNEY.closeProject();
  $("main").inert = $("nav").inert = false;
  document.documentElement.style.overflow = "";
  detailMix = 0;
  returnButton?.focus({ preventScroll: true });
}
function show(on, project = activeProject, opener = returnButton) {
  if (on) {
    globalThis.SECTION_NAVIGATION.hide();
    returnButton = opener;
    sizes.disconnect();
    stops = [];
    previousDepth = 0;
    loadProject(project);

    detailTarget = 1;
    inside.style.display = "block";
    globalThis.JOURNEY.openProject();
    measureSteps();
    updateReader(0);
    $("main").inert = $("nav").inert = true;
    document.documentElement.style.overflow = "hidden";
    $("#back").focus({ preventScroll: true });
  } else {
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
    event.target.closest?.("select,input,textarea,[role=slider]")
  )
    return;
  event.preventDefault();
  if (event.repeat || JOURNEY.status.returning) return;
  const reading = inside.style.display === "block";
  if (reading && !detailTarget) return;
  const current = reading ? inside.scrollTop : scrollY;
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
    Math.abs(points[nearest] - current) > $("#home").offsetHeight * 0.16;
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
    duration: reading ? 0.64 : 0.9,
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

function goToChapter(index) {
  if (index < 0 || index >= stops.length) return;
  JOURNEY.scrollReader(stops[index], {
    onComplete: () => {
      if (inside.style.display === "block" && !INSPECTOR.active) {
        const target = readerSteps[index].section;
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
    },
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

  function build(project, components) {
    list.replaceChildren();
    preview.replaceChildren();
    cursor = -1;
    const entries = components.map((part, i) => ({
      name: part.name,
      src: readerSteps[i].image.src,
      description: part.what,
    }));
    entries.push({
      name: "Project summary",
      src: stages
        .find((stage) => stage.button?.dataset.project === project.slug)
        .card.querySelector(".window-art").src,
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
    const summary = i === list.children.length - 1;
    const name = list.children[i].getAttribute("aria-label");
    $("#step-title").textContent = summary ? name : number(i) + "  /  " + name;
    $("#step-short").textContent = summary
      ? "Summary"
      : i + 1 + " of " + (list.children.length - 1);
    trigger.setAttribute(
      "aria-label",
      "Choose a component. Current selection, " + name,
    );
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
          ...inside.querySelectorAll("#back, #bar button:enabled"),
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
$("#inspect-open").onclick = () =>
  MODEL_VIEWER.openInspector(componentData()[lastChapter]?.id);
document.querySelectorAll("[data-project]").forEach((button) => {
  button.onclick = () =>
    show(
      true,
      PROJECTS.find((project) => project.slug === button.dataset.project),
      button,
    );
});
// The same control stays in reach until the main navigation returns.
function stepBack() {
  if (!detailTarget) return;
  if (!$("#chapter-panel").inert) chapterPicker.close();
  else if (INSPECTOR.active && INSPECTOR.selected)
    MODEL_VIEWER.closeComponent();
  else if (INSPECTOR.active) MODEL_VIEWER.closeInspector();
  else show(false);
}
$("#back").onclick = () => {
  stepBack();
  if (detailTarget) $("#back").focus({ preventScroll: true });
};
$("#skip").onclick = () => goToChapter(stops.length - 1);
addEventListener("keydown", (event) => {
  if (inside.style.display !== "block") return;
  if (event.key === "Escape") {
    event.preventDefault();
    if (!event.repeat) stepBack();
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
        ...inside.querySelectorAll(
          "#back, #bar button:enabled, #summary summary",
        ),
      ].filter(
        (node) =>
          (node.tagName !== "SUMMARY" || lastChapter === stops.length - 1) &&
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
