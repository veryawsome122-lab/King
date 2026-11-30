/* ===== SYSTEM: businesses, property, development, cars, lifestyle, acquisitions ===== */
const PAY_LEVELS = [{n:'Below market',m:.85,q:-.12,quit:.05},{n:'Market rate',m:1,q:0,quit:.012},{n:'Generous',m:1.2,q:.1,quit:.003}];
const getBiz = id => S.biz.find(b=>b.id===+id);
const bizCost = t => BIZ[t].cost*cpi();
function canStartBiz(t){
  if (S.biz.some(b=>b.type===t)) return 'You already own this. Expand it from the Venture app.';
  if ((S.noncompete[t]||0) > S.day) return `Non-compete until ${dateStr(S.noncompete[t])}.`;
  if ((S.nwCache||0) < BIZ[t].minNW) return `Opens at ${money(BIZ[t].minNW,true)} net worth.`;
  return null;
}
function startBiz(t, name){
  const why = canStartBiz(t); if (why) return why;
  const T=BIZ[t], cost=bizCost(t);
  if (!spend(cost,'Business investment','Start-up: '+T.name)) return 'Not enough money in checking.';
  S.biz.push({id:uid(), type:t, name:(name||'').trim().slice(0,40)||T.name, since:S.day, locs:[{age:0}], staff:T.staff, price:1, pay:1, ads:Math.round(T.baseAds*cpi()), quality:1, rep:.6, upkeep:1, manager:false, managerQ:0, invested:cost, hist:[], reserve:0, mods:[], devSpend:0});
  gainXp('business', 15); S.stats.bizStarted++;
  mail('Millbrook Business Registry', `${(name||'').trim()||T.name} is registered`, `Your business is open.\n\nNew businesses take time to find customers. This one needs roughly ${T.ramp} weeks to mature, so early weeks may lose money. Keep some cash back.\n\nIn the Venture app you control price, staff, pay, advertising, maintenance and expansion. Until you hire a manager, it takes ${T.ownerH} of your hours every day.`, {app:'venture'});
}
/* how many staff the open locations need right now */
function staffNeeded(b){ const T=BIZ[b.type]; return T.staff ? Math.round(T.staff*b.locs.length) : 0; }
function locFactor(n){ return Math.pow(.955, n); }          // each extra site cannibalises a little
function complexity(b){ return 1 + .012*Math.pow(b.locs.length-1, 1.25); }
/* head-office drag: running a huge empire costs money, and more of it the bigger you get */
function hqRate(){
  const weekly = sum(S.biz, b=>b.hist.length ? b.hist[b.hist.length-1].rev : 0)/cpi();
  return weekly < 60000 ? 0 : Math.min(.045, .008*Math.log2(weekly/60000));
}
/* one week of trading. dry=true gives a noise-free preview for the UI */
function simulateBiz(b, dry){
  const T=BIZ[b.type], k=cpi(), n=b.locs.length;
  let demand=0, ramps=0;
  b.locs.forEach((L,i)=>{ const m = L.age; const ramp = .42 + .58*(1-Math.exp(-2.8*m/T.ramp)); ramps+=ramp; demand += T.demand * ramp * locFactor(i); });
  /* advertising: strong first dollars, weak later ones. Calibrated so base spend is sensible. */
  const adRef = T.baseAds*k*n;
  const adMult = .78 + .34*(1-Math.exp(-(b.ads/Math.max(1,adRef))*1.2)) / (1-Math.exp(-1.2)) * .647;
  const priceMult = Math.pow(b.price, -(2.6 + (T.margin<.15?.8:0)));
  const repMult = .62 + b.rep*.58;
  const econ = ({bull:1.04,flat:1,bear:.93,crash:.86,recovery:.98})[S.econ.regime];
  const econAdj = T.vol>.2 ? 1+(econ-1)*1.5 : econ;
  let modD=1, modC=1; for (const m of b.mods){ modD*=m.d||1; modC*=m.c||1; }
  const skill = 1 + skillLvl('business')*.004;
  const season = ['lawn','carwash','detailing'].includes(b.type) ? 1+.22*Math.sin((S.day/364)*2*Math.PI) : ['hotel','airline','coffee'].includes(b.type) ? 1+(b.type==='airline'?.025:.07)*Math.sin((S.day/364)*2*Math.PI-1) : 1;
  const noise = dry ? 1 : Math.exp(gauss()*T.vol*.45 - Math.pow(T.vol*.45,2)/2);
  const wanted = demand*adMult*priceMult*repMult*econAdj*modD*season*noise*skill;
  const need = staffNeeded(b);
  const staffCover = need ? clamp(b.staff/need, 0, 1.3) : 1;
  const capacity = T.demand*1.3*n * (need ? staffCover : 1);
  const units = Math.max(0, Math.min(wanted, capacity));
  const price = T.price*k*b.price;
  const revenue = units*price;
  const cogs = units*T.price*k*T.cogs*modC;
  /* part of payroll is hourly: quiet weeks mean shorter shifts */
  const busy = need ? clamp(units/Math.max(1,T.demand*n*staffCover), 0, 1) : 1;
  const wages = b.staff*T.wage*k*PAY_LEVELS[b.pay].m*1.09*(.4+.6*busy);
  /* a young site rents less space and runs fewer shifts, so costs phase in too */
  const phase = .35 + .65*ramps/n;
  const fixed = T.fixed*k*n*complexity(b)*phase;
  const upkeep = [0.0,1,2.0][b.upkeep] * T.fixed*k*n*.07;
  const mgr = b.manager ? managerSalary(b) : 0;
  const hq = revenue*hqRate();
  const ads = b.ads;
  const profit = revenue-cogs-wages-fixed-upkeep-ads-mgr-hq;
  return {units, wanted, capacity, revenue, cogs, wages, fixed:fixed+upkeep, ads, mgr, hq, profit, staffCover};
}
/* a manager costs a base wage plus a bonus pool that grows with the size of the operation */
function managerSalary(b){ const T=BIZ[b.type]; return (Math.max(T.cost*T.ret*.055, Math.min(240, T.cost*T.ret*.16)) * (1+.22*(b.locs.length-1)))*cpi(); }
function weeklyBusinesses(){
  for (const b of S.biz){
    const T=BIZ[b.type];
    const r = simulateBiz(b,false);
    /* neglected owner-run businesses suffer */
    const attention = b.manager ? 1 : clamp((b.attended||0)/7, 0, 1);
    if (!b.manager && attention < .99){ const cut = (1-attention)*.45; r.revenue*=(1-cut); r.cogs*=(1-cut); r.units*=(1-cut); r.profit = r.revenue-r.cogs-r.wages-r.fixed-r.ads-r.mgr-r.hq; b.rep = clamp(b.rep - (1-attention)*.025, .05, 1); }
    b.attended=0;
    if (r.profit>=0) txn(r.profit,'Business profit',b.name+' weekly'); else bill(-r.profit,'Business profit',b.name+' weekly loss');
    taxable('business', r.profit);
    b.hist.push({w:weekNo(), rev:Math.round(r.revenue), cogs:Math.round(r.cogs), wages:Math.round(r.wages), fixed:Math.round(r.fixed), ads:Math.round(r.ads), mgr:Math.round(r.mgr), hq:Math.round(r.hq), profit:Math.round(r.profit), units:Math.round(r.units)});
    if (b.hist.length>52) b.hist.shift();
    S.stats.bizRevenue += r.revenue;
    /* quality and reputation drift */
    let target = .62 + PAY_LEVELS[b.pay].q + (b.upkeep-1)*.12 + (b.quality-1)*.09 + (r.staffCover<.9? -(1-r.staffCover)*.5 : 0) - Math.max(0,b.price-1)*.6 + Math.max(0,1-b.price)*.2 + (b.manager? (b.managerQ-.5)*.25 : .06);
    b.rep = clamp(b.rep + (clamp(target,.05,1)-b.rep)*.09, .05, 1);
    /* staff turnover. managers rehire automatically */
    if (b.staff>0){
      let quits=0; const p=PAY_LEVELS[b.pay].quit;
      if (b.staff>40) quits = Math.round(b.staff*p*rr(.6,1.4)); else for (let i=0;i<b.staff;i++) if (chance(p)) quits++;
      if (quits){ if (b.manager) { bill(quits*T.wage*cpi()*.4,'Business profit','Rehiring costs: '+b.name); taxable('business',-quits*T.wage*cpi()*.4); }
        else { b.staff-=quits; note('Staff quit', `${quits} ${quits>1?'people':'person'} left ${b.name}. Hire replacements in Venture.`,'bad','venture'); } }
    }
    b.locs.forEach(L=>L.age++);
    b.mods = b.mods.filter(m=>--m.w>0);
    /* equipment wear and random events */
    if (chance(.035 * (b.upkeep===0?2.4:b.upkeep===2?.45:1))) bizEvent(b);
    if (T.vol>=.3 && b.upkeep<2 && chance(.004)) bizEvent(b, true);
  }
}
function bizEvent(b, severe){
  const T=BIZ[b.type], k=cpi();
  const unit = T.cost*k*T.ret*(severe?5:1.8)*Math.sqrt(b.locs.length);
  const kind = pick(['breakdown','breakdown','review','competitor','windfall','inspect','supplier','contract']);
  if (kind==='breakdown') mail(b.name+' operations', 'Equipment failure', `Key equipment broke at ${b.name}. You can fix it properly or patch it.`, {urgent:true, app:'venture', biz:b.id, choices:[
    {label:`Repair properly (${money(unit,true)})`, fx:{cost:unit}}, {label:`Cheap patch (${money(unit*.35,true)})`, fx:{cost:unit*.35, mod:{d:.82,w:5}}}]});
  else if (kind==='review') { b.rep=clamp(b.rep-.1,.05,1); mail(b.name+' customers','A bad review is spreading',`A one-star story about ${b.name} is getting attention.`,{app:'venture',biz:b.id,choices:[{label:`Make it right (${money(unit*.5,true)})`,fx:{cost:unit*.5,rep:.12}},{label:'Ignore it',fx:{}}]}); }
  else if (kind==='competitor'){ b.mods.push({d:.86,w:ri(5,10)}); mail(b.name+' operations','A competitor opened nearby',`Expect fewer customers at ${b.name} for a couple of months. More advertising or a lower price can soften it.`,{app:'venture',biz:b.id}); }
  else if (kind==='windfall'){ b.mods.push({d:1.18,w:ri(3,6)}); mail(b.name+' operations','Word is getting around',`${b.name} was featured by a local favourite. Demand is up for a few weeks. Make sure you have enough staff.`,{app:'venture',biz:b.id}); }
  else if (kind==='inspect'){ const fine = b.upkeep===0 || b.pay===0; if (fine){ bill(unit*.8,'Operating','Inspection fine: '+b.name); taxable('business',-unit*.8); note('Fine issued',`${b.name} failed an inspection.`,'bad','venture'); } else { b.rep=clamp(b.rep+.04,.05,1); note('Inspection passed',`${b.name} passed with flying colours.`,'good','venture'); } }
  else if (kind==='supplier'){ b.mods.push({c:1.15,w:ri(6,12)}); mail(b.name+' supplier','Price increase notice','Our input costs have risen. Your cost of goods goes up 15% for the next several weeks.',{app:'venture',biz:b.id}); }
  else mail(b.name+' sales','Big client wants a discount deal',`A large customer offers steady volume if you accept thinner margins for 10 weeks.`,{app:'venture',biz:b.id,choices:[{label:'Accept the contract',fx:{mod:{d:1.22,c:1.08,w:10}}},{label:'Decline',fx:{}}]});
}
function bizAvgProfit(b, n=10){ const h=b.hist.slice(-n); return h.length? sum(h,x=>x.profit)/h.length : 0; }
/* valuation: equipment value + earnings multiple. Young businesses get little credit for earnings. */
function bizValue(b){
  const T=BIZ[b.type];
  const assets = b.invested*.5;
  const weeks = b.hist.length;
  if (weeks<4) return assets;
  const annual = bizAvgProfit(b,26)*52;
  const trust = clamp((weeks-8)/44, 0, 1);
  const earn = Math.max(0,annual)*T.multiple*(.75+b.rep*.35)*(S.econ.regime==='bear'||S.econ.regime==='crash'?.8:1)*(b.manager?1:.65);
  const ceiling = b.invested*3.2;
  return Math.max(assets, assets*(1-trust) + Math.min(earn,ceiling)*trust);
}
function sellBiz(id){
  const b=getBiz(id); if (!b) return;
  if (S.day-b.since < 56) return 'No buyer will look until it has traded for 8 weeks.';
  const net = bizValue(b)*.9;
  txn(net,'Business sale','Sold '+b.name);
  taxable(S.day-b.since>364?'ltcg':'stcg', net-b.invested);
  S.noncompete[b.type] = S.day+182; S.biz=S.biz.filter(x=>x!==b);
  S.stats.bizSold++; note('Business sold',`You sold ${b.name} for ${money(net,true)} after broker fees.`,'good','venture');
}
function closeBiz(id){
  const b=getBiz(id); if (!b) return;
  const net=b.invested*.28; txn(net,'Business sale','Liquidated '+b.name); taxable('stcg', net-b.invested);
  S.noncompete[b.type]=S.day+56; S.biz=S.biz.filter(x=>x!==b);
}
const expandCost = b => BIZ[b.type].cost*cpi()*.9*(1+.06*(b.locs.length-1));
function expandBiz(id){
  const b=getBiz(id), T=BIZ[b.type];
  if (b.locs.length>=T.maxLoc) return 'This market is full. Build another kind of business.';
  if (b.locs.some(L=>L.age<Math.min(12,T.ramp*.5))) return 'Let your newest location settle in first.';
  if (b.locs.length>=2 && !b.manager) return 'Hire a manager before running more than two locations.';
  const c=expandCost(b); if (!spend(c,'Business investment','Expansion: '+b.name)) return 'Not enough money.';
  const per = T.staff; b.locs.push({age:0}); b.staff+=per; b.ads += Math.round(T.baseAds*cpi()); b.invested+=c; gainXp('business',20);
}
const upgradeCost = b => BIZ[b.type].cost*cpi()*.16*b.locs.length*b.quality;
function upgradeBiz(id){
  const b=getBiz(id); if (b.quality>=4) return 'Already top of the line.';
  const c=upgradeCost(b); if (!spend(c,'Business investment','Upgrade: '+b.name)) return 'Not enough money.';
  b.quality++; b.invested+=c*.7; b.rep=clamp(b.rep+.06,0,1); gainXp('business',10);
}
function hireManager(id, tier){
  const b=getBiz(id), fee=managerSalary(b)*(tier?6:2);
  if (!spend(fee,'Operating','Recruiting a manager')) return 'You need the recruiting fee in checking.';
  b.manager=true; b.managerQ = tier ? rr(.65,.95) : rr(.3,.7); b.staff=Math.max(b.staff,staffNeeded(b)); gainXp('business',10);
}
function ownerHoursNeeded(){ return sum(S.biz.filter(b=>!b.manager), b=>BIZ[b.type].ownerH); }

