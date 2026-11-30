/* ===== UI: the browser and its fixed, hand-built websites. No free-form search engine. ===== */
const SITES = {
 home:{url:'lookout.search',name:'Lookout'},
 results:{url:'lookout.search/results',name:'Results'},
 swap:{url:'swapyard.com',name:'Swapyard',app:'market'},
 sold:{url:'soldbook.net',name:'SoldBook'},
 local:{url:'neighborboard.org',name:'NeighborBoard'},
 free:{url:'taskharbor.com',name:'TaskHarbor'},
 shift:{url:'shiftly.jobs',name:'Shiftly'},
 tools:{url:'toolshed.store',name:'ToolShed'},
 wire:{url:'millbrookwire.news',name:'Millbrook Wire'},
 learn:{url:'brightline.com/learn',name:'Money Basics'},
 founders:{url:'foundersexchange.com',name:'Founders Exchange'},
 lots:{url:'binlot-liquidation.com',name:'BinLot Liquidation'},
 homes:{url:'nestfinder.com',name:'NestFinder'},
 maison:{url:'maisonrow.com',name:'Maison Row'},
 doubler:{url:'cash-doubler-4u.biz',name:'CashDoubler'},
};
const pageKey = s => s.startsWith('q:') ? 'results' : s;     // "q:jobs" is the results page for "jobs"
const pageInfo = s => { const k=pageKey(s); return k==='results' ? {name:s.slice(2)+' – Lookout', url:'lookout.search/results?q='+s.slice(2).replace(/ /g,'+')} : SITES[k]; };
function remember(site){ if (site==='home'||pageKey(site)==='results'||site==='doubler') return; S.visited=[site, ...S.visited.filter(x=>x!==site)].slice(0,8); }

/* --- navigation. Each browser window keeps its own tabs and history --- */
function browserState(w){ if (!w.view.tabs){ w.view.tabs=[{site:'home',back:[]}]; w.view.tab=0; } return w.view; }
const activeBrowser = () => UI.wins.find(w=>w.id===UI.focus && (w.app==='browser'||w.app==='market')) || UI.wins.find(w=>w.app==='browser');
A.go=(site)=>{
  let w=activeBrowser(); if (!w){ openApp('browser'); w=UI.wins.find(w=>w.app==='browser'); }
  if (w.app==='market' && site!=='swap' && site!=='sold' && site!=='lots'){ openApp('browser'); w=UI.wins.find(w=>w.app==='browser'); }
  const v=browserState(w), t=v.tabs[v.tab];
  if (t.site!==site){ t.back.push(t.site); t.site=site; w.view.nav=(w.view.nav||0)+1; }
  remember(site);
  w.min=false; UI.menu=false; focusWin(w);
};
A.back=wid=>{ const w=UI.wins.find(w=>w.id===wid), t=w.view.tabs[w.view.tab]; if (t.back.length){ t.site=t.back.pop(); w.view.nav=(w.view.nav||0)+1; } };
A.newtab=wid=>{ const v=UI.wins.find(w=>w.id===wid).view; if (v.tabs.length>=6) return 'Six tabs is plenty.'; v.tabs.push({site:'home',back:[]}); v.tab=v.tabs.length-1; };
A.seltab=(wid,i)=>{ UI.wins.find(w=>w.id===wid).view.tab=+i; };
A.closetab=(wid,i)=>{ const v=UI.wins.find(w=>w.id===wid).view; if (v.tabs.length===1) return; v.tabs.splice(+i,1); v.tab=Math.min(v.tab, v.tabs.length-1); };

