from page_turns import Site, fixture, ThreadingHTTPServer, Thread, os, sync_playwright
from pathlib import Path

with ThreadingHTTPServer(('127.0.0.1',0),Site) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    page=browser.new_page(viewport={'width':320,'height':740},is_mobile=True,has_touch=True)
    page.set_default_timeout(9000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    js=page.evaluate
    def enter():
        js("navigate('notes')")
        page.click('.brain-entry')
    def unlock(password='test-private-123'):
        page.fill('[aria-label=Password]',password)
        page.click('.brain-gate button')
    js("navigate('notes')")
    for i in range(3):
        js("createNewNote(false)")
        page.fill('.note-title-input','My note '+str(i))
        if i==0:
            page.once('dialog',lambda d:d.accept("Weekly ideas"))
            page.select_option('[aria-label="Folder"]','')
        page.fill('.note-body-input','Words go here')
        page.click('.mobile-only-back')
    page.click('.paper-toggle')
    page.click('.paper-book:has-text("Weekly ideas")')
    assert page.locator('[data-shelf]:visible').count()==3
    page.click('[data-shelf]:visible >> nth=0')
    assert page.input_value('.note-body-input')=='Words go here'
    page.click('.mobile-only-back')
    page.reload()
    js("navigate('notes')")
    page.wait_for_selector('.paper-book:has-text("Weekly ideas")')
    page.wait_for_timeout(750)
    page.screenshot(path='/tmp/shelf.jpg')
    enter()
    page.fill('[aria-label="Confirm password"]','test-private-123')
    unlock()
    for i in range(3):
        page.click("#brain .btn-primary:has-text('Add')")
        page.fill('[aria-label=Idea]','my private idea '+str(i))
        page.fill('[aria-label="Private folder"]','Secrets')
        page.click('#brain-save')
        page.wait_for_selector('.brain-results')
    page.click('.paper-book')
    assert page.locator('.brain-row:visible').count()==3
    page.click('.paper-toggle')
    assert not page.locator('.paper-book').count()
    assert not errors, errors
    print('Passed public and private folder tests')
