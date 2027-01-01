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
    js("navigate('notes');createNewNote(false)")
    page.fill('.note-body-input','My notes')
    assert js("getComputedStyle(document.querySelector('textarea')).outlineStyle")=='none'
    page.click('[aria-label="Add to note"]')
    page.screenshot(path='/tmp/tools40.jpg')
    with page.expect_file_chooser() as chooser:
        page.click('button:has-text("Add image")')
    chooser.value.set_files('icons/icon-192.png')
    page.wait_for_selector('.note-files img')
    page.click('[aria-label="Add to note"]')
    page.click('button:has-text("Drawing")')
    page.click('canvas')
    page.click('button:has-text("Save drawing")')
    page.wait_for_selector('.note-files .brain-file:nth-child(2)')
    page.fill('.note-body-input','https://example.org/demo')
    page.click('.mobile-only-back')
    page.reload()
    js("navigate('notes')")
    page.click('.note-list-item:has-text("example.org")')
    page.wait_for_selector('.note-files img')
    assert page.locator('.note-links a').count()==1
    assert not errors,errors
    print('PASS attachments and link after reload')
