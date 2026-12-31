"""Run the bundled Android UI offline with an isolated storage profile."""
from pathlib import Path
from zipfile import ZipFile
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import os
import mimetypes

apk_path = Path(os.getenv("APP_APK", Path(__file__).resolve().parents[1] / "downloads" / "Bhavesh.apk"))

with sync_playwright() as pw, ZipFile(apk_path) as apk:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page(viewport={'width':360,'height':800}, is_mobile=True, has_touch=True,
                            service_workers='block')
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))

    def serve(route):
        path='assets'+urlparse(route.request.url).path
        if path not in apk.namelist():
            return route.abort()
        route.fulfill(body=apk.read(path),content_type=mimetypes.guess_type(path)[0] or "application/octet-stream")

    page.route("**/*",serve)
    page.goto('https://bhavesh.app/index.html')
    js=page.evaluate
    js("state.prefs.theme='dark';applyTheme(true)")
    issues=[]
    for width in (320,360,412,550):
        page.set_viewport_size({'width':width,'height':800})
        for route in ('home','todo','notes','challenge','settings','body','sleep','books','money','focus','meditation','breath'):
            js("""r=>['focus','meditation','breath'].includes(r)?openStudioMode(r):navigate(r)""",route)
            page.wait_for_timeout(290 if width==360 else 50)
            found=js("""() => [...document.querySelectorAll('button,input,select,textarea')].filter(el=>{
             const r=el.getBoundingClientRect()
             if(!r.width||el.closest('details:not([open])')||el.type==='range'||el.closest('[hidden]'))return false
             // The trophy's decorative glow intentionally bleeds beyond the clipped card.
             const content=el.matches('.run-banner')?el.querySelector('.run-action'):el;
             return r.left< -1||r.right>innerWidth+1||el.matches('button')&&content&&content.scrollWidth>content.clientWidth+2
             || el.matches('.studio-card button,.money-page button,.mode-tabs button,.xlinks button')&&r.height<43
             }).map(el=>[el.id||el.innerText.slice(0,20),el.clientWidth,el.scrollWidth,Math.round(el.getBoundingClientRect().height)])""")
            if found:issues.append((width,route,found))
            if os.getenv('CAPTURE') and width==360:
                page.screenshot(path='/tmp/check28-'+route+'.png')
    print('Control issues',issues)
    js("navigate('money')")
    page.fill('#q-amount','1200')
    page.fill('#q-title','Project')
    page.get_by_role('button',name='Income',exact=True).click()
    assert js("document.querySelector('#q-amount').value==='1200' && document.querySelector('#q-title').value==='Project'")
    page.get_by_role('button',name='Add income',exact=True).click()
    assert js("state.transactions[0].amount===1200&&state.transactions[0].type==='income'")
    page.click('.tx-row [title=Delete]')
    assert js("state.transactions[0].amount===1200")
    page.click('#confirm-tx')
    assert js("!state.transactions.some(t=>t.amount===1200)")
    assert not errors,errors
    assert not issues,issues
    print('Control widths and Money add, switch, confirm deletion passed')
    browser.close()