/* ---------- Property ---------- */
const hoodIndex = h => S.hoodIdx[h]||1;
function propValue(p){ return PROP_TYPES.find(t=>t.id===p.type).price * HOODS.find(h=>h.id===p.hood).px * hoodIndex(p.hood) * cpi() * p.quality * (p.condMult||1); }
function marketRent(p){ /* weekly, tied to value at purchase-era yields */
  const T=PROP_TYPES.find(t=>t.id===p.type), H=HOODS.find(h=>h.id===p.hood);
  return T.price*H.px*cpi()*(1+(hoodIndex(p.hood)-1)*.55)*(1+(p.quality-1)*.75)*T.yld*H.yld/52;
}
function propCosts(p){
  const v=propValue(p), T=PROP_TYPES.find(t=>t.id===p.type);
  const tax=v*.011/52, ins=v*.004/52, maint=v*.011*(.6+T.risk*.4)/52, mgmt = p.manager ? marketRent(p)*.09 : 0;
  return {tax, ins:p.insured?ins:0, maint, mgmt, total:tax+(p.insured?ins:0)+maint+mgmt};
}
function makePropListing(){
  const nw=S.nwCache||0;
  let pool=PROP_TYPES.filter(t=>t.min<=Math.max(10000,nw*1.6));
  if (!pool.length) pool=[PROP_TYPES[0]];
  const T=pick(pool), H=pick(HOODS), q=pick([.86,.93,1,1,1.05]);
  const L={id:uid(), type:T.id, hood:H.id, quality:q, address:`${ri(2,480)} ${pick(STREETS)} ${pick(['St','Ave','Row','Lane'])}`, ratio:rr(.95,1.12), expires:S.day+ri(10,28)};
  if (chance(.07)) L.ratio=rr(.87,.95);
  return L;
}
function refreshProps(){
  S.propList=S.propList.filter(l=>l.expires>S.day);
  while (S.propList.length<9) S.propList.push(makePropListing());
}
const listingPrice = l => Math.round(propValue(l)*l.ratio/500)*500;
function buyProp(id, financed){
  const l=S.propList.find(x=>x.id===id); if (!l) return 'That property sold.';
  const price=listingPrice(l), closing=price*.03;
  const down = financed ? price*.25 : price;
  if (financed){
    if (S.credit<620) return 'Lenders want a credit score of at least 620.';
    const loan=price-down, pay=weeklyPayment(loan,loanRate('mortgage'),52*25);
    const rentNew=sum(S.props,marketRent)+marketRent(l), debtPay=sum(S.loans,x=>x.pay)+pay;
    const support = Math.max(0,recentWeeklyIncome())*.5 + rentNew*.8;
    if (debtPay > support+60) return 'The lender says your income cannot carry these payments yet.';
  }
  if (!canPay(down+closing)) return `You need ${money(down+closing)} for the ${financed?'down payment':'purchase'} and closing costs.`;
  txn(-(down+closing),'Property buy','Bought '+l.address);
  const p={id:uid(), type:l.type, hood:l.hood, quality:l.quality, address:l.address, paid:price+closing, day:S.day, rented:false, vacantWeeks:0, rentMult:1, manager:false, insured:true, condMult:1, reno:null};
  S.props.push(p);
  if (financed) addLoan('mortgage', price-down, 52*25, 'Mortgage: '+l.address, p.id);
  S.propList=S.propList.filter(x=>x!==l);
  gainXp('business',12); gainXp('finance',8);
}
const getProp = id => S.props.find(p=>p.id===+id);
const renoCost = p => propValue(p)*.075;
function renovate(id){
  const p=getProp(id); if (p.reno) return 'Already under renovation.';
  if (p.quality>=1.15) return 'There is nothing sensible left to renovate.';
  const c=renoCost(p); if (!spend(c,'Property buy','Renovation: '+p.address)) return 'Not enough money.';
  p.reno={left:ri(3,7), gain:rr(.06,.12)}; p.rented=false; p.paid+=c; gainXp('labor',10);
}
function sellProp(id){
  const p=getProp(id); if (!p) return;
  if (p.reno) return 'Finish the renovation first.';
  if (S.day-p.day<28) return 'Title rules stop you reselling within 4 weeks.';
  const price=propValue(p)*rr(.96,1.02), net=price*.94;
  txn(net,'Property sale','Sold '+p.address);
  taxable(S.day-p.day>364?'ltcg':'stcg', net-p.paid);
  const m=S.loans.find(l=>l.type==='mortgage'&&l.ref===p.id);
  if (m){ bill(m.bal,'Debt principal','Mortgage payoff'); S.loans=S.loans.filter(x=>x!==m); }
  S.props=S.props.filter(x=>x!==p);
}
function weeklyProperty(){
  for (const h of HOODS){
    const crash = S.econ.regime==='crash' ? -.006 : S.econ.regime==='bear' ? -.0014 : 0;
    const rateDrag = -(S.econ.rate-.035)*.012;
    S.hoodIdx[h.id] = clamp(hoodIndex(h.id)*Math.exp((h.app-.012)/52 + gauss()*.0035*h.risk + crash + rateDrag - Math.log(hoodIndex(h.id))*.0025), .55, 2.2);
  }
  for (const p of S.props){
    const T=PROP_TYPES.find(t=>t.id===p.type), H=HOODS.find(h=>h.id===p.hood), c=propCosts(p);
    let net = -c.total;
    if (p.reno){ if (--p.reno.left<=0){ p.quality=Math.min(1.2,p.quality*(1+p.reno.gain)); p.reno=null; note('Renovation done',`${p.address} is ready to rent.`,'good','realty'); } }
    else {
      if (!p.rented){
        const fill = clamp(.55*Math.exp(-5*(p.rentMult-1))*(p.manager?1.25:1)*(T.com && (S.econ.regime==='bear'||S.econ.regime==='crash')?.5:1), .02, .95);
        if (chance(fill)){ p.rented=true; p.rent=marketRent(p)*p.rentMult; }
      } else if (chance((T.com?.006:.012)*H.risk*(p.rentMult>1.05?1.8:1))){ p.rented=false; note('Tenant left',`${p.address} is now vacant.`,'info','realty'); }
      if (p.rented){
        let rent=p.rent;
        if (chance(.012*H.risk)){ rent=0; note('Missed rent',`The tenant at ${p.address} missed a payment.`,'bad','realty'); }
        net += rent; S.stats.rentEarned += rent;
        if (chance(.02)) p.rent = Math.max(p.rent, marketRent(p)*p.rentMult);
      }
    }
    if (chance(.010*T.risk*H.risk)){
      const big=chance(.12); const dmg=propValue(p)*(big?rr(.04,.12):rr(.004,.018));
      const paid = big&&p.insured ? dmg*.15 : dmg;
      net -= paid; note(big?'Major damage':'Repair bill', `${p.address}: ${money(paid)}${big&&p.insured?' after insurance':''}.`,'bad','realty');
    }
    if (net>=0) txn(net,'Rent income',p.address+' net'); else bill(-net,'Property costs',p.address+' net');
    taxable('ordinary', net - (S.loans.find(l=>l.type==='mortgage'&&l.ref===p.id)?.bal||0)*(S.econ.rate+.022)/52);
  }
  for (const d of [...S.projects]){
    const P=PROJECTS.find(x=>x.id===d.type);
    const instal = d.build/P.weeks;
    if (!canPay(instal)){ d.stalled=true; continue; }
    d.stalled=false;
    if (chance(.035)){ d.left+=ri(1,4); const over=d.build*rr(.01,.05); bill(over,'Property buy','Construction overrun: '+P.name); d.spent+=over; note('Construction setback',`${P.name} is delayed and over budget.`,'bad','realty'); }
    bill(instal,'Property buy','Construction draw: '+P.name); d.spent+=instal;
    if (--d.left<=0){
      const q = clamp(1+gauss()*.07,.85,1.15);
      const T=PROP_TYPES.find(t=>t.id===P.out), H=HOODS.find(h=>h.id===d.hood);
      const target = P.value*cpi()*H.px*hoodIndex(d.hood)*q;
      const p={id:uid(), type:P.out, hood:d.hood, quality:1.05, address:`New ${P.name} · ${H.name}`, paid:d.spent, day:S.day, rented:false, rentMult:1, manager:false, insured:true, condMult:1, reno:null};
      p.condMult = target / (T.price*H.px*hoodIndex(d.hood)*cpi()*p.quality);
      S.props.push(p); S.projects=S.projects.filter(x=>x!==d); S.stats.developed++;
      mail('Site foreman', `${P.name} is complete`, `We handed over the keys. Spent ${money(d.spent,true)}; appraised around ${money(propValue(p),true)}. Rent it out or sell it from Hearthstone.`, {app:'realty'});
    }
  }
}
const projectCost = (P,hood) => ({land:P.land*cpi()*HOODS.find(h=>h.id===hood).px*hoodIndex(hood), build:P.build*cpi()*HOODS.find(h=>h.id===hood).px});
function startProject(type, hood){
  const P=PROJECTS.find(x=>x.id===type);
  if ((S.nwCache||0)<P.min) return `Requires ${money(P.min,true)} net worth.`;
  if (S.projects.length>=3) return 'Your crews can handle three projects at once.';
  const c=projectCost(P,hood);
  if (!canPay(c.land + c.build*.2)) return `You need the land price plus 20% of build costs (${money(c.land+c.build*.2,true)}) in checking.`;
  txn(-c.land,'Property buy','Land: '+P.name);
  S.projects.push({id:uid(), type, hood, left:P.weeks, build:c.build, land:c.land, spent:c.land});
}

