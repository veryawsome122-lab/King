/* ===== UI: Lookout, the in-game search engine. It is a fixed index of pages that exist in this world.
   It matches simple words only. It never writes an answer. ===== */
Object.assign(SITES, {
  directory:{url:'millbrookdirectory.com',name:'Company Directory'},
  harbor:{url:'harborlinebank.com',name:'Harborline Bank'},
  brightline:{url:'brightline.com',name:'Brightline'},
  hearth:{url:'hearthstonerealty.com',name:'Hearthstone'},
  coinwell:{url:'coinwell.io',name:'Coinwell'},
  motorlot:{url:'motorlot.com',name:'MotorLot'},
  gavelco:{url:'gavelandvale.com',name:'Gavel & Vale'},
  chainmint:{url:'chainmint.art',name:'ChainMint'},
});

/* one entry per page. "tags" are the words and short phrases that find it. */
const INDEX = [
 {id:'free', text:'Small jobs and computer-based work. Freelance projects paid when delivered.', tags:'jobs,job,work,freelance,freelancing,gigs,gig,online work,computer work,side jobs,remote work'},
 {id:'local', text:'Odd jobs from people near you: errands, yard work, moving, washing.', tags:'jobs,job,work,local jobs,local,odd jobs,gigs,gig,errands,services,side jobs'},
 {id:'shift', text:'Hourly shifts with local employers. Steady pay, a few a week.', tags:'jobs,job,work,shifts,shift,careers,career,employment,hiring,part time'},
 {id:'founders', text:'Browse business opportunities and register a company of your own.', tags:'business,businesses,business opportunities,opportunity,opportunities,company,companies,startup,open a business,start a business,franchise'},
 {id:'directory', text:'Listed companies of the Millbrook Exchange, sorted by industry.', tags:'business,businesses,company,companies,directory,company directory,industry,industries'},
 {id:'swap', text:'Secondhand marketplace for people buying and selling locally.', tags:'buy,sell,selling,shopping,marketplace,market,secondhand,used,resale,resell,reselling,flip,flipping,items,products'},
 {id:'sold', text:'Price guide showing what used items really sold for.', tags:'sell,prices,price,price check,price guide,resale,resell,reselling,flipping,value'},
 {id:'lots', text:'Customer returns and clearance stock, sold unsorted by the box.', tags:'buy,wholesale,liquidation,pallets,pallet,returns,bulk,resale,resell,reselling'},
 {id:'tools', text:'Work tools, storage space and computer upgrades.', tags:'tools,tool,equipment,supplies,computer,computers,computer repair,repair,upgrade,upgrades,storage,shop,shopping'},
 {id:'brightline', text:'Brokerage for shares and investment funds.', tags:'investing,invest,investment,investments,stocks,stock,shares,funds,fund,etf,etfs,broker,stock market,trading'},
 {id:'learn', text:'A plain-English guide to money, shares, tax and debt.', tags:'investing,invest,money,finance,guide,learn,taxes,tax,debt'},
 {id:'wire', text:'Market moves, company news and what the economy is doing.', tags:'news,economy,market news,markets,stock market,investing'},
 {id:'coinwell', text:'Exchange for digital coins. Very large price swings.', tags:'crypto,cryptocurrency,coins,coin,bitcoin,wallet crypto,investing,trading'},
 {id:'chainmint', text:'Marketplace for digital collectibles.', tags:'nft,nfts,digital art,collectibles,crypto'},
 {id:'hearth', text:'Property for sale: parking spaces, condos, houses and commercial buildings.', tags:'real estate,property,properties,houses,house,condo,condos,rental,rentals,landlord,mortgage,buildings,realty'},
 {id:'homes', text:'Find somewhere better to live, to rent or to buy.', tags:'real estate,apartments,apartment,housing,homes,home,house,houses,rent,renting,rentals,room,move'},
 {id:'motorlot', text:'Cars from tired runabouts to supercars.', tags:'cars,car,vehicle,vehicles,auto,autos,truck,dealer,dealership,transport'},
 {id:'gavelco', text:'Weekly auctions of rare objects.', tags:'auction,auctions,collectibles,collectible,antiques,art,rare'},
 {id:'maison', text:'Watches, art, travel and other expensive pleasures.', tags:'luxury,travel,watches,watch,jewellery,jewelry,art,experiences,shopping'},
 {id:'harbor', text:'Your bank: accounts, savings and loans.', tags:'bank,banking,loan,loans,savings,credit,borrow,money,finance'},
];
const QUICK = ['jobs','business','investing','real estate','cars','tools','buy','news'];
const tidy = q => String(q||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().slice(0,60);
function findPages(query){
  const q=tidy(query); if (!q) return [];
  const words=q.split(' ');
  return INDEX.map((e,i)=>{
    const name=tidy(SITES[e.id].name), tags=e.tags.split(',');
    let score=0;
    if (name===q) score=100;
    else if (tags.includes(q)) score=80-tags.indexOf(q)*.5;
    else if (words.length<=3){
      /* a few keywords: every one must be a listed word. Sentences find nothing. */
      const known=new Set([...tags, ...tags.flatMap(t=>t.split(' ')), ...name.split(' ')]);
      if (words.every(w=>known.has(w))) score=40;
    }
    return {e, score, i};
  }).filter(r=>r.score>0).sort((a,b)=>b.score-a.score || a.i-b.i).map(r=>r.e);
}
function runSearch(query){
  const q=tidy(query);
  A.go(q ? 'q:'+q : 'home');
}

/* ---------- advertisements. Every one leads to a page that exists. ---------- */
const lowest = list => Math.min(...list);
const ADS = [
 {go:'founders', cls:'a1', head:'OPEN A BUSINESS TODAY', line:()=>'Register your company with Founders Exchange.', cta:'See opportunities'},
 {go:'founders', cls:'a2', head:'LOW-COST BUSINESS OPPORTUNITY', line:()=>`Vending routes from ${money(BIZ.vending.cost*cpi(),true)}. Terms apply.`, cta:'Take a look', set:{fg:'Street'}},
 {go:'homes', cls:'a3', head:'NEW APARTMENTS AVAILABLE', line:()=>`Rentals from ${money(lowest(HOMES.filter(h=>h.rent && h.id!=='room').map(h=>h.rent))*cpi())} a week.`, cta:'View homes'},
 {go:'tools', cls:'a4', head:'SLOW COMPUTER?', line:()=>`Upgrades from ${money(lowest(SHOP.filter(s=>s.cat==='Computer').map(s=>s.price))*cpi())} at ToolShed.`, cta:'Speed it up'},
 {go:'brightline', cls:'a5', head:'INVEST IN THE FUTURE', line:()=>'Shares and funds with Brightline. Prices can fall.', cta:'Learn more'},
 {go:'motorlot', cls:'a6', head:'BUY YOUR FIRST VEHICLE', line:()=>`Cars from ${money(lowest(Object.values(CARS).map(c=>c.price))*cpi(),true)} at MotorLot.`, cta:'Browse cars'},
 {go:'shift', cls:'a7', head:'NEED CASH THIS WEEK?', line:()=>'Local employers are looking for shift cover.', cta:'See shifts'},
 {go:'lots', cls:'a8', head:'RETURNS BY THE BOX', line:()=>'BinLot clearance lots. Contents unknown. No refunds.', cta:'Shop lots'},
 {go:'tools', cls:'a9', head:'GEAR UP, EARN MORE', line:()=>'The right tools open better-paying jobs.', cta:'Visit ToolShed'},
 {go:'maison', cls:'a10', head:'FOR THOSE WHO HAVE ARRIVED', line:()=>'Maison Row. Objects and experiences.', cta:'Enter'},
 {go:'doubler', cls:'doubler', head:'TURN $100 INTO $900!!!', line:()=>'WHILE YOU SLEEP. ONLY 3 SPOTS LEFT', cta:'CLICK NOW'},
];
function adCard(i){ const a=ADS[i]; return `<button class="ad ad-${a.cls}" data-a="adclick" data-p="${i}"><small>Sponsored</small><b>${a.head}</b><span>${a.line()}</span><u>${a.cta} ›</u></button>`; }
/* the set shown rotates with the date and the page, so the web keeps changing */
function adIndexes(seed, n, skip){
  const pool=ADS.map((a,i)=>i).filter(i=>ADS[i].go!==skip), start=(Math.floor((S.day-1)/2)*3+seed)%pool.length, out=[];
  for (let k=0; out.length<Math.min(n,pool.length); k++) out.push(pool[(start+k)%pool.length]);
  return out;
}
const adColumn = (seed, n) => `<aside class="adcol" aria-label="Advertisements">${adIndexes(seed,n).map(adCard).join('')}</aside>`;
const adSlot = (seed, current) => adCard(adIndexes(seed,1,current)[0]);
A.adclick=i=>{ const a=ADS[+i]; A.go(a.go); if (a.set) Object.assign(activeBrowser().view, a.set); };

/* ---------- search home and results ---------- */
const searchBar = (w, value='') => `<div class="lsearch"><span aria-hidden="true">${icon('search',17)}</span><input id="${w.id}-web" value="${esc(value)}" placeholder="Search the web…" data-enter="websearch" autocomplete="off" aria-label="Search the web">${btn('Search','websearch',[w.id],'primary')}</div>`;
A.websearch=wid=>{ const w=UI.wins.find(w=>w.id===wid); focusWin(w); const v=document.getElementById(wid+'-web').value; runSearch(v); };
const quickChips = () => `<div class="chips quick">${QUICK.map(q=>`<button class="chip" data-a="go" data-p="q:${q}">${q}</button>`).join('')}</div>`;
const wordmark = cls => `<span class="wordmark ${cls||''}">${icon('search', cls?18:34)}Lookout</span>`;

SITE.home = w => `<div class="serp"><div class="lhome">${wordmark()}${searchBar(w)}
   <p class="muted">Search the Millbrook web with a word or two.</p>${quickChips()}
   <section class="headlines"><h3>In the news</h3>${S.news.slice(0,3).map(n=>`<button data-a="go" data-p="wire"><small>${n.tag}</small>${esc(n.headline)}</button>`).join('')||'<p class="muted">A quiet day in Millbrook.</p>'}</section></div>
   ${adColumn(0,5)}</div>`;

SITE.results = (w, q) => {
  const list=findPages(q);
  const seed=[...q].reduce((a,c)=>a+c.charCodeAt(0),0);
  return `<div class="serp top"><div class="lres"><div class="reshead">${wordmark('small')}${searchBar(w,q)}</div>
    ${list.length ? `<p class="muted">${list.length} page${list.length>1?'s':''} for “${esc(q)}”</p><ol class="results">${list.map(e=>`<li><button data-a="go" data-p="${e.id}"><small>${SITES[e.id].url}</small><b>${SITES[e.id].name}</b><span>${e.text}</span></button></li>`).join('')}</ol>`
    : `<div class="noresult"><h3>No pages found for “${esc(q)}”</h3><p>Lookout matches simple words and site names. It does not answer questions. Try one of these:</p>${quickChips()}</div>`}
    </div>${adColumn(seed,4)}</div>`;
};

/* ---------- public front pages for services that need an account ---------- */
function frontPage(app, title, tag, preview){
  return () => {
    const a=APP(app), open=!!S.apps[app];
    return siteHead(title,tag)+`<div class="inner"><div class="gate">${open?`<p>Your account is active.</p>${btn('Open '+a.name,'open',[app],'primary')}`:`<p><b>Accounts open at ${a.why}.</b> When yours is approved, ${a.name} appears on your desktop. You can look around until then.</p>${meter(clamp(S.peakNW/(UNLOCK_AT[app]||1),0,1))}`}</div>${preview()}</div>`;
  };
}
const UNLOCK_AT = {invest:1500, cars:3000, realty:9000, crypto:6000, auction:18000, mint:15000};
SITE.brightline = frontPage('invest','Brightline','Shares and funds in any amount', ()=>`<h3>On the exchange today</h3>${table(['Company','Industry','>Share price'], Object.values(S.stocks).slice(0,8).map(s=>`<tr><td>${esc(s.name)}</td><td>${s.sector}</td><td class="num">${money(s.price)}</td></tr>`))}<p class="muted">Share prices can fall, and companies can fail. ${link('Read the money guide','go',['learn'])}</p>`);
SITE.hearth = frontPage('realty','Hearthstone Realty','Property to own, rent out or develop', ()=>`<h3>What we sell</h3><div class="cards">${PROP_TYPES.map(t=>`<article class="card"><h4>${t.name}</h4><small>from about</small><b class="price">${money(t.price*cpi()*.75,true)}</b></article>`).join('')}</div><p class="muted">Looking for somewhere to live? ${link('Try NestFinder','go',['homes'])}</p>`);
SITE.motorlot = frontPage('cars','MotorLot','New and used vehicles', ()=>`<h3>Starter vehicles</h3><div class="cards">${Object.values(CARS).sort((a,b)=>a.price-b.price).slice(0,6).map(c=>`<article class="card">${carArt(c,0)}<h4>${c.make} ${c.model}</h4><b class="price">${money(c.price*cpi())}</b></article>`).join('')}</div>`);
SITE.coinwell = frontPage('crypto','Coinwell','Buy and sell digital coins', ()=>`<div class="notice bad">Coins can lose most of their value in weeks. Some go to zero.</div>${table(['Coin','>Price'], COINS.slice(0,6).map(c=>`<tr><td>${esc(c.name)}</td><td class="num">${money(S.coins[c.id].price)}</td></tr>`))}`);
SITE.gavelco = frontPage('auction','Gavel & Vale','Auctioneers of rare objects', ()=>`<p class="prose">New lots every week. Buyers pay a 12% premium and sellers an 11% commission.</p>`);
SITE.chainmint = frontPage('mint','ChainMint','Digital collectibles', ()=>`<div class="notice bad">Prices swing violently and a sale can take weeks.</div>`);
SITE.harbor = () => siteHead('Harborline Bank','Everyday banking in Millbrook')+`<div class="inner"><div class="gate"><p>Your accounts, savings and loans are managed in Wallet.</p>${btn('Open Wallet','open',['bank'],'primary')}</div><dl class="facts"><dt>Savings interest</dt><dd>${(savingsRate()*100).toFixed(2)}% a year</dd><dt>Personal loans from</dt><dd>${(loanRate('personal')*100).toFixed(1)}% a year, if you qualify</dd></dl></div>`;

SITE.directory = w => {
  const all=Object.values(S.stocks), secs=['All',...new Set(all.map(s=>s.sector))], sel=secs.includes(w.view.dsec)?w.view.dsec:'All';
  return siteHead('Company Directory','Who does business in Millbrook')+`<div class="inner"><div class="chips">${secs.map(k=>`<button class="chip ${k===sel?'on':''}" data-a="view" data-p="${w.id}|dsec|${k}">${k==='All'?'All industries':k}</button>`).join('')}</div>
  <div class="cards">${all.filter(s=>sel==='All'||s.sector===sel).map(s=>`<article class="card"><div class="sec">${stockLogo(s.t)}<div><h4>${esc(s.name)}</h4><small>${s.sector}</small></div></div><p>${esc(s.blurb||'')}</p></article>`).join('')}</div>
  <p class="muted">Want to own part of one? ${link('Visit Brightline','go',['brightline'])} Want one of your own? ${link('Founders Exchange','go',['founders'])}</p></div>`;
};