function browserChrome(w){
  const v=browserState(w), t=v.tabs[v.tab], s=pageInfo(t.site);
  return `<div class="chrome">
    <div class="btabs">${v.tabs.map((x,i)=>`<span class="btab ${i===v.tab?'on':''}"><button data-a="seltab" data-p="${w.id}|${i}">${esc(pageInfo(x.site).name)}</button>${v.tabs.length>1?`<button data-a="closetab" data-p="${w.id}|${i}" aria-label="Close tab">×</button>`:''}</span>`).join('')}<button class="plus" data-a="newtab" data-p="${w.id}" aria-label="New tab">+</button></div>
    <div class="addr"><button data-a="back" data-p="${w.id}" ${t.back.length?'':'disabled'} aria-label="Back">←</button><button data-a="go" data-p="home" aria-label="Search home">⌂</button><span class="url">${esc(s.url)}</span></div>
    ${S.visited.length?`<div class="marks"><small>Recent</small>${S.visited.map(k=>`<button data-a="go" data-p="${k}">${SITES[k].name}</button>`).join('')}</div>`:''}
  </div><div class="page site-${pageKey(t.site)}">${SITE[pageKey(t.site)](w, t.site.slice(2))}</div>`;
}
const siteHead = (name, tag, nav='') => `<header class="shead"><div><h1>${name}</h1><p>${tag}</p></div>${nav}</header>`;
const searchBox = (w, key, ph) => `<div class="search"><input id="${w.id}-${key}" value="${esc(w.view[key]||'')}" placeholder="${ph}" data-enter="dosearch" autocomplete="off">${btn('Search','dosearch',[w.id,key])}${w.view[key]?btn('Clear','clearsearch',[w.id,key]):''}</div>`;
A.dosearch=(wid,key)=>{ const w=UI.wins.find(w=>w.id===wid); w.view[key]=document.getElementById(wid+'-'+key).value.trim(); };
A.clearsearch=(wid,key)=>{ const w=UI.wins.find(w=>w.id===wid); w.view[key]=''; document.getElementById(wid+'-'+key).value=''; };

