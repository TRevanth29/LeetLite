// A step describes the entire board. Seeking backwards never needs to undo edits.
function createLessonPlayer(host, lesson) {
  const root = host.attachShadow({ mode: "open" });
  function add(parent, tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text !== undefined) el.textContent = text;
    parent.append(el);
    return el;
  }
  add(root, "style", "", lesson.stylesheet);
  const panel = add(root, "section");
  panel.setAttribute("aria-label", lesson.title + " walkthrough");
  const header = add(panel, "header");
  const heading = add(header, "h3");
  const counter = add(header, "span", "counter");
  const caption = add(panel, "p");
  caption.setAttribute("aria-live", "polite");
  const board = add(panel, "div", "board");
  const label = add(board, "div", "label");
  const grid = add(board, "div", "grid");
  const reason = add(board, "div", "reason");
  const fact = add(add(board, "div", "result"), "code", "fact");
  const timeline = add(panel, "div", "timeline");
  const progress = add(timeline, "input");
  const last = lesson.steps.length - 1;
  Object.assign(progress, { type:"range", min:0, max:last, step:1 });
  progress.setAttribute("aria-label", "Lesson step");
  const controls = add(panel, "footer");
  const transport = add(controls, "div", "transport");
  const settings = add(controls, "div", "settings");
  const icons = {
    previous: "M15 6l-6 6 6 6",
    next: "M9 6l6 6-6 6",
    Play: "M7 4l12 8-12 8Z",
    Pause: "M7 5v14M17 5v14",
    Replay: "M3 5v6h6M3 11a9 9 0 1 1 2 7",
    voice: "M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6M19 6q6 6 0 12"
  };
  function control(parent, name, icon, text, handler) {
    const el = add(parent, "button");
    el.type = "button";
    el.title = name;
    el.setAttribute("aria-label", name);
    el.onclick = () => { if (el.getAttribute("aria-disabled") !== "true") handler(); };
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", icons[icon]);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "2");
    path.setAttribute("stroke-linejoin", "round");
    path.setAttribute("stroke-linecap", "round");
    svg.append(path);
    el.append(svg);
    if (text) add(el, "span", "", text);
    return el;
  }
  const prev = control(transport, "Previous step", "previous", "", () => seek(index - 1));
  const play = control(transport, "Play", "Play", "Play", () => {
    if (playing) return pause();
    playing = true;
    show(index === last ? 0 : index);
  });
  play.className = "play";
  const next = control(transport, "Next step", "next", "", () => seek(index + 1));
  const speed = add(settings, "select");
  speed.setAttribute("aria-label", "Playback speed");
  for (const rate of [0.75, 1, 1.25, 1.5, 2]) add(speed, "option", "", rate + "×").value = rate;
  speed.value = "1";
  speed.onchange = () => { if (playing) show(index); };
  progress.oninput = () => seek(Number(progress.value));

  let index = 0;
  let playing = false;
  let timer;
  let utterance;
  let voice;
  let narration = false;
  const speech = window.speechSynthesis;
  const audio = control(settings, "Read captions aloud", "voice", "Voice", () => {
    narration = !narration;
    audio.setAttribute("aria-pressed", String(narration));
    show(index);
  });
  audio.setAttribute("aria-pressed", "false");
  function voices() {
    voice = speech?.getVoices().find(v => v.localService && /^en\b/i.test(v.lang));
    audio.disabled = !voice;
    audio.title = voice ? "Read captions aloud" : "No local English voice available";
  }
  voices();
  speech?.addEventListener("voiceschanged", voices);

  // Measure before and after in batches. Animate only transforms and one group fade.
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let frame;
  let motion = true;
  let tiles = new Map();
  function cancelMotion() {
    cancelAnimationFrame(frame);
    board.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
  }
  function monitorFrames(start) {
    if (document.hidden || reduced.matches) return cancelMotion();
    if (!board.getAnimations({ subtree: true }).length) return;
    frame = requestAnimationFrame(now => {
      if (now - start > 1000 / 24) {
        // On slower devices show the completed scene instead of a stuttering move.
        motion = false;
        cancelMotion();
      } else {
        monitorFrames(now);
      }
    });
  }
  function draw(step) {
    const animate = motion && !reduced.matches && !document.hidden && !host.hidden;
    const before = new Map();
    if (animate) {
      for (const [key, tile] of tiles) before.set(key, tile.getBoundingClientRect());
    }
    cancelMotion();
    const nextTiles = new Map();
    const counts = new Map();
    const cols = step.columns || step.values.length;
    grid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 54px))`;
    grid.replaceChildren();
    step.values.forEach((value, i) => {
      const count = counts.get(value) || 0;
      counts.set(value, count + 1);
      const key = JSON.stringify([value, count]);
      const tile = tiles.get(key) || document.createElement("code");
      tile.textContent = value;
      tile.className = "tile" + (step.reject?.includes(i) ? " bad" :
        step.focus?.includes(i) ? " on" : step.dim?.includes(i) ? " dim" : "");
      grid.append(tile);
      nextTiles.set(key, tile);
    });
    if (step.indices) step.values.forEach((_, i) =>
      add(grid, "span", step.focus?.includes(i) ? "index on" : "index", i));
    tiles = nextTiles;
    if (!animate) return;
    const moves = [];
    for (const [key, tile] of tiles) {
      const start = before.get(key);
      if (!start) continue;
      const end = tile.getBoundingClientRect();
      const dx = start.x - end.x, dy = start.y - end.y;
      if (dx || dy) moves.push({ tile, dx, dy });
    }
    const timing = {duration: 360 / Number(speed.value), easing: "cubic-bezier(.2,.72,.25,1)"};
    for (const { tile, dx, dy } of moves) {
      tile.animate([{transform: `translate(${dx}px,${dy}px)`}, {transform: "none"}], timing);
    }
    board.animate([{opacity: .74}, {opacity: 1}], timing);
    frame = requestAnimationFrame(monitorFrames);
  }
  function stopClock() {
    clearTimeout(timer);
    if (utterance) {
      utterance.onend = utterance.onerror = null;
      utterance = null;
      speech.cancel();
    }
  }
  function updateControls() {
    const action = playing ? "Pause" : index === last ? "Replay" : "Play";
    play.title = action;
    play.querySelector("span").textContent = action;
    play.querySelector("path").setAttribute("d", icons[action]);
    play.setAttribute("aria-label", action);
    prev.setAttribute("aria-disabled", String(index === 0));
    next.setAttribute("aria-disabled", String(index === last));
    progress.value = index;
    timeline.style.setProperty("--position", (100 * index / last) + "%");
    counter.textContent = `Step ${index + 1} of ${last + 1}`;
    progress.setAttribute("aria-valuetext", counter.textContent);
  }
  function pause() {
    playing = false;
    cancelMotion();
    stopClock();
    updateControls();
  }
  function seek(i) {
    pause();
    show(i);
  }
  function show(i) {
    stopClock();
    const changed = !tiles.size || i !== index;
    index = i;
    const step = lesson.steps[i];
    heading.textContent = step.heading;
    label.textContent = step.label;
    fact.textContent = step.fact;
    reason.hidden = !step.reject?.length;
    reason.textContent = reason.hidden ? "" : "Check the dashed " + (step.reject.length === 1 ? "slot" : "slots");
    caption.textContent = step.caption;
    if (changed) draw(step);
    updateControls();
    const advance = () => {
      if (!host.isConnected || i === last) pause();
      else if (playing) show(i + 1);
    };
    const delay = Math.max(4000, 1400 + step.caption.split(/\s+/).length * 390) / Number(speed.value);
    if (playing) timer = setTimeout(advance, delay);
    if (narration && voice) {
      const line = new SpeechSynthesisUtterance(step.caption);
      utterance = line;
      line.voice = voice;
      line.rate = Number(speed.value);
      line.onend = line.onerror = () => {
        if (utterance !== line) return;
        utterance = null;
        clearTimeout(timer);
        if (playing) timer = setTimeout(advance, 1000);
      };
      if (playing) {
        clearTimeout(timer);
        timer = setTimeout(advance, delay * 2 + 3000);
      }
      speech.speak(line);
    }
  }
  function theme() {
    const html = document.documentElement;
    host.classList.toggle("night", html.classList.contains("dark") ||
      html.dataset.theme === "dark" || (!html.classList.contains("light") &&
      !html.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches));
  }
  theme();
  const observer = new MutationObserver(theme);
  observer.observe(document.documentElement, { attributes:true, attributeFilter:["class","data-theme"] });
  show(0);
  return {
    pause,
    destroy() {
      pause();
      speech?.removeEventListener("voiceschanged", voices);
      observer.disconnect();
    }
  };
}