/* ---------- Home ---------- */
const home = () => HOMES.find(h=>h.id===S.home.id);
function moveHome(id){
  const h=HOMES.find(x=>x.id===id); if (h.id===S.home.id) return;
  if (S.cars.length>h.garage) return `That home only parks ${h.garage} car(s). Sell some first.`;
  const cur=home();
  const equity = cur.price ? (homeValue()+upgradeValue())*.94 : 0;
  const cost = h.price ? h.price*cpi()*1.03 : h.rent*cpi()*2;
  if (!canPay(cost - equity)) return `You need ${money(cost-equity,true)} in checking to move.`;
  if (cur.price){ txn(equity,'Property sale','Sold home: '+cur.name); }
  txn(-cost,'Lifestyle','Moved into '+h.name);
  S.home={id, paid:h.price? cost:0, day:S.day, base:cpi()};
}
const homeValue = () => { const h=home(); return h.price ? h.price*cpi()*(1+(hoodIndex('mosswood')-1)*.7) : 0; };

/* ---------- Cars ---------- */
function carAsk(model, used){ const c=CARS[model]; let v=c.price*cpi(); if (c.cls==='Classic'||c.trend>0) v*=Math.pow(1+c.trend, S.day/364); return Math.round(v*(used?.74:1)); }
function carValue(o){
  const c=CARS[o.model]; const yrs=(S.day-o.day)/364;
  const base = o.price0 * Math.pow(1+c.trend + (c.trend<0 && o.used ? .03 : 0), yrs);
  return Math.max(c.price*.12, base);
}
const carWeekly = o => { const v=carValue(o); return (v*(CARS[o.model].cls==='Classic'?.012:.032)/52 + (CARS[o.model].price>200000? v*.012/52 : 0) + 11)*cpi(); };
function buyCar(model, used, color){
  const c=CARS[model];
  if (S.cars.length >= home().garage) return `Your ${home().name.toLowerCase()} has room for ${home().garage} car(s). Move somewhere bigger.`;
  if (c.price>150000 && !used && c.rarity>=5 && prestige() < 60) return 'This maker only sells to established clients. Build your prestige first (60+).';
  const price=carAsk(model,used);
  if (!spend(price*1.05,'Vehicle buy',`${c.make} ${c.model}`)) return `You need ${money(price*1.05)} including taxes and fees.`;
  /* resale value starts below what you paid: dealers take their cut */
  S.cars.push({id:uid(), model, used, color:color||pick(CAR_COLORS), paid:price*1.05, price0:price*(used?.93:c.trend>=0?.95:.88), day:S.day});
  S.stats.carsBought++;
}
function sellCar(id){
  const o=S.cars.find(x=>x.id===id); if (!o) return;
  const net=carValue(o)*.95; txn(net,'Vehicle sale',`Sold ${CARS[o.model].make} ${CARS[o.model].model}`);
  if (net>o.paid) taxable(S.day-o.day>364?'ltcg':'stcg', net-o.paid);
  S.cars=S.cars.filter(x=>x!==o);
}
/* ---------- Luxury ---------- */
function buyLuxury(id){
  const L=LUXURY[id];
  if (!L.repeat && S.luxury.some(x=>x.ref===id)) return 'You already have this.';
  if (L.repeat && (S.lastTrip||{})[id] && S.day-S.lastTrip[id] < 182) return 'You did this recently. Try again in a few months.';
  const price=Math.round(L.price*cpi());
  if (!spend(price,'Lifestyle',L.name)) return 'Not enough money.';
  if (L.repeat){ S.lastTrip[id]=S.day; if (!S.memories.includes(id)) S.memories.push(id); }
  else S.luxury.push({id:uid(), ref:id, paid:price, day:S.day});
  note('Enjoy it', L.name+' is yours.','good','files');
}
function sellLuxury(id){
  const o=S.luxury.find(x=>x.id===id); if (!o) return;
  const L=LUXURY[o.ref]; if (!L.resale) return 'This cannot be sold.';
  txn(L.price*cpi()*L.resale,'Lifestyle','Sold '+L.name); S.luxury=S.luxury.filter(x=>x!==o);
}
function prestige(){
  let p = home().prestige;
  const cars = S.cars.map(o=>CARS[o.model].prestige).sort((a,b)=>b-a);
  p += sum(cars);
  p += sum(S.luxury, o=>LUXURY[o.ref].prestige) + sum(S.memories, m=>LUXURY[m].prestige);
  p += sum(S.collection, c=>Math.round(Math.pow(S.auctionVals[c.ref]/1000,.55)));
  p += upgradePrestige() + collectionPrestige() + sum(S.fleet, o=>FLEET[o.kind][o.model].prestige);
  return Math.round(p);
}

