"""Chromium integration using the actual content scripts and UI with an in-memory Chrome port."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import os
from pathlib import Path

class Static(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

server = ThreadingHTTPServer(('127.0.0.1',0),Static)
Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    page=b.new_page(viewport={"width":1300,"height":1050})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)) or print(e))
    page.on('console',lambda m: print(m.text[:240]) if m.type=='error' else None)
    page.set_default_timeout(10000)
    page.goto(base+'/public/copilot.html')
    page.set_content("""<form id="form">
      <input required autocomplete="name"><input type="email" required>
      <select aria-label="city"><option value="">Choose</option><option value="PNQ">Pune</option></select>
      <input name=course><input name=income>
      <input type=number min=0 max=100 aria-label="percentage">
      <input type=tel autocomplete=one-time-code>
      <input name=card type=tel>
      <input name=phone type=hidden>
      <input type=submit id=send>
      </form>
      <form><input type=email><input type=password></form>
      <form><input name=city id=other></form>""")
    page.evaluate("""()=>{
     window.count=0;window.changes=0;window.attempts=0;window.approved=false
     window.confirm=()=>{attempts++;return approved}
     document.querySelector('form').onsubmit=e=>{e.preventDefault();count++}
     document.addEventListener('change',()=>changes++)
     Object.assign(window.chrome??={},{
       storage:{onChanged:{addListener(){}}},
       runtime:{id:'test',onMessage:{addListener(){}},onConnect:{addListener(f){window.accept=f}}}
     })
     window.pair=()=>{
       let ui,site
       const endpoint=(listen,reply)=>({name:'ba-copilot',sender:{id:'test'},onMessage:{addListener:listen},onDisconnect:{addListener(){}},disconnect(){},postMessage:m=>setTimeout(()=>reply(structuredClone(m)),0)})
       const a=endpoint(f=>ui=f,m=>site(m)),b=endpoint(f=>site=f,m=>ui(m))
       accept(b);return a
     }
    }""")
    for file in ['labels','guide','rules','bridge']:
        page.add_script_tag(path='extension/'+file+'.js')
    page.add_init_script("""if(window!==top){
      Object.assign(window.chrome??={},{runtime:{getURL:path=>location.origin+'/extension/'+path},tabs:{connect:()=>parent.pair()}})
      window.SpeechRecognition=class {start(){window.mic=this} abort(){}}
    }""")
    page.evaluate("""url=>{const el=document.createElement('iframe');el.width=440;el.height=900;el.src=url;document.body.append(el)}""",base+'/extension/assistant.html#id=1&doc=test&lang=en&origin='+base)
    a=page.frame_locator('iframe')
    def click(x):a.locator('#'+x).click()
    def field(x):return a.locator('#'+x)
    field('field').locator('option').first.wait_for(state='attached')
    assert field('field').locator('option').count()==7
    click('speak');click('apply')
    field('speak').evaluate("el=>el.ownerDocument.defaultView.mic.onresult({results:[[{transcript:'Asha Patil'}]]})")
    click('cancel')
    assert not page.input_value('[autocomplete=name]')
    click('speak')
    field('speak').evaluate("el=>el.ownerDocument.defaultView.mic.onresult({results:[[{transcript:'Anita Patil'}]]})")
    click('apply')
    page.wait_for_function("document.querySelector('[autocomplete=name]').value==='Anita Patil'")
    print('PASS simulated speech, consent and page input events')
    field('answer').fill('wrong');click('preview');click('apply')
    assert 'email' in field('warning').inner_text().lower()
    click('cancel')
    click('sample')
    field('confirm').wait_for(state='visible',timeout=90000)
    assert field('rows').locator('input[type=checkbox]').count()==5,field('rows').inner_text()
    assert not page.input_value('input[type=email] >> nth=0')
    click('apply')
    page.wait_for_function("document.querySelector('select').value==='PNQ'")
    assert page.input_value('[autocomplete=name]')=='Anita Patil'
    assert not page.input_value('#other')
    assert page.evaluate('changes===6 && attempts===0 && count===0')
    page.click('#send')
    assert page.evaluate('attempts===1 && count===0')
    page.evaluate('approved=true')
    page.click('#send')
    assert page.evaluate('attempts===2 && count===1')
    print('PASS real OCR, empty-only fill, select mapping, form isolation, no auto-submit and native cancellation/approval')
    page.evaluate("""()=>{let x=document.createElement('input');x.name='phone';document.querySelector('form').append(x)}""")
    field('field').locator('option').nth(7).wait_for(state='attached')
    field('language').select_option('mr')
    field('field').select_option(index=6)
    field('answer').fill('९८७६५४३२१०');click('preview')
    page.evaluate("document.querySelector('[name=phone]:not([type=hidden])').value='9876500000'")
    click('apply')
    page.wait_for_timeout(350)
    assert page.input_value('[name=phone]:not([type=hidden])')=='9876500000'
    assert not errors,errors
    print('PASS dynamic fields, Marathi and stale preview protection')
    page.fill('[autocomplete=name]','')
    field('file').set_input_files('public/sample.png')
    field('confirm').wait_for(state='visible',timeout=90000)
    assert field('rows').locator('input[type=checkbox]').count()==1
    click('cancel')
    assert not page.input_value('[autocomplete=name]')
    print('PASS Marathi + English OCR worker on uploaded sample and cancellation')
    assert not errors,errors
    b.close()
server.shutdown()
