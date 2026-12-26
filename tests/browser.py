"""Run the unpacked MV3 extension on intercepted LeetCode routes in Chromium."""
import base64
import json
import os
from pathlib import Path
import shutil
from urllib.parse import quote, urlsplit
import tempfile

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
FIXTURE = """
<!doctype html>
<html class="light"><head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  * { box-sizing:border-box }
  body { margin:0; font:14px/1.5 Helvetica,Arial,sans-serif; color:#262626; }
  .dark body { background:#262626; color:#eff1f6 }
  main { max-width:600px; margin:auto; padding:20px 16px; display:flex; flex-direction:column; gap:16px }
  h2 { font-size:24px; line-height:32px; margin:0 }
  #actions { display:flex; gap:4px }
  #actions div { display:inline-flex; align-items:center; gap:4px; padding:4px 8px; font:12px/16px Arial;
    white-space:nowrap; border-radius:99px; background:rgba(0,0,0,.06) }
  .dark #actions div { background:rgba(255,255,255,.1) }
  #actions div:first-child { color:#168c89 }
  .dark #actions div:first-child { color:#3bd7c0 }
  p { margin:0 }
</style>
</head><body>
<main>
  <h2>1. Two Sum</h2>
  <div id="actions">
    <div>Easy</div>
    <div><svg width="14" height="14" viewBox="0 0 16 16" stroke="currentColor" fill="none"><path d="M2 2h6l6 6-6 6-6-6Z"/><circle cx="5.5" cy="5.5" r="1"/></svg>Topics</div>
    <div><svg width="14" height="14" viewBox="0 0 16 16" stroke="#ce9133" fill="none"><rect x="3" y="7" width="10" height="7" rx="1"/><path d="M5 7V5a3 3 0 1 1 6 0v2"/></svg>Companies</div>
    <div id="hint"><svg width="14" height="14" viewBox="0 0 16 16" stroke="currentColor" fill="none"><path d="M6 12C6 9 3 9 3 6a5 5 0 1 1 10 0c0 3-3 3-3 6ZM6 14h4"/></svg>Hint</div>
  </div>
  <div><div><div data-track-load="description_content">
    <p id="intro">Original description</p>
    <ul><li>A rule</li></ul>
    <p id="example"><strong>Example 1:</strong></p>
    <pre>Example input</pre>
    <p>Constraints:</p>
  </div></div></div>
</main></body></html>"""
BASE = "https://leetcode.com/problems/"
errors = []
with tempfile.TemporaryDirectory() as temp, sync_playwright() as pw:
    # Install a disposable copy so we can add a lesson while the tab is open.
    profile = Path(temp) / "profile"
    extension = shutil.copytree(ROOT, Path(temp) / "extension",
                                ignore=shutil.ignore_patterns(".git", "node_modules", ".venv"))
    context = pw.chromium.launch_persistent_context(
        profile, accept_downloads=True, executable_path=os.getenv("CHROMIUM"),
        channel="chromium", headless=True,
        ignore_default_args=["--disable-extensions"],
        args=[f"--disable-extensions-except={extension}", f"--load-extension={extension}"])
    context.route("https://leetcode.com/**", lambda route: route.fulfill(
        content_type="text/html", body=FIXTURE))
    # Headless Shell lacks extension support. Its optional fixture adapter runs
    # the same packaged scripts with an in-memory runtime message channel.
    if os.getenv("FIXTURE_RUNTIME"):
        data = {str(path.relative_to(ROOT)): json.loads(path.read_text())
                for path in (ROOT / "problems").glob("*.json")}
        data["player.css"] = (ROOT / "player.css").read_text()
        data["icons/leetkit.webp"] = "data:image/webp;base64," + base64.b64encode(
            (ROOT / "icons/leetkit.webp").read_bytes()).decode()
        shim = """
        const files = """ + json.dumps(data) + """;
        window.fixtureFiles = files;
        let listener;
        window.chrome ??= {};
        window.chrome.runtime = {
          onMessage:{addListener(fn){listener=fn}},
          getURL(path){return path.endsWith(".webp") ? files[path] : path},
          sendMessage(message){return new Promise(resolve => listener(message,{},resolve))}
        };
        const fetch = async path => ({ok:!!files[path], status:files[path]?200:404,
          json:async()=>files[path],text:async()=>files[path]});
        """ + (ROOT / "background.js").read_text()
        scripts = (ROOT / "player.js").read_text() + (ROOT / "content.js").read_text()
        style = (ROOT / "styles.css").read_text()
        context.add_init_script("if (location.hostname === 'leetcode.com') document.addEventListener('DOMContentLoaded', () => {"
            + "const css=document.createElement('style');css.textContent=" + json.dumps(style)
            + ";document.head.append(css);" + shim + scripts + "});")
    page = context.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_viewport_size({"width": 300, "height": 800})
    page.emulate_media(reduced_motion="reduce")
    toggle = page.locator("#leetlite-toggle")
    host = page.locator("#leetlite-view")
    back = host.get_by_role("button", name="Back", exact=True)
    forward = host.get_by_role("button", name="Next", exact=True)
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
        expect(page.locator("#hint + #leetlite-toggle svg")).to_have_count(1)
        toggle.click()
        expect(intro).to_be_hidden()
        expect(page.locator("#example")).to_be_visible()
        expect(host.locator("section")).to_have_attribute("aria-label", lesson["title"]+" walkthrough")
        expect(host.locator("button")).to_have_text(["Back", "Next"])
        expect(host.locator("input, select, audio")).to_have_count(0)
        expect(back).to_be_disabled()
        back.press("Enter")
        for i, step in enumerate(lesson["steps"]):
            if i:
                forward.click()
            expect(host.locator(".counter")).to_have_text(f"Step {i+1} of {len(lesson['steps'])}")
            expect(host.locator("h3")).to_have_text(step["heading"])
            expect(host.locator(".tile")).to_have_text([str(v) for v in step["values"]])
            expect(host.locator(".fact")).to_have_text(step["fact"])
            assert host.evaluate("""el => [...el.shadowRoot.querySelectorAll('section,.tile,.board')]
                .every(n => n.scrollWidth <= n.clientWidth + 1)"""), (path, i)
            assert page.evaluate("""() => document.documentElement.scrollWidth <= innerWidth &&
                [...document.querySelector('#leetlite-view').shadowRoot.querySelectorAll('button'),
                document.querySelector('#leetlite-toggle')].every(n =>
                getComputedStyle(n).whiteSpace === 'nowrap' && n.scrollWidth <= n.clientWidth + 1)"""), (path, i)
            n += 1
        expect(forward).to_be_disabled()
        forward.press("Enter")
        expect(host.locator("h3")).to_have_text(lesson["steps"][-1]["heading"])
        for step in reversed(lesson["steps"][:-1]):
            back.click()
            expect(host.locator("h3")).to_have_text(step["heading"])
            expect(host.locator(".tile")).to_have_text([str(v) for v in step["values"]])
        expect(back).to_be_disabled()
        toggle.click()
        expect(intro).to_be_visible()
        expect(host).to_be_hidden()
    print("Checked", n, "steps")
    toggle.click()
    forward.click()
    assert host.evaluate("el => el.shadowRoot.getAnimations().length === 0")
    page.emulate_media(reduced_motion="no-preference")
    page.set_viewport_size({"width": 580, "height": 800})
    page.goto(BASE+"two-sum/description/")
    expect(toggle).to_be_visible()
    page.keyboard.press("Tab")
    expect(toggle).to_be_focused()
    assert toggle.evaluate("el=>getComputedStyle(el).outlineStyle !== 'none'")
    if os.getenv("SCREENSHOTS"):
        page.screenshot(path="/tmp/toggle.png")
    page.keyboard.press("Enter")
    expect(toggle).to_have_text("Show Original")
    expect(toggle).to_be_focused()
    page.set_viewport_size({"width": 240, "height": 640})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.set_viewport_size({"width": 580, "height": 800})
    # A moving header may be hydrated, replaced, or lack Hint altogether.
    page.evaluate("document.querySelector('#hint').remove()")
    expect(page.locator("#actions > #leetlite-toggle")).to_have_count(1)
    page.evaluate("""() => {
      const hint = document.createElement("div");
      hint.id = "hint";
      hint.innerHTML = "<span>Hint</span>";
      document.querySelector('#actions').append(hint);
    }""")
    expect(page.locator("#hint + #leetlite-toggle")).to_have_count(1)
    expect(host).to_be_visible()
    page.evaluate("document.querySelector('#actions').remove()")
    expect(page.locator("#leetlite-toggle[data-fallback]")).to_be_visible()
    page.evaluate("""() => {
        const row = document.createElement('div');
        row.id = "actions";
        document.querySelector('h2').after(row);
        row.innerHTML = '<div>Topics</div><div id="hint">Hint</div>';
    }""")
    expect(page.locator("#hint + #leetlite-toggle")).to_be_visible()
    expect(host).to_be_visible()
    page.goto(BASE+"two-sum/description/")
    toggle.click()
    forward.press("Enter")
    expect(host.locator("h3")).to_have_text("Can we use four twice?")
    forward.press("Enter")
    expect(host.locator(".fact")).to_have_text("3 + 5 = 8")
    if os.getenv("SCREENSHOTS"):
        page.locator("h2").click()
        page.wait_for_timeout(350)
        page.screenshot(path="/tmp/lesson.png")
    toggle.click()
    toggle.click()
    expect(host.locator(".counter")).to_have_text("Step 3 of 4")
    forward.press("Enter")
    expect(forward).to_be_focused()
    expect(host.locator(".fact")).to_have_text("Return [1, 3]")
    back.press("Enter")
    expect(host.locator(".counter")).to_have_text("Step 3 of 4")
    navigate("rotate-image")
    expect(intro).to_be_visible()
    toggle.click()
    forward.click()
    # Measure one manual step with moving tiles.
    motion = host.evaluate("""async el => {
        const root = el.shadowRoot;
        const frame = () => new Promise(requestAnimationFrame);
        await frame();
        root.querySelector('.next').click();
        const moves = root.getAnimations().filter(a => a.effect.target.matches('.tile')).length;
        const frames = [];
        do { frames.push(await frame()); } while (root.getAnimations().length && frames.length < 90);
        return {moves, frames};
    }""")
    frames = motion["frames"]
    if motion["moves"] and len(frames) >= 3:
        gaps = [end-start for start, end in zip(frames, frames[1:])]
        print(f'Rotation measured {1000*len(gaps)/sum(gaps):.1f} FPS, longest frame {max(gaps):.1f} ms')
    else:
        print("Motion skipped by the frame budget guard")
    if os.getenv("FIXTURE_RUNTIME"):
        # Simulate a slow device. The frame guard must cancel the whole transition.
        stopped = host.evaluate("""async el => {
            const root = el.shadowRoot;
            const original = window.requestAnimationFrame;
            let stamp = 0;
            window.requestAnimationFrame = cb => original(() => cb(stamp += 60));
            try {
                root.querySelector('.back').click();
                await new Promise(resolve => original(() => original(() => original(resolve))));
                const done = !root.getAnimations().length;
                root.querySelector('.next').click();
                return done && !root.getAnimations().length;
            } finally { window.requestAnimationFrame = original; }
        }""")
        assert stopped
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
    expect(toggle).to_have_text("Simplify")
    toggle.press("Enter")
    expect(toggle).to_have_text("Dismiss")
    expect(toggle).to_have_attribute("aria-expanded", "true")
    expect(page.locator("[data-track-load]")).to_be_visible()
    expect(host.get_by_role("status")).to_have_text("Sorry, not available. You’re on your own!")
    host.locator("img").evaluate("el => el.decode()")
    contribute = host.get_by_role("link", name="Contribute simplified version", exact=False)
    expect(contribute).to_have_attribute("href", "https://github.com/TRevanth29/LeetLite")
    expect(contribute).to_have_attribute("target", "_blank")
    page.keyboard.press("Tab")
    expect(contribute).to_be_focused()
    assert contribute.evaluate("el => getComputedStyle(el).outlineStyle !== 'none'")
    for theme, width in [("dark", 580), ("light", 240)]:
        page.evaluate("theme => document.documentElement.className = theme", theme)
        page.set_viewport_size({"width": width, "height": 640})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert contribute.evaluate("el => getComputedStyle(el).whiteSpace === 'nowrap'")
    toggle.click()
    expect(host).to_be_hidden()
    expect(toggle).to_have_attribute("aria-expanded", "false")
    # A contribution for the same URL must work without a second support list.
    added = extension / "problems" / "unknown-problem.json"
    lesson = json.loads((ROOT / "problems" / "two-sum.json").read_text())
    lesson["title"] = "New contribution"
    added.write_text(json.dumps(lesson))
    if os.getenv("FIXTURE_RUNTIME"):
        page.evaluate("data => window.fixtureFiles['problems/unknown-problem.json'] = data", lesson)
    toggle.click()
    expect(host.locator("section")).to_have_attribute("aria-label", "New contribution walkthrough")
    expect(host.locator(".leetlite-missing")).to_have_count(0)
    expect(page.locator("[data-track-load]")).to_be_hidden()
    added.unlink()
    print("Missing lesson, contribution link and newly added lesson passed")
    page.set_viewport_size({"width": 580, "height": 800})
    page.evaluate("""() => {
      for (const slug of ['two-sum','3sum','sort-colors'])
        history.pushState({}, '', '/problems/'+slug+'/');
    }""")
    toggle.click()
    expect(host.locator("h3")).to_have_text("Read the colour codes")
    expect(toggle).to_have_count(1)
    assert not errors, errors

    print("Navigation, controls and restoration passed")

    # Exercise the packaged popup, including directories returned in batches.
    popup = context.new_page()
    popup.on("pageerror", lambda error: errors.append(str(error)))
    popup.set_viewport_size({"width": 292, "height": 440})
    files = sorted(path.name for path in (ROOT / "problems").glob("*.json"))
    if os.getenv("FIXTURE_RUNTIME"):
        # Serve the packaged assets with a shared origin so the JSON download
        # uses the same browser behaviour as an extension page.
        def serve_asset(route):
            asset = (ROOT / urlsplit(route.request.url).path.lstrip("/")).resolve()
            if asset.is_relative_to(ROOT) and asset.is_file():
                route.fulfill(path=asset)
            else:
                route.abort()

        context.route("https://leetlite.test/**", serve_asset)
        popup_url = "https://leetlite.test/lessons.html"
        popup.add_init_script("""
          const params = new URLSearchParams(location.search);
          const files = JSON.parse(params.get("files") || "[]");
          const entries = files.map(name => ({name, isFile: true}));
          entries.push({name: "README.md", isFile: true}, {name: "sub.json", isFile: false});
          const batches = [entries.slice(0, 3), entries.slice(3), []];
          const folder = {createReader: () => ({readEntries: cb => cb(batches.shift())})};
          window.chrome ??= {};
          chrome.runtime = {getPackageDirectoryEntry: cb => cb({
            getDirectory: (path, opts, ok, fail) =>
              path === 'problems' && !params.has("fail") ? ok(folder) : fail(new Error())
          })};
        """)

        def fixture(names):
            return popup_url + "?files=" + quote(json.dumps(names))

        popup.goto(fixture(files))
    else:
        worker = context.service_workers[0] if context.service_workers else context.wait_for_event("serviceworker")
        popup.goto(worker.url.rsplit("/", 1)[0] + "/lessons.html")
    expect(popup.locator("h1")).to_have_text("LeetLite")
    expect(popup).to_have_title("LeetLite")
    expect(popup.locator("#count")).to_have_text(str(len(files)))
    expect(popup.locator("#label")).to_have_text("Questions simplified")
    expect(popup.locator("a")).to_have_count(1)
    expect(popup.locator("nav, ul, ol, input")).to_have_count(0)
    assert popup.locator("img").evaluate("el => el.complete && el.naturalWidth === 128")
    link = popup.get_by_role("link", name="Contribute")
    expect(link).to_have_attribute("href", "contribute.html")
    for theme in ["light", "dark"]:
        popup.emulate_media(color_scheme=theme)
        for width in [240, 292]:
            popup.set_viewport_size({"width": width, "height": 440})
            assert popup.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert link.evaluate("el => el.scrollWidth <= el.clientWidth")
        if os.getenv("SCREENSHOTS"):
            popup.locator("body").screenshot(path=f"/tmp/popup-{theme}.png")
    popup.keyboard.press("Tab")
    expect(link).to_be_focused()
    assert link.evaluate("el => getComputedStyle(el).outlineStyle !== 'none'")
    with context.expect_page() as opened:
        link.click()
    guide = opened.value
    expect(guide).to_have_title("Contribute to LeetLite")
    expect(guide.locator("a.action")).to_have_attribute(
        "href", "https://github.com/TRevanth29/LeetLite/blob/main/CONTRIBUTING.md")
    with guide.expect_download() as downloaded:
        guide.locator("a[download]").click()
    assert json.loads(downloaded.value.path().read_text())["title"] == "Two Sum"
    guide.close()
    if os.getenv("FIXTURE_RUNTIME"):
        popup.goto(fixture(files + ["new-lesson.json"]))
        expect(popup.locator("#count")).to_have_text(str(len(files) + 1))
        popup.goto(fixture(files[:1]))
        expect(popup.locator("#label")).to_have_text("Question simplified")
        popup.goto(fixture([]))
        expect(popup.locator("#count")).to_have_text("0")
        popup.goto(popup_url + "?fail")
        expect(popup.locator("#label")).to_have_text("Question count unavailable")
        expect(link).to_be_visible()
    assert not errors, errors
    context.close()
    print("Popup count, layout, focus and contribution guide passed")
