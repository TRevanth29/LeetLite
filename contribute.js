// Keep the sample in sync with the packaged lesson. Retain a normal link to
// the JSON if the browser cannot prepare the downloadable copy.
const sample = document.querySelector("#sample");
async function prepareExample() {
  const response = await fetch(sample.href);
  if (!response.ok) return;
  const file = await response.blob();
  sample.href = URL.createObjectURL(file);
  sample.download = "example.json";
  sample.textContent = "Download an example JSON file";
}
prepareExample().catch(() => {
  sample.textContent = "Open the example JSON file";
});
