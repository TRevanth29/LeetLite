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
  add(root, "style", "", `
    :host { display:block; margin-bottom:20px; color-scheme:light;
      --ink:#172e35; --muted:#53666c; --line:#d7e3e3; --surface:#fff; --wash:#f3f8f7;
      --accent:#086b59; --active:#ccf6e9; --warn:#a43e23; --warning:#ffebe1; }
    :host([hidden]) { display:none }
    :host(.night) { color-scheme:dark;
      --ink:#eef7f6; --muted:#afc1c1; --line:#3c4b4d; --surface:#22292b; --wash:#192123;
      --accent:#7de6cb; --active:#144c41; --warn:#ffb697; --warning:#542e23; }
    * { box-sizing:border-box }
    section { background:var(--surface); color:var(--ink); border:1px solid var(--line);
      border-radius:15px; padding:16px; font:15px/1.5 system-ui,sans-serif; container-type:inline-size }
    header,footer,.row { display:flex; align-items:center; gap:6px }
    header { color:var(--accent); font-size:11px; font-weight:700; letter-spacing:1.2px;
      text-transform:uppercase; justify-content:space-between }
    h3 { margin:12px 0; font-size:19px; line-height:1.3; letter-spacing:-.4px }
    .board { padding:16px 6px; background:var(--wash); border-radius:11px; text-align:center }
    .grid { display:grid; justify-content:center; margin:10px auto; gap:4px; width:100%; max-width:410px }
    .tile { display:grid; background:var(--surface); place-items:center; border:1px solid var(--line);
      border-radius:7px; min-height:38px; padding:4px 0; font:600 clamp(12px,4.5cqw,18px) monospace;
      transition:background .35s, color .35s, border-color .35s }
    .on { background:var(--active); border:2px solid var(--accent); color:var(--accent) }
    .bad { background:var(--warning); border:2px dashed var(--warn); color:var(--warn) }
    .dim { opacity:.32 }
    .index,.label { color:var(--muted); font-size:12px }
    .index.on { font-weight:700; border:0; border-radius:4px; color:var(--accent) }
    .fact { font:600 15px/1.5 ui-monospace,monospace; color:var(--accent); overflow-wrap:anywhere }
    .fact.error { color:var(--warn) }
    p { margin:14px 0 10px; min-height:4.5em }
    input { width:100%; margin:0 0 14px; height:14px; accent-color:var(--accent); cursor:pointer }
    footer { flex-wrap:wrap }
    button,select { color:inherit; background:var(--wash); border:1px solid var(--line);
      padding:0 10px; height:34px; border-radius:8px; cursor:pointer; font:600 13px system-ui }
    button:hover,select:hover { border-color:var(--accent) }
    button:disabled { opacity:.4; cursor:default }
    .play,button[aria-pressed=true] { background:var(--accent); color:var(--surface); border-color:transparent }
    .space { flex:1 }
    @container (max-width:345px) { button,select { padding:0 6px } .tile { font-size:12px } }
    @media (prefers-reduced-motion:reduce) { .tile { transition:none } }
  `);
  const panel = add(root, "section");
  panel.setAttribute("aria-label", lesson.title + " walkthrough");
  const header = add(panel, "header");
  add(header, "span", "", "LeetSimple  /  " + lesson.topic);
  const counter = add(header, "span");
  const heading = add(panel, "h3");
  const board = add(panel, "div", "board");
  const label = add(board, "div", "label");
  const grid = add(board, "div", "grid");
  const fact = add(board, "div", "fact");
  const caption = add(panel, "p");
  caption.setAttribute("aria-live", "polite");
  const progress = add(panel, "input");
  const last = lesson.steps.length - 1;
  Object.assign(progress, { type:"range", min:0, max:last, step:1 });
  progress.setAttribute("aria-label", "Lesson step");
  const controls = add(panel, "footer");
  function control(name, text, handler) {
    const el = add(controls, "button", "", text);
    el.type = "button";
    el.title = name;
    el.setAttribute("aria-label", name);
    el.onclick = handler;
    return el;
  }
  const prev = control("Previous step", "←", () => seek(index - 1));
  const play = control("Play", "Play", () => {
    if (playing) return pause();
    playing = true;
    show(index === last ? 0 : index);
  });
  play.className = "play";
  const next = control("Next step", "→", () => seek(index + 1));
  add(controls, "span", "space");
  const speed = add(controls, "select");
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
  const audio = control("Read captions aloud", "Voice", () => {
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

  // Match repeated values by occurrence so a reordering moves the existing tiles.
  let tiles = new Map();
  function draw(step) {
    const before = new Map();
    for (const [key, tile] of tiles) before.set(key, tile.getBoundingClientRect());
    const nextTiles = new Map();
    const counts = new Map();
    const cols = step.columns || step.values.length;
    grid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 54px))`;
    grid.replaceChildren();
    step.values.forEach((value, i) => {
      const count = counts.get(value) || 0;
      counts.set(value, count + 1);
      const key = JSON.stringify([value, count]);
      const tile = tiles.get(key) || document.createElement("div");
      tile.textContent = value;
      tile.className = "tile" + (step.reject?.includes(i) ? " bad" :
        step.focus?.includes(i) ? " on" : step.dim?.includes(i) ? " dim" : "");
      grid.append(tile);
      nextTiles.set(key, tile);
    });
    if (step.indices) step.values.forEach((_, i) =>
      add(grid, "span", step.focus?.includes(i) ? "index on" : "index", i));
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const [key, tile] of nextTiles) {
        const start = before.get(key);
        const end = tile.getBoundingClientRect();
        tile.getAnimations().forEach(animation => animation.cancel());
        const from = start ? {transform:`translate(${start.x-end.x}px,${start.y-end.y}px)`} :
          {opacity:0, transform:"translateY(8px)"};
        tile.animate([from, {transform:"translate(0,0)"}],
          {duration:480 / Number(speed.value), easing:"cubic-bezier(.2,.7,.2,1)"});
      }
    }
    tiles = nextTiles;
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
    play.textContent = play.title = action;
    play.setAttribute("aria-label", action);
    prev.disabled = index === 0;
    next.disabled = index === last;
    progress.value = index;
    counter.textContent = `${index + 1} / ${last + 1}`;
  }
  function pause() {
    playing = false;
    stopClock();
    updateControls();
  }
  function seek(i) {
    pause();
    show(i);
  }
  function show(i) {
    stopClock();
    index = i;
    const step = lesson.steps[i];
    heading.textContent = step.heading;
    label.textContent = step.label;
    fact.textContent = step.fact;
    fact.className = step.reject?.length ? "fact error" : "fact";
    caption.textContent = step.caption;
    draw(step);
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