const SITE = {};
/* ---------- Swapyard ---------- */
function itemArt(cat){
  const hue={Books:28,Home:190,Furniture:22,Games:265,Electronics:210,Cameras:0,Fashion:330,Tools:45,Sports:140,Music:290,Collectible:170}[cat]||200;
  const glyph={Books:'<path d="M5 5h5v14H5zM10 5h4v14h-4zM15 6l4-1 2 13-4 1z"/>',Home:'<path d="M8 4h8l3 8H5zM12 12v7M8 20h8"/>',Furniture:'<path d="M6 12V6h12v6M4 12h16v4H4zM6 16v4M18 16v4"/>',Games:'<path d="M7 8h10a5 5 0 013 8c-2 2-4-2-5-2H9c-1 0-3 4-5 2a5 5 0 013-8zM8 10v4M6 12h4M16 11h0M18 13h0"/>',Electronics:'<path d="M4 5h16v11H4zM2 19h20"/>',Cameras:'<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="4"/>',Fashion:'<path d="M8 4l4 3 4-3 5 4-3 4v9H6v-9L3 8z"/>',Tools:'<path d="M14 4a5 5 0 00-4 7L4 17l3 3 6-6a5 5 0 007-6l-3 3-3-1-1-3z"/>',Sports:'<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l4-8h5l3 8M10 8l4 8H6"/>',Music:'<path d="M9 18V5l10-2v13"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>',Collectible:'<path d="M12 3l3 6 6 1-4 4 1 7-6-3-6 3 1-7-4-4 6-1z"/>'}[cat];
  return `<span class="art" style="--h:${hue}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round">${glyph}</svg></span>`;
}
SITE.swap = w => {
  const sec = w.view.sec||'browse';
  const nav = tabs(w,'sec',[['browse',`Browse (${S.listings.length})`],['mine',`My items (${S.inv.length})`],['account','Seller account']]);
  let body='';
  if (sec==='browse'){
    const cat=w.view.cat||'All', q=(w.view.q||'').toLowerCase(), sort=w.view.sort||'new';
    let list=S.listings.filter(l=>(cat==='All'||ITEMS[l.item].cat===cat) && (!q || (ITEMS[l.item].name+' '+l.text+' '+l.seller).toLowerCase().includes(q)));
    if (sort==='cheap') list=[...list].sort((a,b)=>a.ask-b.ask); if (sort==='dear') list=[...list].sort((a,b)=>b.ask-a.ask);
    body = `${searchBox(w,'q','Search listings, e.g. “lamp”')}
     <div class="chips">${['All',...MARKET_CATS].map(c=>`<button class="chip ${c===cat?'on':''}" data-a="view" data-p="${w.id}|cat|${c}">${c}</button>`).join('')}</div>
     <div class="row between wrap"><small class="muted">Storage ${storageUsed()}/${storageTier().cap} · pickup takes ${S.cars.length?'30 min':'1 hour'}</small><span class="chips">Sort ${[['new','Newest'],['cheap','Price ↑'],['dear','Price ↓']].map(([k,l])=>`<button class="chip ${sort===k?'on':''}" data-a="view" data-p="${w.id}|sort|${k}">${l}</button>`).join('')}</span></div>
     <div class="listings">${list.map((l,i)=>{ const it=ITEMS[l.item]; const open=+w.view.open===l.id;
       return `<article class="listing ${open?'open':''}">${itemArt(it.cat)}<div class="lmain"><h4>${it.name}</h4><p>“${l.text}”</p><small>${CONDITIONS[l.cond][0]} · ${it.size} unit${it.size>1?'s':''} · ${l.seller}${l.expires-S.day<=1?' · <b>ending today</b>':''}</small>
        ${l.inspected?`<div class="finding ${l.flagged?'bad':''}">${l.findings}</div>`:''}
        ${open?`<div class="offer"><span>Offer less (one try):</span>${[.92,.85,.75].map(f=>btn(money(Math.round(l.ask*f)),'offer',[l.id,f],'',l.offered?'You already made an offer':'')).join('')}</div>`:''}</div>
        <div class="lside"><b class="price">${money(l.ask)}</b>${btn('Buy','buy',[l.id],'primary')}${btn(l.inspected?'Inspected':`Inspect (${inspectCost()*60}m)`,'inspect',[l.id],'',l.inspected?'done':'')}${link(open?'Close':'Make offer','view',[w.id,'open',open?0:l.id])}${link('Price check','pricecheck',[l.item])}</div></article>${i===3?adSlot(1,'swap'):''}`; }).join('')||empty('No listings match. New ones arrive every morning.')}</div>`;
  } else if (sec==='mine'){
    body = `<p class="muted">${S.inv.filter(i=>i.listed).length}/${maxActive()} active listings · ${Math.round(feeRate()*100)}% fee on sales · sales happen overnight. A lower price sells faster.</p>
    <div class="listings">${S.inv.map(i=>{ const it=ITEMS[i.item], r=repairInfo(i), v=marketValue(i.item,i.cond)*(i.knownDead?.3:1)*(i.knownFake?.08:1);
      return `<article class="listing">${itemArt(it.cat)}<div class="lmain"><h4>${it.name}</h4><small>${CONDITIONS[i.cond][0]} · cost you ${money(i.paid)}${it.flags.includes('e')?` · ${i.knownDead?'<b class="down">dead</b>':i.tested?'tested, works':'untested'}`:''}${i.knownFake?' · <b class="down">counterfeit</b>':''}</small>
       <p>${i.listed?`<span class="tagline">Listed at ${money(i.listed)} since ${dateStr(i.listedDay)}</span>`:'Not listed'} · your guess at value: about ${money(Math.round(v*(1-(.18-skillLvl('appraisal')*.015))))}–${money(Math.round(v*(1+(.18-skillLvl('appraisal')*.015))))}</p>
       <div class="row wrap"><input class="pin" id="price-${i.id}" type="number" min="1" inputmode="numeric" placeholder="Price" value="${i.listed||''}">${btn(i.listed?'Update price':'List it (15m)','list',[i.id],'primary')}${i.listed?btn('Unlist','unlist',[i.id]):''}</div></div>
       <div class="lside">${!i.tested?btn('Test (15m)','test',[i.id]):''}${r?btn(`${i.knownDead?'Repair':'Refurbish'} ${money(r.parts)} · ${r.hours}h`,'repair',[i.id]):''}${r?`<small>${Math.round(r.odds*100)}% odds</small>`:''}${link('Price check','pricecheck',[i.item])}${btn(`Pawn now ${money(pawnValue(i))}`,'pawn',[i.id])}</div></article>`; }).join('')||empty('You have nothing to sell yet.', 'Buy something under its real value from the Browse tab.')}</div>`;
  } else {
    const lv=sellerLevel(), nxt=SELLER_NEXT[lv];
    body = `<div class="stats">${stat('Seller level',lv)}${stat('Sales',S.stats.sales)}${stat('Lifetime flip profit',money(S.stats.flipProfit,true))}${stat('Reputation',Math.round(S.rep)+'/100')}</div>
    ${nxt?`<p>${nxt-S.stats.sales} more sales to level ${lv+1}. Higher levels show pricier goods, allow more listings and lower fees.</p>${meter(S.stats.sales/nxt)}`:'<p>Top seller. You see everything.</p>'}
    <h3>Storage</h3><table class="tbl"><tbody>${STORAGE.map(s=>`<tr><td>${s.name}</td><td>${s.cap} units</td><td class="num">${money(s.rent*cpi())}/wk</td><td>${S.storage===s.id?'<span class="pill">Current</span>':btn('Switch','storage',[s.id])}</td></tr>`).join('')}</tbody></table>
    <h3>Demand this week</h3><div class="demand">${MARKET_CATS.map(c=>`<div><span>${c}</span>${meter((demandOf(c)-.7)/.7)}<small>${demandOf(c)>1.08?'Hot':demandOf(c)<.92?'Slow':'Normal'}</small></div>`).join('')}</div>`;
  }
  return siteHead('Swapyard','Millbrook’s secondhand marketplace',nav)+`<div class="inner">${body}</div>`;
};
A.buy=id=>{ const l=getListing(+id); const r=buyListing(+id); if (!r && l) say(`Bought. It’s in “My items”.`,'good'); return r; };
A.inspect=id=>inspectListing(+id);
A.offer=(id,f)=>makeOffer(+id,+f);
A.list=id=>{ const el=document.getElementById('price-'+id); return listItem(+id, el.value); };
A.unlist=id=>unlistItem(+id);
A.test=id=>testItem(+id);
A.repair=id=>repairItem(+id);
A.pawn=id=>{ const i=getInv(+id); if (!i) return; ask(`Pawn the ${ITEMS[i.item].name} for ${money(pawnValue(i))}? Pawn shops pay far less than buyers.`,'Pawn it','pawnok',[id]); };
A.pawnok=id=>pawnItem(+id);
A.storage=n=>setStorage(+n);
A.pricecheck=item=>{ A.go('sold'); const w=activeBrowser(); w.view.item=item; };

