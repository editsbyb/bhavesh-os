"""Exercise offline guide completion from packaged assets."""
from pathlib import Path
from zipfile import ZipFile
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import os
import mimetypes

apk_path = Path(__file__).resolve().parents[1] / 'downloads' / 'Bhavesh-v31.apk'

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
    page.set_default_timeout(6000)
    js("state.prefs.theme='dark';applyTheme(true);forest.earn({id:'read:gita:1',name:'Old guide',points:10,type:'reading'});saveState();navigate('books')")
    page.wait_for_selector('.gita-cover')
    page.wait_for_timeout(450)
    page.screenshot(path='/tmp/shelf31.png')
    page.click('.gita-cover')
    page.wait_for_selector('#gr-done')
    page.wait_for_timeout(400)
    page.screenshot(path='/tmp/page31.png')
    done=page.locator('#gr-done')
    assert done.is_disabled() and 'Dhritarashtra' in page.inner_text('#gr-reader')
    def bottom():
        js("document.querySelector('#gr-reader article').scrollTop=9999")
        page.wait_for_function("!document.querySelector('#gr-done').disabled")
    bottom()
    js("window.original=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('Quota')};true")
    done.click()
    assert js("state.forest.log.length")==1 and done.is_enabled()
    js("Storage.prototype.setItem=window.original;const d=document.querySelector('#gr-done');d.click();d.click()")
    assert done.is_disabled() and js('state.forest.log.length')==2
    page.reload()
    js("navigate('books')")
    page.wait_for_selector('.gr-score')
    assert page.locator('.gr-score b').all_text_contents()==['1','20','10']
    page.click('.gita-cover')
    page.wait_for_selector('#gr-done')
    assert 'Shlok 1.2' in page.inner_text('#gr-reader')
    page.click('#gr-reader footer button:first-child')
    done.click()
    assert js('state.forest.log.length')==2
    js('guides.index()')
    page.wait_for_selector('#gr-results')
    assert page.locator('#gr-results button').count()==18
    page.fill('#gr-index input','2.47')
    page.click('#gr-results button')
    assert 'Adhikaar karm' in page.inner_text('#gr-reader')
    bottom()
    page.screenshot(path='/tmp/arth31.png')
    js('guides.index()')
    page.fill('#gr-index input','13.1')
    page.click('#gr-results button')
    assert 'kshetra' in page.inner_text('#gr-reader')
    js('guides.index()')
    page.fill('#gr-index input','18.78')
    page.click('#gr-results button')
    assert 'Sanjay ka' in page.inner_text('#gr-reader')
    bottom()
    done.click()
    assert js("state.forest.log.length")==3
    for w,h in [(320,640),(412,892),(800,360)]:
        page.set_viewport_size(dict(width=w,height=h))
        assert js("""async()=>{let i=0; for(const [,count] of gitaIndex){
          await guides.open(i)
          const a=document.querySelector('#gr-reader article')
          if(a.scrollWidth>a.clientWidth||!a.clientHeight||document.querySelector('#gr-done').getBoundingClientRect().bottom>innerHeight)return false
          i+=count
        }return i===700}""")
    js("navigate('home')")
    assert not page.locator('#gr-reader').count()
    assert not errors,errors
    print('Gita search, 18 chapters, lock, retry, duplicate protection, reload, old XP and layout passed')
    browser.close()
