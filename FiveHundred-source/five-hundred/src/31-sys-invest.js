/* ===== SYSTEM: economy regime, stocks, funds, shorts, crypto, NFTs, auctions ===== */
/* daily market drift and volatility per regime. Long-run average is modestly positive. */
const REGIMES = {
 bull:    {label:'Bull market', drift:.00085, vol:.007, len:[90,260]},
 flat:    {label:'Sideways',    drift:.0001,  vol:.007, len:[40,130]},
 bear:    {label:'Bear market', drift:-.0013, vol:.012, len:[45,140]},
 crash:   {label:'Crash',       drift:-.0135, vol:.030, len:[8,18]},
 recovery:{label:'Recovery',    drift:.0020,  vol:.013, len:[30,80]},
};
function nextRegime(cur){
  const r = rnd();
  if (cur==='bull') return r<.55?'flat':r<.82?'bear':'crash';
  if (cur==='flat') return r<.55?'bull':r<.90?'bear':'crash';
  if (cur==='bear') return r<.35?'recovery':r<.75?'flat':'crash';
  if (cur==='crash') return r<.7?'recovery':'bear';
  return r<.7?'bull':'flat';
}
function initMarkets(){
  S.stocks = {};
  for (const [t,name,sector,price,sh,pe,vol,beta,dy,blurb] of STOCK_ROWS)
    S.stocks[t] = {t,name,sector,price,sh:sh*1e6, eps: pe? price/pe : -price*.06, pe: pe||0, vol,beta,dy,blurb, hist:[price], health: pe? rr(.65,1):rr(.3,.6), growth:rr(-.02,.12)+(pe>30?.08:0), nextEarn:ri(5,90)};
  /* warm-up history so charts are not empty on day one */
  for (const s of Object.values(S.stocks)){ let p=s.price; const h=[p]; for (let i=0;i<89;i++){ p = p*Math.exp(gauss()*s.vol - .0002); h.unshift(p);} s.hist=h; }
  S.funds = {}; for (const f of FUNDS) S.funds[f.id] = {price:f.price, hist:Array(90).fill(0).map((_,i)=>f.price*(1+Math.sin(i/9)*.012))};
  S.coins = {}; for (const c of COINS) S.coins[c.id] = {price:c.price, hist:Array(90).fill(c.price)};
  S.nftm = {}; for (const n of NFT_COLLECTIONS) S.nftm[n.id] = {floor:n.floor, heat:0, hist:Array(30).fill(n.floor)};
  S.auctionVals = {}; for (const a of AUCTION_ROWS) S.auctionVals[a[0]] = a[3];
  S.sectorMood = {}; for (const s of SECTORS) S.sectorMood[s]=0;
  S.indexHist = [1000]; for (let i=0;i<89;i++) S.indexHist.unshift(S.indexHist[0]*Math.exp(gauss()*.007-.0003));
}
function news(headline, tag){ S.news.unshift({d:S.day, headline, tag}); if (S.news.length>60) S.news.pop(); }
function pushHist(h, v, n=365){ h.push(v); if (h.length>n) h.shift(); }
function marketCap(s){ return s.price*s.sh; }