SITE.sold = w => {
  const q=(w.view.sq||'').toLowerCase(), sel=w.view.item;
  const spread=.2-skillLvl('appraisal')*.016;
  const detail = sel && ITEMS[sel] ? (()=>{ const it=ITEMS[sel]; return `<section class="card"><div class="row">${itemArt(it.cat)}<div><h3>${it.name}</h3><small>${it.cat} · recent completed sales</small></div></div>
    <table class="tbl"><thead><tr><th>Condition</th><th class="num">Typical sale range</th></tr></thead><tbody>${CONDITIONS.map((c,ci)=>{const v=marketValue(sel,ci); return `<tr><td>${c[0]}</td><td class="num">${money(Math.round(v*(1-spread)))} – ${money(Math.round(v*(1+spread)))}</td></tr>`;}).join('')}</tbody></table>
    <p class="muted">Demand: ${demandOf(it.cat)>1.08?'hot':demandOf(it.cat)<.92?'slow':'normal'}.${satOf(sel)>.5?' You have sold several recently, so buyers are thinner and prices lower.':''} Ranges narrow as your Appraisal skill grows. Selling fee is ${Math.round(feeRate()*100)}%.${it.flags.includes('f')?' <b>Often counterfeited.</b>':''}</p></section>`; })() : '';
  const rows=ITEM_ROWS.filter(r=>!q || (r[1]+' '+r[2]).toLowerCase().includes(q));
  return siteHead('SoldBook','What things actually sell for')+`<div class="inner">${searchBox(w,'sq','Search the price guide')}${detail}<div class="index">${rows.map(r=>`<button class="dir ${sel===r[0]?'on':''}" data-a="view" data-p="${w.id}|item|${r[0]}"><b>${r[1]}</b><span>${r[2]}</span></button>`).join('')||empty('Nothing in the guide matches.')}</div></div>`;
};

SITE.lots = () => siteHead('BinLot','Customer returns and clearance lots. No refunds.')+`<div class="inner"><div class="cards">${PALLETS.map(p=>`<article class="card"><h3>${p.name}</h3><p>${p.n} mixed items · ${p.cats.join(', ')}</p><b class="price">${money(p.cost*cpi())}</b>
  <p class="muted">Contents unknown. Some electronics will be dead and a few items may be fake. Takes 2 hours to collect.</p>${sellerLevel()<p.lvl?`<span class="pill">Needs seller level ${p.lvl}</span>`:btn((S.palletWeek[p.id]||0)===weekNo()?'Sold out this week':'Buy lot','pallet',[p.id],'primary',(S.palletWeek[p.id]||0)===weekNo()?'sold':'')}</article>`).join('')}</div></div>`;
A.pallet=id=>buyPallet(id);

