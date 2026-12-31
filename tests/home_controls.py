"""Check the glass dock, Challenge management and flexible rules in an isolated APK profile."""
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
    def tap(selector):
        page.locator(selector).first.click()
    def button(text):
        page.get_by_role('button', name=text, exact=True).first.click()

    for text in ['No reels','No sugar','No phone in bed','No late coffee']:
        page.fill('.rule-add input',text)
        tap('.rule-add button')
    tap('.rule-row')
    page.reload()
    assert page.locator('.rule-row').count()==4
    assert page.locator('.rule-row[aria-pressed=true]').count()==1
    tap('#dock button:nth-child(3)')
    assert '1 of 4' in page.locator('.rule-progress').inner_text()
    tap('.rule-head button')
    page.locator('#rule-form input').nth(1).fill('')
    button('Save rules')
    assert page.locator('.rule-row').count()==3
    tap('#dock button:first-child')
    tap('.run-banner')
    assert js("currentRoute==='challenge' && !document.querySelector('#life')")
    print('Rule creation on Home, fourth rule, persistence, editing in To-Do and trophy shortcut passed')
    for title in ['My first day','My second day']:
        page.fill('[name=title]',title)
        page.fill('[name=duration]','1')
        page.fill('[name=tasks]','Finish cut')
        button('Start challenge')
        if title=='My first day':
            tap('.day-items button')
            page.wait_for_selector('.victory .cup')
            tap('.victory .dismiss')
            button('New challenge')
    before=js('JSON.stringify(state.forest.log)')
    tap('.manage-runs')
    tap('.delete-run')
    button('Cancel')
    assert js('state.challenges.length')==2
    tap('.delete-run')
    button('Delete challenge')
    assert js('state.challenges.length===1 && state.challenges[0].name==="My first day"')
    tap('.manage-runs')
    button('Delete all challenges')
    button('Cancel')
    assert js('state.challenges.length')==1
    button('Delete all challenges')
    button('Delete all')
    page.reload()
    assert js('state.challenges.length')==0
    assert js('JSON.stringify(state.forest.log)')==before
    assert page.locator('.rule-row').count()==3
    print('Trophy celebration, Delete, Delete all, confirmation, retained forest history and rules passed')
    js("state.prefs.reduceMotion=true; render()")
    tap('#dock button:nth-child(4)')
    assert js("getComputedStyle(document.querySelector('#dock'),'::before').transitionDuration==='0s'")
    assert not errors, errors
    browser.close()
