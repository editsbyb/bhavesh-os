"""Verify every Hinglish section and saved position in the signed Android bundle."""
from pathlib import Path
from zipfile import ZipFile
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import os
import mimetypes

if not os.getenv("BOOKS_APK"):
    print("Set BOOKS_APK to the signed APK.")
    raise SystemExit(0)
apk_path = Path(os.environ["BOOKS_APK"])

with sync_playwright() as pw, ZipFile(apk_path) as apk:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={'width':320,'height':800}, is_mobile=True, has_touch=True,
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
    js("navigate('books')")
    page.wait_for_selector('.insight')
    assert page.locator('.insight').count()==20
    assert page.locator('.gr-shelf').count()==1
    assert not js("""[...document.querySelectorAll('.insight .book-jacket')].filter(x=>x.scrollHeight>x.clientHeight+1).map(x=>x.innerText)""")
    page.screenshot(path='/tmp/shelf44.jpg')
    js("Promise.all([...document.querySelectorAll('.insight img')].map(i=>{i.loading='eager';return i.decode()}))")
    count=0
    for i in range(20):
        js('insights.open('+str(i)+')')
        count+=page.locator('.guide-body h2').count()
        assert not page.locator('.insight-reader select').count()
        assert js(r"""(()=>{const a=document.querySelector('.insight-reader article')
            return a.scrollWidth<=a.clientWidth && a.scrollHeight>2*a.clientHeight &&
            !/skool|book passages|English \/ Hinglish/i.test(a.innerText)})()"""),i
        assert js("insights.back()")
    assert count==146
    page.locator('.insight').nth(3).click()
    page.wait_for_timeout(250)
    page.screenshot(path='/tmp/reader44.jpg')
    page.locator('.listen').click()
    page.locator('.sounds button').first.click()
    page.wait_for_selector('.sounds [aria-pressed=true]')
    page.locator('.stop').click()
    page.locator('.listen').click()
    pos="document.querySelector('.insight-reader article').scrollTop"
    js(pos+"=1718")
    page.locator('.insight-reader .exit').click()
    page.reload()
    js("navigate('books')")
    page.locator('.insight').nth(3).click()
    page.wait_for_timeout(200)
    assert abs(js(pos)-1718)<4,js(pos)
    assert not errors,errors
    browser.close()
    print('20 guides, 146 sections, audio buttons, restart and resume passed')