function tickEconomy(){
  const E = S.econ;
  E.regimeLeft--;
  if (E.regimeLeft <= 0){
    const nr = nextRegime(E.regime); E.regime = nr; E.regimeLeft = ri(...REGIMES[nr].len);
    if (nr==='crash'){ E.shock = rr(-.075,-.04); news('Markets plunge as panic selling sweeps the exchange','Market'); note('Market alert','Stocks are crashing.','bad','invest'); }
    else if (nr==='bear') news('Analysts warn of a prolonged downturn','Market');
    else if (nr==='bull') news('Investors turn optimistic; indexes climb','Market');
    else if (nr==='recovery') news('Buyers return to beaten-down shares','Market');
    else news('Markets drift as traders wait for direction','Market');
  }
  if (S.day % 28 === 0){
    E.infl = clamp(E.infl + gauss()*.003 + (.028-E.infl)*.15, .005, .075);
    E.cpi *= 1 + E.infl/13;
    const target = .035 + (E.infl-.028)*1.4 - (E.regime==='bear'||E.regime==='crash' ? .012 : 0);
    const old = E.rate;
    E.rate = clamp(Math.round((E.rate + clamp(target-E.rate,-.005,.005))*400)/400, .005, .11);
    if (E.rate!==old){ news(`Central bank ${E.rate>old?'raises':'cuts'} its policy rate to ${(E.rate*100).toFixed(2)}%`,'Economy');
      for (const L of S.loans) if (L.type==='mortgage'||L.type==='business') { L.apr = Math.max(.02, L.apr + (E.rate-old)*.6); L.pay = weeklyPayment(L.bal, L.apr, Math.max(4,L.weeks)); }
      S.funds.BOND.price *= 1 - (E.rate-old)*4; }
  }
}
function tickStocks(){
  const E = S.econ, R = REGIMES[E.regime];
  let mkt = R.drift + gauss()*R.vol;
  if (E.shock){ mkt += E.shock; E.shock = 0; }
  for (const sec of SECTORS){
    S.sectorMood[sec] *= .985;
    if (chance(.0022)){ const up = chance(.5); S.sectorMood[sec] = up ? rr(.0025,.005) : -rr(.0025,.005); news(up?`${sec} sector is booming as money floods in`:`${sec} sector sinks on grim industry outlook`, sec); }
  }
  const rets = {};
  for (const s of Object.values(S.stocks)){
    const before = s.price;
    /* very weak pull toward fundamentals, so no price is a guaranteed bounce */
    const fair = s.eps>0 ? s.eps*s.pe : null;
    const pull = fair ? clamp(Math.log(fair/s.price),-1,1)*.0005 : -.0002;
    let r = s.beta*mkt + S.sectorMood[s.sector] + gauss()*s.vol + pull - .5*s.vol*s.vol - .0002;
    if (--s.nextEarn <= 0){
      s.nextEarn = 91;
      const surprise = gauss()*.11 + (s.health-.7)*.07 + (E.regime==='bear'?-.04:E.regime==='bull'?.02:0);
      s.eps = s.eps>0 ? Math.max(.01, s.eps*(1 + s.growth/4 + surprise*.5)) : s.eps*(1-surprise);
      s.growth = clamp(s.growth + gauss()*.04 + (.05-s.growth)*.2, -.2, .35);
      s.health = clamp(s.health + surprise*.5 + gauss()*.04 + (s.eps>0?.015:-.06), .02, 1);
      /* the jump happens with the news; expectations mean good numbers can still fall */
      const expected = (s.health-.7)*.07 + (E.regime==='bear'?-.04:E.regime==='bull'?.02:0);
      const jump = clamp((surprise-expected)*.75 + gauss()*.035, -.3, .3);
      r += jump;
      news(`${s.name} ${surprise>.05?'beats expectations':surprise<-.05?'misses badly':'reports in-line results'}; shares ${jump>=0?'rise':'fall'}`, s.t);
      const held = S.port[s.t];
      if (held && held.qty>0) note(s.t+' earnings', `${s.name} reported. Shares moved ${pct(jump)} on the news.`, jump>=0?'good':'bad','invest');
    }
    if (s.vol>.03 && chance(.004)){ const up=chance(.45), j=rr(.15,.45); r += up? Math.log(1+j) : Math.log(1-j*.8); news(`${s.name} ${up?'announces a breakthrough':'hit by a damaging report'}`, s.t); }
    s.price = Math.max(.05, s.price*Math.exp(r));
    /* fundamentals drift with the economy */
    if (s.eps>0){ s.eps *= 1 + (s.growth*.6 + .02)/364; s.pe = clamp(s.pe*Math.exp(gauss()*.004 + (R.drift)*.5), 5, 80); }
    rets[s.t] = s.price/before - 1;
    pushHist(s.hist, s.price);
    /* corporate failure */
    if ((s.health < .2 && chance(.006)) || s.price < .4) failCompany(s);
  }
  const live = Object.keys(rets).filter(t=>S.stocks[t]);
  const capW = (ts)=>{ let w=0,v=0; for (const t of ts){ const c=Math.sqrt(marketCap(S.stocks[t])); w+=c; v+=c*clamp(rets[t],-.5,.5);} return w? v/w : 0; };
  const idxRet = capW(live);
  S.indexHist.push(S.indexHist[S.indexHist.length-1]*(1+idxRet)); if (S.indexHist.length>365) S.indexHist.shift();
  for (const f of FUNDS){
    const F = S.funds[f.id];
    const r = f.bond ? E.rate/364 + gauss()*.0022 : f.sectors ? capW(live.filter(t=>f.sectors.includes(S.stocks[t].sector))) : idxRet;
    F.price = Math.max(1, F.price*(1+r-f.fee/364));
    pushHist(F.hist, F.price);
  }
  if (S.day % 91 === 0) payDividends();
  checkShorts();
}
function failCompany(s){
  news(`${s.name} files for bankruptcy. Shareholders are wiped out`, s.t);
  const h = S.port[s.t];
  if (h){ taxable(S.day-h.since>364?'ltcg':'stcg', -h.cost); delete S.port[s.t]; note('Bankruptcy', `${s.name} failed. Your shares are worthless.`,'bad','invest'); }
  const sh = S.shorts[s.t];
  if (sh){ const gain = sh.qty*sh.entry; txn(sh.collateral+gain,'Investment sale','Short closed: '+s.t); taxable('stcg',gain); delete S.shorts[s.t]; }
  delete S.stocks[s.t];
  const free = IPO_POOL.filter(p=>!S.usedIpo.includes(p[0]));
  if (free.length){
    const [t,name] = pick(free), sector = s.sector, price = Math.round(rr(12,40)), spec = chance(.4);
    S.usedIpo.push(t);
    S.stocks[t] = {t,name,sector,price,sh:ri(60,300)*1e6, eps:spec?-price*.05:price/28, pe:spec?0:28, vol:rr(.022,.045), beta:rr(1,1.6), dy:0, blurb:'A newly listed company.', hist:[price], health:rr(.4,.85), growth:rr(0,.25), nextEarn:ri(30,90)};
    news(`${name} (${t}) lists on the exchange`, t);
  }
}
function payDividends(){
  let total=0;
  for (const [t,h] of Object.entries(S.port)){
    const s = S.stocks[t], f = FUNDS.find(f=>f.id===t);
    const y = s ? (s.health>.35 ? s.dy : 0) : f ? (f.yield ?? (f.bond?0:.012)) : 0;
    const price = s? s.price : S.funds[t]?.price;
    if (y && price) total += h.qty*price*y/4;
  }
  if (total>=1){ txn(total,'Dividends','Quarterly dividends'); taxable('ordinary',total); S.stats.dividends+=total; note('Dividends paid', money(total)+' landed in checking.','good','invest'); }
}
const secPrice = t => S.stocks[t]?.price ?? S.funds[t]?.price ?? 0;
/* big orders move the price against you; liquidity limits keep late-game trading honest */
function liquidity(t){ const s=S.stocks[t]; return s ? marketCap(s)*.002 : 4e8; }
function slippage(t, value){ return .0008 + Math.min(.25, value/liquidity(t)*.03); }
function maxShares(t){ const s=S.stocks[t]; return s ? Math.floor(s.sh*.049) : Infinity; }
function buySec(t, dollars){
  dollars = +dollars; if (!(dollars>=1)) return 'Enter an amount of at least $1.';
  if (dollars > S.cash+.001) return 'Not enough money in checking.';
  const px = secPrice(t)*(1+slippage(t,dollars));
  const qty = dollars/px;
  const h = S.port[t] || {qty:0,cost:0,since:S.day};
  if (h.qty+qty > maxShares(t)) return 'Regulators stop outside investors at 4.9% of a company.';
  txn(-dollars,'Investment buy','Bought '+t);
  h.since = Math.round((h.since*h.cost + S.day*dollars)/(h.cost+dollars));
  h.qty+=qty; h.cost+=dollars; S.port[t]=h;
  gainXp('finance', Math.min(6, 1+dollars/2000)); S.stats.trades++;
}
function sellSec(t, frac){
  const h = S.port[t]; if (!h) return;
  frac = clamp(frac,0,1);
  const qty = h.qty*frac, value = qty*secPrice(t);
  const proceeds = value*(1-slippage(t,value));
  const basis = h.cost*frac, gain = proceeds-basis;
  txn(proceeds,'Investment sale','Sold '+t);
  taxable(S.day-h.since>364?'ltcg':'stcg', gain); S.stats.investGain += gain;
  h.qty-=qty; h.cost-=basis;
  if (h.qty<1e-6 || frac>=.999) delete S.port[t];
  gainXp('finance', Math.min(5, Math.abs(gain)/500)); S.stats.trades++;
}
/* ---- short selling (Trading Desk) ---- */
function openShort(t, dollars){
  dollars=+dollars; const s=S.stocks[t]; if (!s) return 'Pick a company.';
  if (!(dollars>=100)) return 'Minimum short is $100.';
  if (S.shorts[t]) return 'Close your existing short first.';
  if (dollars > liquidity(t)) return 'No lender has that many shares.';
  if (!spend(dollars,'Investment buy','Short collateral '+t)) return 'Not enough cash for collateral.';
  const entry = s.price*(1-slippage(t,dollars));
  S.shorts[t] = {qty:dollars/entry, entry, collateral:dollars, opened:S.day};
  S.stats.trades++;
}
function shortEquity(t){ const p=S.shorts[t]; return Math.max(0, p.collateral + p.qty*(p.entry - secPrice(t))); }
function closeShort(t, forced){
  const p=S.shorts[t]; if (!p) return;
  const value = p.qty*secPrice(t);
  const eq = Math.max(0, p.collateral + p.qty*(p.entry-secPrice(t)) - value*slippage(t,value));
  txn(eq,'Investment sale', (forced?'Margin call: ':'Short closed: ')+t);
  taxable('stcg', eq-p.collateral); S.stats.investGain += eq-p.collateral; delete S.shorts[t];
}
function checkShorts(){
  for (const t of Object.keys(S.shorts)){
    const p=S.shorts[t];
    p.collateral -= p.qty*secPrice(t)*((S.stocks[t]?.vol||0)>.04?.22:.05)/364; /* borrow fee */
    if (shortEquity(t) < p.collateral*.35){ closeShort(t,true); note('Margin call', `Your ${t} short was force-closed.`,'bad','trade'); }
  }
}
/* ---- crypto ---- */
function tickCrypto(){
  const E=S.econ, mood = E.regime==='crash'?-.03 : E.regime==='bear'?-.0025 : E.regime==='bull'?.0015:0;
  const common = gauss()*.025 + mood;
  for (const c of COINS){
    const C=S.coins[c.id]; if (C.dead){ pushHist(C.hist,C.price); continue; }
    if (c.stable){ C.price = clamp(1+gauss()*.003, .96, 1.02); if (chance(.00025)){ C.price=.11; C.dead=true; news('Pebble loses its peg and collapses','Crypto'); } }
    else {
      let r = c.drift + common + gauss()*c.vol - c.vol*c.vol/2;
      if (c.meme && chance(.012)) r += rr(.3,1.0);
      if (chance(.003)) r -= rr(.15,.4);
      /* soft ceiling and floor relative to a slowly rising anchor */
      const anchor = c.price*Math.exp(S.day*.00015);
      r -= Math.log(C.price/anchor)*.0008;
      C.price = Math.max(c.price*.002, C.price*Math.exp(r));
    }
    pushHist(C.hist,C.price);
  }
}
function buyCoin(id, dollars){
  dollars=+dollars; if (!(dollars>=1)) return 'Enter an amount of at least $1.';
  if (S.coins[id].dead) return 'Trading is halted.';
  if (!spend(dollars,'Investment buy','Bought '+id)) return 'Not enough money.';
  const px = S.coins[id].price*(1.01 + Math.min(.3, dollars/5e8));
  const h = S.wallet[id] || {qty:0,cost:0,since:S.day};
  h.since = Math.round((h.since*h.cost+S.day*dollars)/(h.cost+dollars)); h.qty+=dollars/px; h.cost+=dollars; S.wallet[id]=h; S.stats.trades++;
}
function sellCoin(id, frac){
  const h=S.wallet[id]; if (!h) return;
  const value = h.qty*frac*S.coins[id].price, proceeds = value*(.99 - Math.min(.3,value/5e8));
  const basis=h.cost*frac, gain=proceeds-basis;
  txn(proceeds,'Investment sale','Sold '+id); taxable(S.day-h.since>364?'ltcg':'stcg',gain); S.stats.investGain+=gain;
  h.qty*=(1-frac); h.cost-=basis; if (frac>=.999) delete S.wallet[id];
}
/* ---- NFTs: illiquid, hype driven ---- */
function tickNft(){
  for (const n of NFT_COLLECTIONS){
    const m=S.nftm[n.id];
    m.heat = m.heat*.96 + gauss()*.006 + (chance(.006)?rr(.04,.09):0);
    const r = m.heat*.3 + gauss()*n.vol - n.vol*n.vol/2 - .0018 - Math.log(m.floor/n.floor)*.0012;
    m.floor = Math.max(n.floor*.02, m.floor*Math.exp(r));
    pushHist(m.hist, m.floor, 120);
  }
  if (S.day%3===0 || !S.nftShop.length){
    S.nftShop = Array.from({length:8},()=>{ const c=pick(NFT_COLLECTIONS); let r=rnd(), tier=0, acc=0; for (let i=0;i<4;i++){ acc+=NFT_TIERS[i][2]; if (r<=acc){tier=i;break;} }
      return {id:uid(), col:c.id, tier, num:ri(1,c.supply), art:ri(1,1e9), markup:rr(1.0,1.3)}; });
  }
  for (const n of [...S.nfts]){
    if (!n.listed) continue;
    const v=nftValue(n), ratio=n.listed/v;
    if (chance(clamp(.14*Math.exp(-5*(ratio-1)),0,.55)*(1+Math.max(-.5,S.nftm[n.col].heat*4)))){
      const net=n.listed*.93; txn(net,'Collectible sale','NFT sold'); taxable('stcg',net-n.paid); S.nfts=S.nfts.filter(x=>x!==n);
      note('NFT sold', `${nftName(n)} sold for ${money(n.listed)}.`,'good','mint');
    }
  }
}
const nftValue = n => S.nftm[n.col].floor*NFT_TIERS[n.tier][1];
const nftName = n => `${NFT_COLLECTIONS.find(c=>c.id===n.col).name} #${n.num}`;
function buyNft(id){
  const n=S.nftShop.find(x=>x.id===id); if (!n) return 'Gone.';
  const price = Math.round(nftValue(n)*n.markup);
  if (!spend(price*1.025,'Collectible buy','NFT purchase')) return 'Not enough money.';
  S.nftShop=S.nftShop.filter(x=>x!==n); S.nfts.push({...n, paid:price*1.025, listed:0});
}
/* ---- auction house ---- */
function tickAuctions(){
  if (S.day%7===0) for (const a of AUCTION_ROWS){
    const [id,,,base,drift,vol]=a;
    S.auctionVals[id] = Math.max(base*.3, S.auctionVals[id]*Math.exp(drift/52 + gauss()*vol/Math.sqrt(52)));
  }
  if (S.day%7===1 || !S.auctionLots.length){
    const nw = S.nwCache||0;
    const avail = AUCTION_ROWS.filter(a=>!S.collection.some(c=>c.ref===a[0]) && a[3] < Math.max(30000, nw*1.5));
    const lots=[]; let g=40;
    while (lots.length<Math.min(5,avail.length) && g--){ const a=pick(avail); if (!lots.some(l=>l.ref===a[0])) lots.push({id:uid(),ref:a[0],hammer:rr(.9,1.18)}); }
    S.auctionLots=lots;
  }
}
const lotPrice = l => Math.round(S.auctionVals[l.ref]*l.hammer*1.12);
function buyLot(id){
  const l=S.auctionLots.find(x=>x.id===id); if (!l) return;
  const price=lotPrice(l);
  if (!spend(price,'Collectible buy','Auction purchase')) return 'Not enough money.';
  S.collection.push({id:uid(),ref:l.ref,paid:price,day:S.day}); S.auctionLots=S.auctionLots.filter(x=>x!==l);
}
function sellCollectible(id){
  const c=S.collection.find(x=>x.id===id); if (!c) return;
  if (S.day-c.day < 28) return 'The auction house needs you to hold a piece for at least 4 weeks before consigning it.';
  const net=S.auctionVals[c.ref]*rr(.9,1.08)*.89;
  txn(net,'Collectible sale','Auction consignment'); taxable(S.day-c.day>364?'ltcg':'stcg',net-c.paid);
  S.collection=S.collection.filter(x=>x!==c);
}
