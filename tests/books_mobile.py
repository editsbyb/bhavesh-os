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
    page.screenshot(path='/tmp/shelf41.jpg')
    js("Promise.all([...document.querySelectorAll('.insight img')].map(i=>{i.loading='eager';return i.decode()}))")
    count=0
    for i in range(20):
        js('insights.open('+str(i)+')')
        n=page.locator('.insight-reader option').count()
        assert n>=5
        for k in range(n):
            en=page.locator('.insight-reader p').first.inner_text()
            assert len(en)>90
            js("document.querySelectorAll('.read-tools>div button')[1].click()")
            hi=page.locator('.insight-reader p').first.inner_text()
            assert len(hi)>80 and hi!=en,(i,k,hi)
            js("document.querySelector('.read-tools>div button').click()")
            assert page.locator('.insight-reader p').first.inner_text()==en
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
    page.click('.listen')
    for j in range(3):
        page.locator('.sounds button').nth(j).click()
        page.wait_for_selector('.sounds [aria-pressed=true]')
        page.wait_for_timeout(350)
        assert 'unavailable' not in page.inner_text('.read-tools')
    page.click('.insight-foot button:first-child')
    assert page.inner_text('.listen')=='♫ 12 Hz'
    page.click('.stop')
    assert page.inner_text('.listen')=='♫ Focus'
    page.click('.read-tools button:has-text("Hinglish")')
    page.reload()
    js("navigate('books')")
    page.wait_for_selector('.insight')
    js("insights.open(4)")
    assert page.get_attribute('.insight-reader article','lang')=='hi-Latn'
    assert not errors,errors
    print('PASS',count,'sections and resume')
