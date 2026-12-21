// One animation clock drives both scroll containers and the scene renderer.
(() => {
  const strip = document.querySelector("main");
  strip.classList.add("horizontal");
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
    gestureOrientation: "both",
    allowNestedScroll: true,
    lerp: 0.083,
    wheelMultiplier: 0.86,
    virtualScroll(data) {
      if (reduced.matches) return false;
      if (
        data.event.type !== "wheel" ||
        data.event.ctrlKey ||
        projectOpen ||
        page.isStopped
      )
        return true;
      const axis =
        Math.abs(data.deltaX) > Math.abs(data.deltaY) ? "deltaX" : "deltaY";
      const delta = data[axis];
      if (!delta) return true;
      // Drop any remaining momentum as soon as the user reverses.
      if (Math.sign(delta) * (page.targetScroll - cameraPage) < -1) {
        page.scrollTo(cameraPage, { immediate: true });
      }
      return true;
    },
    prevent: (node) => !!node.closest?.("#inside,[data-lenis-prevent]"),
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
      (event.type === "touchstart" &&
        (projectOpen ||
          event.touches.length !== 1 ||
          event.target.closest?.(".signal-source"))) ||
      controller.isStopped ||
      reduced.matches ||
      event.ctrlKey ||
      event.target.closest?.("[data-lenis-prevent]")
    )
      return;
    const now = performance.now();
    const continueWheel =
      event.type === "wheel" && prior && now - prior.time < 180;
    gesture = {
      touch: event.type === "touchstart",
      start: continueWheel ? prior.start : controller.actualScroll,
      time: now,
      speed: 0,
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
  // Vertical swipes remain native. Only take over an intentional sideways
  // drag on the main spread. Leave the guide, controls and reader alone.
  let pan = null;
  function stopPan() {
    strip.classList.remove("panning");
    pan = null;
  }
  strip.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary) return stopPan();
    if (event.button || projectOpen || event.target.closest("a, button"))
      return;
    if (
      event.pointerType === "mouse" &&
      event.target.closest("p, h1, h2, dl, ul")
    )
      return;
    pan = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      start: scrollY,
      dx: 0,
      time: event.timeStamp,
      velocity: 0,
      active: false,
    };
  });
  strip.addEventListener("pointermove", (event) => {
    if (pan?.id !== event.pointerId) return;
    const dx = pan.x - event.clientX;
    if (!pan.active) {
      const dy = Math.abs(pan.y - event.clientY);
      if (Math.max(Math.abs(dx), dy) < 8) return;
      if (Math.abs(dx) < dy * 1.3) return stopPan();
      strip.setPointerCapture(event.pointerId);
      strip.classList.add("panning");
      pan.active = true;
      pan.start = cameraPage;
    }
    const elapsed = Math.max(1, event.timeStamp - pan.time);
    pan.velocity = pan.velocity * 0.4 + (0.6 * (dx - pan.dx)) / elapsed;
    pan.time = event.timeStamp;
    pan.dx = dx;
    if (!reduced.matches)
      scrollPage(pan.start + (dx * sectionHeight) / innerWidth, {
        immediate: true,
      });
  });
  strip.addEventListener("pointerup", (event) => {
    if (pan?.id !== event.pointerId) return;
    if (pan.active) {
      const speed = event.timeStamp - pan.time < 90 ? pan.velocity : 0;
      const throwDistance = Math.max(
        -0.65,
        Math.min(0.65, (speed * 170) / innerWidth),
      );
      const drag = pan.dx / innerWidth;
      const origin = pan.start / sectionHeight;
      const destination =
        event.pointerType === "touch"
          ? FLIGHT.touchLanding(
              origin * innerWidth,
              origin * innerWidth + pan.dx,
              innerWidth,
              speed,
              strip.children.length - 1,
            )
          : Math.round(origin + drag + throwDistance);
      // Lenis receives the final native touchend after pointerup. Start
      // settling in the next frame, after that event releases the scroll.
      requestAnimationFrame(() => {
        if (pan || projectOpen || touching) return;
        scrollPage(destination * sectionHeight, {
          immediate: reduced.matches,
          duration: event.pointerType === "touch" ? 0.46 : 0.62,
          easing: (t) => t * (2 - t),
        });
      });
    }
    stopPan();
  });
  strip.addEventListener("pointercancel", stopPan);
  // Touch implicitly captures the child under the finger. Ignore that
  // child's loss of capture when the strip takes over a horizontal swipe.
  strip.addEventListener("lostpointercapture", (event) => {
    if (event.target === strip && event.pointerId === pan?.id) stopPan();
  });

  addEventListener("resize", () => {
    // Safari's toolbar changes the visible height while a swipe is in
    // progress. Only reset the gesture if the actual scroll stops moved.
    const next = section.offsetHeight;
    if (!next || next === sectionHeight) return;
    cancelDrift();
    stopPan();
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
        if (event.type === "touchcancel" || touching) cancelDrift();
        else if (gesture) gesture.time = performance.now();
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
    if (!gesture || touching || now - gesture.time < (gesture.touch ? 72 : 155))
      return;
    const controller = projectOpen ? reader : page;
    if (
      controller.isStopped ||
      reduced.matches ||
      window.visualViewport?.scale > 1.01
    )
      return cancelDrift();
    // Reader articles can grow with font size and phone layout.
    const homeHeight = sectionHeight;
    const target = projectOpen
      ? readerStops.reduce(
          (best, top) =>
            Math.abs(position - top) < Math.abs(position - best) ? top : best,
          Infinity,
        )
      : gesture.touch
        ? FLIGHT.touchLanding(
            gesture.start,
            position,
            homeHeight,
            gesture.speed,
            strip.children.length - 1,
          ) * homeHeight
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
    const snapTouch = gesture.touch && !projectOpen;
    // Use release speed only to help a short swipe. Keep
    // desktop travel free unless already approaching a nearby heading.
    const distance = Math.abs(position - target);
    const releaseSpeed = Math.abs(gesture.speed);
    gesture = null;
    if (
      !Number.isFinite(target) ||
      distance < 2 ||
      target < 0 ||
      (!snapTouch &&
        (distance > spacing * (projectOpen ? 0.21 : 0.09) ||
          Math.abs(start - target) <= distance)) ||
      target > controller.limit + 1
    )
      return;
    drifting = controller;
    controller.scrollTo(target, {
      duration: projectOpen
        ? 0.74
        : snapTouch
          ? Math.max(0.3, 0.5 - releaseSpeed * 0.13)
          : 0.46,
      easing: (t) => t * t * (3 - 2 * t),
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
    page?.raf(now);
    reader?.raf(now);
    const dt = Math.max(1, Math.min(50, now - lastTime || 16));
    const response = 1 - Math.exp(-dt / 110);
    const position = scrollY;
    const reading = inside.scrollTop;
    if (touching && gesture?.touch) {
      const speed = (position - previousPage) / dt;
      gesture.speed += (speed - gesture.speed) * (1 - Math.exp(-dt / 42));
    }
    // The landscape, panels and guide share a single rendered position.
    const lastCamera = cameraPage;
    cameraPage =
      reduced.matches || !lastTime
        ? position
        : FLIGHT.followPage(cameraPage, position, sectionHeight, dt);
    const raw = ((cameraPage - lastCamera) * 1000) / dt;
    const rawReader = ((reading - previousReader) * 1000) / dt;
    velocity += (raw - velocity) * response;
    readerVelocity += (rawReader - readerVelocity) * response;
    settle(
      now,
      projectOpen ? reading : position,
      projectOpen ? reading - previousReader : position - previousPage,
    );
    const lag = reduced.matches ? 1 : 1 - Math.exp(-dt / 68);
    cameraReader += (reading - cameraReader) * lag;
    const measured = projectOpen ? readerVelocity : velocity;
    const speed = reduced.matches
      ? 0
      : Math.min(1, Math.abs(measured) / Math.max(1, innerHeight * 2.1));
    Object.assign(frame, {
      speed: speed < 0.006 ? 0 : speed,
      cameraReader,
      page: cameraPage,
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
    if (Math.abs(scrollY - cameraPage) > 1)
      scrollPage(cameraPage, { immediate: true });
    readerOrigin = scrollY / section.offsetHeight;
    projectOpen = true;
    page?.stop();
    reader ||= create({
      wrapper: inside,
      content: inside,
      lerp: 0.105,
      wheelMultiplier: 0.9,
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
    if (options.immediate && !pan?.active) cameraPage = scrollY;
  }
  function scrollReader(target, options = {}) {
    cancelDrift();
    if (reader) {
      reader.reset();
      reader.scrollTo(target, {
        duration: 0.9,
        easing: (t) => t * t * (3 - 2 * t),
        ...options,
      });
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

  let onShortcut;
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
    const target = document.getElementById(anchor.hash.slice(1));
    if (!target || projectOpen) return;
    event.preventDefault();
    history.pushState(null, "", anchor.hash);
    const distance =
      Math.abs(target.offsetTop - cameraPage) / section.offsetHeight;
    if (!reduced.matches && distance > 1.25 && onShortcut?.(anchor, target))
      return;
    scrollPage(target.offsetTop, {
      duration: Math.min(2.35, 0.64 + 0.46 * distance),
      easing: (t) => t * t * (3 - 2 * t),
      immediate: reduced.matches,
      onComplete() {
        // Immediate navigation finishes before drawStrip releases inert.
        requestAnimationFrame(() => {
          const heading = target.querySelector("h1, h2");
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        });
      },
    });
  });
  const observer = new ResizeObserver(() => reader?.resize());
  observer.observe(document.getElementById("project-content"));
  document.fonts?.ready.then(() => {
    page?.resize();
    reader?.resize();
  });
  globalThis.JOURNEY = {
    tick,
    setShortcutHandler(callback) {
      onShortcut = callback;
    },
    pausePage() {
      cancelDrift();
      stopPan();
      page?.stop();
    },
    resumePage(target) {
      page?.start();
      if (target) scrollPage(target.offsetTop, { immediate: true });
      cameraPage = previousPage = scrollY;
      velocity = 0;
    },
    setReaderStops(stops) {
      readerStops = stops;
    },
    openProject,
    closeProject,
    suspendReader,
    resumeReader,
    scrollPage,
    scrollReader,
    get status() {
      return {
        engine: page ? "lenis" : "native",
        projectOpen,
        drifting: !!drifting,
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