/* ---------- Work ---------- */
function jobsPage(w, site, title, tag){
  const offers=S.jobs.filter(o=>JOBS.find(j=>j.id===o.job).site===site).sort((a,b)=>(jobBlock(a)?1:0)-(jobBlock(b)?1:0));
  return siteHead(title,tag)+`<div class="inner"><p class="muted">Rating ${Math.round(S.rep)}/100 (adds up to 25% to pay) · jobs move the clock forward · new postings every morning</p>
   <div class="listings">${offers.map(o=>{const j=JOBS.find(j=>j.id===o.job), why=jobBlock(o), pay=jobPay(o), h=jobHours(j);
     return `<article class="listing job"><div class="lmain"><h4>${j.title}</h4><p>${j.desc}</p><small>${j.client} · ${h}h · ${SKILLS[j.skill]}${j.lvl?` ${j.lvl}+`:''}${j.tool?` · needs ${toolName(j.tool)}`:''} · ${o.expires-S.day<=1?'closes today':`open ${o.expires-S.day} days`}</small></div>
     <div class="lside"><b class="price">${money(pay)}</b><small>${money(pay/h)}/h</small>${why?`<span class="pill">${why}</span>${j.tool&&!hasReq(j.tool)&&SHOP.some(s=>s.id===j.tool)?link('Get it at ToolShed','go',['tools']):''}`: j.game? btn('Do the work','startgame',[o.id],'primary')+btn(`Rush it (${money(pay*.75)})`,'dojob',[o.id,.75]) : btn('Take job','dojob',[o.id,.95],'primary')}</div></article>`;}).join('')||empty('Nothing posted right now. Check back tomorrow.')}</div>${adSlot(2,site)}</div>`;
}
SITE.local = w => jobsPage(w,'local','NeighborBoard','Odd jobs from people near you. Paid same day.');
SITE.free = w => jobsPage(w,'free','TaskHarbor','Freelance projects. Do careful work for full pay and tips.');
A.dojob=(id,q)=>doJob(+id,+q);
SITE.shift = () => siteHead('Shiftly','Hourly shifts. Reliable, not exciting.')+`<div class="inner"><p class="muted">One a day, three a week. ${S.shiftsThisWeek}/3 used this week.</p><div class="listings">${SHIFTS.map(s=>`<article class="listing job"><div class="lmain"><h4>${s.title}</h4><small>${s.org} · ${s.hours} hours</small></div><div class="lside"><b class="price">${money(s.pay*cpi())}</b>${btn('Work shift','shift',[s.id],'primary',S.shiftToday||S.shiftsThisWeek>=3||S.hours<s.hours?'unavailable':'')}</div></article>`).join('')}</div></div>`;
A.shift=id=>doShift(id);

