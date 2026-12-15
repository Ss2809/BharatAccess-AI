"""Exercise the actual UI and guide with a local Chrome API adapter in Chromium."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'extension'
adapter = """
window.prefs={};window.regs=[];window.changes=[];
Object.assign(window.chrome??={},{
 storage:{local:{
   get:async()=>prefs,
   set:async x=>{Object.assign(prefs,x); changes.forEach(f=>f(Object.fromEntries(Object.entries(x).map(([k,v])=>[k,{newValue:v}])),'local'))}
 },onChanged:{addListener:f=>changes.push(f)}},
 tabs:{query:async()=>[{id:1,url:'https://example.org/app'}],sendMessage:async(_,m)=>({running:true})},
 runtime:{onMessage:{addListener:f=>window.handler=f}},
 permissions:{request:async()=>true,remove:async()=>true},
 scripting:{getRegisteredContentScripts:async()=>regs,registerContentScripts:async a=>regs.push(...a),unregisterContentScripts:async()=>regs.length=0}
});
window.act=action=>handler({type:'ba',action,lang:prefs.lang||'mr'},null,r=>window.result=r);
window.played=[];
const original=Audio.prototype.play;
Audio.prototype.play=function(){played.push(this);return original.call(this)};
"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    page=b.new_page()
    page.set_default_timeout(3500)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)) or print(e))
    page.add_init_script(adapter)
    for view in ['setup','popup']:
        page.goto((root/(view+'.html')).as_uri())
        for lang in ['mr','hi','en']:
            page.select_option('#lang',lang)
            page.click('#demo')
            page.wait_for_function("played.at(-1)?.currentTime>0.05")
            assert page.evaluate('played.at(-1).src===BA.audio["'+lang+'"].test')
            if view=='setup':
                page.click('#save')
            assert page.evaluate("prefs.lang")==lang
        if view=='popup':
            page.click('#access')
            assert page.evaluate("regs[0].matches[0]")=='https://example.org/*'
            page.click('#stop')
            assert page.evaluate("prefs.paused && played.at(-1).paused")
            page.click('#access')
            assert page.evaluate("regs.length")==0
    page.goto('about:blank')
    page.evaluate(adapter) if not page.evaluate("!!window.prefs") else None
    page.set_content("""<input type=password name=name><input autocomplete=one-time-code type=tel>
    <label>Full Name<input></label><input aria-label="शहर"><input type=email>
    <textarea placeholder="पता"></textarea><input autocomplete=cc-number name=phone>""")
    for file in [root/'labels.js',*sorted((root/'audio').glob('*.js')),root/'guide.js']:
        page.add_script_tag(path=str(file))
    page.evaluate("prefs.lang='hi'; baAuto()")
    page.wait_for_function("played[0]?.currentTime>0")
    assert page.evaluate("played[0].src===BA.audio.hi.form")
    for i,k in enumerate(['name','city','email','address'],2):
        page.locator("input,textarea").nth(i).click()
        assert page.evaluate("played.at(-1).src===BA.audio.hi."+k)
    for i in [0,1,6]:
        page.locator("input,textarea").nth(i).click()
        assert page.evaluate("played.at(-1).paused && played.length===5")
    page.evaluate("act('start')")
    page.click('#bharat-stop')
    page.locator('textarea').click()
    assert page.evaluate("prefs.paused && played.at(-1).paused && played.length===6")
    page.evaluate("act('start');act('next');act('repeat');act('stop')")
    assert page.evaluate('!result.running')
    count=page.evaluate("""async()=>{
    let n=0;const ctx=new AudioContext()
    for(const language of BA.langs)for(const url of Object.values(BA.audio[language])){
      const a=await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());
      if(a.duration>.4&&a.getChannelData(0).some(x=>x>.02))n++
    }
    await ctx.close();return n}""")
    assert count==51,count
    assert not errors,errors
    print('PASS: setup, popup, language settings, simulated site access, focused fields, sensitive inputs, stop, all 51 audio clips')
    b.close()
