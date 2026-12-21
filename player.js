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
  const heading = add(panel, "h3");
  const caption = add(panel, "p");
  caption.setAttribute("aria-live", "polite");
  const board = add(panel, "div", "board");
  const label = add(board, "div", "label");
  const grid = add(board, "div", "grid");
  const reason = add(board, "div", "reason");
  const fact = add(board, "code", "fact");

  const controls = add(panel, "footer");
  const back = add(controls, "button", "back", "Back");
  const counter = add(controls, "span", "counter");
  const next = add(controls, "button", "next", "Next");
  back.type = next.type = "button";
  const last = lesson.steps.length - 1;
  let index = 0;
  back.addEventListener("click", () => show(index - 1));
  next.addEventListener("click", () => show(index + 1));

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
    const timing = {duration: 270, easing: "cubic-bezier(.2,.72,.25,1)"};
    for (const { tile, dx, dy } of moves) {
      tile.animate([{transform: `translate(${dx}px,${dy}px)`}, {transform: "none"}], timing);
    }
    board.animate([{opacity: .74}, {opacity: 1}], timing);
    frame = requestAnimationFrame(monitorFrames);
  }

  function show(i) {
    // Keep focus on the pressed button when reaching either end.
    if (i < 0 || i > last) return;
    index = i;
    const step = lesson.steps[index];
    heading.textContent = step.heading;
    caption.textContent = step.caption;
    label.textContent = step.label;
    fact.textContent = step.fact;
    reason.hidden = !step.reject?.length;
    reason.textContent = reason.hidden ? "" : "Check the dashed " +
      (step.reject.length === 1 ? "slot" : "slots");
    counter.textContent = `Step ${index + 1} of ${last + 1}`;
    back.setAttribute("aria-disabled", String(index === 0));
    next.setAttribute("aria-disabled", String(index === last));
    draw(step);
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
    cancelMotion,
    destroy() {
      cancelMotion();
      observer.disconnect();
    }
  };
}
