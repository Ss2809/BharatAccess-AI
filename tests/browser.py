from playwright.sync_api import sync_playwright
import os
os.makedirs("test-results",exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    page=b.new_page(viewport={'width':1280,'height':940})
    page.set_default_timeout(6000)
    page.goto('http://127.0.0.1:3000/classic.html')
    page.wait_for_selector('nav')
    page.screenshot(path='test-results/home.png')
    def click(s):
        page.get_by_role('button',name=s,exact=True).click()
    for i in range(3):
        page.locator('nav button').nth(i).click()
        click('Try sample')
        page.wait_for_selector('dialog')
        assert not page.locator('#name').input_value()
        click('Apply details')
        assert page.locator('#name').input_value()=='Asha Patil'
        click('Review form')
        click('Finish demo')
        click('Start again')
    page.set_viewport_size({'width':360,'height':800})
    click('मराठी')
    page.get_by_placeholder('प्रश्न विचारा…').fill('शिष्यवृत्ती')
    click('पाठवा')
    page.locator('aside').get_by_text('शिष्यवृत्ती',exact=True).click()
    assert page.locator('#income').count()==1
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    print('Three workflows, OCR consent, Marathi switch, mobile width passed')
    b.close()
