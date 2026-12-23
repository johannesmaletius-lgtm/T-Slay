from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import io,os
d=Path(__file__).parent.parent.resolve()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for size,mobile in [({'width':1440,'height':1000},False),({'width':390,'height':844},True)]:
  pg=b.new_page(viewport=size,has_touch=mobile,is_mobile=mobile,device_scale_factor=1)
  errors=[]
  pg.on('pageerror',lambda e: errors.append(str(e)))
  pg.goto((d/'p7-mechanics-preview.html').as_uri())
  pg.evaluate('document.fonts.ready')
  def capture(tab):
   pg.wait_for_timeout(300)
   assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), (tab,mobile)
   im=Image.open(io.BytesIO(pg.screenshot(full_page=True))); im.save(d/f'p7-{tab}-{"mobile" if mobile else "desktop"}.webp',quality=84)
  def click(selector):
   obj=pg.locator(selector)
   if mobile: obj.tap()
   else: obj.click()
  capture('skills')
  click('button:text("Ersetzen und Upgrade verlieren")')
  assert 'Standhalten ausgerüstet' in pg.locator('#skills .feedback').inner_text()
  assert pg.locator('#skills .slot').count()==3
  click('#reset')
  click('button:text("Deckung behalten")')
  assert 'Upgrade bleiben erhalten' in pg.locator('#skills .feedback').inner_text()
  click('[data-tab=items]')
  click('.item:has-text("Kondensat")')
  assert pg.locator('button:text("Jetzt verwenden")').is_disabled()
  click('.target:has-text("Nyra")')
  capture('items')
  click('button:text("Jetzt verwenden")')
  assert '22/28' in pg.locator('.target:has-text("Nyra")').inner_text()
  assert pg.locator('.item:has-text("Energiespeicher")').is_disabled()
  click('button:text("Runde beenden")')
  click('.item:has-text("Energiespeicher")')
  click('button:text("Jetzt verwenden")')
  assert pg.locator('.energy-dots').get_attribute('aria-label')=='5 Energie'
  assert pg.locator('.item:has-text("Leer")').count()==2
  click('[data-tab=contracts]')
  click('.contract:has-text("Ozai")')
  capture('contracts')
  click('button:text("Vertrag bestätigen")')
  assert 'Ozai' in pg.locator('#contracts .feedback').inner_text()
  click('#reset')
  click('[data-tab=contracts]')
  click('button:text("Ohne Vertrag weiter")')
  assert 'Neutral bestätigt' in pg.locator('#contracts .feedback').inner_text()
  assert not errors,errors
  print('PASS',size,'touch' if mobile else 'mouse')
 b.close()