/* ---------- minigames: short, click-only, and always skippable ---------- */
const GAME_DATA = {
 sort:[['Office','Travel','Meals'],[['Printer paper','Office'],['Train ticket','Travel'],['Team lunch','Meals'],['Stapler refills','Office'],['Taxi receipt','Travel'],['Coffee for client','Meals'],['Toner cartridge','Office'],['Parking fee','Travel'],['Sandwich platter','Meals'],['Desk labels','Office'],['Bus pass','Travel']]],
 proof:[['Our soups are made fresh evry morning.','evry'],['Ask about the seasonal tart and and coffee.','and and'],['All breads are baked on the premisses.','premisses'],['We recieve deliveries before sunrise.','recieve'],['Gluten free options are avaliable.','avaliable'],['Each blend is roasted seperately.','seperately'],['Free refils on filter coffee.','refils'],['The patio is open untill nine.','untill']],
 names:['R. Okafor','M. Lindgren','P. Castellano','J. Whitfield','S. Nakamura','A. Petrov','L. Moreau','D. Abara'],
};
A.startgame=id=>{
  const o=S.jobs.find(o=>o.id===+id); if (!o) return; const j=JOBS.find(j=>j.id===o.job), why=jobBlock(o); if (why) return why;
  const g={offer:o.id, type:j.game, title:j.title, step:0, miss:0, total:j.game==='order'?5:4};
  const shuffle=a=>a.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  if (j.game==='sort') g.rounds=shuffle(GAME_DATA.sort[1].slice()).slice(0,4);
  if (j.game==='proof') g.rounds=shuffle(GAME_DATA.proof.slice()).slice(0,4);
  if (j.game==='match') g.rounds=Array.from({length:4},()=>{ const rows=shuffle(GAME_DATA.names.slice()).slice(0,4).map(n=>{const num=String(1000+Math.floor(Math.random()*8999)); return [n,num];}); const bad=Math.floor(Math.random()*4); const copy=rows.map(r=>r.slice()); const d=copy[bad][1].split(''); const p=Math.floor(Math.random()*3); if(d[p]===d[p+1]) d[p]=String((+d[p]+1)%10); else [d[p],d[p+1]]=[d[p+1],d[p]]; copy[bad][1]=d.join(''); return {rows,copy,bad}; });
  if (j.game==='order'){ g.steps=['Read the brief','Sketch a draft','Build it','Check details','Deliver']; g.mix=shuffle([0,1,2,3,4]); }
  UI.game=g; drawGame();
};
function drawGame(){
  const g=UI.game; if (!g) return; let body='';
  if (g.step>=g.total){ const q=g.miss===0?1:g.miss===1?.95:.85; modal(`<h2>Work delivered</h2><p>${g.miss===0?'Spotless. Full pay, and a chance of a tip.':g.miss===1?'One slip. Nearly full pay.':'A few slips. The client accepted it at a small discount.'}</p><div class="row end">${btn('Get paid','finishgame',[g.offer,q],'primary')}</div>`,'small'); UI.game=g; return; }
  if (g.type==='sort'){ const r=g.rounds[g.step]; body=`<p>Where does this go?</p><div class="gcard">${r[0]}</div><div class="row center">${GAME_DATA.sort[0].map(c=>btn(c,'gpick',[c===r[1]?1:0])).join('')}</div>`; }
  if (g.type==='proof'){ const r=g.rounds[g.step]; const parts=r[0].split(r[1]); const words=s=>s.split(' ').filter(Boolean).map(t=>`<button class="word" data-a="gpick" data-p="0">${t}</button>`).join(' '); body=`<p>Tap the mistake.</p><div class="gcard">${words(parts[0])} <button class="word" data-a="gpick" data-p="1">${r[1]}</button> ${words(parts.slice(1).join(r[1]))}</div>`; }
  if (g.type==='match'){ const r=g.rounds[g.step]; body=`<p>One record in the copy doesn’t match the source. Tap it.</p><div class="match"><div><small>Source</small>${r.rows.map(x=>`<span>${x[0]} <b>${x[1]}</b></span>`).join('')}</div><div><small>Copy</small>${r.copy.map((x,i)=>`<button data-a="gpick" data-p="${i===r.bad?1:0}">${x[0]} <b>${x[1]}</b></button>`).join('')}</div></div>`; }
  if (g.type==='order'){ body=`<p>Tap the steps in a sensible order.</p><div class="orderbox">${g.mix.map(i=>`<button class="btn" data-a="gorder" data-p="${i}" ${i<g.step?'disabled':''}>${i<g.step?'✓ ':''}${g.steps[i]}</button>`).join('')}</div>`; }
  modal(`<h2>${g.title}</h2><small class="muted">Step ${g.step+1} of ${g.total}</small>${body}<div class="row end">${btn('Cancel','closemodal')}</div>`,'small game');
  UI.game=g;
}
A.gpick=ok=>{ const g=UI.game; if (!g) return; if (!+ok) g.miss++; g.step++; drawGame(); };
A.gorder=i=>{ const g=UI.game; if (!g) return; if (+i===g.step) g.step++; else g.miss++; drawGame(); };
A.finishgame=(id,q)=>{ closeModal(); return doJob(+id,+q); };

/* ---------- ToolShed ---------- */
SITE.tools = () => siteHead('ToolShed','Buy it once. Earn with it for good.')+`<div class="inner">${['Tools','Reselling','Computer'].map(cat=>`<h3>${cat}</h3><div class="cards">${SHOP.filter(s=>s.cat===cat).map(s=>`<article class="card"><h4>${s.name}</h4><p>${s.desc}</p><div class="row between"><b class="price">${money(s.price*cpi())}</b>${owns(s.id)?'<span class="pill">Owned</span>':btn('Buy','shop',[s.id],'primary',s.req&&!owns(s.req)?'Needs the earlier computer':'')}</div></article>`).join('')}</div>`).join('')}</div>`;
A.shop=id=>buyShop(id);

