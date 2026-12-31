"""Replay an idle gap, restart and task-driven regrowth inside the bundled app."""
from pathlib import Path
from zipfile import ZipFile
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import os
import mimetypes

apk_path = Path(__file__).resolve().parents[1] / 'downloads' / 'Bhavesh-v30.apk'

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
    js=page.evaluate
    page.goto('https://bhavesh.app/index.html')
    js("""state.prefs.theme='dark';applyTheme(true);
      const f=state.forest, M=ForestModel;
      f.since=Date.now()-4*M.DAY;
      for(let i=0;i<2;i++)M.append(f,{id:'test'+i,name:'Daily workout',points:40,type:'workout'},f.since+i*M.DAY);
      saveState()""")
    page.reload()
    def capture(name):
        if os.getenv("CAPTURE"):
            page.screenshot(path='/tmp/'+name+'30.png')
    page.click('#run-shortcut')
    page.wait_for_selector('#life-preview:enabled')
    assert 'Tree dried out' in page.inner_text('#life-next')
    assert js("ForestModel.snapshot(state.forest).xp===80")
    capture('dead')
    page.click('#life-history')
    page.wait_for_selector('.day-log')
    assert page.locator('.day-log .lost').count()==2
    assert 'Day 1 → 0' in page.inner_text('.day-log')
    js("closeModal()")
    page.click('#life-close')
    js("addTodoItem('Complete a task')")
    assert js('ForestModel.snapshot(state.forest).dormant')
    js("toggleTodo(state.todos[0].id)")
    page.reload()
    page.click('#run-shortcut')
    page.wait_for_selector('#life-preview:enabled')
    assert js("ForestModel.snapshot(state.forest).days===1")
    capture('alive')
    page.click('#life-history')
    assert 'Growing back' in page.inner_text('.day-log')
    assert page.locator('.day-log .lost').count()==2
    page.wait_for_timeout(450)
    capture('log')
    assert not errors,errors
    print('Dry tree, loss timeline, adding vs completing, regrowth and reloaded history passed')
    browser.close()
