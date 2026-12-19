chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message?.action !== "getProblem" || typeof message.slug !== "string" ||
      !/^[a-z0-9-]+$/.test(message.slug)) return;

  fetch(chrome.runtime.getURL(`problems/${message.slug}.json`))
    .then(response => response.ok ? response.json() : null)
    .then(lesson => respond(lesson?.steps?.length ? lesson : null))
    .catch(() => respond(null));
  return true; // Keep the message channel open while reading the bundled file.
});