SITE.wire = () => siteHead('Millbrook Wire','Markets, money and local news')+`<div class="inner"><div class="stats">${stat('Exchange index',Math.round(S.indexHist.at(-1)).toLocaleString(),chg(S.indexHist.at(-1)/S.indexHist.at(-8)-1)+' this week')}${stat('Policy rate',(S.econ.rate*100).toFixed(2)+'%')}${stat('Inflation',(S.econ.infl*100).toFixed(1)+'%','per year')}${stat('Mood',REGIMES[S.econ.regime].label)}</div>
  <div class="newslist">${S.news.map(n=>`<p><small>${dateStr(n.d)} · ${n.tag}</small>${esc(n.headline)}</p>`).join('')||empty('No stories yet.')}</div>${adSlot(4,'wire')}</div>`;

SITE.learn = () => siteHead('Money Basics','A plain-English guide from Brightline')+`<div class="inner prose">
 <h3>Revenue is not profit</h3><p>Revenue is what customers pay you. Take away stock, wages, rent, advertising and upkeep to get <b>operating profit</b>. Tax and loan payments come after that. What’s left in your account is <b>cash flow</b>.</p>
 <h3>Net worth</h3><p>Everything you own, minus everything you owe. A mortgage buys you an asset and a liability at the same moment.</p>
 <h3>Shares and funds</h3><p>A share is a slice of one company. It can double, and it can go to zero. A fund holds many companies, so one failure hurts less. A fund still falls when the whole market falls.</p>
 <h3>P/E ratio</h3><p>The share price divided by yearly earnings per share. A high number means buyers expect growth. A low number can mean a bargain or a business in trouble.</p>
 <h3>Cycles</h3><p>Markets move through bull runs, flat stretches, bear markets, crashes and recoveries. Nobody rings a bell at the top or the bottom.</p>
 <h3>Taxes</h3><p>Profits are taxed every 13 weeks. Investments held longer than a year are taxed at a lower rate. Losses reduce future tax.</p>
 <h3>Debt</h3><p>Borrowing speeds you up when what you buy earns more than the interest. It sinks you when income drops and the payments don’t.</p></div>`;

/* ---------- Founders Exchange: business catalogue ---------- */
SITE.founders = w => {
  const groups=['All',...new Set(BIZ_ROWS.map(r=>r[2]))], g=w.view.fg||'All';
  const list=Object.values(BIZ).filter(T=>g==='All'||T.group===g);
  return siteHead('Founders Exchange','Register a business. Terms shown are for one mature, well-run location.')+`<div class="inner">
   ${!S.apps.venture?'<div class="notice">Registration opens at $1,500 net worth, or after 18 completed jobs and sales. You can browse until then.</div>':''}
   <div class="chips">${groups.map(x=>`<button class="chip ${x===g?'on':''}" data-a="view" data-p="${w.id}|fg|${x}">${x}</button>`).join('')}</div>
   <div class="cards">${list.map(T=>{ const mine=S.biz.find(b=>b.type===T.id), why=!S.apps.venture?'Not open yet':canStartBiz(T.id), k=cpi(); const locked=(S.nwCache<T.minNW);
     return `<article class="card ${locked&&!mine?'dim':''}"><small class="eyebrow">${T.group}</small><h4>${T.name}</h4><p>${T.blurb}</p>
      <dl><dt>Start-up cost</dt><dd>${money(T.cost*k,true)}</dd><dt>Sales / week</dt><dd>about ${money(T.rev*k,true)}</dd><dt>Operating profit</dt><dd>about ${money(T.cost*T.ret*k*.85,true)}/wk</dd><dt>Time to mature</dt><dd>~${T.ramp} weeks</dd><dt>Your hours</dt><dd>${T.ownerH}h/day without a manager</dd><dt>Risk</dt><dd>${T.vol>=.28?'High':T.vol>=.16?'Medium':'Low'}</dd></dl>
      ${mine?`<span class="pill">You own this</span>`: why?`<span class="pill">${why}</span>` : btn(`Register · ${money(T.cost*k,true)}`,'regbiz',[T.id],'primary')}</article>`; }).join('')}</div></div>`;
};
A.regbiz=t=>{ const why=canStartBiz(t); if (why) return why; const T=BIZ[t]; if (!canPay(bizCost(t))) return 'Not enough money in checking.';
  modal(`<h2>Register: ${T.name}</h2><p>You pay ${money(bizCost(t))} now. Weekly bills start Sunday, and early weeks can lose money while you build up customers.</p><label for="bizname">Business name</label><input id="bizname" maxlength="40" placeholder="${esc(S.name)}’s ${T.name}"><div class="row end">${btn('Cancel','closemodal')}${btn('Open for business','regok',[t],'primary')}</div>`,'small'); };
