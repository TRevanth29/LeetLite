// Discover packaged lessons so adding one file also adds its catalogue entry.
async function readLessons() {
  const root = await new Promise(resolve => chrome.runtime.getPackageDirectoryEntry(resolve));
  const folder = await new Promise((resolve, reject) =>
    root.getDirectory("problems", {}, resolve, reject));
  const reader = folder.createReader();
  const files = [];
  while (true) {
    const batch = await new Promise((resolve, reject) => reader.readEntries(resolve, reject));
    if (!batch.length) break;
    files.push(...batch.filter(file => file.isFile && /^[a-z0-9-]+\.json$/.test(file.name)));
  }
  const lessons = await Promise.all(files.map(async file => {
    const response = await fetch(chrome.runtime.getURL("problems/" + file.name));
    const { title, topic, order } = await response.json();
    return { title, topic, order, slug: file.name.slice(0, -5) };
  }));
  return lessons.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

const statusLine = document.querySelector("#status");
const searchBox = document.querySelector("input");
const list = document.querySelector("#list");
readLessons().then(lessons => {
  function render() {
    const query = searchBox.value.trim().toLowerCase();
    const results = lessons.filter(item =>
      [item.title, item.topic, item.slug].join(" ").toLowerCase().includes(query));
    statusLine.textContent = results.length ?
      `Striver’s A2Z · ${results.length} lesson${results.length === 1 ? "" : "s"}` : "No matching lessons";
    list.replaceChildren();
    for (const item of results) {
      const link = document.createElement("a");
      link.href = "https://leetcode.com/problems/" + item.slug + "/description/";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      const number = document.createElement("span");
      number.textContent = String(item.order).padStart(2, "0");
      link.append(number, item.title);
      list.append(link);
    }
    list.scrollTop = 0;
  }
  searchBox.addEventListener("input", render);
  render();
}).catch(() => {
  statusLine.textContent = "Could not read packaged lessons. Reload the extension.";
  searchBox.disabled = true;
});
