(() => {
  const selector = '[data-track-load="description_content"]';
  let current = null;
  let suspended = false;

  // Start at the statement, never at the "Hint 1" accordion below it.
  // The live header has a separate flex row immediately above two wrappers.
  function findActions(description) {
    let block = description;
    for (let depth = 0; block && depth < 5; depth++, block = block.parentElement) {
      let candidate = block.previousElementSibling;
      while (candidate?.matches("#leetlite-toggle, #leetlite-view")) {
        candidate = candidate.previousElementSibling;
      }
      if (!candidate) continue;
      const chips = [...candidate.children].filter(child => child.id !== "leetlite-toggle");
      if (chips.length > 12) continue;
      const read = el => (el.getAttribute("aria-label") || el.textContent).trim();
      const hint = chips.find(el => /^hints?$/i.test(read(el)));
      const metadata = chips.find(el => /^(topics|companies)$/i.test(read(el)));
      if (hint || metadata) return { row: candidate, anchor: hint || chips.at(-1) };
    }
    return null;
  }

  function makeToggle() {
    const button = document.createElement("button");
    button.type = "button";
    button.id = "leetlite-toggle";
    button.setAttribute("aria-controls", "leetlite-view");
    button.setAttribute("aria-expanded", "false");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const star = document.createElementNS(svg.namespaceURI, "path");
    star.setAttribute("fill", "currentColor");
    star.setAttribute("d", "M10 2C11.6 9 12 10 19 12C12 14 11.6 15 10 22C8.4 15 8 14 1 12C8 10 8.4 9 10 2ZM19 0L20.2 3.8L24 5L20.2 6.2L19 10L17.8 6.2L14 5L17.8 3.8Z");
    svg.append(star);
    const label = document.createElement("span");
    label.textContent = "Simplify";
    button.append(svg, label);
    return { button, label };
  }

  function showMissing(host) {
    const card = document.createElement("div");
    card.className = "leetlite-missing";
    const mascot = document.createElement("img");
    mascot.src = chrome.runtime.getURL("icons/leetkit.webp");
    mascot.alt = "";
    const bubble = document.createElement("div");
    const message = document.createElement("p");
    message.setAttribute("role", "status");
    message.textContent = "Sorry, not available. You’re on your own!";
    const link = document.createElement("a");
    link.href = "https://github.com/TRevanth29/LeetLite";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Contribute simplified version ↗\uFE0E";
    bubble.append(message, link);
    card.append(mascot, bubble);
    host.replaceChildren(card);
  }

  function mount(description, slug) {
    const { button, label } = makeToggle();
    const host = document.createElement("div");
    host.id = "leetlite-view";
    host.hidden = true;
    description.before(host);

    let actions;
    function placeButton() {
      const target = findActions(description);
      if (actions !== target?.row) {
        actions?.classList.remove("leetlite-actions");
        actions = target?.row;
      }
      if (actions) {
        actions.classList.add("leetlite-actions");
        if (target.anchor.nextElementSibling !== button) target.anchor.after(button);
      } else if (host.previousElementSibling !== button) {
        host.before(button);
      }
      button.toggleAttribute("data-fallback", !actions);
    }
    placeButton();
    let player;
    let hidden = [];
    function restore() {
      player?.cancelMotion();
      hidden.forEach(node => node.classList.remove("leetlite-hidden"));
      hidden = [];
      host.hidden = true;
      if (!player) host.replaceChildren();
      label.textContent = "Simplify";
      button.setAttribute("aria-expanded", "false");
    }

    button.addEventListener("click", async () => {
      if (!host.hidden) return restore();
      if (button.hasAttribute("aria-busy")) return;
      // Reuse an open lesson's progress, but always retry a missing file.
      if (!player) {
        button.setAttribute("aria-busy", "true");
        let lesson;
        try {
          lesson = await chrome.runtime.sendMessage({ action: "getProblem", slug });
        } catch (error) {
          if (chrome.runtime?.id) console.warn("LeetLite could not load this lesson", error);
        } finally {
          button.removeAttribute("aria-busy");
        }
        if (current?.ui?.host !== host || !host.isConnected || !description.isConnected ||
            location.pathname.split("/")[2] !== slug) return;
        if (!lesson) {
          label.textContent = chrome.runtime?.id ? "Try again" : "Refresh page";
          return;
        }
        if (lesson.missing) {
          showMissing(host);
          host.hidden = false;
          label.textContent = "Dismiss";
          button.setAttribute("aria-expanded", "true");
          return;
        }
        player = createLessonPlayer(host, lesson);
      }
      // Keep native examples and constraints in place when the boundary is clear.
      const children = Array.from(description.children);
      const boundary = children.findIndex(child =>
        /^(?:Example\s*\d*|Constraints)\s*:/i.test(child.textContent.trim()));
      const hasLooseText = Array.from(description.childNodes).some(node =>
        node.nodeType === Node.TEXT_NODE && node.textContent.trim());
      hidden = boundary > 0 && !hasLooseText ? children.slice(0, boundary) : [description];
      hidden.forEach(node => node.classList.add("leetlite-hidden"));
      host.hidden = false;
      label.textContent = "Show Original";
      button.setAttribute("aria-expanded", "true");
    });

    return {
      button, host, placeButton,
      dispose() {
        restore();
        player?.destroy();
        actions?.classList.remove("leetlite-actions");
        button.remove();
        host.remove();
      }
    };
  }

  function sync() {
    if (suspended) return;
    const slug = location.pathname.match(/^\/problems\/([a-z0-9-]+)(?:\/|$)/)?.[1];
    const description = slug && document.querySelector(selector);
    if (current && current.slug === slug && current.description === description &&
        current.ui.host.isConnected) {
      current.ui.placeButton();
      return;
    }
    current?.ui.dispose();
    current = description ? { slug, description, ui: mount(description, slug) } : null;
  }

  // A client-side route change can reuse the same description element.
  window.navigation?.addEventListener("currententrychange", sync);
  window.addEventListener("popstate", sync);
  window.addEventListener("pagehide", () => {
    suspended = true;
    current?.ui?.dispose();
    current = null;
  });
  window.addEventListener("pageshow", () => {
    suspended = false;
    sync();
  });
  // Ignore editor activity unless a header or description is replaced.
  new MutationObserver(records => {
    if (current?.ui?.host.isConnected && current.ui.button.isConnected &&
        !current.ui.button.hasAttribute("data-fallback") &&
        current.description.isConnected && records.every(record =>
          !record.target.contains(current.description) &&
          !record.target.contains(current.ui.button) &&
          !record.target.parentElement?.contains(current.ui.button))) return;
    sync();
  }).observe(document.body, { childList: true, subtree: true });
  sync();
})();
