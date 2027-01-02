"""Verify every English section and saved position in the signed Android bundle."""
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
    js("navigate('books')")
    page.wait_for_selector('.insight')
    assert page.locator('.insight').count()==20
    assert page.locator('.gr-shelf').count()==1
    assert not js("""[...document.querySelectorAll('.insight .book-jacket')].filter(x=>x.scrollHeight>x.clientHeight+1).map(x=>x.innerText)""")
    page.screenshot(path='/tmp/shelf41.jpg')
    count=0
    for i in range(20):
        js('insights.open('+str(i)+')')
        n=page.locator('.insight-reader option').count()
        assert n>=5
        for k in range(n):
            assert len(page.inner_text('.insight-reader p'))>90
            assert js("document.querySelector('.insight-reader').scrollWidth<=innerWidth")
            js("document.querySelector('.insight-foot button:last-child').click()")
            count+=1
    page.reload()
    js("navigate('books')")
    page.fill('.book-search','deep work')
    assert page.locator('.book-tile:visible').count()==1
    page.click('.insight:visible')
    assert page.input_value('.insight-reader select')=='7'
    page.screenshot(path='/tmp/read41.jpg')
    assert not errors,errors
    print('PASS',count,'sections and resume')
