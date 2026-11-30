/* ===== SYSTEM: new game, net worth, unlocks, goals, events, the daily clock ===== */
const SAVE_VERSION = 1;
function newGame(name, seed){
  S = {v:SAVE_VERSION, seed: seed ?? ((Date.now()%2147483647)|1), name:(name||'Alex').slice(0,24), day:1, hours:DAY_HOURS, cash:500, savings:0, credit:640, rep:0, nextId:0,
    ledger:[], flows:[], skills:{}, mail:[], notes:[], news:[], owned:{}, perks:{accountant:0},
    econ:{cpi:1, infl:.028, rate:.04, regime:'flat', regimeLeft:50},
    tax:{q:{}, owed:0, due:0, history:[], autopay:false, lossCarry:0, bizCarry:0}, loans:[],
    listings:[], inv:[], sat:{}, demand:{}, storage:0, palletWeek:{}, jobs:[], shiftsThisWeek:0, shiftToday:false,
    port:{}, shorts:{}, wallet:{}, nfts:[], nftShop:[], collection:[], auctionLots:[], usedIpo:[],
    biz:[], noncompete:{}, subs:[], props:[], propList:[], projects:[], hoodIdx:{}, home:{id:'room',paid:0,day:1}, cars:[], luxury:[], memories:[], lastTrip:{}, deals:[],
    apps:{}, goals:{}, visited:[], nwHist:[], nwCache:500, peakNW:500,
    fleet:[], berth:{air:0,sea:0}, pieces:[], setIdx:{}, trays:{}, uniques:{}, insignia:{}, card:null,
    stats:{jobs:0,gigEarned:0,sales:0,buys:0,flipProfit:0,taxPaid:0,trades:0,investGain:0,dividends:0,bizStarted:0,bizSold:0,bizRevenue:0,rentEarned:0,developed:0,carsBought:0}};
  for (const a of APPS) if (!a.unlock) S.apps[a.id]=1;
  initMarkets(); weeklyDemand(); refreshListings(); refreshListings(); refreshJobs(); refreshProps(); refreshDealers();
  /* guarantee two approachable bargains on day one, without telling the player which */
  for (const id of ['lamp','gameold']){ const l=makeListing(id); l.type='urgent'; l.untested=false; l.dead=false; l.fake=false; l.cond=3; l.ask=Math.round(marketValue(id,3)*.6); l.floor=l.ask*.85; l.text=pick(PITCH.urgent); l.expires=S.day+3; S.listings.splice(ri(2,8),0,l); }
  S.nftShop=[]; tickNft(); tickAuctions();
  S.sentAcct=false;
  mail('Jo (old roommate)', 'you made it!!', `Hey ${S.name},\n\nSo you're all set up in the new room. $500, an old computer, and nobody telling you what to do. Enjoy it.\n\nWhen you feel like looking around, open Search. It isn't clever. Give it simple words like "jobs", "business", "investing" or "real estate" and see what comes up. The ads down the side are worth a glance too, though not all of them are honest.\n\nRent comes out every Sunday night, so don't forget about it.\n— Jo`, {app:'browser'});
  mail('Harborline Bank', 'Welcome to your Everyday Account', `Your account is open with $500.00. You can see it any time in Wallet.`, {app:'bank'});
  S.nwHist.push({d:1, v:netWorth().total});
  checkUnlocks(true);
  G.toasts=[];
}
/* ---------- Net worth: assets minus liabilities ---------- */
function netWorth(){
  const A = {
    'Cash (checking)': Math.max(0,S.cash), 'Savings': S.savings,
    'Resale inventory': sum(S.inv, i=>marketValue(i.item,i.cond)*.72*(i.knownDead?.3:1)*(i.knownFake?.06:1)),
    'Stocks & funds': sum(Object.entries(S.port), ([t,h])=>h.qty*secPrice(t)),
    'Short positions': sum(Object.keys(S.shorts), t=>shortEquity(t)),
    'Crypto': sum(Object.entries(S.wallet), ([c,h])=>h.qty*S.coins[c].price),
    'NFTs & collectibles': sum(S.nfts, n=>nftValue(n)*.85) + sum(S.collection, c=>S.auctionVals[c.ref]*.88),
    'Businesses': sum(S.biz, bizValue), 'Acquired companies': sum(S.subs, subValue),
    'Investment property': sum(S.props, propValue) + sum(S.projects, p=>p.spent*.9),
    'Home': homeValue() + upgradeValue(), 'Vehicles': sum(S.cars, carValue) + sum(S.fleet, fleetValue),
    'Collection sets': sum(S.pieces, p=>pieceValue(p.set,p.i)*.82),
    'Luxury items': sum(S.luxury, o=>LUXURY[o.ref].price*cpi()*LUXURY[o.ref].resale),
    'Private deals (at cost)': sum(S.deals, d=>d.amt),
  };
  const L = {'Overdraft':Math.max(0,-S.cash), 'Loans':sum(S.loans.filter(l=>l.type!=='mortgage'),l=>l.bal), 'Mortgages':sum(S.loans.filter(l=>l.type==='mortgage'),l=>l.bal), 'Taxes owed':S.tax.owed};
  const assets = sum(Object.values(A)), liab = sum(Object.values(L));
  return {assets:A, liabilities:L, totalAssets:assets, totalLiab:liab, total:assets-liab};
}
/* big fortunes are expensive to run: family office, security, lawyers, insurance */
function wealthCostYear(){ const nw=Math.max(0,S.nwCache)/cpi(); return bracketTax(nw, [[5e7,0],[5e8,.008],[5e9,.018],[5e10,.028],[Infinity,.04]])*cpi(); }
function weeklyLivingCosts(){
  const h=home(), k=cpi();
  return { rent:h.rent*k, upkeep:h.upkeep*k + (h.price? homeValue()*.012/52:0), living:(55+h.prestige*2.2)*k,
    storage:storageTier().rent*k, cars:sum(S.cars,carWeekly), luxury:sum(S.luxury,o=>LUXURY[o.ref].upkeep*k), accountant:[0,45,600][S.perks.accountant]*k, office:wealthCostYear()/52, fleet:fleetWeekly() };
}
const savingsRate = () => Math.max(.002, S.econ.rate*.75) * (S.savings>250000 ? .85 : 1) + cardTier().save;
function weeklyPersonal(){
  const c=weeklyLivingCosts();
  if (c.rent) bill(c.rent,'Rent',home().name);
  if (c.living) bill(c.living,'Living','Food, phone and utilities');
  if (c.upkeep) bill(c.upkeep,'Lifestyle','Home upkeep');
  if (c.storage) { bill(c.storage,'Operating','Storage rent'); taxable('ordinary',-c.storage); }
  if (c.cars) bill(c.cars,'Lifestyle','Car insurance and upkeep');
  if (c.luxury) bill(c.luxury,'Lifestyle','Luxury upkeep');
  if (c.fleet) bill(c.fleet,'Lifestyle','Aircraft, yachts and berths');
  if (c.accountant) bill(c.accountant,'Operating','Accounting service');
  if (c.office>=1) bill(c.office,'Operating','Family office, security and legal');
  const sr = savingsRate();
  const int = S.savings*sr/52; if (int>=.01){ S.savings+=int; taxable('ordinary',int); }
  if (S.cash < -1){ const fee=Math.max(12, -S.cash*.006); txn(-fee,'Interest','Overdraft fee'); adjustCredit(-6);
    mail('Harborline Bank','Your account is overdrawn',`Your balance is ${money(S.cash)}. We charged a ${money(fee)} fee. Sell something, work, or arrange a loan. If you cannot recover, the Bank app offers a bankruptcy filing.`,{app:'bank'}); }
}
function declareBankruptcy(){
  if (netWorth().total >= 0) return 'The court will not accept a filing while your net worth is positive.';
  for (const i of [...S.inv]) completeSale(i, pawnValue(i), 0, true);
  for (const t of Object.keys(S.port)) sellSec(t,1);
  for (const t of Object.keys(S.shorts)) closeShort(t);
  for (const c of Object.keys(S.wallet)) sellCoin(c,1);
  Object.assign(S,{fleet:[],berth:{air:0,sea:0},pieces:[],biz:[],props:[],projects:[],subs:[],cars:[],luxury:[],nfts:[],collection:[],loans:[],deals:[],storage:0});
  S.home={id:'room',paid:0,day:S.day}; S.cash=300; S.savings=0; S.tax={q:{},owed:0,due:0,history:S.tax.history,autopay:false,lossCarry:0,bizCarry:0}; S.credit=430; S.rep=Math.max(0,S.rep-20);
  mail('Bankruptcy Court','Your filing is complete','Your debts are discharged and your assets are gone. You keep your skills, your computer and $300. Your credit will take a long time to recover.',{urgent:true});
}

