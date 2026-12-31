"""Exercise offline guide completion from packaged assets."""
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
    js("state.prefs.theme='dark';applyTheme(true);navigate('books')")
    page.wait_for_selector('#gr-list')
    assert page.locator('#gr-list button').count()==47
    assert js("readingList.every(r=>r.length===9)&&new Set(readingList.map(r=>r[0])).size===47")
    page.wait_for_timeout(450)
    page.screenshot(path='/tmp/shelf30.png')
    page.fill('.gr-shelf input','James Clear')
    page.click('#gr-list button:visible')
    done=page.locator('#gr-done')
    assert done.is_disabled()
    page.screenshot(path='/tmp/page30.png')
    def bottom():
        js("document.querySelector('#gr-reader article').scrollTop=9999")
        page.wait_for_function("!document.querySelector('#gr-done').disabled")
    bottom()
    js("window.original=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('Quota')};true")
    done.click()
    assert js("state.forest.log.length")==0 and done.is_enabled()
    js("Storage.prototype.setItem=window.original;const d=document.querySelector('#gr-done');d.click();d.click()")
    assert done.is_disabled() and js('state.forest.log.length')==1
    bottom()
    done.click()
    page.reload()
    js("navigate('books')")
    page.wait_for_selector('.gr-score')
    assert page.locator('.gr-score b').all_text_contents()==['1','20','10']
    page.click('#gr-list button:first-child')
    done.click()
    done.click()
    assert js('state.forest.log.length')==2
    for w,h in [(320,640),(412,892),(800,360)]:
        page.set_viewport_size(dict(width=w,height=h))
        assert js("""readingList.every(([id])=>[0,1].every(n=>{
          guides.open(id,n)
          const a=document.querySelector('#gr-reader article')
          return a.scrollWidth<=a.clientWidth && a.clientHeight>0 && document.querySelector('#gr-done').getBoundingClientRect().bottom<=innerHeight
        }))""")
    assert not errors,errors
    print('Guide page sizes, lock, retry, duplicate protection, reload and rewards passed')
    browser.close()
