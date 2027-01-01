"""Verify byte-exact PDF imports, source text reflow, same filename and saved notes."""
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
    def fixture(title):
        parts = [
            '<< /Type /Catalog /Pages 2 0 R >>',
            '<< /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] /MediaBox [0 0 440 580] >>',
            *[f'<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 5 0 R >> >> /Contents {n} 0 R >>' for n in (6, 7)],
            '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
        ]
        for n in [1, 2]:
            data=f'BT /F1 14 Tf 36 495 Td ({title} page {n}) Tj 0 24 Td (This heading comes first.) Tj ET\n'
            parts.append(f'<< /Length {len(data)} >>\nstream\n{data}endstream')
        pdf='%PDF-1.4\n'
        table='xref\n0 8\n0000000000 65535 f \n'
        for n,item in enumerate(parts):
            table+=f'{len(pdf):010} 00000 n \n'
            pdf+=f'{n+1} 0 obj\n{item}\nendobj\n'
        return (pdf+table+f'trailer\n<< /Root 1 0 R /Size 8 >>\nstartxref\n{len(pdf)}\n%%EOF\n').encode()

    page.set_default_timeout(15000)
    js("navigate('books')")
    for name in ('Alpha','Beta'):
        pdf=fixture(name)
        page.set_input_files('input[accept="application/pdf"]',{'name':'Test.pdf','mimeType':'application/pdf','buffer':pdf})
        page.wait_for_selector('#reader14[aria-busy=false] #scan14 canvas')
        data=js("""async()=>Array.from(new Uint8Array(await (await vault('get',(await vault('get','shelf'))[0].id)).arrayBuffer()))""")
        assert bytes(data)==pdf
        page.click('[aria-label="Next page"]')
        page.wait_for_selector('#reader14[aria-busy=false] #scan14 canvas')
        original=js("document.querySelector('#scan14 canvas').toDataURL()")
        page.click('#readSource')
        content=page.inner_text('.prose19')
        assert content.startswith('This heading comes first.') and name+' page 2' in content,content
        page.click('[aria-label="Larger text"]')
        page.click('#readSource')
        page.wait_for_selector('#reader14[aria-busy=false] #scan14 canvas')
        assert original==js("document.querySelector('#scan14 canvas').toDataURL()")
        js("books.note('saved '+%r)"%name)
        js('books.back()')
        page.wait_for_selector('.resume15')
    page.reload()
    js("navigate('books')")
    page.locator('.resume15').nth(1).click()
    page.wait_for_selector('#reader14[aria-busy=false] #scan14 canvas')
    assert page.input_value('textarea')=='saved Alpha'
    page.click('#readSource')
    assert 'Alpha page 2' in page.inner_text('.prose19')
    assert not errors,errors
    print('Two same-name PDFs preserved byte for byte, correct reading order, canvas, page and notes restored')
    browser.close()
