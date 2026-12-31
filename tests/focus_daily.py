"""Run the bundled Android UI offline with an isolated storage profile."""
from pathlib import Path
from zipfile import ZipFile
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import os
import mimetypes

apk_path = Path(__file__).resolve().parents[1] / 'downloads' / 'Bhavesh-v28.apk'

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
    page.add_init_script("""
       window.AndroidBridge = {setNativeTheme(){}, secure(){}, quiet(){}, alarm(){},
          sleepTimer(){}, reminders(tasks,freq){window.freq=freq;window.reminded=tasks}};
    """)
    page.goto('https://bhavesh.app/index.html')
    js=page.evaluate
    js("state.prefs.theme='dark';applyTheme(true);openStudioMode('focus')")
    def restart():
        page.reload()
        js("navigate('focus')")
    def saved_total():
        return js("getStudioTotals().focusMin")
    # Move the deadline instead of waiting through two hours of real time.
    js("""setStudioDuration('focus',50);toggleStudioTicker('focus');
          state.studio.focus.inProgress.end=Date.now()-100;saveState()""")
    restart()
    assert saved_total()==50
    restart()
    assert saved_total()==50 and js('state.forest.log.length')==1
    js("setStudioDuration('focus',15);toggleStudioTicker('focus')")
    restart()
    page.wait_for_function("activeTicker==='focus'")
    js("state.studio.focus.inProgress.end=Date.now()-1;completeStudioSession('focus',false)")
    js("""setStudioDuration('focus',50);toggleStudioTicker('focus');
          state.studio.focus.inProgress.end=Date.now()+20*60000;setStudioDuration('focus',30)""")
    page.click('#save-switch')
    assert saved_total()==95
    js("toggleStudioTicker('focus');state.studio.focus.inProgress.end=Date.now()-1;completeStudioSession('focus',false)")
    assert '125 min today' in page.inner_text('#moment28')
    restart()
    assert saved_total()==125 and '50m + 15m + 30m + 30m' in page.inner_text('#daily-focus')
    assert js("new Set(state.studio.sessions.map(s=>s.id)).size") == 4
    if os.getenv("CAPTURE"):
        page.wait_for_timeout(400)
        page.screenshot(path='/tmp/focus28.png')
    js("""state.studio.sessions.push({id:'prev',minutes:42,date:'2025-01-01',mode:'focus'},
          {id:'med',minutes:10,date:todayISO(),mode:'meditation'});saveState()""")
    restart()
    assert saved_total()==125 and js("getStudioTotals().medMin") == 10
    js("deleteStudioSession(state.studio.sessions[0].id)")
    restart()
    assert saved_total()==95
    print("125 min, 4 sessions, paused switch, running and expired restarts, prior day, meditation and deletion passed")
    js("navigate('home');addTodoItem('Finish colour grade')")
    assert not page.locator('#moment28').count()
    js("toggleTodo(state.todos[0].id)")
    assert 'Finish colour grade' in page.inner_text('#moment28')
    if os.getenv("CAPTURE"):
        page.wait_for_timeout(600)
        page.screenshot(path='/tmp/win28.png')
    js("navigate('settings')")
    page.select_option('#thought21','1')
    assert js('freq')==1
    page.uncheck('#motivate28')
    assert js('freq')==0
    page.reload()
    js("navigate('home');addTodoItem('Test off');toggleTodo(state.todos[0].id)")
    assert js('freq')==0 and not page.locator('#moment28').count()
    js("navigate('settings')")
    page.check('#motivate28')
    assert js('freq')==1
    page.uncheck('#wins28')
    assert js('freq')==1 and not js('moments.active()')
    page.check('#wins28')
    page.select_option('#thought21','0')
    assert js('freq')==0 and js('moments.active()')
    js("navigate('body');document.querySelectorAll('.check15').forEach((_,i)=>plus14.check(i))")
    assert 'workout' in page.inner_text('#moment28').lower()
    js("navigate('money');document.getElementById('q-amount').value=445;quickAddTx()")
    assert 'logged' in page.inner_text('#moment28')
    js("navigate('notes');updateNoteField(state.notes[0].id,'title','Project notes',true)")
    page.reload()
    assert js("""state.personal.workouts.length===1 && state.notes[0].title==='Project notes'
       && state.transactions[0].amount===445 && state.todos[0].done && moments.active() && freq===0""")
    print('Tasks, notes, workouts, money, foreground thoughts and independent reminder controls persisted')
    js("""navigate('focus');state.studio.focus.remainingSec=9*60;moments.clear();
          window.setOriginal=Storage.prototype.setItem;
          Storage.prototype.setItem=()=>{throw Error('storage full')};completeStudioSession('focus',true)""")
    assert saved_total()==95 and page.locator('#save-warning').count()==1 and not page.locator('#moment28').count()
    js("Storage.prototype.setItem=window.setOriginal;completeStudioSession('focus',true)")
    restart()
    assert saved_total()==116
    assert not errors, errors
    print('Storage failure and retry passed')
    # Let the actual interval complete a short session after a simulated clock jump.
    js("""setStudioDuration('focus',5);toggleStudioTicker('focus');
          window.now28=Date.now;Date.now=()=>window.now28()+301000""")
    page.wait_for_function("!activeTicker")
    assert '121 min' in page.inner_text('#daily-focus')
    assert '5 min deep work' in page.inner_text('#moment28')
    restart()
    assert saved_total()==121
    print("Automatic timer added a short session without XP")
    # A two-page, local PDF. Avoid external files and network access.
    parts = [
        '<< /Type /Catalog /Pages 2 0 R >>',
        '<< /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] /MediaBox [0 0 200 280] >>',
        *['<< /Type /Page /Parent 2 0 R /Resources <<>> /Contents 5 0 R >>']*2,
        '<< /Length 0 >>\nstream\n\nendstream'
    ]
    pdf='%PDF-1.4\n'
    table='xref\n0 6\n0000000000 65535 f \n'
    for n,item in enumerate(parts):
        table+=f'{len(pdf):010} 00000 n \n'
        pdf+=f'{n+1} 0 obj\n{item}\nendobj\n'
    pdf+=table+f'trailer\n<< /Root 1 0 R /Size 6 >>\nstartxref\n{len(pdf)}\n%%EOF\n'
    js("navigate('books')")
    page.set_input_files('input[accept="application/pdf"]',{'name':'Test.pdf','mimeType':'application/pdf','buffer':pdf.encode()})
    page.wait_for_selector('#scroll19')
    js("books.back()")
    assert not page.locator('#moment28').count()
    page.click('.resume15')
    page.wait_for_selector('#scroll19')
    js("books.go(2)")
    page.wait_for_selector('#scroll19')
    js("const base=performance.now.bind(performance);performance.now=()=>base()+32000;books.back()")
    assert 'Reading' in page.inner_text('#moment28') and 'Page 2' in page.inner_text('#moment28')
    page.reload()
    js("navigate('books')")
    assert 'Page 2 of 2' in page.inner_text('.resume15')
    print('PDF persisted at page 2, quick exit ignored, reading thought on return passed')
    assert not errors, errors
    browser.close()
