"""Exercise the annual forest preview through the signed Android bundle."""
from pathlib import Path
from zipfile import ZipFile
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import os
import mimetypes

apk_path = Path(os.getenv("APP_APK", Path(__file__).resolve().parents[1] / "downloads" / "Bhavesh.apk"))

with sync_playwright() as pw, ZipFile(apk_path) as apk:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={'width':360,'height':800}, is_mobile=True, has_touch=True,
                            service_workers='block')
    page.set_default_timeout(35000)
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))

    def serve(route):
        path='assets'+urlparse(route.request.url).path
        if path not in apk.namelist():
            return route.abort()
        route.fulfill(body=apk.read(path),content_type=mimetypes.guess_type(path)[0] or "application/octet-stream")

    page.route("**/*",serve)
    page.on('console',lambda msg: errors.append(msg.text) if 'Shader Error' in msg.text else None)
    page.goto("https://bhavesh.app/index.html")
    js=page.evaluate
    def capture(name):
        if os.getenv("CAPTURE"):
            page.screenshot(path='/tmp/year-'+name+'.png')
    # A real completion day including a recheck, followed by a restart.
    js("""state.prefs.theme='dark';applyTheme(true);
          addTodoItem('Morning walk');toggleTodo(state.todos[0].id);
          toggleTodo(state.todos[0].id);toggleTodo(state.todos[0].id);
          addTodoItem('Read');toggleTodo(state.todos[0].id);
          saveState(ForestModel.challengeDay({name:'Test',start:todayISO(),days:1,tasks:['A'],log:{0:[0]}},0))""")
    page.reload()
    page.click('#run-shortcut')
    page.wait_for_selector('#life-preview:enabled')
    assert js("document.querySelector('.life-score strong').innerText==='Day 1'")
    assert js("forest.info().targets.length===1")
    capture('live')
    print('One growth day after multiple completions, recheck and reload')
    js("""forest.zoom(1);window.live=JSON.stringify(state.forest);window.stored=localStorage.getItem(STORAGE_KEY);
          window.coords=forest.info().targets;window.begin=performance.now()""")
    page.click('#life-preview')
    assert js("forest.info().targets.length===64")
    assert page.locator('#life-return').is_visible()
    capture('preview')
    assert js("document.querySelectorAll('canvas').length===1")
    js("forest.zoom(-1)")
    page.wait_for_function("document.querySelector('#life-future').hidden",timeout=35000)
    elapsed=js('performance.now()-begin')
    print('Preview returned automatically in', round(elapsed/1000,2),'seconds including rendering')
    assert elapsed>=9900
    assert js("live===JSON.stringify(state.forest)&&stored===localStorage.getItem(STORAGE_KEY)")
    assert js("JSON.stringify(coords)===JSON.stringify(forest.info().targets)")
    print('Original view, forest health and stored logs intact')
    js("""document.querySelector('#life-preview').click();
       if(document.querySelector('#life-future').hidden) throw Error('Preview did not open');
       document.querySelector('#life-return').click()""")
    assert page.locator('#life-preview').is_visible()
    js("forest.preview();forest.close()")
    assert js("!!document.querySelector('.life.exploring:not(.previewing)')&&forest.info().targets.length===1")
    js("forest.history();forest.scrub(0)")
    assert js("document.querySelector('#life-preview').disabled")
    js("forest.live();forest.journal()")
    assert 'Day 1 of 365' in page.inner_text('.forest-sheet')
    js("closeModal()")
    for width,height in [(320,640),(412,860),(800,360)]:
        page.set_viewport_size({'width':width,'height':height})
        assert js("""() => {const r=document.querySelector('#life-preview').getBoundingClientRect();
            return r.height>=44&&r.right<=innerWidth&&document.elementFromPoint(r.x+10,r.y+15).closest('#life-preview')!==null}""")
    js("forest.preview();forest.expand(false);forest.explore()")
    assert js("live===JSON.stringify(state.forest)&&!document.querySelector('.previewing')")
    print('Manual return, Back, replay, narrow and landscape layouts, close and reopen passed')
    assert not errors,errors
    browser.close()
