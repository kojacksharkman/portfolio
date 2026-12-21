// Playback is always user initiated. Every shot is seekable and follows the
// actual recorded phrase, including buffering, scrubbing and tab changes.
globalThis.storyPlayer = (() => {
  const panel = document.getElementById("film");
  const find = (selector) => panel.querySelector(selector);
  const canvas = find("canvas"),
    audio = find("audio"),
    seek = find("input");
  const play = find("#film-play"),
    voice = find("#film-voice"),
    end = find("#film-explore");
  const caption = find("#film-caption"),
    chapter = find("#film-chapter"),
    clock = find("#film-time");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let story,
    slug,
    index = 0,
    serial = 0,
    art,
    requested = false,
    silent = false,
    position = 0,
    last = 0,
    drawn = "";
  const stamp = (value) => "0:" + String(Math.floor(value)).padStart(2, "0");
  function pause() {
    requested = false;
    audio.pause();
  }
  function close() {
    ++serial;
    pause();
    story = null;
  }
  function start() {
    if (position >= story.duration - 0.02) jump(0);
    requested = true;
    last = performance.now();
    if (silent) return;
    const session = serial;
    audio.play().catch((err) => {
      if (session !== serial || !story || err.name === "AbortError") return;
      if (err.name === "NotAllowedError") pause();
      else silent = true;
    });
  }
  function jump(value) {
    position = Math.min(story.duration, Math.max(0, value));
    if (!silent) audio.currentTime = position;
    if (position >= story.duration) pause();
    last = performance.now();
    tick();
  }
  function open(id, auto) {
    close();
    slug = id;
    story = globalThis.PORTFOLIO_STORIES[id];
    silent = false;
    position = index = 0;
    seek.max = story.duration;
    audio.src = "assets/stories/" + id + ".mp3";
    drawn = "";
    end.hidden = true;
    canvas.width = 1;
    const current = serial;
    import("./story-art.js")
      .then((module) => {
        if (serial === current) {
          art = module.draw;
          tick();
        }
      })
      .catch(() => {
        if (current === serial) canvas.hidden = true;
      });
    canvas.hidden = false;
    if (auto) start();
    play.focus({ preventScroll: true });
    tick();
  }
  function tick() {
    if (!story) return;
    const now = performance.now();
    if (silent) {
      if (requested)
        position = Math.min(story.duration, position + (now - last) / 1000);
    } else
      position = audio.ended
        ? story.duration
        : Math.min(story.duration, audio.currentTime);
    last = now;
    const finished = position >= story.duration;
    if (finished) requested = false;
    index = Math.max(
      0,
      story.scenes.findLastIndex((s) => s[2] <= position),
    );
    const [title, line, at] = story.scenes[index];
    const stop = story.scenes[index + 1]?.[2] ?? story.duration;
    const t = reduced.matches
      ? 0.75
      : Math.max(0, (position - at) / (stop - at));
    const label = finished ? "Replay" : requested ? "Pause" : "Play";
    if (play.textContent !== label) play.textContent = label;
    if (end.hidden !== !finished) end.hidden = !finished;
    const sound = silent ? "Captions only" : audio.muted ? "Unmute" : "Mute";
    if (voice.textContent !== sound) voice.textContent = sound;
    voice.disabled = silent;
    if (caption.textContent !== line) {
      chapter.dataset.number = String(index + 1).padStart(2, "0");
      chapter.textContent = title;
      caption.textContent = line;
    }
    const seconds = stamp(position) + " / " + stamp(story.duration);
    if (clock.textContent !== seconds) clock.textContent = seconds;
    if (Math.abs(Number(seek.value) - position) > 0.026) seek.value = position;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const progress = ((100 * position) / story.duration).toFixed(2) + "%";
    if (seek.style.getPropertyValue("--progress") !== progress)
      seek.style.setProperty("--progress", progress);
    const key = [index, Math.round(t * 30 * (stop - at)), w, h].join("-");
    if (!art || !w || !h || drawn === key) return;
    drawn = key;
    const ratio = Math.min(devicePixelRatio, 2, 1800 / w);
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    art(canvas.getContext("2d"), slug, index, t);
  }
  play.onclick = () => (requested ? pause() : start());
  voice.onclick = () => {
    audio.muted = !audio.muted;
    tick();
  };
  find("#film-prev").onclick = () =>
    jump(index > 0 ? story.scenes[index - 1][2] + 0.005 : 0);
  find("#film-next").onclick = () =>
    jump((story.scenes[index + 1]?.[2] ?? story.duration) + 0.005);
  seek.oninput = () => jump(Number(seek.value));
  audio.onerror = () => {
    if (story) silent = true;
  };
  audio.onended = () => {
    requested = false;
    tick();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && story) pause();
  });
  addEventListener("pagehide", pause);
  return { open, close, pause, tick };
})();