/* ---------- Apps and websites unlock as you grow ---------- */
const APPS = [
 {id:'browser',name:'Search',icon:'search'},{id:'market',name:'Swapyard',icon:'tag'},{id:'bank',name:'Wallet',icon:'wallet'},{id:'mail',name:'Mail',icon:'mail'},{id:'files',name:'Files',icon:'folder'},{id:'calc',name:'Calculator',icon:'calc'},
 {id:'ledger',name:'Ledger',icon:'book',unlock:()=>S.day>=8||S.peakNW>=1200, why:'Day 8 or $1,200 net worth', from:'Millbrook Revenue Office', msg:'Now that money is moving, use Ledger to see your cash flow, net worth and taxes. Tax on your earnings is billed every 13 weeks, so set some aside.'},
 {id:'invest',name:'Brightline',icon:'chart',unlock:()=>S.peakNW>=1500, why:'$1,500 net worth', from:'Brightline Invest', msg:'Your brokerage account is approved. You can buy shares and funds in any amount. Prices can and do fall. Start by reading the Learn page in the app.'},
 {id:'venture',name:'Venture',icon:'shop',unlock:()=>S.peakNW>=1500||S.stats.jobs+S.stats.sales>=18, why:'$1,500 net worth, or 18 jobs and sales', from:'Founders Exchange', msg:'You have a track record. Visit Founders Exchange (search “business”) to register one. Run it from the Venture app.'},
 {id:'cars',name:'MotorLot',icon:'car',unlock:()=>S.peakNW>=3000, why:'$3,000 net worth', from:'MotorLot', msg:'Wheels would make pickups faster (30 minutes in place of an hour) and open courier work. Insurance and upkeep are billed weekly.'},
 {id:'things',name:'My World',icon:'key',unlock:()=>S.peakNW>=2500, why:'$2,500 net worth', from:'Tinbox OS', msg:'My World keeps your garage, hangar, marina and home in one place. It starts empty. Filling it is up to you.'},
 {id:'collect',name:'Collections',icon:'medal',unlock:()=>S.peakNW>=2500, why:'$2,500 net worth', from:'Whitlock Dealers Guild', msg:'Complete sets of stamps, coins, jewels, paintings and retro cars. Dealers show a few pieces each week. A finished set earns an insignia.'},
 {id:'realty',name:'Hearthstone',icon:'house',unlock:()=>S.peakNW>=9000, why:'$9,000 net worth', from:'Hearthstone Realty', msg:'You can now view property listings, starting with parking spaces and small condos. Mortgages need 25% down and a decent credit score.'},
 {id:'crypto',name:'Coinwell',icon:'coin',unlock:()=>S.peakNW>=6000, why:'$6,000 net worth', from:'Coinwell', msg:'Your Coinwell wallet is ready. These assets can lose most of their value in weeks. Some go to zero.'},
 {id:'auction',name:'Gavel & Vale',icon:'gavel',unlock:()=>S.peakNW>=18000, why:'$18,000 net worth', from:'Gavel & Vale', msg:'You are invited to bid. Lots change weekly. Buyer premium is 12% and seller commission 11%.'},
 {id:'mint',name:'ChainMint',icon:'hex',unlock:()=>S.peakNW>=15000, why:'$15,000 net worth', from:'ChainMint', msg:'Digital collectibles. Floors swing violently and a listing can sit unsold for weeks.'},
 {id:'trade',name:'Pro Desk',icon:'candle',unlock:()=>S.peakNW>=60000&&S.stats.trades>=5, why:'$60,000 net worth and 5 trades', from:'Brightline Pro', msg:'Short selling is enabled. Losses can wipe out your collateral and we will close positions without asking.'},
 {id:'deals',name:'Boardroom',icon:'tower',unlock:()=>S.peakNW>=40e6, why:'$40M net worth', from:'Vale & Okafor Advisory', msg:'At your size, whole companies are for sale. Takeovers open above $100M net worth.'},
];
function checkUnlocks(silent){
  for (const a of APPS){
    if (S.apps[a.id] || !a.unlock || !a.unlock()) continue;
    S.apps[a.id]=S.day;
    if (!silent){ mail(a.from, `New on your computer: ${a.name}`, a.msg, {app:a.id}); toast('App installed', a.name+' is now on your desktop.','good',a.id); }
  }
}
/* ---------- Goals ---------- */
const nwGoal = v => ()=>S.peakNW>=v;
const GOALS = [
 ['g1','Money of your own','Complete your first job or sale.',()=>S.stats.jobs+S.stats.sales>=1],
 ['g2','First flip','Sell something on Swapyard.',()=>S.stats.sales>=1],
 ['g3','Four figures','Reach $1,000 net worth.',nwGoal(1000)],
 ['g4','Know your tools','Buy anything from ToolShed.',()=>Object.keys(S.owned).length>=1],
 ['g5','Regular seller','Reach seller level 2 (14 sales).',()=>sellerLevel()>=2],
 ['g6','A real cushion','Reach $2,500 net worth.',nwGoal(2500)],
 ['g7','Founder','Start a business.',()=>S.stats.bizStarted>=1],
 ['g8','Money at work','Make your first investment.',()=>S.stats.trades>=1],
 ['g9','Five figures','Reach $10,000 net worth.',nwGoal(10000)],
 ['g10','Boss','Hire a manager.',()=>S.biz.some(b=>b.manager)],
 ['g11','A set of wheels','Own a car.',()=>S.cars.length>=1],
 ['g12','Two streams','Own two businesses at once.',()=>S.biz.length>=2],
 ['g13','Your own front door','Move out of the rented room.',()=>S.home.id!=='room'],
 ['g14','Landlord','Own a rental property.',()=>S.props.length>=1],
 ['g15','Halfway to six','Reach $50,000 net worth.',nwGoal(50000)],
 ['g16','Six figures','Reach $100,000 net worth.',nwGoal(100000)],
 ['g17','Chain','Run one business with 4 locations.',()=>S.biz.some(b=>b.locs.length>=4)],
 ['g18','Homeowner','Buy a home to live in.',()=>!!home().price],
 ['g19','Quarter million','Reach $250,000 net worth.',nwGoal(250000)],
 ['g20','Millionaire','Reach $1,000,000 net worth.',nwGoal(1e6)],
 ['g21','Portfolio of doors','Own 5 rental properties.',()=>S.props.length>=5],
 ['g22','Developer','Finish a construction project.',()=>S.stats.developed>=1],
 ['g23','Collector','Own 5 cars.',()=>S.cars.length>=5],
 ['g24','Eight figures','Reach $10M net worth.',nwGoal(1e7)],
 ['g25','Conglomerate','Own 8 different businesses.',()=>S.biz.length>=8],
 ['g26','Taste','Reach 500 prestige.',()=>prestige()>=500],
 ['g27','Nine figures','Reach $100M net worth.',nwGoal(1e8)],
 ['g28','Takeover','Acquire a listed company.',()=>S.subs.length>=1],
 ['g29','Billionaire','Reach $1B net worth.',nwGoal(1e9)],
 ['g30','Give something back','Make a charitable gift.',()=>S.luxury.some(o=>LUXURY[o.ref].cat==='Giving')],
 ['g34','Wings and water','Own an aircraft and a yacht.',()=>S.fleet.some(f=>f.kind==='air')&&S.fleet.some(f=>f.kind==='sea')],
 ['g35','Complete set','Earn your first insignia.',()=>Object.keys(S.insignia).length>=1],
 ['g31','Ten billion','Reach $10B net worth.',nwGoal(1e10)],
 ['g32','Hundred billion','Reach $100B net worth.',nwGoal(1e11)],
 ['g33','The summit','Reach $1T net worth.',nwGoal(1e12)],
].map(([id,name,desc,test])=>({id,name,desc,test}));
function checkGoals(){
  for (const g of GOALS) if (!S.goals[g.id] && g.test()){ S.goals[g.id]=S.day; note('Goal complete', g.name,'goal','files'); }
}
function refresh(){ const n=netWorth().total; S.nwCache=n; S.peakNW=Math.max(S.peakNW,n); checkUnlocks(); checkGoals(); checkCollections(); }

