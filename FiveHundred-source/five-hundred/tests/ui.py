"""Plays the built game in a real browser using only clicks. Run: python3 tests/ui.py [screenshot_dir]"""
import sys, pathlib, json
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parent.parent
shots=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/fh-shots'); shots.mkdir(parents=True,exist_ok=True)
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('console', lambda m: m.type=='error' and 'ERR_' not in m.text and errors.append(m.text))
    pg.goto((root/'dist/FiveHundred.html').as_uri())
    pg.fill('#pname','Sam'); pg.click('#start')
    pg.wait_for_timeout(3000); pg.screenshot(path=shots/'01-start.png')
    def click(sel,n=0): pg.locator(sel).nth(n).click(timeout=4000)
    def closeall():
        while pg.locator('.win:visible [data-w=close]').count(): pg.locator('.win:visible [data-w=close]').last.click(force=True)
    # --- a quiet desktop: nothing opens itself, no end-day button, $500
    assert pg.locator('.win').count()==0, 'no window should open by itself'
    assert pg.locator('[data-a=endday], [data-a=skip]').count()==0
    assert pg.locator('#icons .dicon').all_inner_texts()==['Search','Wallet','Mail\n1'] or len(pg.locator('#icons .dicon').all())==3, pg.locator('#icons .dicon').all_inner_texts()
    assert '$500' in pg.inner_text('#balance'), pg.inner_text('#balance')
    # --- clock runs, pauses, speeds up, and rolls days over by itself
    t0=pg.inner_text('#clocktime'); pg.wait_for_timeout(2300); assert pg.inner_text('#clocktime')!=t0,'clock should move'
    click('[data-a=speed][data-p="0"]'); t1=pg.inner_text('#clocktime'); pg.wait_for_timeout(2200); assert pg.inner_text('#clocktime')==t1,'pause'
    d0=pg.inner_text('.clock small'); click('[data-a=speed][data-p="10"]'); pg.wait_for_timeout(27000); assert pg.inner_text('.clock small')!=d0,'day should roll over'
    click('[data-a=speed][data-p="0"]')
    # --- desktop search, results, ads, sentences find nothing
    pg.fill('#deskq','jobs'); pg.press('#deskq','Enter')
    txt=pg.inner_text('.win .body'); assert all(n in txt for n in ['TaskHarbor','NeighborBoard','Shiftly']), txt[:300]
    assert pg.locator('.adcol .ad').count()>=4
    pg.screenshot(path=shots/'02a-results.png')
    def search(q):
        i=pg.locator('.win:visible .lsearch input').last; i.fill(q); i.press('Enter')
    def results(): return pg.locator('.win:visible .results b').all_inner_texts()
    for q,need in [('business','Founders Exchange'),('businesses','Company Directory'),('investing','Brightline'),('Real Estate!','Hearthstone'),('cars','MotorLot'),('computer repair','ToolShed'),('loan','Harborline Bank'),('crypto','Coinwell'),('buy','Swapyard')]:
        search(q); assert need in results(), (q,results())
    search('How can I make money?'); assert 'No pages found' in pg.inner_text('.win .body') and not results()
    pg.screenshot(path=shots/'02b-noresult.png')
    pg.fill('#taskq','investing'); pg.press('#taskq','Enter'); click('.results button'); assert 'Accounts open at' in pg.inner_text('.win .body'); pg.screenshot(path=shots/'02c-brightline.png')
    click('[aria-label="Search home"]'); pg.screenshot(path=shots/'02d-searchhome.png')
    # every advertisement and every search result leads to a page that renders
    seen=set()
    for q in ['jobs','business','investing','real estate','cars','buy','news','crypto','nft','auction','luxury','bank','tools','money','homes']:
        search(q); n=pg.locator('.win:visible .results button').count(); assert n, q
        for k in range(n):
            search(q); click('.results button',k); body=pg.inner_text('.win .body'); assert 'hit an error' not in body,(q,k)
            seen.add(pg.inner_text('.url')); click('[aria-label="Search home"]')
    for k in range(11):
        pg.evaluate('0')
        n=pg.locator('.adcol .ad').count()
        for a in range(n):
            click('[aria-label="Search home"]'); click('.adcol .ad',a); assert 'hit an error' not in pg.inner_text('.win .body'); seen.add(pg.inner_text('.url'))
        break
    print('pages reached:',len(seen))
    closeall()
    # --- wallet
    click('#icons [data-p=bank]'); assert 'Current balance' in pg.inner_text('.win .body') and 'Recent transactions' in pg.inner_text('.win .body'); pg.screenshot(path=shots/'02e-wallet.png')
    # --- window controls: drag, minimise from taskbar, restore, maximise
    bar=pg.locator('.win .bar b'); a=pg.locator('.win').bounding_box(); bb=bar.bounding_box(); pg.mouse.move(bb['x']+10,bb['y']+8); pg.mouse.down(); pg.mouse.move(bb['x']+130,bb['y']+60,steps=5); pg.mouse.up()
    b2=pg.locator('.win').bounding_box(); assert abs(b2['x']-a['x'])>50,(a,b2)
    click('#dock [data-p=bank]'); assert pg.locator('.win:visible').count()==0; click('#dock [data-p=bank]'); assert pg.locator('.win:visible').count()==1
    click('.win [data-w=max]'); click('.win [data-w=max]'); closeall()
    # --- start menu
    click('#startbtn'); assert pg.locator('#startmenu').is_visible(); pg.screenshot(path=shots/'02f-start.png'); click('#startbtn'); assert not pg.locator('#startmenu').is_visible()
    # --- marketplace reached through search
    def web(q):
        pg.fill('#taskq',q); pg.press('#taskq','Enter')
    def site(name,q):
        web(q); pg.locator('.win:visible .results button',has_text=name).first.click()
    # --- marketplace: buy, list, price check
    site('Swapyard','buy'); pg.screenshot(path=shots/'02-swapyard.png')
    click('.listing [data-a=inspect]')
    buys=pg.locator('.listing [data-a=buy]'); 
    prices=[float(t.replace('$','').replace(',','')) for t in pg.locator('.listing .lside .price').all_inner_texts()]
    i=min(range(len(prices)),key=lambda k:prices[k]); buys.nth(i).click()
    click('.shead [data-p$="|sec|mine"]')
    assert pg.locator('input.pin').count()>=1,'bought item should appear'
    pg.fill('input.pin >> nth=0','30'); click('[data-a=list]'); assert 'Listed at' in pg.inner_text('.win .body')
    click('[data-a=pricecheck]'); assert 'typical sale range' in pg.inner_text('.win:visible >> nth=-1').lower()
    closeall()
    # --- tabs and in-site search
    click('#icons [data-p=browser]'); click('.plus'); assert pg.locator('.btab').count()==2
    site('Swapyard','buy'); pg.fill('.search input','zzzz'); pg.press('.search input','Enter'); assert 'No listings match' in pg.inner_text('.win .body')
    click('[data-a=clearsearch]')
    # --- do a job with its minigame, via rush and via play
    site('NeighborBoard','jobs')
    if pg.locator('[data-a=dojob]').count(): click('[data-a=dojob]')
    site('TaskHarbor','jobs')
    if pg.locator('[data-a=startgame]').count():
        click('[data-a=startgame]')
        for _ in range(14):
            if pg.locator('[data-a=finishgame]').count(): break
            if pg.locator('[data-a=gorder]').count():
                done=pg.locator('[data-a=gorder][disabled]').count(); click(f'#modal [data-a=gorder][data-p="{done}"]')
            else: click('#modal [data-a=gpick][data-p="1"]')
        pg.screenshot(path=shots/'04-game.png'); click('[data-a=finishgame]')
    closeall()
    # --- calculator
    click('#startbtn'); click('#startmenu [data-p=calc]')
    for k in ['1','2','*','(','3','+','4',')','=']: click(f'.keys [data-p="{k}"]')
    assert pg.inner_text('.calc output')=='84', pg.inner_text('.calc output'); closeall()
    # --- save / reload / continue
    def openmenu(): click('#startbtn'); click('#startmenu [data-a=menu]')
    day=pg.inner_text('.clock small'); openmenu(); click('[data-a=saveslot][data-p="1"]')
    pg.reload(); click('#cont'); click('[data-a=speed][data-p="0"]'); assert pg.inner_text('.clock small')==day,'autosave restores date'
    openmenu(); click('[data-a=exportsave]'); save=pg.input_value('#savetext'); click('#modal [data-a=closemodal]')
    openmenu(); click('[data-a=importsave]'); pg.fill('#savein','garbage'); click('[data-a=doimport]'); pg.fill('#savein',save); click('[data-a=doimport]')
    click('[data-a=speed][data-p="0"]'); assert pg.inner_text('.clock small')==day
    # a save made by the previous version (no "visited" list) still loads
    old=json.loads(save); del old['visited']; openmenu(); click('[data-a=importsave]'); pg.fill('#savein',json.dumps(old)); click('[data-a=doimport]'); click('[data-a=speed][data-p="0"]'); web('jobs'); closeall()
    # --- rich late-game state, loaded through the public Import feature
    o=json.loads(save); o['cash']=900000000; o['peakNW']=900000000; o['nwCache']=900000000; o['credit']=800; o['stats']['sales']=200; o['stats']['trades']=10
    for k in ['appraisal','tech','writing','design','labor','business','finance']: o['skills'][k]=2000
    openmenu(); click('[data-a=importsave]'); pg.fill('#savein',json.dumps(o)); click('[data-a=doimport]'); click('[data-a=speed][data-p="0"]')
    ids=pg.locator('#icons [data-a=open]').evaluate_all('e=>e.map(x=>x.dataset.p)'); print('desktop apps',len(ids))
    assert len(ids)==15, ids
    def yes():
        if pg.locator('#modal [data-a=confirmed]').count(): click('#modal [data-a=confirmed]')
    # business
    site('Founders Exchange','business'); click('[data-a=regbiz][data-p=cafe]'); pg.fill('#bizname','Sam & <b>Co</b>'); click('[data-a=regok]')
    for t in ['grow','books','run']: pg.locator(f'.win:visible [data-p$="|bsec|{t}"]').last.click()
    click('[data-a=bprice][data-p$="|1"]'); click('[data-a=bads][data-p$="|1"]')
    click('.win:visible [data-p$="|bsec|grow"]'); click('[data-a=hire][data-p$="|1"]'); click('.win:visible [data-p$="|bsec|run"]')
    pg.screenshot(path=shots/'06-venture.png'); closeall()
    # investing
    click('#icons [data-p=invest]'); pg.screenshot(path=shots/'07-invest.png')
    click('[data-p$="|so|hidiv"]'); click('tr.click',6); pg.fill('#buyamt','5000'); click('[data-a=buysec]'); click('[data-a=sellsec][data-p$="|0.5"]')
    click('.win [data-p$="|t|"]'); click('[data-p$="|sec|port"]'); closeall()
    click('#icons [data-p=trade]'); pg.fill('#shortamt','1000'); click('[data-a=short]'); click('[data-a=cover]'); closeall()
    click('#icons [data-p=crypto]'); pg.screenshot(path=shots/'08-crypto.png'); click('.coinrow'); pg.fill('#coinamt','2000'); click('[data-a=buycoin]'); click('[data-p$="|c|"]'); click('[data-p$="|sec|mine"]'); pg.screenshot(path=shots/'09-mycoins.png'); closeall()
    # real estate
    click('#icons [data-p=realty]'); pg.screenshot(path=shots/'10-realty-hub.png'); click('.bigtile'); click('[data-p$="|ps|dear"]'); click('[data-p$="|ps|cheap"]'); pg.screenshot(path=shots/'11-listings.png')
    click('[data-a=buyprop][data-p$="|0"]'); yes(); click('[data-p$="|sec|mine"]'); pg.select_option('select[data-change=rentset]','1.08'); click('[data-a=reno]'); click('[data-p$="|sec|dev"]'); click('[data-a=project]'); closeall()
    # cars, home, fleet
    click('#icons [data-p=cars]'); click('[data-a=buycar]'); yes(); pg.screenshot(path=shots/'12-cars.png'); closeall()
    site('NestFinder','apartments'); click('[data-a=movehome][data-p=mansion]'); yes(); site('Maison Row','luxury'); click('[data-a=buylux]'); yes(); closeall()
    click('#icons [data-p=things]'); click('.residence'); click('[data-a=homeup]'); click('.ahead [data-p$="|sec|home"]')
    for kind,shop in [('hangar','airshop'),('marina','seashop')]:
        click(f'.place[data-p$="|sec|{kind}"]'); click('[data-a=berth][data-p$="|2"]'); click(f'.empty [data-a=view]'); pg.screenshot(path=shots/f'13-{shop}.png'); click('[data-a=buyfleet]'); yes(); click('.ahead [data-p$="|sec|home"]')
    pg.screenshot(path=shots/'14-myworld.png'); closeall()
    # collections, auctions, nft, bank, ledger, files, mail, boardroom
    click('#icons [data-p=collect]'); pg.screenshot(path=shots/'15-collections.png'); click('.settile'); click('[data-a=buypiece]'); pg.screenshot(path=shots/'16-stamps.png')
    for s in ['retro','unique','insignia']:
        click('.ahead [data-p$="|cs|all"]'); click(f'[data-p$="|cs|{s}"]')
    closeall()
    click('#icons [data-p=auction]'); click('[data-a=buylot]'); yes(); click('[data-p$="|sec|mine"]'); closeall()
    click('#icons [data-p=mint]'); click('[data-a=buynft]'); pg.screenshot(path=shots/'17-mint.png'); click('[data-p$="|sec|mine"]'); closeall()
    click('#icons [data-p=bank]'); click('[data-p$="|sec|cards"]'); pg.screenshot(path=shots/'18-cards.png'); click('[data-a=usecard]'); click('[data-p$="|sec|tx"]'); click('[data-p$="|sec|loans"]'); pg.fill('#loan-personal','1000'); click('[data-a=borrow][data-p=personal]'); click('[data-a=payloan][data-p$="|1"]'); closeall()
    # let a lot of time pass: quarterly tax, weekly bills
    click('[data-a=speed][data-p="10"]'); pg.wait_for_timeout(60000); click('[data-a=speed][data-p="0"]')
    click('#icons [data-p=ledger]'); pg.screenshot(path=shots/'19-ledger.png'); click('[data-p$="|sec|cf"]'); click('[data-p$="|sec|tax"]'); click('[data-a=autopay]'); closeall()
    click('#startbtn'); click('#startmenu [data-a=goals]')
    for s in ['skills','things','notes','goals']: click(f'[data-p$="|sec|{s}"]')
    closeall(); click('#icons [data-p=mail]'); 
    for k in range(min(8,pg.locator('.mrow').count())): click('.mrow',k)
    closeall(); click('#icons [data-p=deals]'); click('[data-a=acquire]'); yes(); closeall()
    click('.trayb'); pg.keyboard.press('Escape')
    # desktop with several windows, then every app at phone width
    click('#icons [data-p=bank]'); site('Swapyard','buy'); click('#icons [data-p=venture]')
    pg.screenshot(path=shots/'20-late-desktop.png'); closeall()
    pg.set_viewport_size({'width':390,'height':780}); wide=[]
    pg.fill('#deskq','jobs'); pg.press('#deskq','Enter'); w=pg.evaluate("(()=>{const b=document.querySelector('.win:not([hidden]) .body'); return b.scrollWidth-b.clientWidth})()"); assert w<=4,('results',w); pg.screenshot(path=shots/'21-phone-results.png'); closeall(); pg.screenshot(path=shots/'21-phone-desktop.png')
    for a in ids:
        click(f'#icons [data-p={a}]')
        w=pg.evaluate("(()=>{const b=document.querySelector('.win:not([hidden]) .body'); return b.scrollWidth-b.clientWidth})()")
        if w>4: wide.append((a,w))
        if a in('market','things','bank'): pg.screenshot(path=shots/f'21-phone-{a}.png')
        closeall()
    print('phone overflow:',wide, 'page overflow:', pg.evaluate('document.documentElement.scrollWidth-innerWidth'))
    assert '<b>Co</b>' not in pg.content()
    for vw,vh in [(1920,1080),(1280,720),(1000,700)]:
        pg.set_viewport_size({'width':vw,'height':vh}); pg.screenshot(path=shots/f'22-{vw}.png')
    b.close()
print('ERRORS:',errors if errors else 'none')
