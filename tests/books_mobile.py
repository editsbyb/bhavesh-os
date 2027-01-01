"""Check the actual private PDF library, toggle logic and old saved data."""
from pathlib import Path
from zipfile import ZipFile
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import os
import mimetypes

if not os.getenv("BOOKS_APK"):
    print("SKIP private shelf. Set BOOKS_APK to the owner build to test it.")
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
    js("""state.prefs.theme='dark';applyTheme(true);
    window.calls={ocr:0,model:0,translate:0}
    window.AndroidBridge={
      recognize(id){calls.ocr++;b14reply(id,'[["con9cfound",1,1,40,20]]',true)},
      model(id){calls.model++;b14reply(id,'ready',true)},
      translate(id,src,t){calls.translate++;b14reply(id,'यह एक उदाहरण है। '+t,true)}
    };navigate('books')""")
    page.wait_for_selector('.book-tile')
    tiles=page.locator('.book-tile')
    assert tiles.count()==20
    assert 'As It Is' in tiles.first.inner_text()
    assert not page.locator('.gita-cover,.gr-score,.gita-count').count()
    assert '700 shlok' not in page.inner_text('#library14')
    js("Promise.all([...document.querySelectorAll('.book-tile img')].slice(0,4).map(i=>i.decode()))")
    if os.getenv('CAPTURE'):
        page.screenshot(path='/tmp/grid34.png')
    page.fill('.book-search','Atomic')
    assert page.locator('.book-tile:visible').count()==1
    page.fill('.book-search','not a book')
    assert page.locator('#noBooks').is_visible()
    page.fill('.book-search','')
    js("""vault('put','personal-19-1',{textVersion:16,ocrRows:[{text:'con9cfound'}],text:'SWAMIPRABHUPADA',hindi:['con9cfound'],layoutVersion:33,note:'My notes survive'})""")
    tiles.first.click()
    page.wait_for_selector('#reader14[aria-busy=false] #scan14 canvas')
    for n in [1,2]:
        if n==2:
            page.click('[aria-label="Next page"]')
            page.wait_for_selector('#reader14[aria-busy=false] #scan14 canvas')
        assert page.inner_text('#hing18')=='Hinglish'
        for _ in range(2):
            page.click('#hing18')
            page.wait_for_selector('.prose19',timeout=6000)
            assert page.inner_text('#hing18')=='Original PDF'
            text=page.inner_text('.prose19')
            assert 'A. C. Bhaktivedanta Swami Prabhupada' in text and 'con9cfound' not in text
            if n==1:
                assert page.input_value('textarea')=='My notes survive'
                if os.getenv('CAPTURE'):
                    page.screenshot(path='/tmp/front34.png')
            if n==2:
                assert 'Gandhi' in text
            page.click('#hing18')
            page.wait_for_selector('#reader14[aria-busy=false] #scan14 canvas')
    assert js('Object.values(calls).every(n=>n===0)')
    print('Both cover pages, no OCR, stale text and notes OK')
    for n in [3,55,101,222,1029]:
        js('books.go('+str(n)+')')
        page.wait_for_selector('#reader14[aria-busy=false] #scan14 canvas')
        page.click('#hing18')
        page.wait_for_selector('.prose19',timeout=8000)
        if n==55:
            assert page.locator('.verse-crop').count()==4
            assert 'Krishna' in page.inner_text('.prose19')
        for width in [320,412,700]:
            page.set_viewport_size(dict(width=width,height=740))
            assert js("""()=>{const a=document.querySelector('.prose19'),r=a.getBoundingClientRect();return a.scrollWidth<=a.clientWidth+1 && Math.abs(r.left+r.right-innerWidth)<2}""")
    js("books.go(1)")
    assert page.input_value('textarea')=='My notes survive'
    js('books.back()')
    page.wait_for_selector('.book-tile')
    print('Centered reading, original and Hinglish with mock translator OK')
    for i in range(20):
        tiles.nth(i).click()
        page.wait_for_selector('#reader14[aria-busy=false] #scan14 canvas',timeout=15000)
        page.click('#hing18')
        page.wait_for_selector('.title-page')
        assert 'con9cfound' not in page.inner_text('.title-page')
        js('books.back()')
        page.wait_for_selector('.book-tile')
    assert js("calls.ocr")==0
    print('All 20 covers OK')
    assert not errors,errors
    # A late translation reply must never overwrite the newly selected page.
    tiles.first.click()
    page.wait_for_selector('#reader14[aria-busy=false] #scan14 canvas')
    js("books.go(4)")
    js("AndroidBridge.translate=(id)=>{window.lateReply=id}")
    page.click('#hing18')
    page.wait_for_function('!!window.lateReply')
    page.click('[aria-label="Next page"]')
    page.wait_for_selector('#reader14[aria-busy=false] #scan14 canvas')
    js("b14reply(lateReply,'wrong page',true)")
    assert page.get_attribute('#count18','aria-label')=='Go to page, 5 of 1029',page.inner_text('#count18')
    assert page.inner_text('#hing18')=='Hinglish' and page.locator('.prose19').count()==0
    js("books.back()")
    page.wait_for_selector('.book-tile')
    tiles.filter(has_text='Psychology').first.click()
    page.wait_for_selector('#reader14[aria-busy=false] #scan14 canvas')
    js('books.go(33)')
    page.wait_for_selector('#reader14[aria-busy=false] #scan14 canvas')
    page.click('#hing18')
    page.wait_for_function("document.querySelector('#status14').textContent.includes('saaf')", timeout=4000)
    assert js('calls.ocr===1')
    assert page.locator('#scan14 canvas').count()==1
    assert 'con9cfound' not in page.inner_text('#reader14')
    print('Late reply ignored and bad OCR rejected')
    assert not errors,errors
    browser.close()