A.regok=t=>{ const name=$('#bizname').value || `${S.name}’s ${BIZ[t].name}`; const r=startBiz(t,name); closeModal(); if (r) return r; refresh(); openApp('venture',{biz:S.biz.at(-1).id}); };

/* ---------- NestFinder: where you live ---------- */
SITE.homes = () => siteHead('NestFinder','Where you live changes your hours, your garage and your standing')+`<div class="inner"><div class="cards">${HOMES.map(h=>{ const here=h.id===S.home.id;
  return `<article class="card ${here?'current':''}"><h4>${h.name}</h4><p>${h.desc}</p><dl><dt>${h.price?'Price':'Rent'}</dt><dd>${h.price?money(h.price*cpi(),true):money(h.rent*cpi())+'/wk'}</dd>${h.price?`<dt>Upkeep and tax</dt><dd>${money((h.upkeep+h.price*.012/52)*cpi(),true)}/wk</dd>`:''}<dt>Parking</dt><dd>${h.garage} car${h.garage>1?'s':''}</dd><dt>Extra hours</dt><dd>${h.hours?'+'+h.hours+' a day':'none'}</dd><dt>Prestige</dt><dd>${h.prestige}</dd></dl>
  ${here?`<span class="pill">You live here${h.price?' · worth '+money(homeValue(),true):''}</span>`:btn(h.price?'Buy and move in':'Rent and move in','movehome',[h.id],'primary')}</article>`;}).join('')}</div></div>`;
A.movehome=id=>{ const h=HOMES.find(x=>x.id===id); ask(`Move to the ${h.name}? ${home().price?'Your current home is sold first, minus 6% fees.':''} ${h.price?'You pay the full price plus 3% closing costs.':'You pay two weeks up front.'}`,'Move','movehomeok',[id]); };
A.movehomeok=id=>moveHome(id);

/* ---------- Maison Row: lifestyle ---------- */
SITE.maison = w => {
  const cats=[...new Set(LUXURY_ROWS.map(r=>r[2]))], c=w.view.lc||cats[0];
  return siteHead('Maison Row','Objects and experiences', `<div class="stats mini">${stat('Your prestige',prestige())}</div>`)+`<div class="inner"><div class="chips">${cats.map(x=>`<button class="chip ${x===c?'on':''}" data-a="view" data-p="${w.id}|lc|${x}">${x}</button>`).join('')}</div>
  <div class="cards">${Object.values(LUXURY).filter(l=>l.cat===c).map(l=>{ const own=S.luxury.find(o=>o.ref===l.id), did=S.memories.includes(l.id);
   return `<article class="card"><h4>${l.name}</h4><p>+${l.prestige} prestige${l.upkeep?` · ${money(l.upkeep*cpi(),true)}/wk upkeep`:''}${l.resale?` · resells at ~${Math.round(l.resale*100)}%`:l.repeat?' · an experience':' · a gift'}</p><b class="price">${money(l.price*cpi(),true)}</b>
   ${own?`<div class="row"><span class="pill">Owned</span>${l.resale?btn('Sell','selllux',[own.id]):''}</div>`:btn(l.cat==='Giving'?'Give':l.repeat?(did?'Go again':'Book'):'Buy','buylux',[l.id],'primary')}${did?'<small class="muted">In your memories</small>':''}</article>`;}).join('')}</div></div>`;
};
A.buylux=id=>{ const l=LUXURY[id]; ask(`Spend ${money(l.price*cpi())} on “${l.name}”?`,'Confirm','buyluxok',[id]); };
A.buyluxok=id=>buyLuxury(id);
A.selllux=id=>sellLuxury(+id);

SITE.doubler = () => `<div class="inner scam"><h1>🤑 CASH DOUBLER 4U 🤑</h1><p class="blink">ONLY 3 SPOTS LEFT!!!</p><p>Send us money. We send back DOUBLE*. Real people**. Real results***.</p>${btn('SEND $100 NOW','scam',[],'primary')}<p class="fine">*not guaranteed. **may not be people. ***there are no results.</p></div>`;
A.scam=()=>{ if (!spend(100,'Loss','CashDoubler')) return 'Even the scam wants money you don’t have.'; note('It was a scam','CashDoubler took your $100 and vanished. If it sounds too good to be true, it is.','bad','bank'); };

V.browser={render:browserChrome, title:w=>'Search · '+pageInfo(browserState(w).tabs[w.view.tab].site).name};
