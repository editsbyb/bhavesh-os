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
    js("state.prefs.theme='dark';applyTheme(true)")
    page.screenshot(path='/tmp/s39.jpg')
    assert not page.locator('.paper-toggle').count()
    for i in range(3):
        js("createNewNote(false)")
        page.fill('.note-title-input','My note '+str(i))
        if i==0:
            page.click(".note-tray button:last-child")
            page.once('dialog',lambda d:d.accept("Weekly ideas"))
            page.select_option('[aria-label="Folder"]','')
        page.click(".note-tray button:nth-child(2)")
        page.click('[data-kind='+['plain','lined','book'][i]+']')
        assert not page.locator('.dock-wrap').is_visible()
        page.fill('.note-body-input','Words go here')
        page.click('.mobile-only-back')
    assert page.locator('.paper-grid .paper-book:has-text("My note")').count()==1
    page.click(".notes-sidebar button[value=ALL]")
    assert page.locator('[data-shelf]:visible').count()==3
    page.click('.paper-grid .paper-book:has-text("My note 2")')
    assert page.input_value('.note-body-input')=='Words go here'
    page.screenshot(path='/tmp/w39.jpg')
    page.click('.mobile-only-back')
    page.reload()
    js("navigate('notes')")
    page.wait_for_selector('.paper-grid .paper-book:has-text("My note 2")')
    page.wait_for_timeout(750)
    page.screenshot(path='/tmp/shelf.jpg')
    enter()
    page.fill('[aria-label="Confirm password"]','test-private-123')
    unlock()
    for i in range(3):
        page.click("#brain .btn-primary:has-text('Add')")
        page.fill('[aria-label=Idea]','my private idea '+str(i))
        page.click(".note-tray button:last-child")
        page.fill('[aria-label="Private folder"]','Secrets')
        if i==0:
            page.click(".note-tray button:nth-child(2)")
            page.click('[data-kind=book]')
            page.fill('[aria-label="Private note date"]','2025-03-16')
            with page.expect_file_chooser() as event:
                page.click('#brain-attach')
            event.value.set_files('icons/icon-192.png')
            page.wait_for_selector('.brain-file')
            page.click('.jacket-options summary')
            page.click('.photo-add')
            page.wait_for_selector('.jacket-options img')
        page.click('#brain-save')
        page.wait_for_selector('.brain-results')
    assert page.locator('.paper-grid .paper-book').count()==1
    assert page.locator('.brain-row:visible').count()==2
    page.reload()
    enter()
    unlock()
    page.wait_for_selector('.paper-grid img:not([hidden])')
    page.click('.paper-grid .paper-book:has-text("idea 0")')
    page.click(".note-tray button:nth-child(2)")
    assert page.input_value('[aria-label="Private note date"]')=='2025-03-16'
    page.click('[data-kind=sticky]')
    page.click('#brain .back-btn')
    page.wait_for_selector('.brain-row')
    assert not page.locator('.paper-grid .paper-book').count()
    assert not errors, errors
    print('Passed public and private folder tests')
