"""Run against npm run demo. Browser speech recognition is simulated."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    os.makedirs("test-results",exist_ok=True)
    page=browser.new_page(viewport={'width':1360,'height':920})
    page.set_default_timeout(45000)
    page.on('console',lambda m: print(m.text[:180]) if m.type=='error' else None)
    errors=[]
    page.on('pageerror',lambda err: errors.append(str(err)) or print(err))
    requests=[]
    page.on('request', lambda r: requests.append((r.method,r.url)))
    page.goto('http://127.0.0.1:4173')
    def click(text):
        page.get_by_role('button',name=text,exact=True).click()
    page.wait_for_selector('nav')
    page.screenshot(path='test-results/studio.png')
    click('Listen')
    page.get_by_role('button',name='Listen',exact=True).wait_for()
    click('Review form')
    assert page.locator('[aria-invalid=true]').count()==6
    for i in range(3):
        page.locator('nav button').nth(i).click()
        click('Try sample')
        page.wait_for_selector('dialog[open]')
        assert not page.input_value('#name')
        print(page.locator('dialog').inner_text())
        click('Apply details')
        assert page.input_value('#name')=='Asha Patil'
        click('Review form')
        click('Finish demo')
        click('Start again')
        assert not page.input_value('#name')
    print('OCR in all three workflows passed')
    page.set_input_files('#file',dict(name='bad.png',mimeType='image/png',buffer=b'bad'))
    page.wait_for_function("document.querySelector('[role=status]').textContent.startsWith('Choose')")
    page.evaluate("""() => {window.SpeechRecognition=class {start(){window.current=this} abort(){}}}""")
    def speak(value):
        click('Speak')
        click('Start microphone')
        page.evaluate("value=>current.onresult({results:[[{transcript:value}]]})",value)
    speak('Asha Patil')
    assert not page.input_value('#name')
    click('Cancel')
    speak('next')
    assert page.evaluate('document.activeElement.id')=='email'
    speak('asha at example dot org')
    click('Apply details')
    assert page.input_value('#email')=='asha@example.org'
    page.fill('#score','120')
    assert page.locator('#score').get_attribute('aria-invalid')=='true'
    page.fill('#score','८३')
    assert page.locator('#score').get_attribute('aria-invalid')=='false'
    page.set_viewport_size({'width':360,'height':800})
    for lang in ['मराठी','हिन्दी','English']:
        click(lang)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    click('High contrast')
    click('Clear all')
    assert not page.input_value('#email')
    assert not errors,errors
    assert all(method=='GET' and url.startswith(('http://127.0.0.1:4173/','data:','blob:')) for method,url in requests),requests
    print('Consent, simulated dictation, commands, validation, mobile layout and local requests passed')
    browser.close()
