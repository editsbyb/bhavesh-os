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
    if not js('state.forest.warnings'):
        assert js("care[0]===0&&care[1]===0")
    js("forest.option('warnings',true)")
    assert js("care[1]-care[0]") == 86400000
    js("forest.option('warnings',false)")
    assert js("care[0]===0&&care[1]===0")

    js("""window.sounds=[];const A=window.Audio;
        window.Audio=function(src){let a=new A(src);sounds.push(a);return a};
        window.base=JSON.stringify({...state.forest, log:[]});""")
    for days, key in [(0,'orbit'),(1,'sprout'),(14,'canopy'),(60,'grove'),(100,'river'),(240,'fauna')]:
        js("""days=>{
            const f=state.forest=JSON.parse(base);
            f.ambience=days>0;
            f.since=Date.now()-Math.max(0,days-1)*ForestModel.DAY;
            for(let n=0;n<days;n++)ForestModel.append(f,{id:'day:'+ForestModel.day(f.since+n*ForestModel.DAY),date:ForestModel.day(f.since+n*ForestModel.DAY),type:'challenge',name:'Test'},f.since+n*ForestModel.DAY);
        }""",days)
        page.locator('#run-shortcut').click()
        if not days:
            assert js("sounds.length===0")
            page.locator("#life-sound").click()
        page.wait_for_function("sounds.at(-1)?.currentTime>.09 && !sounds.at(-1).paused")
        assert js("sounds.at(-1).dataset.scene")==key, (days,js('sounds.at(-1).src'))
        assert js("sounds.filter(a=>!a.paused).length===1")
        assert js("state.forest.ambience")
        if key=='fauna':
            page.locator("#life-sound").click()
            assert js("sounds.at(-1).paused && !state.forest.ambience")
        page.locator("#life-close").click()
        assert js("sounds.every(a=>a.paused) && !document.querySelector('#life')")
        print("Playback and stop passed", key)
    assert not errors,errors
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
