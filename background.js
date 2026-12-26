// Keep the shadow stylesheet private to the extension, like the lesson files.
let stylesheet;
async function readLesson(slug) {
  // Chromium can reject fetch for an absent packaged file instead of returning 404.
  const url = chrome.runtime.getURL(`problems/${slug}.json`);
  const response = await fetch(url, { cache: "no-store" }).catch(() => null);
  if (!response || response.status === 404) return { missing: true };
  if (!response.ok) return null;
  const lesson = await response.json();
  if (!lesson?.steps?.length) return null;
  stylesheet ??= fetch(chrome.runtime.getURL("player.css")).then(response => {
    if (!response.ok) throw new Error("Missing player.css");
    return response.text();
  });
  return { ...lesson, stylesheet: await stylesheet };
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message?.action !== "getProblem" || typeof message.slug !== "string" ||
      !/^[a-z0-9-]+$/.test(message.slug)) return;

  readLesson(message.slug).then(respond).catch(() => {
    stylesheet = undefined;
    respond(null);
  });
  return true;
});
