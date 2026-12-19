// One animation clock drives both scroll containers and the scene renderer.
(() => {
  const inside = document.getElementById("inside");
  const Constructor = globalThis.Lenis;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const create = (options) =>
    Constructor
      ? new Constructor({
          autoRaf: false,
          smoothWheel: true,
          syncTouch: false,
          // Leave OS touch momentum intact. All devices share the same
          // measured displacement, camera response and arrival curve.
          virtualScroll: () => !reduced.matches,
          respectReducedMotion: true,
          ...options,
        })
      : null;
  const page = create({
    lerp: 0.14,
    prevent: (node) => !!node.closest?.("#inside,[data-lenis-prevent]"),
  });
  const passageElement = document.getElementById("origin-passage");
  const main = document.querySelector("main");
  let passage = null;
  const smooth = (value) => {
    const t = Math.max(0, Math.min(1, value));
    return t * t * t * (t * (t * 6 - 15) + 10);
  };
  function coverOrigin(value) {
    passageElement.style.setProperty("--passage-cover", String(value));
    document.documentElement.style.setProperty("--origin-cover", String(value));
  }
  function land() {
    const top = passage.target.offsetTop;
    if (page) page.scrollTo(top, { immediate: true, force: true });
    else window.scrollTo({ top, behavior: "instant" });
    previousPage = scrollY;
    velocity = 0;
    cameraPage = scrollY;
  }
  function finishPassage() {
    if (!passage) return;
    land();
    coverOrigin(0);
    passageElement.hidden = true;
    const heading = passage.target.querySelector("h1, h2");
    passage = null;
    page?.start();
    main.inert = false;
    main.removeAttribute("aria-busy");
    heading.tabIndex = -1;
    requestAnimationFrame(() => {
      if (!passage && !projectOpen) heading.focus({ preventScroll: true });
    });
  }
  function returnToOrigin() {
    travelTo(section);
  }
  function travelTo(target) {
    if (passage || projectOpen) return;
    cancelDrift();
    page?.stop();
    const fromHome = scrollY < section.offsetHeight * 0.15;
    const branch =
      fromHome && !reduced.matches && !!target.querySelector("[data-project]");
    passage = {
      target,
      branch,
      direction: Math.sign(target.offsetTop - scrollY),
      phase: branch ? "connecting" : "departing",
      progress: 0,
      started: performance.now(),
      reduced: reduced.matches,
    };
    main.inert = true;
    main.setAttribute("aria-busy", "true");
    globalThis.SECTION_NAVIGATION.hide();
    passageElement.classList.toggle("is-reduced", passage.reduced);
    coverOrigin(0);
    passageElement.hidden = false;
  }
  function advancePassage(now) {
    if (!passage) return;
    if (reduced.matches && !passage.reduced) {
      finishPassage();
      return;
    }
    const duration = passage.reduced
      ? 100
      : { connecting: 340, departing: 420, covered: 80, arriving: 620 }[
          passage.phase
        ];
    const progress = Math.min(1, (now - passage.started) / duration);
    passage.progress = smooth(progress);
    if (passage.phase === "connecting") {
      if (progress === 1) {
        passage.phase = "departing";
        passage.progress = 0;
        passage.started = now;
      }
    } else if (passage.phase === "departing") {
      coverOrigin(smooth(progress));
      if (progress === 1) {
        // Paint a fully closed frame before moving the document, even after a dropped frame.
        passage.phase = "covered";
        passage.started = now;
      }
    } else if (passage.phase === "covered") {
      if (now - passage.started >= (passage.reduced ? 0 : 80)) {
        land();
        passage.phase = "arriving";
        passage.progress = 0;
        passage.started = now;
      }
    } else {
      coverOrigin(1 - smooth(progress));
      if (progress === 1) finishPassage();
    }
  }
  document.addEventListener("keydown", (event) => {
    if (passage && event.key === "Escape") {
      event.preventDefault();
      finishPassage();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) finishPassage();
  });
  let reader = null;
  let readerStops = [];
  let projectOpen = false;
  let lastTime = 0;
  let previousPage = scrollY;
  let previousReader = 0;
  let velocity = 0;
  let readerVelocity = 0;
  let cameraPage = scrollY;
  let cameraReader = 0;
  let gesture = null;
  let drifting = null;
  let touching = false;
  const section = document.getElementById("home");

  // Arm a single attraction per gesture. Never pull a small first wheel
  // step back to the section it just left.
  function cancelDrift() {
    gesture = null;
    if (drifting) {
      const controller = drifting;
      drifting = null;
      controller.reset();
    }
  }
  function input(event) {
    const prior = gesture;
    cancelDrift();
    const controller = projectOpen ? reader : page;
    if (
      !controller ||
      controller.isStopped ||
      reduced.matches ||
      passage ||
      event.ctrlKey ||
      event.target.closest?.("[data-lenis-prevent]")
    )
      return;
    const now = performance.now();
    const continueWheel =
      event.type === "wheel" && prior && now - prior.time < 180;
    gesture = {
      start: continueWheel ? prior.start : controller.actualScroll,
      time: now,
    };
  }
  const passiveCapture = { passive: true, capture: true };
  addEventListener("wheel", input, passiveCapture);
  addEventListener("pointerdown", cancelDrift, passiveCapture);
  addEventListener("keydown", cancelDrift, true);
  // Keep the same place in the journey when the viewport rotates, including
  // while the project dialog has paused the outer controller.
  let sectionHeight = section.offsetHeight;
  let readerOrigin = 0;
  addEventListener("resize", () => {
    cancelDrift();
    const next = section.offsetHeight;
    if (!next || next === sectionHeight) return;
    const target =
      (projectOpen ? readerOrigin : previousPage / sectionHeight) * next;
    sectionHeight = next;
    page?.resize();
    if (page) page.scrollTo(target, { immediate: true, force: true });
    else window.scrollTo({ top: target, behavior: "instant" });
    cameraPage = previousPage = scrollY;
    velocity = 0;
  });
  addEventListener("popstate", cancelDrift);
  addEventListener(
    "touchstart",
    (event) => {
      touching = true;
      input(event);
    },
    passiveCapture,
  );
  for (const type of ["touchend", "touchcancel"]) {
    addEventListener(
      type,
      (event) => {
        touching = event.touches.length > 0;
        if (gesture) gesture.time = performance.now();
      },
      passiveCapture,
    );
  }
  reduced.addEventListener("change", () => {
    cancelDrift();
    page?.reset();
    reader?.reset();
  });

  function settle(now, position, delta) {
    if (!gesture || touching || now - gesture.time < 155) return;
    const controller = projectOpen ? reader : page;
    if (controller.isStopped || reduced.matches || passage)
      return cancelDrift();
    // Reader articles can grow with font size and phone layout.
    const homeHeight = section.offsetHeight;
    let target = projectOpen
      ? readerStops.reduce(
          (best, top) =>
            Math.abs(position - top) < Math.abs(position - best) ? top : best,
          Infinity,
        )
      : Math.round(position / homeHeight) * homeHeight;
    const spacing = projectOpen
      ? inside.clientHeight - document.getElementById("bar").offsetHeight
      : homeHeight;
    // Let native inertia finish. A slow Lenis tail can join the drift early.
    if (
      Math.abs(delta) > spacing * 0.003 ||
      Math.abs(controller.targetScroll - position) > spacing * 0.018
    )
      return;
    const start = gesture.start;
    // Land on a chapter after a deliberate flick, even if momentum ended
    // halfway through its reveal. Small inputs still allow fine scrubbing.
    const deliberate =
      !projectOpen && Math.abs(position - target) >= spacing * 0.16;
    if (deliberate) {
      // Respect the final direction when a gesture leaves the readable area.
      const step = position > start ? Math.ceil : Math.floor;
      target = step(position / spacing) * spacing;
    }
    const distance = Math.abs(position - target);
    gesture = null;
    if (
      !Number.isFinite(target) ||
      distance < 2 ||
      target < 0 ||
      (!deliberate &&
        (distance > spacing * 0.21 || Math.abs(start - target) <= distance)) ||
      target > controller.limit + 1
    )
      return;
    drifting = controller;
    controller.scrollTo(target, {
      duration: 0.74,
      easing: (t) => 1 - (1 - t) ** 3,
      onComplete: () => {
        drifting = null;
      },
    });
  }
  const frame = {
    page: scrollY,
    speed: 0,
    moving: false,
  };

  function tick(now) {
    advancePassage(now);
    page?.raf(now);
    reader?.raf(now);
    const dt = Math.max(1, Math.min(50, now - lastTime || 16));
    const response = 1 - Math.exp(-dt / 110);
    const position = scrollY;
    const reading = inside.scrollTop;
    const raw = ((position - previousPage) * 1000) / dt;
    const rawReader = ((reading - previousReader) * 1000) / dt;
    velocity += (raw - velocity) * response;
    readerVelocity += (rawReader - readerVelocity) * response;
    settle(
      now,
      projectOpen ? reading : position,
      projectOpen ? reading - previousReader : position - previousPage,
    );
    const lag = reduced.matches || passage ? 1 : 1 - Math.exp(-dt / 52);
    cameraPage += (position - cameraPage) * lag;
    cameraReader += (reading - cameraReader) * lag;
    const measured = projectOpen ? readerVelocity : velocity;
    const speed = reduced.matches
      ? 0
      : Math.min(1, Math.abs(measured) / Math.max(1, innerHeight * 2.1));
    Object.assign(frame, {
      speed: speed < 0.006 ? 0 : speed,
      cameraPage,
      cameraReader,
      page: position,
      passage,
      returning: !!passage,
      moving:
        !projectOpen && (Math.abs(raw) > 12 || page?.isScrolling === "smooth"),
    });
    previousPage = position;
    previousReader = reading;
    lastTime = now;
    return frame;
  }

  function openProject() {
    cancelDrift();
    readerOrigin = scrollY / section.offsetHeight;
    projectOpen = true;
    page?.stop();
    reader ||= create({
      wrapper: inside,
      content: inside,
      lerp: 0.14,
      prevent: (node) => !!node.closest?.("#inspector,[data-lenis-prevent]"),
    });
    reader?.resize();
    reader?.start();
    if (reader) reader.scrollTo(0, { immediate: true, force: true });
    else inside.scrollTop = 0;
    cameraReader = previousReader = inside.scrollTop;
    readerVelocity = 0;
  }
  function closeProject() {
    cancelDrift();
    reader?.stop();
    projectOpen = false;
    page?.start();
    // A browser can clamp the hidden page before it delivers resize events.
    const target = Math.round(readerOrigin * section.offsetHeight);
    if (Math.abs(scrollY - target) > 1) {
      page?.resize();
      scrollPage(target, { immediate: true });
      cameraPage = scrollY;
    }
    previousPage = scrollY;
    velocity = 0;
  }
  function suspendReader() {
    cancelDrift();
    reader?.stop();
  }
  function resumeReader() {
    reader?.resize();
    reader?.start();
  }

  function scrollPage(target, options = {}) {
    cancelDrift();
    if (page) {
      page.reset();
      page.scrollTo(target, { duration: 1.1, ...options });
    } else {
      const y =
        typeof target === "number"
          ? target
          : document.querySelector(target)?.offsetTop;
      if (y !== undefined)
        window.scrollTo({
          top: y,
          behavior: reduced.matches || options.immediate ? "instant" : "smooth",
        });
      options.onComplete?.();
    }
  }
  function scrollReader(target, options = {}) {
    cancelDrift();
    if (reader) {
      reader.reset();
      reader.scrollTo(target, { duration: 0.8, ...options });
    } else {
      const y =
        typeof target === "number"
          ? target
          : target.getBoundingClientRect().top + inside.scrollTop;
      inside.scrollTo({
        top: y,
        behavior: reduced.matches || options.immediate ? "instant" : "smooth",
      });
      options.onComplete?.();
    }
  }

  // Only our same-page section links use this route; external links stay native.
  document.addEventListener("click", (event) => {
    const anchor = event.target.closest?.('a[href^="#"]');
    if (
      !anchor ||
      !anchor.hash ||
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const target = document.querySelector(anchor.hash);
    if (!target || projectOpen) return;
    event.preventDefault();
    history.pushState(null, "", anchor.hash);
    if (Math.abs(target.offsetTop - scrollY) > section.offsetHeight * 1.35)
      travelTo(target);
    else scrollPage(anchor.hash);
  });
  const observer = new ResizeObserver(() => reader?.resize());
  observer.observe(document.getElementById("project-content"));
  document.fonts?.ready.then(() => {
    page?.resize();
    reader?.resize();
  });
  globalThis.JOURNEY = {
    tick,
    setReaderStops(stops) {
      readerStops = stops;
    },
    openProject,
    closeProject,
    suspendReader,
    resumeReader,
    scrollPage,
    scrollReader,
    returnToOrigin,
    get status() {
      return {
        engine: page ? "lenis" : "native",
        projectOpen,
        drifting: !!drifting,
        returning: !!passage,
        returnPhase: passage?.phase ?? null,
        pageStopped: page?.isStopped ?? projectOpen,
        readerStopped: reader?.isStopped ?? false,
        page: scrollY,
        target: page?.targetScroll ?? scrollY,
        reader: inside.scrollTop,
        readerTarget: reader?.targetScroll ?? inside.scrollTop,
        reduced: reduced.matches,
      };
    },
  };
})();
