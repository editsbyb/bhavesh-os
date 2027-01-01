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
    js("createNewNote(false)")
    page.click(".note-tray button:nth-child(2)")
    page.click('[data-kind=book]')
    page.fill('.note-title-input','Dream journal')
    page.fill('.note-body-input','abcd '*260)
    page.click('[aria-label="Next page"]')
    page.fill('.note-body-input','Replaced middle')
    page.click('[aria-label="Previous page"]')
    assert page.input_value('.note-body-input')=='abcd '*112
    page.click('[data-kind=sticky]')
    assert page.input_value('.note-body-input')=='abcd '*112+'Replaced middle'+'abcd '*36
    page.click('[data-kind=book]')
    page.click('.jacket-options summary')
    page.select_option('[aria-label="Cover theme"]',label='Keep going')
    page.fill('[aria-label="Book color"]','#aa3322')
    with page.expect_file_chooser() as event:
        page.click('.photo-add')
    event.value.set_files('icons/icon-192.png')
    page.wait_for_selector('.jacket-options img')
    page.click('.mobile-only-back')
    page.reload()
    js("navigate('notes')")
    page.wait_for_selector('.paper-grid .paper-book img:not([hidden])')
    assert js("state.notes[0].body")=='abcd '*112+'Replaced middle'+'abcd '*36
    assert js("state.notes[0].cloth")=='#aa3322'
    js("navigate('books')")
    page.wait_for_selector('.gr-shelf')
    page.screenshot(path='/tmp/g38.jpg')
    page.click('.gr-shelf')
    page.wait_for_selector('.gita-shlok')
    page.screenshot(path='/tmp/g38a.jpg')
    js("document.querySelector('#gr-reader article').scrollTop=99999")
    page.click('#gr-done')
    page.wait_for_selector('button:has-text("Shlok 1.2")')
    page.click('button:has-text("Shlok 1.2")')
    page.wait_for_selector('#gr-results button')
    assert page.locator('#gr-results button').count()==18
    page.fill('#gr-index input','18.78')
    page.click('#gr-results button')
    page.wait_for_selector('button:has-text("Shlok 18.78")')
    page.reload()
    js("navigate('books')")
    page.click('.gr-shelf')
    page.wait_for_selector('button:has-text("Shlok 18.78")')
    assert js("state.gitaRead.length")==1
    assert not errors,errors
    print('PASS notebook photo, theme, multi-page editing, Gita reading, search and resume')
