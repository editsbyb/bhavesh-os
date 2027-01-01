"""Mobile web regression checks for atomic page swaps, a slow read and rapid taps."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
from playwright.sync_api import sync_playwright


class Site(SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=str(Path(__file__).resolve().parents[1]))

    def log_message(self, *args):
        pass


def fixture():
    parts = ['<< /Type /Catalog /Pages 2 0 R >>',
             '<< /Type /Pages /Count 6 /Kids [3 0 R 4 0 R 5 0 R 6 0 R 7 0 R 8 0 R] /MediaBox [0 0 360 600] >>']
    for n in range(6):
        parts.append(f'<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 9 0 R >> >> /Contents {10+n} 0 R >>')
    parts.append('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
    for n in range(1, 7):
        content=f'BT /F1 16 Tf 28 530 Td (Chapter {n} begins here.) Tj ET\n'
        parts.append(f'<< /Length {len(content)} >>\nstream\n{content}endstream')
    pdf='%PDF-1.4\n'
    table='xref\n0 16\n0000000000 65535 f \n'
    for n,item in enumerate(parts):
        table+=f'{len(pdf):010} 00000 n \n'
        pdf+=f'{n+1} 0 obj\n{item}\nendobj\n'
    return (pdf+table+f'trailer\n<< /Root 1 0 R /Size 16 >>\nstartxref\n{len(pdf)}\n%%EOF\n').encode()


def check_site(url):
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        page=browser.new_page(viewport={'width':320,'height':720},is_mobile=True,has_touch=True)
        js=page.evaluate
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
        page.goto(url)
        page.wait_for_function("typeof books!=='undefined' && typeof navigate==='function'")
        page.wait_for_function("navigator.serviceWorker.getRegistration().then(r=>!!r?.active)")
        for theme in ['light','dark']:
            js("t=>{state.prefs.theme=t;applyTheme(true)}",theme)
            for width in (320,412,1000):
                page.set_viewport_size({'width':width,'height':760})
                for route in ('home','notes','todo','challenge','money','settings','body','sleep','books','focus','meditation','breath'):
                    js("r=>['focus','meditation','breath'].includes(r)?openStudioMode(r):navigate(r)",route)
                    if route=='books':
                        page.wait_for_selector('#library14 input[type=file]',state='attached')
                    assert js("document.querySelector('#app').innerText.trim().length>2 && document.documentElement.scrollWidth<=innerWidth+1"),(theme,width,route)
        print('Web screens passed at 320, 412 and 1000 px in light and dark themes')
        page.set_viewport_size({'width':320,'height':720})
        js("navigate('books')")
        page.set_input_files('input[accept="application/pdf"]',{'name':'Turns.pdf','mimeType':'application/pdf','buffer':fixture()})
        ready='#reader14[aria-busy=false]'
        page.wait_for_selector(ready+' #scan14 canvas')
        js("""window.originalVault=vault;window.nav=document.querySelector('#nav18')
          window.vault=async (op,...args)=>{
            if(op==='get')await new Promise(resolve=>setTimeout(resolve,180))
            return originalVault(op,...args)
          }
          window.framesChecked=0;window.glitches=0;window.monitor=true;
          window.startRect=nav.getBoundingClientRect()
          requestAnimationFrame(function sample(){
            if(!monitor)return
            const rect=nav.getBoundingClientRect()
            framesChecked++
            if(!nav.isConnected||(!nav.hidden&&(rect.top!==startRect.top||rect.width!==startRect.width))||
               !document.querySelector('#scan14 canvas,#scan14 .prose19'))glitches++
            requestAnimationFrame(sample)
          })""")
        page.click('[aria-label="Next page"]')
        page.wait_for_selector(ready)
        assert js("document.querySelector('#count18').textContent.startsWith('2 /')")
        page.click('#readSource')
        assert 'Chapter 2' in page.inner_text('.prose19')
        js("""nav.lastElementChild.click();nav.lastElementChild.click();nav.lastElementChild.click();nav.firstElementChild.click();render()""")
        page.wait_for_selector(ready)
        assert 'Chapter 4' in page.inner_text('.prose19')
        js("books.note('stay with four')")
        page.click('#count18')
        page.fill('#page14','6')
        page.press('#page14','Enter')
        page.wait_for_selector(ready)
        assert 'Chapter 6' in page.inner_text('.prose19') and page.input_value('textarea')==''
        assert page.is_disabled('[aria-label="Next page"]')
        js("books.go(4)")
        assert page.input_value('textarea')=='stay with four'
        js("""window.vault=async(op,...a)=>{if(op==='get')throw Error('read failed');return originalVault(op,...a)};books.go(3)""")
        assert 'Chapter 4' in page.inner_text('.prose19')
        js("()=>{window.vault=originalVault}")
        page.click('#readSource')
        page.click('[aria-label="Zoom in"]')
        page.click('[aria-label="Previous page"]')
        page.wait_for_selector(ready)
        assert page.inner_text('#z17')=='150%'
        js("window.monitor=false")
        assert js('framesChecked>2&&glitches===0'),js('[glitches,framesChecked]')
        print('Frames checked, missing page or shifted navigation',js('[framesChecked,glitches]'))
        page.wait_for_function("navigator.serviceWorker.controller!==null")
        page.context.set_offline(True)
        page.reload()
        js("navigate('books')")
        page.click('.resume15')
        page.wait_for_selector(ready)
        assert page.get_attribute('#count18','aria-label')=='Go to page, 3 of 6'
        page.click('[aria-label="Next page"]')
        page.wait_for_selector(ready)
        assert page.input_value('textarea')=='stay with four'
        page.context.set_offline(False)
        js("books.back()")
        assert not errors,errors
        print('Slow reads, rapid taps, Aa, zoom, jump, failure, offline reload, saved page and notes passed')
        browser.close()


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),Site) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            check_site(f'http://127.0.0.1:{server.server_port}/')
        finally:
            server.shutdown()