/* ---------- Acquisitions: buy whole listed companies ---------- */
const acquirePrice = t => { const s=S.stocks[t]; return marketCap(s)*1.32; };
function acquire(t, financedPct){
  const s=S.stocks[t]; if (!s) return;
  if ((S.nwCache||0) < 100e6) return 'Boards only take you seriously above $100M net worth.';
  const total=acquirePrice(t)*1.02, own=S.port[t]?.qty*s.price||0;
  const debt=total*financedPct, cashNeed=total-debt-own;
  if (financedPct>0 && S.credit<700) return 'Banks will not finance a takeover with your credit score.';
  if (!canPay(cashNeed)) return `You need ${money(cashNeed,true)} in checking.`;
  txn(-cashNeed,'Business investment','Acquired '+s.name);
  if (financedPct>0) addLoan('business', debt, 52*10, 'Acquisition debt: '+s.t);
  delete S.port[t];
  S.subs.push({id:uid(), t, name:s.name, sector:s.sector, paid:total, earn:(s.eps>0? s.eps*s.sh : -marketCap(s)*.03), pe:s.pe||12, growth:s.growth, health:s.health, day:S.day});
  delete S.stocks[t];
  news(`${s.name} is taken private in a headline-making deal`,'Deals');
}
const subValue = a => Math.max(a.paid*.1, a.earn>0 ? a.earn*Math.min(a.pe,22) : a.paid*.25);
function weeklySubs(){
  for (const a of S.subs){
    const cyc = ({bull:1.0015,flat:1,bear:.996,crash:.985,recovery:1.001})[S.econ.regime];
    a.earn *= cyc*Math.exp((a.growth-.03)*.5/52 + gauss()*.018);
    a.pe = clamp(a.pe*Math.exp(gauss()*.008),6,45);
    if (chance(.004)){ const shock=rr(.65,.85); a.earn*=shock; mail(a.name+' board','Trouble at a subsidiary',`${a.name} has hit a serious setback. Earnings are down ${Math.round((1-shock)*100)}%.`,{app:'deals'}); }
    const cash = a.earn*.62/52*(1-hqRate()); /* the rest is reinvested */
    if (cash>=0) txn(cash,'Business profit',a.name+' dividend'); else bill(-cash,'Business profit',a.name+' funding');
    taxable('business',cash);
  }
}
function sellSub(id){
  const a=S.subs.find(x=>x.id===id); if (!a) return;
  if (S.day-a.day<182) return 'Hold it for at least 26 weeks before reselling.';
  const net=subValue(a)*.95; txn(net,'Business sale','Divested '+a.name); taxable(S.day-a.day>364?'ltcg':'stcg',net-a.paid); S.subs=S.subs.filter(x=>x!==a);
}
