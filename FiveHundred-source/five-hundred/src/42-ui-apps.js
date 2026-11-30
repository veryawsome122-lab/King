/* ===== UI: desktop apps ===== */
const appHead = (title, right='') => `<header class="ahead"><h2>${title}</h2>${right}</header>`;
const amountBox = (id, ph='Amount $') => `<input class="pin" id="${id}" type="number" min="1" inputmode="decimal" placeholder="${ph}">`;
const val = id => { const e=document.getElementById(id); return e ? +e.value : NaN; };
const table = (head, rows, emptyText='Nothing here yet.') => rows.length ? `<div class="scrollx"><table class="tbl"><thead><tr>${head.map(h=>`<th class="${h.startsWith('>')?'num':''}">${h.replace('>','')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>` : empty(emptyText);

/* ---------- Mail ---------- */
V.mail={render(w){
  const sel=S.mail.find(m=>m.id===+w.view.sel);
  return `<div class="mail ${sel?'reading':''}"><div class="mlist" data-scroll>${S.mail.map(m=>`<button class="mrow ${m.read?'':'unread'} ${sel&&sel.id===m.id?'on':''}" data-a="readmail" data-p="${w.id}|${m.id}"><b>${esc(m.from)}</b><span>${esc(m.subject)}</span><small>${dateStr(m.d)}${m.choices&&m.done===undefined?' · needs reply':''}</small></button>`).join('')}</div>
  <div class="mread" data-scroll>${sel?`${link('← Inbox','view',[w.id,'sel',0],'mback')}<h3>${esc(sel.subject)}</h3><small>From ${esc(sel.from)} · ${dateStr(sel.d)}</small><div class="mbody">${esc(sel.body)}</div>
   ${sel.choices? sel.done!==undefined?`<p class="pill">${esc(sel.done)}</p>`:`<div class="row wrap">${sel.choices.map((c,i)=>btn(c.label,'choice',[sel.id,i],i?'':'primary')).join('')}</div>`:''}
   ${sel.app&&S.apps[sel.app]?`<p>${btn('Open '+APP(sel.app).name,'open',[sel.app])}</p>`:''}`:empty('Select a message.')}</div></div>`;
}};
A.readmail=(wid,id)=>{ const m=S.mail.find(m=>m.id===+id); m.read=true; UI.wins.find(w=>w.id===wid).view.sel=+id; };
A.choice=(id,i)=>resolveChoice(+id,+i);

/* ---------- Bank ---------- */
V.bank={render(w){
  const sec=w.view.sec||'home', c=weeklyLivingCosts(), loanPay=sum(S.loans,l=>l.pay);
  let body='';
  const flows = S.ledger.filter(t=>t.c!=='Transfer');
  const txRows = list => table(['Date','Description','>Amount'], list.map(t=>`<tr><td>${dateStr(t.d)}</td><td>${esc(t.m)}<small>${t.c}</small></td><td class="num">${signed(t.a)}</td></tr>`),'No transactions yet. Money you receive or spend will show up here.');
  if (sec==='home'){
    const month=flows.filter(t=>t.d>S.day-28), inn=sum(month.filter(t=>t.a>0),t=>t.a), out=-sum(month.filter(t=>t.a<0),t=>t.a);
    body=`<div class="wallethero"><small>Current balance</small><strong class="${S.cash<0?'neg':''}">${money(S.cash)}</strong><span>${S.savings>=.005?`+ ${money(S.savings)} in savings`:'Available to spend'}</span></div>
    <div class="stats">${stat('Money received',`<span class="up">${money(inn)}</span>`,'last 28 days')}${stat('Money spent',`<span class="down">${money(out)}</span>`,'last 28 days')}${stat('Net worth',money(S.nwCache, Math.abs(S.nwCache)>=1e6))}${stat('Next weekly bills',money(sum(Object.values(c))+loanPay),'leaves Sunday night')}</div>
    <div class="row between"><h3>Recent transactions</h3>${link('See all','view',[w.id,'sec','tx'])}</div>${txRows(S.ledger.slice(-6).reverse())}`;
  } else if (sec==='cards'){
    const cur=cardTier(), shown=CARD_TIERS.find(t=>t.id===S.card && S.peakNW>=t.min)||cur;
    body=`${bankCard(shown,true)}<p class="muted">Your tier follows the highest net worth you have reached. Perks always use your best tier. Pick any card you have unlocked as your design.</p>
    <div class="cards bankcards">${CARD_TIERS.map(t=>{const open=S.peakNW>=t.min; return `<article class="card ${shown.id===t.id?'current':''} ${open?'':'dim'}"><h4>${t.name}</h4>${bankCard(t,false)}<small>+${(t.save*100).toFixed(1)}% savings interest · ${(t.loan*100).toFixed(2)}% off loan rates</small>${open?(shown.id===t.id?'<span class="pill">In your wallet</span>':btn('Use this design','usecard',[t.id])):`<small>Opens at ${money(t.min,true)} net worth</small>${meter(S.peakNW/t.min)}`}</article>`;}).join('')}</div>`;
  } else if (sec==='acc'){
    body=`<div class="stats">${stat('Everyday checking',money(S.cash))}${stat('Savings',money(S.savings),(savingsRate()*100).toFixed(2)+'% a year')}${stat('Credit score',Math.round(S.credit),creditLabel())}</div>
    <div class="row wrap">${amountBox('xfer')}${btn('Move to savings','xfer',[1])}${btn('Move to checking','xfer',[-1])}</div>
    <h3>Due every Sunday</h3><table class="tbl"><tbody>${[['Rent',c.rent],['Food, phone, utilities',c.living],['Home upkeep',c.upkeep],['Storage',c.storage],['Vehicles',c.cars],['Luxury upkeep',c.luxury],['Aircraft, yachts, berths',c.fleet],['Accountant',c.accountant],['Family office and security',c.office],['Loan payments',loanPay]].filter(r=>r[1]>=1).map(r=>`<tr><td>${r[0]}</td><td class="num">${money(r[1])}</td></tr>`).join('')}</tbody><tfoot><tr><td>Total (business and property bills are separate)</td><td class="num">${money(sum(Object.values(c))+loanPay)}</td></tr></tfoot></table>
    ${netWorth().total<0?`<div class="notice bad">You owe more than you own. As a last resort you can file for bankruptcy: debts are cleared, assets are taken and your credit is wrecked. ${btn('File for bankruptcy','bankrupt')}</div>`:''}`;
  } else if (sec==='tx'){
    const f=w.view.tf||'all', list=(f==='all'?S.ledger:flows.filter(t=>f==='in'?t.a>0:t.a<0)).slice(-150).reverse();
    body=`<div class="chips">${[['all','All'],['in','Money received'],['out','Money spent']].map(([k,l])=>`<button class="chip ${f===k?'on':''}" data-a="view" data-p="${w.id}|tf|${k}">${l}</button>`).join('')}</div>${txRows(list)}`;
  } else {
    const opts=[['personal','Personal loan','For anything. Based on income and credit.'],['business','Business loan','Cheaper. Needs a business with income.']];
    body=`<div class="cards two">${opts.map(([t,n,d])=>{const lim=borrowLimit(t); return `<article class="card"><h4>${n}</h4><p>${d}</p><dl><dt>Rate</dt><dd>${(loanRate(t)*100).toFixed(1)}% a year</dd><dt>You can borrow</dt><dd>${money(lim)}</dd></dl>${lim>=200?`<div class="row wrap">${amountBox('loan-'+t)}<select id="term-${t}"><option value="26">6 months</option><option value="52" selected>1 year</option><option value="156">3 years</option></select>${btn('Borrow','borrow',[t],'primary')}</div>`:'<span class="pill">Not available yet</span>'}</article>`;}).join('')}</div>
    <h3>Your debts</h3>${table(['Loan','>Balance','>Rate','>Weekly','',''], S.loans.map(l=>`<tr><td>${esc(l.label)}</td><td class="num">${money(l.bal)}</td><td class="num">${(l.apr*100).toFixed(1)}%</td><td class="num">${money(l.pay)}</td><td>${btn('Pay 25%','payloan',[l.id,.25])}</td><td>${btn('Pay off','payloan',[l.id,1])}</td></tr>`),'You have no debt.')}<p class="muted">Mortgages are arranged when you buy property in Hearthstone. Paying on time raises your credit score.</p>`;
  }
  return appHead('Wallet','<small>Harborline Bank</small>')+tabs(w,'sec',[['home','Overview'],['tx','Activity'],['acc','Savings and bills'],['cards','My cards'],['loans','Loans']])+`<div class="inner">${body}</div>`;
}};
function bankCard(t, big){
  const num = String(1000 + (S.name.split('').reduce((a,c)=>a*31+c.charCodeAt(0)>>>0, 7) % 9000));
  return `<div class="bcard bc-${t.id} ${big?'big':''}"><div class="row between"><b>Harborline</b><span>${t.name}</span></div><div class="chipmark"></div><div class="row between mono"><span>•••• ${num}</span><span>${esc(S.name)}</span></div>${big?`<small>Balance</small><strong>${money(S.cash+S.savings)}</strong>`:''}</div>`;
}
A.usecard=id=>{ S.card=id; };
A.xfer=dir=>{ const a=val('xfer'); if (!(a>0)) return 'Enter an amount.'; if (+dir>0){ if (a>S.cash) return 'Not enough in checking.'; txn(-a,'Transfer','To savings'); S.savings+=a; } else { if (a>S.savings+.001) return 'Not enough in savings.'; S.savings-=a; txn(a,'Transfer','From savings'); } document.getElementById('xfer').value=''; };
A.borrow=t=>takeLoan(t, val('loan-'+t), val('term-'+t));
A.payloan=(id,f)=>{ const l=S.loans.find(l=>l.id===+id); if (!l) return; const a=l.bal*+f; if (S.cash<Math.min(a,1)) return 'No money in checking.'; payLoan(l.id,a); };
A.bankrupt=()=>ask('File for bankruptcy? You will lose every asset. This cannot be undone.','File','bankruptok');
A.bankruptok=()=>declareBankruptcy();

/* ---------- Calculator ---------- */
const CALC={expr:'', done:false};
function calcEval(src){
  const t=src.match(/\d*\.?\d+|[-+*/()%]/g)||[]; let i=0;
  const expr=()=>{ let v=term(); while(t[i]==='+'||t[i]==='-') v = t[i++]==='+'? v+term() : v-term(); return v; };
  const term=()=>{ let v=fac(); while(t[i]==='*'||t[i]==='/') v = t[i++]==='*'? v*fac() : v/fac(); return v; };
  const fac=()=>{ if (t[i]==='-'){ i++; return -fac(); } let v; if (t[i]==='('){ i++; v=expr(); i++; } else v=parseFloat(t[i++]); while(t[i]==='%'){ i++; v/=100; } return v; };
  const v=expr(); return i>=t.length && isFinite(v) ? String(Math.round(v*1e8)/1e8) : 'Error';
}
V.calc={render:()=>`<div class="calc"><output>${esc(CALC.expr)||'0'}</output><div class="keys">${['C','(',')','/','7','8','9','*','4','5','6','-','1','2','3','+','0','.','%','='].map(k=>`<button data-a="key" data-p="${k}" class="${'/*-+='.includes(k)?'op':''}">${k==='*'?'×':k==='/'?'÷':k==='-'?'−':k}</button>`).join('')}</div><button class="lnk" data-a="key" data-p="back">⌫ Delete</button></div>`};
A.key=k=>{ if (k==='C') CALC.expr=''; else if (k==='back') CALC.expr=CALC.expr.slice(0,-1); else if (k==='='){ if (CALC.expr) CALC.expr=calcEval(CALC.expr); CALC.done=true; return; } else { if (CALC.expr==='Error' || CALC.done && /[\d.(]/.test(k)) CALC.expr=''; CALC.expr=(CALC.expr+k).slice(0,40); } CALC.done=false; };

/* ---------- Files ---------- */
V.files={render(w){
  const sec=w.view.sec||'goals'; let body='';
  if (sec==='goals') body=`<ol class="goals">${GOALS.map(g=>`<li class="${S.goals[g.id]?'done':''}"><b>${g.name}</b><span>${g.desc}</span><small>${S.goals[g.id]?'Done '+dateStr(S.goals[g.id]):''}</small></li>`).join('')}</ol>`;
  if (sec==='skills') body=`<div class="demand skills">${Object.entries(SKILLS).map(([k,n])=>{const l=skillLvl(k), xp=S.skills[k]||0, lo=18*l*l, hi=18*(l+1)*(l+1); return `<div><span>${n}</span>${meter(l>=10?1:(xp-lo)/(hi-lo))}<small>Level ${l}</small></div>`;}).join('')}</div><p class="muted">Appraisal narrows price estimates and helps you spot fakes. Business adds customers. Other skills unlock better-paid work.</p>
    <h3>Your record</h3><div class="stats">${stat('Jobs done',S.stats.jobs)}${stat('Earned from jobs',money(S.stats.gigEarned,true))}${stat('Items sold',S.stats.sales)}${stat('Businesses started',S.stats.bizStarted)}${stat('Rent collected',money(S.stats.rentEarned,true))}${stat('Tax paid',money(S.stats.taxPaid,true))}</div>`;
  if (sec==='things'){
    const things=[...S.pieces.map(p=>SETS[p.set].items[p.i].n), ...S.fleet.map(f=>FLEET[f.kind][f.model].name), ...S.luxury.map(o=>LUXURY[o.ref].name), ...S.memories.map(m=>LUXURY[m].name), ...S.collection.map(c=>AUCTION_ROWS.find(a=>a[0]===c.ref)[1])];
    body=`<div class="stats">${stat('Prestige',prestige())}${stat('Home',home().name)}${stat('Cars',S.cars.length)}${stat('Collectibles and luxuries',things.length)}</div>
    ${S.cars.length?`<h3>Garage</h3><div class="cards">${S.cars.map(o=>`<article class="card">${carArt(CARS[o.model],o.color)}<h4>${CARS[o.model].make} ${CARS[o.model].model}</h4></article>`).join('')}</div>`:''}
    ${S.nfts.length?`<h3>Digital gallery</h3><div class="cards">${S.nfts.map(n=>`<article class="card nftc">${nftArt(n)}<small>${nftName(n)}</small></article>`).join('')}</div>`:''}
    ${things.length?`<h3>Treasures and memories</h3><ul class="plain">${things.map(t=>`<li>${t}</li>`).join('')}</ul>`:empty('Nothing on the shelves yet.','Maison Row, Gavel & Vale and MotorLot fill this folder.')}`;
  }
  if (sec==='notes') body=`<div class="prose"><h3>flipping.txt</h3><p>Good buys come from people in a hurry and people who don’t know what they have. Rushed sellers with odd stories are another matter. Test electronics before listing them, or a return will cost you money and reputation.</p><h3>businesses.txt</h3><p>Small businesses earn more per dollar than big ones, but they cap out. A new site needs weeks to find customers. Watch the weekly statement: if staff are stretched, hire. If you have spare staff, cut back or raise advertising. Selling a business pays best after a year of steady profit with a manager in place.</p><h3>rules-of-thumb.txt</h3><p>Keep four weeks of bills in cash. Pay tax on time. Never borrow for something that doesn’t earn. Don’t put all your money in one company.</p></div>`;
  return appHead('Files')+tabs(w,'sec',[['goals','Goals'],['skills','Skills and record'],['things','My things'],['notes','Notes']])+`<div class="inner">${body}</div>`;
}};

/* ---------- Ledger ---------- */
V.ledger={render(w){
  const sec=w.view.sec||'nw', n=netWorth(); let body='';
  if (sec==='nw'){
    const rows=o=>Object.entries(o).filter(x=>x[1]>=1).sort((a,b)=>b[1]-a[1]);
    body=`<div class="stats">${stat('Assets',money(n.totalAssets,true))}${stat('Liabilities',money(n.totalLiab,true))}${stat('Net worth',money(n.total,true))}</div>${lineChart(S.nwHist.map(p=>p.v).concat(n.total),'Net worth, weekly')}
    <div class="split"><div><h3>What you own</h3><table class="tbl"><tbody>${rows(n.assets).map(([k,v])=>`<tr><td>${k}${meter(v/n.totalAssets,'thin')}</td><td class="num">${money(v,true)}</td></tr>`).join('')}</tbody></table></div><div><h3>What you owe</h3>${rows(n.liabilities).length?`<table class="tbl"><tbody>${rows(n.liabilities).map(([k,v])=>`<tr><td>${k}</td><td class="num">${money(v,true)}</td></tr>`).join('')}</tbody></table>`:empty('Nothing. Nice.')}</div></div><p class="muted">Business and property values are estimates. You only get the money when you sell, minus fees and tax.</p>`;
  } else if (sec==='cf'){
    const weeks=S.flows.slice(-5).reverse();
    const GROUPS=[['Revenue and income',['Resale','Gigs','Shifts','Business profit','Rent income','Dividends']],['Costs',['Resale cost','Fees','Rent','Living','Operating','Lifestyle','Equipment','Interest','Property costs','Taxes','Loss']],['Investing',['Investment buy','Investment sale','Business investment','Business sale','Property buy','Property sale','Vehicle buy','Vehicle sale','Collectible buy','Collectible sale']],['Borrowing',['Loan','Debt principal']]];
    body=`<p class="muted">Cash in and out of checking, by week. Business profit is shown after that business’s own costs; its revenue detail is in Venture. This week is still in progress.</p><div class="scrollx"><table class="tbl flows"><thead><tr><th></th>${weeks.map(x=>`<th class="num">Wk ${x.w}</th>`).join('')}</tr></thead><tbody>${GROUPS.map(([g,cs])=>{ const used=cs.filter(c=>weeks.some(x=>x.by[c])); if(!used.length) return ''; return `<tr class="grp"><td colspan="${weeks.length+1}">${g}</td></tr>`+used.map(c=>`<tr><td>${c}</td>${weeks.map(x=>`<td class="num">${x.by[c]?signed(x.by[c],true):'·'}</td>`).join('')}</tr>`).join(''); }).join('')}</tbody><tfoot><tr><td>Net cash flow</td>${weeks.map(x=>`<td class="num">${signed(sum(Object.entries(x.by).filter(e=>e[0]!=='Transfer'),e=>e[1]),true)}</td>`).join('')}</tr></tfoot></table></div>`;
  } else {
    const e=estimateTax(), q=S.tax.q, next=Math.ceil(S.day/91)*91;
    body=`<div class="stats">${stat('Owed now',money(S.tax.owed), S.tax.owed?'due '+dateStr(S.tax.due):'all clear')}${stat('Building this quarter',money(e.total),'bill on '+dateStr(next+1))}</div>
    <div class="row wrap">${S.tax.owed?btn('Pay now','paytax',[],'primary'):''}<label class="chk"><input type="checkbox" data-a="autopay" ${S.tax.autopay?'checked':''}> Pay bills automatically</label></div>
    <table class="tbl"><thead><tr><th>This quarter</th><th class="num">Taxable amount</th><th class="num">Estimated tax</th></tr></thead><tbody>
    <tr><td>Personal income (work, flips, rent, interest)</td><td class="num">${money(q.ordinary||0)}</td><td class="num">${money(e.ordinary)}</td></tr>
    <tr><td>Business profit</td><td class="num">${money(q.business||0)}</td><td class="num">${money(e.business)}</td></tr>
    <tr><td>Short-term gains</td><td class="num">${money(q.stcg||0)}</td><td class="num">in personal</td></tr>
    <tr><td>Long-term gains (held over a year)</td><td class="num">${money(q.ltcg||0)}</td><td class="num">${money(e.capital)}</td></tr></tbody></table>
    <p class="muted">Losses carried forward: ${money((S.tax.lossCarry||0)+(S.tax.bizCarry||0))}.</p>
    <h3>Accountant</h3><div class="cards">${[['None','Do it yourself.',0],['Bookkeeper','About 5% off your tax bill.',45],['Tax firm','About 9% off your tax bill.',600]].map(([n,d,c],i)=>`<article class="card ${S.perks.accountant===i?'current':''}"><h4>${n}</h4><p>${d}</p><div class="row between"><span>${money(c*cpi())}/wk</span>${S.perks.accountant===i?'<span class="pill">Current</span>':btn('Choose','accountant',[i])}</div></article>`).join('')}</div>
    <h3>Past bills</h3>${table(['Assessed','>Bill'], S.tax.history.map(h=>`<tr><td>${dateStr(h.d)}</td><td class="num">${money(h.amt)}</td></tr>`),'No bills yet.')}`;
  }
  return appHead('Ledger')+tabs(w,'sec',[['nw','Net worth'],['cf','Cash flow'],['tax','Taxes']])+`<div class="inner">${body}</div>`;
}};
A.paytax=()=>{ if (!payTax()) return 'No money in checking.'; };
A.autopay=()=>{ S.tax.autopay=!S.tax.autopay; };
A.accountant=i=>{ S.perks.accountant=+i; };

/* ---------- Brightline investing ---------- */
V.invest={render(w){
  const sec=w.view.sec||'market', sel=w.view.t && (S.stocks[w.view.t]||S.funds[w.view.t]) ? w.view.t : null;
  const nav=tabs(w,'sec',[['market','Market'],['port','Portfolio'],['news','News']]);
  if (sel){
    const s=S.stocks[sel], f=FUNDS.find(f=>f.id===sel), data=(s||S.funds[sel]).hist, range=+(w.view.range||90), h=S.port[sel];
    const cur=secPrice(sel);
    return appHead('Brightline')+`<div class="inner">${link('← Back to market','view',[w.id,'t',''])}<div class="row between wrap">${stockLogo(sel,46)}<div class="grow"><h3>${s?s.name:f.name} <span class="tick">${sel}</span></h3><small>${s?`${s.sector} · ${s.blurb}`:f.desc}</small></div><b class="price big">${money(cur)}</b></div>
     <div class="chips">${[[30,'1M'],[90,'3M'],[365,'1Y']].map(([r,l])=>`<button class="chip ${r===range?'on':''}" data-a="view" data-p="${w.id}|range|${r}">${l}</button>`).join('')} ${chg(cur/data[Math.max(0,data.length-range)]-1)}</div>
     ${lineChart(data.slice(-range), sel+' price', v=>money(v))}
     <div class="stats">${s?`${stat('Company value',money(marketCap(s),true))}${stat('P/E',s.eps>0?(s.price/s.eps).toFixed(1):'No profit')}${stat('Dividend',(s.dy*100).toFixed(1)+'%')}${stat('Risk',s.vol>.04?'Very high':s.vol>.022?'High':s.vol>.013?'Medium':'Lower')}${stat('Next report','~'+s.nextEarn+' days')}`:`${stat('Yearly fee',(f.fee*100).toFixed(2)+'%')}`}</div>
     ${h?`<p>You hold ${h.qty.toLocaleString('en-US',{maximumFractionDigits:3})} units worth <b>${money(h.qty*cur)}</b> (${signed(h.qty*cur-h.cost)}).</p>`:''}
     <div class="row wrap">${amountBox('buyamt')}${btn('Buy','buysec',[sel],'primary')}${[100,500,'max'].map(a=>btn(a==='max'?'All cash':money(a),'quickamt',[a])).join('')}</div>
     ${h?`<div class="row wrap">${btn('Sell 25%','sellsec',[sel,.25])}${btn('Sell 50%','sellsec',[sel,.5])}${btn('Sell all','sellsec',[sel,1])}</div>`:''}
     <h3>Related news</h3><div class="newslist">${S.news.filter(n=>n.tag===sel||(s&&n.tag===s.sector)||n.tag==='Market').slice(0,6).map(n=>`<p><small>${dateStr(n.d)}</small>${esc(n.headline)}</p>`).join('')||'<p>No stories.</p>'}</div></div>`;
  }
  let body='';
  if (sec==='market'){
    const q=(w.view.iq||'').toLowerCase(), sc=w.view.sc||'All';
    const row=(id,name,sub,hist,price)=>`<tr class="click" data-a="view" data-p="${w.id}|t|${id}"><td><span class="sec">${stockLogo(id)}<span><button class="lnk"><b>${name}</b></button><small>${id}</small></span></span></td><td class="hide-s">${sub}</td><td class="num">${money(price)}</td><td class="num"><span class="${price>=hist.at(-2)?'up':'down'}">${price>=hist.at(-2)?'+':'−'}$${Math.abs(price-hist.at(-2)).toFixed(2)}</span><small>${chg(price/hist.at(-2)-1)}</small></td><td class="num hide-s">${chg(price/hist[hist.length-30]-1)}</td><td>${spark(hist.slice(-60),90,26)}</td></tr>`;
    const so=w.view.so||'name';
    const SORTS={name:['A to Z',(a,b)=>a.name.localeCompare(b.name)],hidiv:['Highest dividend',(a,b)=>b.dy-a.dy],lodiv:['Lowest dividend',(a,b)=>a.dy-b.dy],cheap:['Cheap first',(a,b)=>a.price-b.price],dear:['Expensive first',(a,b)=>b.price-a.price],gain:['Gainers today',(a,b)=>b.price/b.hist.at(-2)-a.price/a.hist.at(-2)],lose:['Losers today',(a,b)=>a.price/a.hist.at(-2)-b.price/b.hist.at(-2)]};
    const stocks=Object.values(S.stocks).filter(s=>(sc==='All'||s.sector===sc)&&(!q||(s.t+' '+s.name).toLowerCase().includes(q))).sort(SORTS[so][1]);
    body=`<div class="stats">${stat('Exchange index',Math.round(S.indexHist.at(-1)).toLocaleString(),chg(S.indexHist.at(-1)/S.indexHist.at(-2)-1)+' today')}${stat('Conditions',REGIMES[S.econ.regime].label)}${stat('Cash to invest',money(S.cash,true))}</div>
     <h3>Funds</h3>${table(['Fund','<span class="hide-s">About</span>','>Price','>Day','>30 days','Trend'], FUNDS.map(f=>row(f.id,f.name,f.desc,S.funds[f.id].hist,S.funds[f.id].price)))}
     <h3>Companies</h3>${searchBox(w,'iq','Find a company')}<div class="chips sortbar">${Object.entries(SORTS).map(([k,v])=>`<button class="chip ${k===so?'on':''}" data-a="view" data-p="${w.id}|so|${k}">${v[0]}</button>`).join('')}</div><div class="chips">${['All',...SECTORS].map(x=>`<button class="chip ${x===sc?'on':''}" data-a="view" data-p="${w.id}|sc|${x}">${x}</button>`).join('')}</div>${table(['Company','Sector','>Price','>Day','>30 days','Trend'], stocks.map(s=>row(s.t,s.name,s.sector,s.hist,s.price)),'No company matches.')}`;
  } else if (sec==='port'){
    const hs=Object.entries(S.port), tv=sum(hs,([t,h])=>h.qty*secPrice(t)), tc=sum(hs,([t,h])=>h.cost);
    body=`<div class="stats">${stat('Value',money(tv,true))}${stat('Unrealised',signed(tv-tc,true))}${stat('Realised to date',signed(S.stats.investGain,true))}${stat('Dividends',money(S.stats.dividends,true))}</div>${table(['Holding','>Value','>Cost','>Gain','>Share'], hs.map(([t,h])=>{const v=h.qty*secPrice(t); return `<tr class="click" data-a="view" data-p="${w.id}|t|${t}"><td><button class="lnk"><b>${t}</b></button></td><td class="num">${money(v)}</td><td class="num">${money(h.cost)}</td><td class="num">${signed(v-h.cost)}</td><td class="num">${(v/tv*100).toFixed(0)}%</td></tr>`;}),'You own no investments yet.')}
    ${S.deals.length?`<h3>Private deals</h3>${table(['Company','>Invested','Expected by'], S.deals.map(d=>`<tr><td>${d.co}</td><td class="num">${money(d.amt,true)}</td><td>about ${dateStr(d.due)}</td></tr>`))}`:''}`;
  } else body=`<div class="newslist">${S.news.map(n=>`<p><small>${dateStr(n.d)} · ${n.tag}</small>${esc(n.headline)}</p>`).join('')}</div>`;
  return appHead('Brightline')+nav+`<div class="inner">${body}</div>`;
}};
A.quickamt=a=>{ const el=document.getElementById('buyamt')||document.getElementById('coinamt'); if (el) el.value = a==='max'? Math.floor(Math.max(0,S.cash)*100)/100 : a; };
A.buysec=t=>buySec(t,val('buyamt'));
A.sellsec=(t,f)=>sellSec(t,+f);

/* ---------- Pro Desk ---------- */
V.trade={render(){
  const list=Object.values(S.stocks);
  return appHead('Brightline Pro Desk')+`<div class="inner"><div class="notice bad">Short selling profits when a price falls. If it rises, you lose, and the position is closed for you when your collateral runs low. Borrowing shares costs a weekly fee.</div>
  <div class="row wrap"><select id="shortt">${list.map(s=>`<option value="${s.t}">${s.t} · ${s.name} · ${money(s.price)}</option>`).join('')}</select>${amountBox('shortamt','Collateral $')}${btn('Open short','short',[],'primary')}</div>
  <h3>Open shorts</h3>${table(['Company','>Entry','>Now','>Collateral','>Your equity',''], Object.entries(S.shorts).map(([t,p])=>`<tr><td><b>${t}</b></td><td class="num">${money(p.entry)}</td><td class="num">${money(secPrice(t))}</td><td class="num">${money(p.collateral)}</td><td class="num">${money(shortEquity(t))} ${signed(shortEquity(t)-p.collateral)}</td><td>${btn('Close','cover',[t])}</td></tr>`),'No short positions.')}
  <h3>Biggest movers, 30 days</h3>${table(['Company','>30 days','Trend','>Debt and health warning'], [...list].sort((a,b)=>Math.abs(b.price/b.hist.at(-30)-1)-Math.abs(a.price/a.hist.at(-30)-1)).slice(0,8).map(s=>`<tr><td><b>${s.t}</b> <small>${s.name}</small></td><td class="num">${chg(s.price/s.hist.at(-30)-1)}</td><td>${spark(s.hist.slice(-60),90,24)}</td><td class="num">${s.health<.28?'<span class="pill">Distress rumours</span>':'—'}</td></tr>`))}</div>`;
}};
A.short=()=>openShort(document.getElementById('shortt').value, val('shortamt'));
A.cover=t=>closeShort(t);

/* ---------- Coinwell ---------- */
const coinPx = x => x<2 ? '$'+x.toFixed(x<.1?4:3) : money(x);
V.crypto={render(w){
  const sel=COINS.find(c=>c.id===w.view.c), day=id=>S.coins[id].price/S.coins[id].hist.at(-2)-1, cap=id=>S.coins[id].price*COIN_SUPPLY[id];
  if (sel){
    const C=S.coins[sel.id], h=S.wallet[sel.id];
    return appHead('Coinwell')+`<div class="inner">${link('← Exchange','view',[w.id,'c',''])}<div class="row between wrap">${coinLogo(sel.id,46)}<div class="grow"><h3>${sel.name} <span class="tick">${sel.id}</span></h3><small>${sel.desc}${C.dead?' <b class="down">Collapsed.</b>':''}</small></div><b class="price big">${coinPx(C.price)}</b></div>
    ${lineChart(C.hist.slice(-180), sel.name+', last 6 months', v=>v<2?'$'+v.toFixed(3):money(v,true))}
    <div class="stats">${stat('Today',chg(day(sel.id)))}${stat('7 days',chg(C.price/C.hist.at(-8)-1))}${stat('Market value',money(cap(sel.id),true))}</div>
    ${h?`<p>Your holding: <b>${money(h.qty*C.price)}</b> · ${h.qty.toLocaleString('en-US',{maximumFractionDigits:4})} ${sel.id} (${signed(h.qty*C.price-h.cost)})</p>`:''}
    <div class="row wrap">${amountBox('coinamt')}${btn('Buy','buycoin',[sel.id],'primary')}${btn('All cash','quickamt',['max'])}${h?btn('Sell half','sellcoin',[sel.id,.5])+btn('Sell all','sellcoin',[sel.id,1]):''}</div><p class="muted">1% spread each way. Nothing here is insured.</p></div>`;
  }
  const sec=w.view.sec||'ex';
  const coinRow=(c,sub,right)=>`<button class="coinrow" data-a="view" data-p="${w.id}|c|${c.id}">${coinLogo(c.id,40)}<span class="grow"><b>${c.name}</b><small>${sub}</small></span>${spark(S.coins[c.id].hist.slice(-30),80,24)}<span class="num">${right}</span></button>`;
  const arrow=x=>`<small class="${x>=0?'up':'down'}">${x>=0?'▲':'▼'} ${Math.abs(x*100).toFixed(2)} %</small>`;
  let body;
  if (sec==='ex'){
    const f=w.view.cf||'hot';
    const FIL={hot:['Hot',(a,b)=>Math.abs(day(b.id))-Math.abs(day(a.id))],gain:['Gainers',(a,b)=>day(b.id)-day(a.id)],lose:['Losers',(a,b)=>day(a.id)-day(b.id)],hi:['Highest cap',(a,b)=>cap(b.id)-cap(a.id)],lo:['Lowest cap',(a,b)=>cap(a.id)-cap(b.id)]};
    body=`<div class="chips">${Object.entries(FIL).map(([k,v])=>`<button class="chip ${k===f?'on':''}" data-a="view" data-p="${w.id}|cf|${k}">${v[0]}</button>`).join('')}</div><div class="coinlist">${[...COINS].sort(FIL[f][1]).map(c=>coinRow(c,S.coins[c.id].dead?'Collapsed':c.id,`<b>${coinPx(S.coins[c.id].price)}</b>${arrow(day(c.id))}`)).join('')}</div>`;
  } else {
    const held=Object.entries(S.wallet), tv=sum(held,([id,h])=>h.qty*S.coins[id].price), tc=sum(held,([id,h])=>h.cost);
    body=`<div class="hero hero-crypto"><small>Total cryptocurrency value</small><strong>${money(tv)}</strong><span class="${tv>=tc?'up':'down'}">${tv>=tc?'▲':'▼'} ${money(Math.abs(tv-tc))}${tc?` (${Math.abs((tv/tc-1)*100).toFixed(2)} %)`:''}</span></div>
    <div class="coinlist">${held.map(([id,h])=>{const c=COINS.find(c=>c.id===id), v=h.qty*S.coins[id].price; return coinRow(c,`${h.qty.toLocaleString('en-US',{maximumFractionDigits:4})} ${id}`,`<b>${money(v,true)}</b>${arrow(v/h.cost-1)}`);}).join('')||empty('You hold no coins.')}</div>`;
  }
  return appHead('Coinwell')+tabs(w,'sec',[['ex','Exchange'],['mine','My coins']])+`<div class="inner">${body}</div>`;
}};
A.buycoin=c=>buyCoin(c,val('coinamt'));
A.sellcoin=(c,f)=>sellCoin(c,+f);

/* ---------- ChainMint: every picture is generated from the token's own seed ---------- */
function nftArt(n){
  let s=n.art>>>0; const r=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
  const hue=Math.floor(r()*360), h2=(hue+90+Math.floor(r()*180))%360; let cells='';
  const dens={moths:.46,bots:.55,peaks:.5,crowns:.5}[n.col];
  for (let y=0;y<10;y++) for (let x=0;x<5;x++){
    let on = r()<dens; if (n.col==='peaks') on = y > 7 - (x*1.3) + r()*3; if (n.col==='crowns') on = y>5&&y<9 || (y>2&&y<=5&&x%2===0);
    if (n.col==='bots') on = y>1&&y<9&&x>0 ? r()<.8 : r()<.15;
    if (on){ const col=`hsl(${r()<.8?hue:h2} 65% ${45+Math.floor(r()*3)*12}%)`; cells+=`<rect x="${x}" y="${y}" width="1.03" height="1.03" fill="${col}"/><rect x="${9-x}" y="${y}" width="1.03" height="1.03" fill="${col}"/>`; }
  }
  const eyes = n.col==='bots'||n.col==='moths' ? '<rect x="3" y="4" width="1" height="1" fill="#fff"/><rect x="6" y="4" width="1" height="1" fill="#fff"/>' : '';
  return `<svg class="nft tier${n.tier}" viewBox="-1 -1 12 12" shape-rendering="crispEdges"><rect x="-1" y="-1" width="12" height="12" fill="hsl(${h2} 35% ${n.tier===3?12:22}%)"/>${cells}${eyes}</svg>`;
}
V.mint={render(w){
  const sec=w.view.sec||'shop';
  const body = sec==='shop' ? `<div class="stats">${NFT_COLLECTIONS.map(c=>stat(c.name+' floor',money(S.nftm[c.id].floor),spark(S.nftm[c.id].hist.slice(-30),90,20))).join('')}</div>
   <div class="cards nfts">${S.nftShop.map(n=>`<article class="card nftc">${nftArt(n)}<h4>${nftName(n)}</h4><small>${NFT_TIERS[n.tier][0]}</small><div class="row between"><b>${money(nftValue(n)*n.markup)}</b>${btn('Buy','buynft',[n.id],'primary')}</div></article>`).join('')}</div><p class="muted">2.5% buyer fee, 7% on sales. Listings refresh every few days.</p>`
   : S.nfts.length? `<div class="cards nfts">${S.nfts.map(n=>`<article class="card nftc">${nftArt(n)}<h4>${nftName(n)}</h4><small>${NFT_TIERS[n.tier][0]} · estimate ${money(nftValue(n))} · paid ${money(n.paid)}</small><div class="row wrap">${amountBox('nft-'+n.id,'Price $')}${btn(n.listed?'Reprice':'List','listnft',[n.id])}</div>${n.listed?`<small>Listed at ${money(n.listed)}</small>`:''}</article>`).join('')}</div>` : empty('Your wallet holds no collectibles.');
  return appHead('ChainMint')+tabs(w,'sec',[['shop','Market'],['mine',`My collection (${S.nfts.length})`]])+`<div class="inner">${body}</div>`;
}};
A.buynft=id=>buyNft(+id);
A.listnft=id=>{ const a=val('nft-'+id); if (!(a>0)) return 'Enter a price.'; S.nfts.find(n=>n.id===+id).listed=a; };

/* ---------- Gavel & Vale ---------- */
V.auction={render(w){
  const sec=w.view.sec||'lots', info=ref=>AUCTION_ROWS.find(a=>a[0]===ref);
  const body = sec==='lots' ? `<p class="muted">Prices include the 12% buyer’s premium. The catalogue changes every week.</p><div class="cards">${S.auctionLots.map(l=>{const a=info(l.ref); return `<article class="card lot"><small class="eyebrow">${a[2]}</small><h4>${a[1]}</h4><p>House estimate ${money(S.auctionVals[l.ref]*.92,true)} – ${money(S.auctionVals[l.ref]*1.08,true)}</p><div class="row between"><b class="price">${money(lotPrice(l),true)}</b>${btn('Win lot','buylot',[l.id],'primary')}</div></article>`;}).join('')||empty('No lots this week.')}</div>`
   : S.collection.length? table(['Piece','>Paid','>Estimate',''], S.collection.map(c=>`<tr><td>${info(c.ref)[1]}</td><td class="num">${money(c.paid,true)}</td><td class="num">${money(S.auctionVals[c.ref],true)}</td><td>${btn('Consign for sale','selllot',[c.id])}</td></tr>`)) : empty('Your collection is empty.');
  return appHead('Gavel & Vale')+tabs(w,'sec',[['lots','This week'],['mine','My collection']])+`<div class="inner">${body}</div>`;
}};
A.buylot=id=>{ const l=S.auctionLots.find(x=>x.id===+id); if (l) ask(`Pay ${money(lotPrice(l))} for this lot?`,'Pay','buylotok',[id]); };
A.buylotok=id=>buyLot(+id);
A.selllot=id=>sellCollectible(+id);

/* ---------- MotorLot: original side-profile art per body style ---------- */
const BODY = {
 hatch:['M10 44 L12 30 L34 27 L52 14 L96 14 L110 28 L112 44 Z','M54 18 L72 18 L72 27 L42 27 Z M77 18 L94 18 L104 27 L77 27 Z'],
 sedan:['M6 44 L8 31 L34 27 L52 15 L84 15 L100 27 L116 30 L116 44 Z','M54 19 L68 19 L68 27 L43 27 Z M72 19 L83 19 L93 27 L72 27 Z'],
 coupe:['M5 43 L8 33 L38 27 L60 17 L82 17 L108 30 L117 33 L117 43 Z','M61 20 L76 20 L76 28 L46 28 Z M80 20 L82 20 L94 28 L80 28 Z'],
 super:['M3 43 L6 36 L30 30 L58 19 L80 20 L116 29 L118 43 Z','M60 22 L76 22 L88 29 L46 30 Z'],
 suv:['M8 44 L9 29 L30 26 L44 11 L104 11 L112 20 L114 44 Z','M46 15 L68 15 L68 26 L35 26 Z M73 15 L102 15 L106 26 L73 26 Z'],
 truck:['M6 44 L7 30 L26 27 L36 13 L66 13 L68 28 L116 28 L116 44 Z','M39 17 L62 17 L63 27 L31 27 Z'],
 classic:['M6 43 Q6 31 28 30 Q40 28 50 17 Q68 10 84 19 Q92 28 108 29 Q118 31 116 43 Z','M53 20 Q64 15 68 17 L68 28 L46 28 Z M72 17 Q80 18 86 27 L72 28 Z'],
};
function carStyle(c){ if (c.cls==='SUV') return 'suv'; if (c.cls==='Truck') return 'truck'; if (c.cls==='Supercar'||c.cls==='Hypercar') return 'super'; if (c.cls==='Classic') return 'classic'; if (c.cls==='Sports'||c.cls==='Muscle'||c.cls==='Grand Tourer') return 'coupe'; if (c.cls==='Economy'||c.cls==='Beater') return c.i%3===2?'sedan':'hatch'; return 'sedan'; }
function carArt(c, color){
  const [body,glass]=BODY[carStyle(c)];
  const wheel=x=>`<circle cx="${x}" cy="44" r="9" class="tyre"/><circle cx="${x}" cy="44" r="4.500" class="rim"/>`;
  return `<svg class="carart" viewBox="0 0 122 56" aria-hidden="true"><ellipse cx="61" cy="53" rx="56" ry="2.500" class="shadow"/><path d="${body}" fill="${color}" class="shell"/><path d="${glass}" class="glass"/><rect x="${carStyle(c)==='super'?6:8}" y="35" width="6" height="3" fill="#ffe9a8"/><rect x="110" y="34" width="5" height="3" fill="#d9483b"/>${wheel(29)}${wheel(94)}</svg>`;
}
V.cars={render(w){
  const sec=w.view.sec||'dealer', h=home(); let body='';
  if (sec==='dealer'){
    const classes=['All',...new Set(CARS.map(c=>c.cls))], cl=w.view.cl||'All', cond=w.view.cond||'used', q=(w.view.cq||'').toLowerCase();
    const list=CARS.filter(c=>(cl==='All'||c.cls===cl)&&(!q||(c.make+' '+c.model).toLowerCase().includes(q))).sort((a,b)=>a.price-b.price);
    body=`${searchBox(w,'cq','Search make or model')}<div class="chips">${classes.map(x=>`<button class="chip ${x===cl?'on':''}" data-a="view" data-p="${w.id}|cl|${x}">${x}</button>`).join('')}</div><div class="chips">${[['used','Pre-owned'],['new','New / certified']].map(([k,l])=>`<button class="chip ${cond===k?'on':''}" data-a="view" data-p="${w.id}|cond|${k}">${l}</button>`).join('')}<small class="muted">${list.length} cars</small></div>
    <div class="cards cars">${list.map(c=>{const used=cond==='used'||c.cls==='Classic'||c.cls==='Beater', p=carAsk(c.i,used), col=CAR_COLORS[c.i%CAR_COLORS.length]; return `<article class="card">${carArt(c,col)}<small class="eyebrow">${c.cls} <span class="rar" title="Rarity ${c.rarity} of 5">${'◆'.repeat(c.rarity)}</span></small><h4>${c.make} ${c.model}</h4><small>${c.hp} hp · 0–60 ${c.accel}s · ${c.top} mph · prestige ${c.prestige}</small><small>${money(carWeekly({model:c.i,day:S.day,price0:p,used}),true)}/wk to run · ${c.trend>0?'tends to appreciate':'loses value'}</small><div class="row between"><b class="price">${money(p,true)}</b>${btn('Buy','buycar',[c.i,used?1:0],'primary')}</div></article>`;}).join('')}</div>`;
  } else body = `<p class="muted">Garage ${S.cars.length}/${h.garage} at your ${h.name.toLowerCase()}. ${link('Find a bigger place','go',['homes'])}</p>`+(S.cars.length?`<div class="cards cars">${S.cars.map(o=>{const c=CARS[o.model], v=carValue(o); return `<article class="card">${carArt(c,o.color)}<h4>${c.make} ${c.model}</h4><small>Paid ${money(o.paid,true)} · now ${money(v,true)} · ${money(carWeekly(o),true)}/wk</small><div class="chips swatches">${CAR_COLORS.map(col=>`<button class="sw ${o.color===col?'on':''}" style="background:${col}" data-a="paint" data-p="${o.id}|${col}" aria-label="Paint"></button>`).join('')}</div>${btn('Sell','sellcar',[o.id])}</article>`;}).join('')}</div>`:empty('Your garage is empty.'));
  return appHead('MotorLot',`<span class="muted">Prestige ${prestige()}</span>`)+tabs(w,'sec',[['dealer','Showroom'],['garage',`My garage (${S.cars.length})`]])+`<div class="inner">${body}</div>`;
}};
A.buycar=(i,u)=>{ const c=CARS[+i]; ask(`Buy the ${c.make} ${c.model} for ${money(carAsk(+i,!!+u)*1.05)} including taxes and fees?`,'Buy it','buycarok',[i,u]); };
A.buycarok=(i,u)=>buyCar(+i,!!+u,CAR_COLORS[+i%CAR_COLORS.length]);
A.sellcar=id=>{ const o=S.cars.find(x=>x.id===+id); ask(`Sell for about ${money(carValue(o)*.95)}?`,'Sell','sellcarok',[id]); };
A.sellcarok=id=>sellCar(+id);
A.paint=(id,col)=>{ S.cars.find(x=>x.id===+id).color=col; };

/* ---------- Hearthstone real estate ---------- */
const PT = id => PROP_TYPES.find(t=>t.id===id), HD = id => HOODS.find(h=>h.id===id);
V.realty={render(w){
  const sec=w.view.sec||'hub'; let body='';
  if (sec==='hub'){
    const rent=sum(S.props.filter(p=>p.rented),p=>p.rent), cost=sum(S.props,p=>propCosts(p).total), mort=sum(S.loans.filter(l=>l.type==='mortgage'),l=>l.pay);
    body=`<div class="hero hero-realty"><strong>${money(rent)}</strong><small>Rental income per week</small><span>After running costs and mortgages: ${signed(rent-cost-mort)}</span></div>
    <button class="bigtile" data-a="view" data-p="${w.id}|sec|buy">${houseArt('apartments',7)}<span><b>Real estate market</b><small>${S.propList.length} listings in four neighbourhoods</small></span></button>
    <button class="bigtile" data-a="view" data-p="${w.id}|sec|mine">${houseArt('house',3)}<span><b>My property</b><small>${S.props.length} owned · ${S.props.filter(p=>p.rented).length} rented</small></span></button>`;
  } else if (sec==='buy'){
    const ps=w.view.ps||'cheap';
    body=`<div class="row between wrap"><span class="chips">${[['dear','Expensive first'],['cheap','Cheap first']].map(([k,l])=>`<button class="chip ${ps===k?'on':''}" data-a="view" data-p="${w.id}|ps|${k}">${l}</button>`).join('')}</span><b>Balance: ${money(S.cash)}</b></div><p class="muted">Mortgage rate today ${(loanRate('mortgage')*100).toFixed(2)}% over 25 years, 25% down. Closing costs 3%, selling costs 6%. Rent figures assume a tenant; empty units still cost money.</p><div class="cards props">${S.propList.slice().sort((a,b)=>(ps==='dear'?-1:1)*(listingPrice(a)-listingPrice(b))).map(l=>{const T=PT(l.type),H=HD(l.hood),price=listingPrice(l),rent=marketRent(l),c=propCosts({...l,insured:true}).total, mp=weeklyPayment(price*.75,loanRate('mortgage'),1300);
      return `<article class="card">${houseArt(l.type,l.id)}<small class="eyebrow">${H.name}</small><h4>${T.name}</h4><small>${l.address} · condition ${l.quality<.9?'tired':l.quality<1?'dated':l.quality>1?'updated':'sound'}</small><dl><dt>Price</dt><dd>${money(price,true)}</dd><dt>Market rent</dt><dd>${money(rent,true)}/wk</dd><dt>Running costs</dt><dd>${money(c,true)}/wk</dd><dt>Cash buy, net</dt><dd>${signed(rent-c,true)}/wk (${((rent-c)*52/price*100).toFixed(1)}% a year)</dd><dt>With mortgage</dt><dd>${signed(rent-c-mp,true)}/wk</dd></dl><div class="row wrap">${btn(`Mortgage · ${money(price*.28,true)} down`,'buyprop',[l.id,1],'primary')}${btn('Pay cash','buyprop',[l.id,0])}</div></article>`;}).join('')}</div>
      <h3>Neighbourhoods</h3><table class="tbl"><tbody>${HOODS.map(h=>`<tr><td><b>${h.name}</b><br><small>${h.desc}</small></td><td class="num">price level ${chg(hoodIndex(h.id)-1)} since you arrived</td></tr>`).join('')}</tbody></table>`;
  } else if (sec==='mine'){
    body=S.props.length?`<div class="cards">${S.props.map(p=>{const T=PT(p.type),c=propCosts(p),v=propValue(p),m=S.loans.find(l=>l.type==='mortgage'&&l.ref===p.id);
      return `<article class="card">${houseArt(p.type,p.id)}<small class="eyebrow">${HD(p.hood).name}</small><h4>${T.name}</h4><small>${p.address}</small><dl><dt>Status</dt><dd>${p.reno?`Renovating, ${p.reno.left} wk`:p.rented?`<span class="up">Rented ${money(p.rent,true)}/wk</span>`:'<span class="down">Vacant</span>'}</dd><dt>Value</dt><dd>${money(v,true)}</dd><dt>Paid</dt><dd>${money(p.paid,true)}</dd><dt>Costs</dt><dd>${money(c.total,true)}/wk</dd>${m?`<dt>Mortgage</dt><dd>${money(m.bal,true)} · ${money(m.pay,true)}/wk</dd>`:''}</dl>
      <label class="fld">Asking rent <select data-change="rentset" data-p="${p.id}" id="rent-${p.id}">${[[.9,'10% under market'],[1,'At market'],[1.08,'8% over'],[1.18,'18% over']].map(([x,l])=>`<option value="${x}" ${p.rentMult===x?'selected':''}>${l}</option>`).join('')}</select></label>
      <div class="row wrap"><label class="chk"><input type="checkbox" data-a="propflag" data-p="${p.id}|manager" ${p.manager?'checked':''}> Manager (9%)</label><label class="chk"><input type="checkbox" data-a="propflag" data-p="${p.id}|insured" ${p.insured?'checked':''}> Insured</label></div>
      <div class="row wrap">${p.quality<1.15&&!p.reno?btn(`Renovate ${money(renoCost(p),true)}`,'reno',[p.id]):''}${btn('Sell','sellprop',[p.id])}</div></article>`;}).join('')}</div><p class="muted">New asking rents apply to the next tenant.</p>`:empty('You own no investment property.','Start small: a parking space or a studio.');
  } else {
    body=`<p class="muted">Buy land, then pay for construction week by week. If cash runs short, the site stalls. Overruns happen, and the finished value follows the property market.</p>
    ${S.projects.length?`<h3>Under construction</h3>${table(['Project','Area','>Spent','>Weeks left',''], S.projects.map(d=>{const P=PROJECTS.find(x=>x.id===d.type); return `<tr><td>${P.name}</td><td>${HD(d.hood).name}</td><td class="num">${money(d.spent,true)}</td><td class="num">${d.left}</td><td>${d.stalled?'<span class="pill">Stalled: needs cash</span>':meter(1-d.left/P.weeks)}</td></tr>`;}))}`:''}
    <h3>Start a project</h3><label class="fld">Neighbourhood <select id="devhood">${HOODS.map(h=>`<option value="${h.id}">${h.name}</option>`).join('')}</select></label><div class="cards">${PROJECTS.map(P=>`<article class="card ${S.nwCache<P.min?'dim':''}"><h4>${P.name}</h4><dl><dt>Land</dt><dd>${money(P.land*cpi(),true)}</dd><dt>Construction</dt><dd>${money(P.build*cpi(),true)} over ${P.weeks} wk</dd><dt>Typical finished value</dt><dd>${money(P.value*cpi(),true)}</dd></dl><small class="muted">Figures before neighbourhood pricing.</small>${S.nwCache<P.min?`<span class="pill">Opens at ${money(P.min,true)}</span>`:btn('Buy land and break ground','project',[P.id],'primary')}</article>`).join('')}</div>`;
  }
  return appHead('Hearthstone Realty')+tabs(w,'sec',[['hub','Overview'],['buy','For sale'],['mine',`My properties (${S.props.length})`],['dev','Development']])+`<div class="inner">${body}</div>`;
}};
A.buyprop=(id,f)=>{ const l=S.propList.find(x=>x.id===+id); if (!l) return; const price=listingPrice(l); ask(`Buy ${l.address} for ${money(price)}${+f?` with a mortgage (${money(price*.28)} due today)`:` in cash (${money(price*1.03)} with closing costs)`}?`,'Buy','buypropok',[id,f]); };
A.buypropok=(id,f)=>buyProp(+id,!!+f);
A.rentset=(id,v)=>{ getProp(id).rentMult=+v; };
A.propflag=(id,k)=>{ const p=getProp(id); p[k]=!p[k]; };
A.reno=id=>renovate(+id);
A.sellprop=id=>{ const p=getProp(id); ask(`Sell ${p.address}? Expect about ${money(propValue(p)*.93)} after fees, before any mortgage payoff.`,'Sell','sellpropok',[id]); };
A.sellpropok=id=>sellProp(+id);
A.project=id=>startProject(id, document.getElementById('devhood').value);

/* ---------- Venture: run your businesses ---------- */
V.venture={render(w){
  const b=getBiz(w.view.biz);
  if (!b){
    const last=S.biz.map(b=>b.hist.at(-1)||{rev:0,profit:0});
    return appHead('Venture', btn('Start a new business','go',['founders'],'primary'))+`<div class="inner">${S.biz.length?`<div class="stats">${stat('Businesses',S.biz.length)}${stat('Revenue last week',money(sum(last,h=>h.rev),true))}${stat('Profit last week',signed(sum(last,h=>h.profit),true),'before tax and loans')}${stat('Your hours needed',ownerHoursNeeded()+'h/day', ownerHoursNeeded()>dayHours()?'<span class="down">More than you have</span>':'')}${hqRate()>0?stat('Head-office drag',(hqRate()*100).toFixed(1)+'%','of revenue'):''}</div>
     <div class="cards">${S.biz.map(b=>{const T=BIZ[b.type], h=b.hist.at(-1), warn=S.mail.some(m=>m.biz===b.id&&m.choices&&m.done===undefined)?'Decision waiting in Mail':b.staff<staffNeeded(b)?'Short-staffed':!b.manager?'Uses your hours':''; return `<button class="card bizcard" data-a="view" data-p="${w.id}|biz|${b.id}"><small class="eyebrow">${T.name} · ${b.locs.length} location${b.locs.length>1?'s':''}</small><b>${esc(b.name)}</b><span>${h?`Last week ${signed(h.profit,true)} on ${money(h.rev,true)} sales`:'First results on Sunday night'}</span>${spark(b.hist.slice(-20).map(h=>h.profit),160,30)}${warn?`<span class="pill">${warn}</span>`:''}</button>`;}).join('')}</div>
     ${S.biz.some(b=>!b.manager)&&ownerHoursNeeded()>dayHours()?'<div class="notice bad">You can’t cover every business yourself. Neglected ones lose sales and reputation. Hire managers.</div>':''}` : empty('You don’t own a business yet.','Browse Founders Exchange to see what you could open.')}
     ${S.subs.length?`<p class="muted">Acquired companies are managed in the Boardroom.</p>`:''}</div>`;
  }
  const T=BIZ[b.type], k=cpi(), f=simulateBiz(b,true), need=staffNeeded(b), h=b.hist.at(-1), v=bizValue(b);
  const line=(l,x,neg)=>x>=.5?`<tr><td>${l}</td><td class="num">${neg?'−':''}${money(x)}</td></tr>`:'';
  const pl=(d)=>`<table class="tbl pl"><tbody>${line('Revenue',d.revenue??d.rev)}${line('Cost of goods',d.cogs,1)}${line('Wages and payroll tax',d.wages,1)}${line('Rent, utilities, upkeep',d.fixed,1)}${line('Advertising',d.ads,1)}${line('Manager',d.mgr,1)}${line('Head-office costs',d.hq,1)}</tbody><tfoot><tr><td>Operating profit</td><td class="num">${signed(d.profit)}</td></tr></tfoot></table>`;
  const step=(label,value,act,extra='')=>`<div class="ctl"><span>${label}</span><span class="stepper">${btn('−',act,[b.id,-1])}<b>${value}</b>${btn('+',act,[b.id,1])}</span>${extra?`<small>${extra}</small>`:''}</div>`;
  const sec=w.view.bsec||'run'; let body='';
  if (sec==='run') body=`<div class="split"><div class="controls">
    ${step(`Price per ${T.unit.replace(/s$/,'')}`, `${money(T.price*k*b.price)}`,'bprice',`${Math.round((b.price-1)*100)>=0?'+':''}${Math.round((b.price-1)*100)}% vs. local average`)}
    ${T.staff?step('Staff', `${b.staff}`,'bstaff',`${need} needed for ${b.locs.length} location${b.locs.length>1?'s':''}${b.manager?' · manager replaces leavers':''}`):'<div class="ctl"><span>Staff</span><small>Run by you. No employees.</small></div>'}
    ${T.staff?`<div class="ctl"><span>Pay level</span><span class="chips">${PAY_LEVELS.map((p,i)=>`<button class="chip ${b.pay===i?'on':''}" data-a="bset" data-p="${b.id}|pay|${i}">${p.n}</button>`).join('')}</span></div>`:''}
    ${step('Advertising per week', money(b.ads,true),'bads',`Typical for your size: ${money(T.baseAds*k*b.locs.length,true)}. Each extra dollar does less.`)}
    <div class="ctl"><span>Maintenance</span><span class="chips">${['Skimp','Standard','Thorough'].map((n,i)=>`<button class="chip ${b.upkeep===i?'on':''}" data-a="bset" data-p="${b.id}|upkeep|${i}">${n}</button>`).join('')}</span></div></div>
    <div><h3>Forecast for a typical week</h3>${pl(f)}${b.locs.some(L=>L.age<T.ramp)?`<div class="notice">Still building a customer base. With these settings, once mature: <b>${signed(simulateBiz({...b,locs:b.locs.map(()=>({age:T.ramp*2}))},true).profit)}</b> a week.</div>`:''}<p class="muted">About ${Math.round(f.units).toLocaleString()} ${T.unit} sold. ${f.wanted>f.capacity*1.02?'<b class="down">You are turning customers away. Add staff or raise prices.</b>':f.wanted<f.capacity*.6?'Plenty of spare capacity.':'Capacity matches demand well.'} Real weeks vary, and unmanaged weeks you can’t cover sell less.</p></div></div>
    <div class="ctl"><span>Reputation</span>${meter(b.rep)}<small>Pay, upkeep, staffing and price move it.</small></div>`;
  if (sec==='grow') body=`<div class="cards">
    <article class="card"><h4>Open another location</h4><p>${b.locs.length}/${T.maxLoc} open. Each new site finds fewer customers than the last and adds complexity.</p>${b.locs.length<T.maxLoc?btn(`Expand · ${money(expandCost(b),true)}`,'expand',[b.id],'primary'):'<span class="pill">Market is full</span>'}</article>
    <article class="card"><h4>Upgrade equipment and fit-out</h4><p>Level ${b.quality}/4. Raises reputation over time.</p>${b.quality<4?btn(`Upgrade · ${money(upgradeCost(b),true)}`,'upgrade',[b.id]):'<span class="pill">Top level</span>'}</article>
    <article class="card"><h4>Management</h4>${b.manager?`<p>Manager hired (${b.managerQ>.65?'excellent':b.managerQ>.45?'capable':'green'}). ${money(managerSalary(b),true)}/wk.</p>${btn('Let go','fire',[b.id])}`:`<p>${MANAGER_NOTE} Salary ${money(managerSalary(b),true)}/wk.</p><div class="row wrap">${btn(`Hire locally · ${money(managerSalary(b)*2,true)} fee`,'hire',[b.id,0])}${btn(`Use a recruiter · ${money(managerSalary(b)*6,true)}`,'hire',[b.id,1],'primary')}</div>`}</article></div>`;
  if (sec==='books') body=`${lineChart(b.hist.map(h=>h.profit),'Weekly operating profit')}<div class="split"><div><h3>Last week</h3>${h?pl(h):empty('No results yet.')}</div><div><h3>Value</h3><div class="stats">${stat('Money invested',money(b.invested,true))}${stat('Estimated value',money(v,true))}${stat('Avg profit, 10 wk',signed(bizAvgProfit(b),true))}</div><p class="muted">Buyers pay for steady profit. Young businesses and ones that depend on you are worth less.</p><div class="row wrap">${btn(`Sell business (~${money(v*.9,true)})`,'sellbiz',[b.id],'',S.day-b.since<56?'Trade for 8 weeks first':'')}${btn(`Close and liquidate (~${money(b.invested*.28,true)})`,'closebiz',[b.id],'danger')}</div></div></div>`;
  return appHead(esc(b.name), link('← All businesses','view',[w.id,'biz',0]))+`<div class="inner subhead"><small>${T.name} · ${b.locs.length} location${b.locs.length>1?'s':''} · ${b.manager?'managed':`needs ${T.ownerH*(1+.4*(b.locs.length-1))}h of your day`}</small>${b.locs.some(L=>L.age<T.ramp)?`<small>Newest site is ${Math.min(100,Math.round(Math.min(...b.locs.map(L=>L.age))/T.ramp*100))}% of the way to maturity.</small>`:''}</div>`+tabs(w,'bsec',[['run','Operations'],['grow','Growth'],['books','Books']])+`<div class="inner">${body}</div>`;
}};
A.bprice=(id,d)=>{ const b=getBiz(id); b.price=clamp(Math.round((b.price+.05*+d)*100)/100,.7,1.4); };
A.bstaff=(id,d)=>{ const b=getBiz(id), step=Math.max(1,Math.round(staffNeeded(b)/25)); if (+d<0) b.staff=Math.max(0,b.staff-step); else { if (b.staff>=staffNeeded(b)*1.4+1) return 'There is no work for more people.'; const cost=BIZ[b.type].wage*cpi()*.5*step; if (!spend(cost,'Operating','Hiring and training')) return 'Hiring costs money you don’t have.'; taxable('business',-cost); b.staff+=step; } };
A.bads=(id,d)=>{ const b=getBiz(id), step=Math.max(5,Math.round(BIZ[b.type].baseAds*cpi()*b.locs.length*.25)); b.ads=Math.max(0,b.ads+step*+d); };
A.bset=(id,k,v)=>{ getBiz(id)[k]=+v; };
A.expand=id=>expandBiz(+id); A.upgrade=id=>upgradeBiz(+id); A.hire=(id,t)=>hireManager(+id,+t);
A.fire=id=>{ getBiz(id).manager=false; };
A.sellbiz=id=>{ const b=getBiz(id); ask(`Sell ${esc(b.name)} for about ${money(bizValue(b)*.9)}? You can’t reopen this kind of business for six months.`,'Sell','sellbizok',[id]); };
A.sellbizok=id=>sellBiz(+id);
A.closebiz=id=>{ const b=getBiz(id); ask(`Close ${esc(b.name)} and sell off the equipment for ${money(b.invested*.28)}?`,'Close it','closebizok',[id]); };
A.closebizok=id=>closeBiz(+id);

/* ---------- Boardroom ---------- */
V.deals={render(w){
  const sec=w.view.sec||'targets';
  const body= sec==='targets' ? `<p class="muted">A takeover costs the company’s market value plus a 32% premium and fees. It then pays you part of its earnings each week. ${S.nwCache<100e6?'<b>Boards will talk once you are worth $100M.</b>':''}</p>${table(['Company','>Price to acquire','>Yearly earnings','>Earnings yield','',''], Object.values(S.stocks).sort((a,b)=>marketCap(a)-marketCap(b)).map(s=>{const p=acquirePrice(s.t)*1.02, e=s.eps*s.sh; return `<tr><td><b>${s.t}</b> <small>${s.name}</small></td><td class="num">${money(p,true)}</td><td class="num">${signed(e,true)}</td><td class="num">${(e/p*100).toFixed(1)}%</td><td>${btn('Buy outright','acquire',[s.t,0],'',S.nwCache<100e6?'Needs $100M':'')}</td><td>${btn('60% debt','acquire',[s.t,.6],'',S.nwCache<100e6?'Needs $100M':'')}</td></tr>`;}))}`
   : S.subs.length? `<div class="cards">${S.subs.map(a=>`<article class="card"><small class="eyebrow">${a.sector}</small><h4>${a.name}</h4><dl><dt>Paid</dt><dd>${money(a.paid,true)}</dd><dt>Yearly earnings</dt><dd>${signed(a.earn,true)}</dd><dt>Estimated value</dt><dd>${money(subValue(a),true)}</dd></dl>${btn('Divest','sellsub',[a.id])}</article>`).join('')}</div>` : empty('You haven’t acquired a company.');
  return appHead('Boardroom')+tabs(w,'sec',[['targets','Targets'],['mine','Your companies']])+`<div class="inner">${body}</div>`;
}};
A.acquire=(t,f)=>ask(`Take ${S.stocks[t].name} private for ${money(acquirePrice(t)*1.02,true)}${+f?', financing 60% with debt':''}?`,'Make the offer','acquireok',[t,f]);
A.acquireok=(t,f)=>acquire(t,+f);
A.sellsub=id=>sellSub(+id);
document.addEventListener('change', e=>{ const el=e.target.closest('[data-change]'); if (el){ A[el.dataset.change](el.dataset.p, el.value); autosave(); render(); } });
