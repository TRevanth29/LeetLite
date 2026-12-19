(() => {
  const selector = '[data-track-load="description_content"]';
  let current = null;

  function mount(description, lesson) {
    const button = document.createElement("button");
    button.type = "button";
    button.id = "leetsimple-toggle";
    button.textContent = "Simplify";
    button.setAttribute("aria-expanded", "false");
    const host = document.createElement("div");
    host.id = "leetsimple-view";
    host.hidden = true;
    description.before(button, host);

    let player;
    let hidden = [];
    function restore() {
      player?.pause();
      hidden.forEach(node => node.classList.remove("leetsimple-hidden"));
      hidden = [];
      host.hidden = true;
      button.textContent = "Simplify";
      button.setAttribute("aria-expanded", "false");
    }

    button.addEventListener("click", () => {
      if (!host.hidden) return restore();
      player ??= createLessonPlayer(host, lesson);
      // Keep native examples and constraints in place when the boundary is clear.
      const children = Array.from(description.children);
      const boundary = children.findIndex(child =>
        /^(?:Example\s*\d*|Constraints)\s*:/i.test(child.textContent.trim()));
      const hasLooseText = Array.from(description.childNodes).some(node =>
        node.nodeType === Node.TEXT_NODE && node.textContent.trim());
      hidden = boundary > 0 && !hasLooseText ? children.slice(0, boundary) : [description];
      hidden.forEach(node => node.classList.add("leetsimple-hidden"));
      host.hidden = false;
      button.textContent = "Show Original";
      button.setAttribute("aria-expanded", "true");
    });

    return {
      button, host,
      dispose() {
        restore();
        player?.destroy();
        button.remove();
        host.remove();
      }
    };
  }

  async function sync() {
    const slug = location.pathname.match(/^\/problems\/([a-z0-9-]+)(?:\/|$)/)?.[1];
    const description = slug && document.querySelector(selector);
    if (current && current.slug === slug && current.description === description &&
        (!current.ui || (current.ui.host.isConnected && current.ui.button.isConnected))) return;
    current?.ui?.dispose();
    const request = current = { slug, description };
    if (!description) return;
    try {
      const lesson = await chrome.runtime.sendMessage({ action: "getProblem", slug });
      if (lesson && request === current && description.isConnected &&
          location.pathname.split("/")[2] === slug) {
        request.ui = mount(description, lesson);
      }
    } catch (error) {
      if (chrome.runtime?.id) console.warn("LeetSimple could not load this lesson", error);
    }
  }

  // A client-side route change can reuse the same description element.
  window.navigation?.addEventListener("currententrychange", sync);
  window.addEventListener("popstate", sync);
  window.addEventListener("pagehide", () => {
    current?.ui?.dispose();
    current = null;
  });
  window.addEventListener("pageshow", sync);
  new MutationObserver(sync).observe(document.body, { childList: true, subtree: true });
  sync();
})();
