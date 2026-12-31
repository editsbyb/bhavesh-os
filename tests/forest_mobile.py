"""Offline APK smoke test. Chromium simulates Android's local asset host and JS bridge."""
import mimetypes
import os
from pathlib import Path
from urllib.parse import urlparse
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

DOWNLOADS = Path(__file__).resolve().parents[1] / "downloads"
HOST = "https://bhavesh.app/"


def exercise(browser, previous, current):
    apk = previous
    page = browser.new_page(viewport={"width": 360, "height": 800},
                            has_touch=True, is_mobile=True, service_workers="block")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def offline(route):
        url = route.request.url
        path = "assets" + urlparse(url).path
        if not url.startswith(HOST) or path not in apk.namelist():
            route.abort()
            return
        mime = mimetypes.guess_type(path)[0] or "application/octet-stream"
        route.fulfill(body=apk.read(path), content_type=mime)

    page.route("**/*", offline)
    page.add_init_script("""
        window.AndroidBridge = {
          setNativeTheme(){}, secure(){}, quiet(){}, sleepTimer(){},
          forestWarnings(a,b){window.care=[a,b]},
          shareForest(jpeg){window.shot=atob(jpeg)}
        };
    """)
    js = page.evaluate
    page.goto(HOST + "index.html")
    js("addTodoItem('Edit the reel')")
    apk = current
    page.reload()
    assert js("!forest.info() && !document.querySelector('#life') && !!document.querySelector('.run-banner')")
    assert js("state.todos[0].text === 'Edit the reel' && !state.forest.log.length")
    assert not page.locator("#home-kind").count()
    page.fill("#todo-input", "Brand film")
    page.get_by_text("Add", exact=True).first.click()
    assert js("!state.forest.log.length")
    js("toggleTodo(state.todos[0].id)")
    assert js("state.forest.log.length") == 0
    js("toggleTodo(state.todos[0].id);toggleTodo(state.todos[0].id);toggleTodo(state.todos[1].id)")
    page.reload()
    assert js("!forest.info() && !document.querySelector('#life') && !!document.querySelector('.run-banner')")
    assert js("state.forest.log.length") == 0
    assert js("!state.forest.log.length")

    page.locator("#dock button").nth(3).click()
    assert js("currentRoute==='challenge' && !document.querySelector('.modal-sheet')")
    page.fill('[name="title"]', "My editing comeback")
    page.get_by_text("14 days", exact=True).click()
    page.fill('[name="tasks"]', "Pick a sound\nMake a rough cut\nAdd captions\nExport a reel\nPost the edit")
    page.get_by_text("Start challenge", exact=True).click()
    for i in (0, 2):
        page.locator(".day-items button").nth(i).click()
    assert page.locator(".score-main strong").inner_text()=="40%"
    assert page.locator(".filled").count()==2
    page.locator(".day-items button").nth(2).click()
    page.locator(".day-items button").nth(2).click()
    assert js("state.forest.log.length===0")
    page.reload()
    page.locator("#dock button").nth(3).click()
    assert page.locator(".filled").count()==2
    for i in (1, 3, 4):
        page.locator(".day-items button").nth(i).click()
    page.wait_for_selector(".day-items button:disabled")
    assert page.locator(".score-main strong").inner_text()=="100%"
    assert js("state.forest.log.length===1 && ForestModel.snapshot(state.forest).days===1")
    print("Challenge page, ticks, persistence, duplicate protection and daily lock passed.")
    page.locator("#dock button").first.click()
    # Reach the mature forest without waiting months. This state exists only in this test profile.
    js("""const f=state.forest=ForestModel.migrate({todos:[],studio:{sessions:[]}},Date.now());
          f.since=Date.now()-364*ForestModel.DAY;
          for(let i=0;i<365;i++)ForestModel.append(f,{id:'day:'+ForestModel.day(f.since+i*ForestModel.DAY),date:ForestModel.day(f.since+i*ForestModel.DAY),name:'Milestone',type:'challenge'},
            f.since+i*ForestModel.DAY);
          forest.explore()""")
    page.wait_for_function("forest.info()?.targets.length > 50")
    canvas = page.locator("#forest-stage canvas")
    rect = canvas.bounding_box()
    cx, cy = rect["x"] + rect["width"]/2, rect["y"] + rect["height"]/2
    # Dispatch actual touch contacts through Chromium's input system.
    session = page.context.new_cdp_session(page)

    def pinch(kind, radius):
        points = [{"id": i, "x": cx + side*radius, "y": cy}
                  for i, side in enumerate((-1, 1))] if radius else []
        session.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})

    before = js("forest.info().targets[0][0]")
    pinch("touchStart", 42)
    pinch("touchMove", 56)
    pinch("touchMove", 90)
    pinch("touchEnd", 0)
    after = js("forest.info().targets[0][0]")
    assert abs(after) > abs(before) * 1.2, (before, after)
    js("forest.zoom(0);forest.share()")
    assert js("shot.length>10000 && shot.charCodeAt(0)===255 && shot.charCodeAt(1)===216")
    x, y, _ = js("forest.info().targets[0]")
    page.touchscreen.tap(cx + x*rect["width"]/2, cy - y*rect["height"]/2)
    page.locator("#life-card").wait_for()
    assert "Milestone" in page.locator("#life-card").inner_text()
    js("forest.history();forest.scrub(0)")
    assert js("forest.info().targets.length") == 1
    js("forest.live();forest.expand(false);navigate('notes')")
    frames = js("forest.info().frames")
    page.wait_for_timeout(500)
    assert js("forest.info().frames") == frames
    assert page.locator("#dock span").all_text_contents() == ["Home","Notes","To-Do","Challenge","Money"]
    for width in (320,360,412):
        page.set_viewport_size({"width":width,"height":800})
        assert js("Array.from(document.querySelectorAll('#dock button')).every(b=>b.scrollWidth<=b.clientWidth+1)")
    page.locator("#dock button").nth(3).click()
    page.wait_for_selector("#app .day-score")
    page.wait_for_timeout(450)
    page.locator("#dock button").last.click()
    assert js("currentRoute==='money'")
    page.locator("#run-shortcut").click()
    page.wait_for_selector(".exploring canvas")
    page.locator("#life-close").click()
    assert js("currentRoute==='money' && !document.querySelector('#life')")
    page.locator("#dock button").first.click()
    page.locator("#run-shortcut").click()
    page.wait_for_selector(".exploring canvas")
    page.locator("#life-close").click()
    assert js("!document.querySelector('#forest-home canvas')")
    assert not errors, errors
    print("Saved data, challenge growth, pinch, JPEG, picking, timelapse and pause passed.")


if __name__ == "__main__":
    current = Path(os.getenv("APP_APK", DOWNLOADS / "Bhavesh.apk"))
    # A prior build is optional. Without one this checks a same-build restart.
    previous = Path(os.getenv("PREVIOUS_APK", current))
    with sync_playwright() as pw, ZipFile(previous) as old, ZipFile(current) as new:
        chromium = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                      args=["--enable-unsafe-swiftshader"])
        try:
            exercise(chromium, old, new)
        finally:
            chromium.close()