/* ---------- Random inbox ---------- */
function expireChoices(){
  /* decisions left unanswered resolve themselves with the last (passive or cheap) option */
  for (const m of S.mail){
    if (!m.choices || m.done!==undefined || m.d > S.day-7) continue;
    const fx = m.choices[m.choices.length-1].fx, b = m.biz? getBiz(m.biz):null;
    if (b){ if (fx.cost){ bill(fx.cost,'Operating',m.subject); taxable('business',-fx.cost); } if (fx.mod) b.mods.push({...fx.mod}); }
    m.done = 'No reply: '+m.choices[m.choices.length-1].label;
  }
}
function dailyMail(){
  if (S.day===3) mail('NeighborBoard','Tools mean better pay','Washing, mowing, detailing and painting jobs pay much more than odd jobs, but you need your own gear. ToolShed sells it (search “tools”). Each tool pays for itself in a few jobs.',{app:'browser'});
  if (S.day===5) mail('Jo (old roommate)','a tip','Two things I learned the hard way:\n1) If a deal on Swapyard sounds insane and the seller is rushing you, inspect it first.\n2) Don\'t list ten of the same thing. Buyers dry up and prices drop.');
  if (S.day>6 && chance(.028)) scamMail();
  if (S.day>10 && chance(.02)) mail('Swapyard Picks','Someone is clearing out',`A seller posted a bundle early for regulars. It is at the top of the listings today.`,{app:'market', push:true}), (()=>{ const l=makeListing(); l.type='urgent'; l.ask=Math.round(marketValue(l.item,l.cond)*.62); l.floor=l.ask*.9; l.fake=false; l.dead=false; l.untested=false; l.text=pick(PITCH.urgent); l.expires=S.day+1; S.listings.unshift(l); })();
  if (S.peakNW>=25000 && chance(.014) && S.deals.length<4) angelMail();
  if (S.peakNW>=4000 && !S.sentAcct){ S.sentAcct=true; mail('Penrose & Daughters, CPAs','Could we help with your taxes?','A bookkeeper lowers your effective tax by finding legitimate deductions. You can hire one from the Ledger app.',{app:'ledger'}); }
}
function scamMail(){
  const amt = Math.round(clamp(Math.max(40, S.cash*rr(.05,.2)), 40, 25000));
  const s = pick([
    ['Prize Desk','YOU HAVE BEEN SELECTED!!',`Congratulations! A $9,800 reward is waiting. Pay the ${money(amt)} release fee to claim it.`,'Pay the release fee'],
    ['Harb0rline Security','Urgent: verify your account',`Unusual activity detected. Confirm with a ${money(amt)} verification deposit or your account will be frozen.`,'Send verification deposit'],
    ['Crypto Mentor Rex','double ur money by friday',`My students send ${money(amt)} and get ${money(amt*2)} back. Limited spots.`,'Send the money'],
  ]);
  mail(s[0],s[1],s[2],{choices:[{label:s[3],fx:{scam:amt}},{label:'Delete it',fx:{del:true}}]});
}
function angelMail(){
  const amt = Math.round(clamp(S.nwCache*rr(.02,.05), 2000, 3e6)/100)*100;
  const co = pick(['a battery-recycling startup','a soft-drink brand','a two-person game studio','a farm-robotics company','a telehealth app','a boutique hotel project','a film production']);
  mail('Eastgate Angels','Private deal: '+co, `We are raising for ${co}. Your allocation is ${money(amt)}.\n\nMost early investments return nothing. A few return many times over. Money is locked for 6 to 12 months.`, {expires:S.day+10, choices:[{label:`Invest ${money(amt,true)}`,fx:{angel:amt, co}},{label:'Pass',fx:{}}]});
}
function resolveChoice(mailId, idx){
  const m=S.mail.find(x=>x.id===mailId); if (!m||!m.choices||m.done!==undefined) return;
  const c=m.choices[idx], fx=c.fx;
  if (m.expires && S.day>m.expires){ m.done='Expired'; return 'This offer has expired.'; }
  const b = m.biz ? getBiz(m.biz) : null;
  if (m.biz && !b){ m.done='No longer relevant'; return; }
  if (fx.cost){ if (!spend(fx.cost,'Operating',m.subject)) return 'Not enough money in checking.'; taxable('business',-fx.cost); }
  if (fx.mod && b) b.mods.push({...fx.mod});
  if (fx.rep && b) b.rep=clamp(b.rep+fx.rep,.05,1);
  if (fx.scam){ const a=Math.min(fx.scam, Math.max(0,S.cash)); txn(-a,'Loss','Scam payment'); note('It was a scam', `You lost ${money(a)}. Real banks and prizes never ask you to send money first.`,'bad','bank'); }
  if (fx.angel){ if (!spend(fx.angel,'Investment buy','Private deal')) return 'Not enough money in checking.'; S.deals.push({id:uid(), co:fx.co, amt:fx.angel, due:S.day+ri(180,360)}); }
  m.done=c.label;
}
function resolveDeals(){
  for (const d of [...S.deals]){
    if (S.day<d.due) continue;
    const r=rnd(); const mult = r<.55?0 : r<.75?rr(.6,1.2) : r<.95?rr(2,4) : rr(6,12);
    const back=d.amt*mult; if (back) txn(back,'Investment sale','Private deal payout');
    taxable('ltcg', back-d.amt); S.deals=S.deals.filter(x=>x!==d);
    mail('Eastgate Angels', mult>1.5?'Great news about your deal':'An update on your deal', mult===0?`${d.co[0].toUpperCase()+d.co.slice(1)} has shut down. Your ${money(d.amt,true)} is lost.`:`Your stake in ${d.co} paid out ${money(back,true)} on ${money(d.amt,true)} invested.`,{});
  }
}

