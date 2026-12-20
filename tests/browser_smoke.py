from pathlib import Path
import os,contextlib,http.server,socketserver,threading
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(ROOT/'dist'),**kwargs)
 def log_message(self,*args):pass
with socketserver.TCPServer(('127.0.0.1',0),Handler) as server:
 threading.Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"));page=browser.new_page(viewport={'width':1280,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{server.server_address[1]}/');page.locator('#rows tr').first.wait_for(timeout=60000)
  pick = page.locator('#pick button')
  pick.filter(has_text='TELUS').click()
  pick.filter(has_text='Rogers').click()
  assert 'asn=852' in page.url and 'peer=812' in page.url
  assert page.locator('#rows tr').count() == 2
  page.locator('button.bar').first.click()
  assert page.locator('#detail').is_visible()
  pick.filter(has_text='TELUS').click()
  assert not page.locator('#detail').is_visible()
  assert 'asn=812' in page.url and 'peer=' not in page.url
  page.locator('#clear').click()
  assert 'asn=' not in page.url
  page.locator('#query').fill('zzzz_no_such_record_5938');assert page.locator('#rows tr').count()==0;assert page.locator('#empty').is_visible()
  page.locator('#query').fill('');page.locator('#rows tr button').first.click();assert page.locator('#detail').is_visible()
  with page.expect_download() as download:page.locator('#export').click()
  assert download.value.suggested_filename.endswith('.csv')
  page.locator('#snapshot').select_option(index=1);page.locator('#rows tr').first.wait_for(timeout=60000)
  page.locator('#detail').evaluate('(el)=>el.hidden=true')
  page.locator('body').press('Control+Home');(ROOT/'browser-checks').mkdir(exist_ok=True);page.screenshot(path=str(ROOT/'browser-checks/desktop.png'),full_page=True)
  page.set_viewport_size({'width':390,'height':844});page.screenshot(path=str(ROOT/'browser-checks/mobile.png'),full_page=True)
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), 'Mobile viewport overflow'
  page.set_viewport_size({"width":320,"height":800})
  page.route('**/ccts-ledger/data/**',lambda route:route.fulfill(status=503))
  page.goto(page.url.split('?')[0].split('#')[0]+'?asn=852#explorer')
  page.locator('#jump').click()
  page.wait_for_function("document.querySelector('#counts').textContent.includes('unavailable')")
  assert page.input_value('#filter-provider')=='TELUS'
  assert page.locator('#rows tr').count()==1
  credit={'licenseUrl':'https://www.ccts-cprst.ca/example','attribution':'Example credit'}
  index=dict(credit,editions=[dict(year=2025,start='2024-08-01',end='2025-07-31')],retrieved='2026-01-01')
  summary=dict(credit,year=2025,dimensions=[['','TELUS Communications Inc.'],['','Ontario'],['','Internet']],
   topics=[['Billing','Charge']],groups={'In-mandate:1:0:1':[2,{'0':3}],'In-mandate:0:0:1':[4,{'0':6}]})
  page.route('**/ccts-ledger/data/**',lambda route:route.fulfill(json=index if 'index.json' in route.request.url else summary))
  page.reload()
  page.locator('#complaints').scroll_into_view_if_needed()
  page.locator('#issue-list li').first.wait_for()
  assert '3 internet issues across 2' in page.inner_text('#counts')
  assert 'ip=TELUS+Communications+Inc.' in page.get_attribute('#ledger','href')
  page.select_option('#region','Ontario')
  assert 'No matching issue rows' in page.inner_text('#counts')
  assert 'place=Ontario' in page.get_attribute('#ledger','href')
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  summary['dimensions'][0].append('Rogers/Shaw')
  for width in (1280,320):
   page.set_viewport_size({"width":width,"height":880})
   page.goto(page.url.split('?')[0]+'?asn=852&peer=812&iy=2025&place=Ontario#explorer')
   page.wait_for_selector('#return-pair')
   assert 'with=Rogers%2FShaw' in page.get_attribute('#return-pair','href')
   assert page.input_value('#region')=='Ontario'
   assert page.input_value('#filter-peer')=='Rogers'
   assert page.locator('#rows tr').count()==2
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
   page.select_option('#filter-peer','')
   assert page.locator('#rows tr').count()==1 and 'peer=' not in page.url
   assert page.is_hidden('#return-pair')
  assert not errors,errors
  browser.close()
 server.shutdown()
print('Desktop/mobile flows and CSV passed')
