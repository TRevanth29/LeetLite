// Each validated problem has one slug-named JSON file. Read all batches on
// every open so an updated package never needs a separate count or index.
async function countQuestions() {
  const root = await new Promise((resolve, reject) => {
    chrome.runtime.getPackageDirectoryEntry(entry => {
      if (chrome.runtime.lastError || !entry) reject(new Error("Cannot read extension files"));
      else resolve(entry);
    });
  });
  const folder = await new Promise((resolve, reject) =>
    root.getDirectory("problems", {}, resolve, reject));
  const reader = folder.createReader();
  let total = 0;
  while (true) {
    const batch = await new Promise((resolve, reject) => reader.readEntries(resolve, reject));
    if (!batch.length) return total;
    for (const entry of batch) {
      if (entry.isFile && /^[a-z0-9-]+\.json$/.test(entry.name)) total++;
    }
  }
}

const count = document.querySelector("#count");
const label = document.querySelector("#label");
countQuestions().then(total => {
  count.textContent = total.toLocaleString("en");
  label.textContent = total === 1 ? "Question simplified" : "Questions simplified";
}).catch(() => {
  count.textContent = "—";
  label.textContent = "Question count unavailable";
});
