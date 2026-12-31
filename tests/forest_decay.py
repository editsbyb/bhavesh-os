"""Replay an idle gap, restart and challenge-driven regrowth inside the bundled app."""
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
    js=page.evaluate
    page.goto('https://bhavesh.app/index.html')
    js("""state.prefs.theme='dark';applyTheme(true);
      const f=state.forest, M=ForestModel;
      f.since=Date.now()-4*M.DAY;
      for(let i=0;i<2;i++)M.append(f,M.challengeDay({name:'Walk',start:M.day(f.since),days:2,tasks:['A'],log:{0:[0],1:[0]}},i),f.since+i*M.DAY);
      saveState()""")
    page.reload()
    assert js("ForestModel.snapshot(state.forest).days===2 && ForestModel.snapshot(state.forest).health<100")
    js("addTodoItem('No growth');toggleTodo(state.todos[0].id)")
    assert js("state.forest.log.length===2")
    page.click('#run-shortcut')
    page.wait_for_selector('#life-preview:enabled')
    page.click('#life-history')
    page.wait_for_selector('.day-log')
    assert 'Walk' in page.inner_text('.day-log')
    assert not errors,errors
    browser.close()
