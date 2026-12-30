from playwright.sync_api import sync_playwright
import pathlib,sys
def check(b,width,css):
 p=b.new_page(viewport={"width":width,"height":844},is_mobile=width<600,has_touch=width<600)
 p.set_default_timeout(10000)
 p.on("response",lambda r: print(r.status,r.url) if "game.css?" in r.url else None)
 p.on("pageerror",lambda e: print('error',str(e)[:200]))
 p.goto('https://bashmakak.github.io/mandarin/?levels=1&qa=bank-contrast-1')
 def by(t):return p.get_by_text(t,exact=True)
 by('Создать с нуля').click()
 print('editor',width,p.locator('body').inner_text()[:320])
 p.locator('.lvTypeSelect').click()
 p.locator('.lvKindCard').filter(has_text="Комикс").click()
 by('Из банка игры').click()
 items=p.locator('.lvBankItem')
 items.first.wait_for()
 p.mouse.move(0,0)
 def props(e):
  return e.evaluate("""e=>[getComputedStyle(e.querySelector("span")).color,getComputedStyle(e.querySelector("svg")).color,getComputedStyle(e).backgroundColor,e.clientWidth,e.scrollWidth]""")
 print(css,items.count(),props(items.first))
 assert items.evaluate_all("""nodes=>nodes.every(e=>getComputedStyle(e.querySelector('span')).color==='rgb(34, 19, 48)' && e.scrollWidth<=e.clientWidth+1)""")

 assert props(items.first)[0]=='rgb(34, 19, 48)'
 assert items.count()>=20
 chosen=items.nth(1).locator('span').inner_text()
 p.locator('.lvSearch input').fill(chosen[:24])
 items.first.click()
 assert p.locator('#lv-field-text').input_value()==chosen
 if p.locator('.lvMobileNav button').first.is_visible():
  p.locator('.lvMobileNav button').filter(has_text='Раунды').first.click()
 p.locator('.lvAddButton').click()
 print(p.locator('.lvKindCard b').all_text_contents())
 p.locator('.lvKindCard').filter(has_text='Викторина').click()
 by('Выбрать из банка игры').click()
 items.first.wait_for()
 print('quiz',props(items.first),items.first.locator('small').evaluate('e=>getComputedStyle(e).color'))
 items.first.click()
 print('pressed',props(items.first))
 p.wait_for_function("getComputedStyle(document.querySelector('.lvBankItem')).backgroundColor==='rgb(165, 248, 220)'")
 assert props(items.first)[:3]==['rgb(34, 19, 48)','rgb(34, 97, 73)','rgb(165, 248, 220)']
 items.nth(1).click()
 assert p.locator('.lvBankItem[aria-pressed=true]').count()==2
 p.locator('.lvBankActions button').click()
 assert not items.count()
 print('PASS',width)
 p.close()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--no-sandbox'])
 for width,css in [(390,'fixed.css'),(1280,'fixed.css')]:check(b,width,css)
 b.close()
