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
    enter()
    page.fill('[aria-label="Confirm password"]','test-private-123')
    unlock()
    page.click('.brain-empty button')
    page.fill('[aria-label=Idea]','my hidden text')
    page.click(".note-tray button:last-child")
    page.fill('[aria-label=Link]','https://www.instagram.com/reel/test/')
    content=b'ABCD'*300000
    with page.expect_file_chooser() as event:
        page.click('#brain-attach')
    event.value.set_files([{'name':'demo.pdf','mimeType':'application/pdf','buffer':fixture()},
                           {'name':'secret.bin','mimeType':'application/octet-stream','buffer':content},
                           {'name':'pic.png','mimeType':'image/png','buffer':Path('icons/icon-192.png').read_bytes()}])
    page.wait_for_selector('.brain-file')
    js("window.dispatchEvent(new Event('pagehide'))")
    unlock()
    assert page.input_value('[aria-label=Idea]')=='my hidden text'
    assert page.locator('.brain-file').count()==3
    page.click('#brain-save')
    page.wait_for_selector('.brain-row')
    assert js("""async()=>{let v=await vault('get','brain-index-v1');return !new TextDecoder().decode(v.data).includes('my hidden')&&!JSON.stringify(state).includes('my hidden')}""")
    page.click('#brain .btn-secondary')
    unlock('bad-password')
    page.wait_for_selector('.brain-gate [role=status]:not(:empty)')
    assert 'my hidden' not in page.content()
    page.reload()
    enter()
    unlock()
    page.fill('#brain input[type=search]','secret.bin')
    page.click('.brain-row')
    page.click('.brain-file:first-child button:first-child')
    page.wait_for_selector('#brain-preview canvas')
    page.click('[aria-label="Next page"]')
    page.wait_for_function("document.querySelector('#brain-preview span').textContent==='2 / 6'")
    page.click('.brain-file:last-child button:first-of-type')
    page.wait_for_selector('#brain-preview img')
    assert js('document.documentElement.scrollWidth<=innerWidth+1')
    with page.expect_download() as download:
        page.click('.brain-file:nth-child(2) button:nth-child(2)')
    assert download.value.path().read_bytes()==content
    js("navigate('home')")
    assert 'my hidden' not in page.content()
    enter()
    unlock()
    page.click('.brain-row')
    page.once("dialog",lambda d:d.accept())
    page.click('#brain-delete')
    page.wait_for_selector('.brain-empty')
    assert not errors,errors
    print("PASS lock, wrong password, background, attachments, search, encryption, PDF paging, photo, download, reload, delete")
    browser.close()
    server.shutdown()
