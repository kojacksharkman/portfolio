// Main scene navigation is separate from the project reader and its controls.
(() => {
  const nav = document.getElementById("section-navigation");
  const links = document.getElementById("section-links");
  const toggle = nav.querySelector(".nav-toggle");
  const compact = matchMedia("(max-width: 700px), (max-height: 500px)");
  const anchors = [...links.querySelectorAll("a")];
  const contactScene = globalThis.PORTFOLIO_PROJECTS.length + 2;
  let menuOpen = false;
  let lastScroll = -Infinity;
  let current = "";
  let shown = true;
  let keyboardIntent = false;

  function closeMenu(returnFocus = false) {
    menuOpen = false;
    links.hidden = compact.matches;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open section navigation");
    if (returnFocus && compact.matches && !nav.hidden) toggle.focus();
  }

  function setShown(visible) {
    if (shown !== visible) {
      nav.style.setProperty("--nav-visibility", visible ? "1" : "0");
      nav.dataset.hidden = String(!visible);
      shown = visible;
    }
    if (nav.inert === visible) nav.inert = !visible;
    if (nav.getAttribute("aria-hidden") !== String(!visible))
      nav.setAttribute("aria-hidden", String(!visible));
  }

  function hide() {
    closeMenu();
    nav.hidden = true;
    setShown(false);
  }

  function update(scene, travelling, projectOpen) {
    if (projectOpen) {
      if (!nav.hidden) hide();
      return;
    }
    nav.hidden = false;
    const index = Math.round(scene);
    const section =
      index === 1
        ? "about"
        : index >= 2 && index < contactScene
          ? "projects"
          : index === contactScene
            ? "contact"
            : "home";
    if (section !== current) {
      anchors.forEach((anchor) => {
        if (anchor.hash === "#" + section)
          anchor.setAttribute("aria-current", "location");
        else anchor.removeAttribute("aria-current");
      });
      current = section;
    }
    const keyboardFocus =
      keyboardIntent && !!nav.querySelector(":focus-visible");
    setShown(
      menuOpen ||
        keyboardFocus ||
        (!travelling && performance.now() - lastScroll > 240),
    );
  }

  function syncLayout() {
    closeMenu();
    toggle.hidden = !compact.matches;
  }

  toggle.addEventListener("click", () => {
    if (menuOpen) closeMenu();
    else {
      menuOpen = true;
      links.hidden = false;
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Close section navigation");
      setShown(true);
    }
  });
  anchors.forEach((anchor) =>
    anchor.addEventListener("click", () => closeMenu()),
  );
  document.addEventListener("pointerdown", (event) => {
    keyboardIntent = false;
    if (menuOpen && !nav.contains(event.target)) closeMenu();
  });
  addEventListener("keydown", (event) => {
    keyboardIntent = true;
    if (event.key === "Escape" && menuOpen) {
      event.preventDefault();
      closeMenu(true);
    }
  });
  // Native page scrolling is never intercepted or cancelled.
  addEventListener(
    "wheel",
    () => {
      keyboardIntent = false;
    },
    { passive: true },
  );
  addEventListener(
    "scroll",
    () => {
      lastScroll = performance.now();
      if (menuOpen) closeMenu();
    },
    { passive: true },
  );
  compact.addEventListener("change", syncLayout);
  nav.dataset.enhanced = "true";
  syncLayout();
  globalThis.SECTION_NAVIGATION = { update, hide };
})();