/* ---------- The clock ---------- */
function dayHours(){ return DAY_HOURS + (home().hours||0) + (owns('pc4')?1:0); }
function startOfDay(){
  const carried = G.flow ? Math.min(0, S.hours) : 0;
  let h = dayHours();
  for (const b of S.biz.filter(b=>!b.manager)){
    const need=BIZ[b.type].ownerH * (1+.4*(b.locs.length-1));
    const got=Math.min(h,need); h-=got; b.attended=(b.attended||0)+(need? got/need:1);
  }
  if (G.flow) h = Math.max(1, h);
  S.hours=Math.round((h+carried)*100)/100;
}
function endDay(){
  const weekEnd = S.day%7===0;
  dailySales();
  if (weekEnd){ refreshDealers(); weeklyPersonal(); weeklyBusinesses(); weeklySubs(); weeklyProperty(); weeklyLoans(); weeklyDemand(); S.shiftsThisWeek=0; }
  if (S.day%91===0) closeTaxQuarter();
  if (S.tax.owed>0 && S.tax.due && S.day>S.tax.due){
    const pen=S.tax.owed*.03; S.tax.owed+=pen; S.tax.due=S.day+28; adjustCredit(-12);
    mail('Millbrook Revenue Office','Late payment penalty',`A ${money(pen)} penalty was added. You now owe ${money(S.tax.owed)}.`,{urgent:true,app:'ledger'});
    payTax();
  }
  S.day++; S.shiftToday=false;
  tickEconomy(); tickStocks(); tickCrypto(); tickNft(); tickAuctions(); resolveDeals();
  refreshListings(); refreshJobs(); if (S.day%3===0) refreshProps();
  startOfDay(); expireChoices(); dailyMail(); refresh();
  if ((S.day-1)%7===0){ S.nwHist.push({d:S.day, v:S.nwCache}); if (S.nwHist.length>520) S.nwHist.splice(0,S.nwHist.length-520); }
}
/* advance several days, but stop if something needs the player */
function skipDays(n){
  let i=0; const wasNeg = S.cash<0;
  while (i<n){ const top=S.mail[0]?.id; endDay(); i++;
    const fresh=[]; for (const m of S.mail){ if (m.id===top) break; fresh.push(m); }
    if (fresh.some(m=>m.urgent) || (!wasNeg && S.cash<0)) break; }
  return i;
}
