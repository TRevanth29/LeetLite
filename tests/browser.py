"""Run the unpacked MV3 extension on intercepted LeetCode routes in Chromium."""
import json
import os
from pathlib import Path
import tempfile

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
FIXTURE = """
<!doctype html>
<html class="light"><body style="font: 15px system-ui">
<main style="max-width:480px;margin:auto">
  <h2>Practice problem</h2>
  <div data-track-load="description_content">
    <p id="intro">Original description</p>
    <ul><li>A rule</li></ul>
    <p id="example"><strong>Example 1:</strong></p>
    <pre>Example input</pre>
    <p>Constraints:</p>
  </div>
</main></body></html>"""
BASE = "https://leetcode.com/problems/"
errors = []
with tempfile.TemporaryDirectory() as profile, sync_playwright() as pw:
    context = pw.chromium.launch_persistent_context(
        profile, executable_path=os.getenv("CHROMIUM"),
        channel="chromium", headless=True,
        ignore_default_args=["--disable-extensions"],
        args=[f"--disable-extensions-except={ROOT}", f"--load-extension={ROOT}"])
    context.route("https://leetcode.com/**", lambda route: route.fulfill(
        content_type="text/html", body=FIXTURE))
    # Headless Shell lacks extension support. Its optional fixture adapter runs
    # the same packaged scripts with an in-memory runtime message channel.
    if os.getenv("FIXTURE_RUNTIME"):
        data = {str(path.relative_to(ROOT)): json.loads(path.read_text())
                for path in (ROOT / "problems").glob("*.json")}
        shim = """
        const files = """ + json.dumps(data) + """;
        let listener;
        window.chrome ??= {};
        window.chrome.runtime = {
          onMessage:{addListener(fn){listener=fn}},
          getURL(path){return path},
          sendMessage(message){return new Promise(resolve => listener(message,{},resolve))}
        };
        const fetch = async path => ({ok:!!files[path], json:async()=>files[path]});
        """ + (ROOT / "background.js").read_text()
        scripts = (ROOT / "player.js").read_text() + (ROOT / "content.js").read_text()
        style = (ROOT / "styles.css").read_text()
        context.add_init_script("document.addEventListener('DOMContentLoaded', () => {"
            + "const css=document.createElement('style');css.textContent=" + json.dumps(style)
            + ";document.head.append(css);" + shim + scripts + "});")
    page = context.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_viewport_size({"width": 360, "height": 800})
    page.emulate_media(reduced_motion="reduce")
    toggle = page.locator("#leetsimple-toggle")
    host = page.locator("#leetsimple-view")
    intro = page.locator("#intro")
    page.goto("https://leetcode.com/problemset/")
    expect(toggle).to_have_count(0)

    def navigate(slug):
        page.evaluate("(slug) => history.pushState({}, '', '/problems/'+slug+'/description/')", slug)

    n = 0
    for path in sorted((ROOT / "problems").glob("*.json")):
        lesson = json.loads(path.read_text())
        navigate(path.stem)
        expect(toggle).to_have_text("Simplify")
        expect(toggle).to_have_count(1)
        toggle.click()
        expect(intro).to_be_hidden()
        expect(page.locator("#example")).to_be_visible()
        expect(host.locator("section")).to_have_attribute("aria-label", lesson["title"]+" walkthrough")
        for i, step in enumerate(lesson["steps"]):
            if i:
                host.get_by_title("Next step").click()
            expect(host.locator("h3")).to_have_text(step["heading"])
            expect(host.locator(".tile")).to_have_text([str(v) for v in step["values"]])
            expect(host.locator(".fact")).to_have_text(step["fact"])
            assert host.evaluate("""el => [...el.shadowRoot.querySelectorAll('section,.tile,.board')]
                .every(n => n.scrollWidth <= n.clientWidth + 1)"""), (path, i)
            n += 1
        expect(host.get_by_title("Replay")).to_be_visible()
        host.get_by_title("Previous step").click()
        toggle.click()
        expect(intro).to_be_visible()
        expect(host).to_be_hidden()
    print("Checked", n, "steps")
    page.emulate_media(reduced_motion="no-preference")
    page.set_viewport_size({"width": 580, "height": 800})
    page.goto(BASE+"two-sum/description/")
    toggle.click()
    host.locator("select").select_option("2")
    host.get_by_title("Play", exact=True).click()
    expect(host.locator("h3")).to_have_text("Can we use four twice?", timeout=8000)
    host.get_by_title("Pause").click()
    host.locator("input").press("End")
    expect(host.locator(".fact")).to_have_text("Return [1, 3]")
    if os.getenv("SCREENSHOTS"):
        page.wait_for_timeout(600)
        page.screenshot(path="/tmp/lesson.png")
    host.get_by_title("Replay").click()
    expect(host.locator("h3")).to_have_text("Pick two different slots")
    toggle.click()
    toggle.click()
    expect(host.get_by_title("Play", exact=True)).to_be_visible()
    navigate("rotate-image")
    expect(intro).to_be_visible()
    toggle.click()
    host.get_by_title("Next step").click()
    host.get_by_title("Next step").click()
    page.evaluate("document.documentElement.className='dark'")
    expect(host).to_have_class("night")
    if os.getenv("SCREENSHOTS"):
        page.wait_for_timeout(600)
        host.screenshot(path="/tmp/matrix.png")
    page.evaluate("""() => {
      const original = document.querySelector('[data-track-load]');
      const fresh = document.createElement('div');
      fresh.dataset.trackLoad = 'description_content';
      fresh.textContent = 'Unfamiliar markup';
      original.replaceWith(fresh);
    }""")
    expect(toggle).to_have_text("Simplify")
    toggle.click()
    expect(page.locator("[data-track-load]")).to_be_hidden()
    navigate("unknown-problem")
    expect(toggle).to_have_count(0)
    expect(page.locator("[data-track-load]")).to_be_visible()
    page.evaluate("""() => {
      for (const slug of ['two-sum','3sum','sort-colors'])
        history.pushState({}, '', '/problems/'+slug+'/');
    }""")
    toggle.click()
    expect(host.locator("h3")).to_have_text("Read the colour codes")
    expect(toggle).to_have_count(1)
    assert not errors, errors

    print("Navigation, controls and restoration passed")

    # Verify search and links with an actual extension page or a split directory fixture.
    popup = context.new_page()
    if os.getenv("FIXTURE_RUNTIME"):
        popup.set_content((ROOT / "lessons.html").read_text().replace(
            '<script defer src="lessons.js"></script>', ''))
        popup.evaluate("""data => {
          window.chrome ??= {};
          const entries = Object.keys(data).map(path => ({isFile:true, name:path.split('/')[1]}));
          const batches = [entries.slice(0,3), entries.slice(3), []];
          const directory = {createReader: () => ({readEntries: cb => cb(batches.shift())})};
          chrome.runtime = {
            getPackageDirectoryEntry: resolve => resolve({ getDirectory: (p, opts, cb) => cb(directory) }),
            getURL: path => path
          };
          window.fetch = async path => ({json: async () => data[path]});
        }""", data)
        popup.add_script_tag(path=ROOT / "lessons.js")
    else:
        worker = context.service_workers[0] if context.service_workers else context.wait_for_event("serviceworker")
        popup.goto(worker.url.rsplit("/", 1)[0] + "/lessons.html")
    expect(popup.locator("a")).to_have_count(len(list((ROOT / "problems").glob("*.json"))))
    popup.locator("input").fill("two sum")
    expect(popup.locator("a")).to_have_count(1)
    expect(popup.locator("a")).to_have_attribute("href", BASE + "two-sum/description/")
    popup.locator("input").fill("xxxx")
    expect(popup.locator("#status")).to_have_text("No matching lessons")
    context.close()
    print("Lesson catalogue passed")
