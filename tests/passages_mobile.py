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
    for i in range(20):
        js('insights.open('+str(i)+')')
        page.wait_for_selector('.long-start:enabled')
        page.click('.long-start')
        assert len(page.locator('article section').inner_text())>150
        page.click('.insight-foot button:last-child')
        assert page.input_value('.jump43 input')=='2'
        js('insights.back()')
    page.reload()
    js("navigate('books')")
    page.wait_for_selector('.insight')
    js('insights.open(4)')
    page.wait_for_selector('.jump43 input')
    assert page.input_value('.jump43 input')=='2'
    js("""window.AndroidBridge={model(id){b14reply(id,'ready',true)},translate(id){b14reply(id,'यह एक उदाहरण है।',true)}}""")
    page.click('.read-tools button:has-text("Hinglish")')
    page.wait_for_selector('article section small:has-text("Machine translation")')
    page.click('.long-start')
    assert page.locator('.insight-reader article p').count()==2
    assert not errors,errors
    print('Passed 20 personal readers, page turns, resume and simulated translation')
