/* ===== SYSTEM: marketplace flipping, pallets, jobs, shifts, shop ===== */
const owns = id => !!S.owned[id];
const storageTier = () => STORAGE[S.storage];
const storageUsed = () => sum(S.inv, i=>ITEMS[i.item].size);
const demandOf = cat => S.demand[cat] || 1;
/* a single product gets harder to sell the more of it you have dumped recently */
const satOf = item => S.sat[item] || 0;
function marketValue(item, cond){ return ITEMS[item].val * CONDITIONS[cond][1] * demandOf(ITEMS[item].cat) * (1 - Math.min(.45, satOf(item)*.07)) * cpi(); }

/* which price bands show up depends on your marketplace standing */
function sellerLevel(){ const n=S.stats.sales; return n>=150?5 : n>=75?4 : n>=35?3 : n>=14?2 : n>=4?1 : 0; }
const LEVEL_MAXVAL = [260, 520, 1000, 1800, 8000, 1e9];
const SELLER_NEXT = [4,14,35,75,150,null];

function makeListing(forced){
  const lvl = sellerLevel();
  const pool = ITEM_ROWS.filter(r=>r[3] <= LEVEL_MAXVAL[lvl]);
  let it = forced ? ITEMS[forced] : ITEMS[pick(pool)[0]];
  const cond = [0,1,1,2,2,2,3,3,4][ri(0,8)];
  const e = it.flags.includes('e'), f = it.flags.includes('f');
  const roll = rnd();
  let type = roll<.11?'urgent' : roll<.20?'clueless' : roll<.30?'firm' : roll<.36?'sketchy' : 'fair';
  const untested = e && chance(.17) && type!=='firm';
  let ratio = {urgent:rr(.55,.85), clueless:rr(.45,1.15), firm:rr(1.02,1.3), sketchy:rr(.35,.65), fair:rr(.82,1.22)}[type];
  if (untested) ratio *= .72;
  const fake = f && chance(type==='sketchy' ? .72 : .035);
  const dead = e && cond>0 && chance(untested ? .34 : type==='sketchy' ? .3 : .035);
  const value = marketValue(it.id, cond);
  if (ratio<1 && value>600) ratio = 1 - (1-ratio)*(value>4000?.45:.65);  // pricey bargains get contested
  const ask = Math.max(5, Math.round(value*ratio/(value>200?5:1))*(value>200?5:1));
  const floor = ask * ({urgent:rr(.78,.9), clueless:rr(.75,.92), firm:rr(.96,1), sketchy:rr(.85,.95), fair:rr(.84,.97)}[type]);
  return {id:uid(), item:it.id, cond, ask, floor, seller:pick(SELLERS), type, untested,
    text: pick(PITCH[type]) + (untested ? ' ' + pick(PITCH.untested) : ''), fake, dead, expires:S.day+ri(1,4), inspected:false, offered:false};
}
function refreshListings(){
  S.listings = S.listings.filter(l=>l.expires > S.day);
  const target = 22 + sellerLevel()*3;
  const fresh = Math.min(target - S.listings.length, 7 + sellerLevel() + ri(0,3));
  for (let i=0;i<fresh;i++) S.listings.unshift(makeListing());
}
const getListing = id => S.listings.find(l=>l.id===id);
const inspectCost = () => owns('uvkit') ? .25 : .5;
function inspectListing(id){
  const l = getListing(id); if (!l || l.inspected) return;
  if (!useHours(inspectCost())) return 'Not enough time left today.';
  l.inspected = true;
  const skill = skillLvl('appraisal');
  const pFake = (owns('uvkit') ? .92 : .5) + skill*.03;
  const findings = [];
  if (l.fake && chance(pFake)) findings.push('Stitching, serials or materials are wrong. This looks counterfeit.');
  if (l.dead && chance(.8 + skill*.02)) findings.push('It will not power on. Likely a dead board or battery.');
  l.flagged = findings.length>0;
  l.findings = findings.length ? findings.join(' ') : 'You found no problems.';
  gainXp('appraisal', 2);
}
function makeOffer(id, frac){
  const l = getListing(id); if (!l || l.offered) return;
  const offer = Math.round(l.ask*frac);
  l.offered = true;
  const persuade = 1 - skillLvl('appraisal')*.006;
  if (offer >= l.floor*persuade){ l.ask = offer; l.accepted = true; return `${l.seller}: “Alright, ${money(offer)} works.”`; }
  if (offer < l.floor*.82 && chance(.6)){ S.listings = S.listings.filter(x=>x!==l); return `${l.seller} took offence and stopped replying. The listing is gone.`; }
  return `${l.seller}: “Can’t do ${money(offer)}. The price stays.”`;
}
function buyListing(id){
  const l = getListing(id); if (!l) return 'That listing is gone.';
  const it = ITEMS[l.item];
  if (storageUsed() + it.size > storageTier().cap) return 'No room to store it. Sell something or rent more space at ToolShed.';
  const h = S.cars.length ? .5 : 1;
  if (hoursAvail() < h) return `Pickup takes ${h} hour. End the day first.`;
  if (!spend(l.ask,'Resale cost','Bought: '+it.name)) return 'Not enough money in checking.';
  useHours(h);
  S.inv.push({id:uid(), item:l.item, cond:l.cond, paid:l.ask, fake:l.fake, dead:l.dead, tested:!l.dead && !l.untested, knownFake:l.fake&&l.flagged, knownDead:l.dead&&l.flagged, listed:0, since:S.day, repaired:false});
  S.listings = S.listings.filter(x=>x!==l);
  gainXp('appraisal', 3); S.stats.buys++;
}
const getInv = id => S.inv.find(i=>i.id===id);
/* testing at home reveals the truth about electronics */
function testItem(id){
  const i = getInv(id); if (!i || i.tested) return;
  if (!useHours(.25)) return 'Not enough time left today.';
  i.tested = true; if (i.dead){ i.knownDead = true; return 'It is dead. A repair might bring it back.'; } return 'It works.';
}
function repairInfo(i){
  const it = ITEMS[i.item];
  if (i.repaired || !it.flags.includes('r') || i.fake && i.knownFake) return null;
  if (!i.knownDead && i.cond>=4) return null;
  const parts = Math.round(it.val*cpi()*(i.knownDead?.2:.07));
  const hours = (i.knownDead?3:1.5) * (owns('repairbench') ? .7 : 1);
  const odds = clamp((i.knownDead?.5:.75) + skillLvl('tech')*.025 + skillLvl('labor')*.015 + (owns('repairbench')?.12:0), 0, .97);
  return {parts, hours:Math.round(hours*4)/4, odds};
}
function repairItem(id){
  const i = getInv(id), r = i && repairInfo(i); if (!r) return;
  if (hoursAvail() < r.hours) return 'Not enough time left today.';
  if (!spend(r.parts,'Resale cost','Parts for '+ITEMS[i.item].name)) return 'Not enough money for parts.';
  useHours(r.hours); i.repaired = true; i.paid += r.parts;
  gainXp('tech',6); gainXp('labor',3);
  if (chance(r.odds)){
    if (i.dead){ i.dead=false; i.knownDead=false; i.tested=true; return 'Fixed. It powers on again.'; }
    i.cond = Math.min(4, i.cond+1); return 'Cleaned up nicely. Condition is now '+CONDITIONS[i.cond][0]+'.';
  }
  return 'No luck. The parts did not help.';
}
const feeRate = () => sellerLevel()>=4 ? .07 : .09;
const maxActive = () => 4 + sellerLevel()*4;
function listItem(id, price){
  const i = getInv(id); if (!i) return;
  price = Math.round(+price); if (!(price>0)) return 'Enter a price first.';
  if (!i.listed){
    if (S.inv.filter(x=>x.listed).length >= maxActive()) return `Your seller level allows ${maxActive()} active listings.`;
    if (!useHours(.25)) return 'Not enough time left today.';
  }
  i.listed = price; i.listedDay = S.day;
}
function unlistItem(id){ const i=getInv(id); if (i) i.listed=0; }
/* the pawn shop tests everything and pays little, so it can never be used to flip */
function pawnValue(i){ let v = marketValue(i.item,i.cond)*.32; if (i.knownDead) v*=.3; if (i.knownFake) v*=.06; return Math.round(v); }
function pawnItem(id){ const i=getInv(id); if (!i) return; let msg;
  if (i.dead&&!i.knownDead){ i.knownDead=true; i.tested=true; msg='The pawn clerk tested it: dead. The offer dropped.'; }
  if (i.fake&&!i.knownFake){ i.knownFake=true; msg='The pawn clerk spotted a counterfeit. The offer dropped.'; }
  if (msg) return msg+' Press again to accept the new offer.';
  completeSale(i, pawnValue(i), 0, true); }
function completeSale(i, price, fee, pawn){
  const it = ITEMS[i.item];
  txn(price,'Resale',(pawn?'Pawned: ':'Sold: ')+it.name);
  if (fee) txn(-fee,'Fees','Swapyard fee');
  const profit = price - fee - i.paid;
  taxable('ordinary', profit);
  S.inv = S.inv.filter(x=>x!==i);
  S.sat[i.item] = satOf(i.item) + 1;
  if (!pawn){ S.stats.sales++; gainXp('appraisal',5); }
  S.stats.flipProfit += profit;
}
function dailySales(){
  for (const i of [...S.inv]){
    if (!i.listed) continue;
    const it = ITEMS[i.item];
    const v = marketValue(i.item, i.cond) * (i.knownDead ? .3 : 1) * (i.knownFake ? .08 : 1);
    const ratio = i.listed / Math.max(1,v);
    let p = .30 * Math.exp(-4.2*(ratio-1));
    p = clamp(p, 0, .9) * (owns('photokit')?1.15:1) * (1 + S.rep*.002) * (v > 3000 ? .5 : v>900 ? .7 : 1) / (1 + satOf(i.item)*.12);
    if (!chance(p)) continue;
    const fee = round2(i.listed*feeRate());
    const price = i.listed;
    /* undisclosed problems come back to bite */
    if ((i.dead && !i.knownDead || i.fake && !i.knownFake) && chance(.8)){
      txn(-Math.round(price*.04+4),'Fees','Return shipping: '+it.name);
      S.rep = Math.max(0,S.rep-4);
      if (i.dead) i.knownDead = true; if (i.fake) i.knownFake = true; i.listed = 0; i.tested = true;
      note('Sale returned', `The buyer returned the ${it.name}: ${i.fake?'it is counterfeit':'it does not work'}. You refunded them and lost some reputation.`,'bad','market');
      continue;
    }
    completeSale(i, price, fee);
    S.rep = Math.min(100, S.rep + .6);
    note('Item sold', `${it.name} sold for ${money(price)} (profit ${money(price-fee-i.paid)}).`,'good','market');
  }
  for (const k in S.sat){ S.sat[k] *= .94; if (S.sat[k] < .05) delete S.sat[k]; }
}
function weeklyDemand(){
  for (const c of MARKET_CATS){
    S.demand[c] = clamp((S.demand[c]||1) + gauss()*.035 + (1-(S.demand[c]||1))*.12, .75, 1.3);
  }
  if (chance(.16)){
    const c = pick(MARKET_CATS), up = chance(.5);
    S.demand[c] = clamp(S.demand[c]*(up?1.17:.85), .7, 1.4);
    note('Swapyard trends', `${c} demand is ${up?'surging':'cooling off'} this week.`, up?'good':'info','market');
  }
}
function buyPallet(id){
  const p = PALLETS.find(p=>p.id===id); if (!p) return;
  if (sellerLevel() < p.lvl) return `Requires seller level ${p.lvl}.`;
  if ((S.palletWeek[id]||0) === weekNo()) return 'Sold out until next week.';
  const room = storageTier().cap - storageUsed();
  if (room < p.n*2) return `Keep at least ${p.n*2} storage units free for this lot.`;
  if (hoursAvail()<2) return 'Collecting a lot takes 2 hours.';
  const cost = Math.round(p.cost*cpi());
  if (!spend(cost,'Resale cost','Liquidation lot: '+p.name)) return 'Not enough money.';
  useHours(2); S.palletWeek[id] = weekNo();
  const pool = ITEM_ROWS.filter(r=>p.cats.includes(r[2]) && r[3] < p.cost*.8);
  const got = [];
  for (let k=0;k<p.n;k++){
    const it = ITEMS[pick(pool)[0]], cond = [0,0,1,1,2,2,3,4][ri(0,7)];
    got.push({id:uid(), item:it.id, cond, paid:0, fake:it.flags.includes('f')&&chance(.07), dead:it.flags.includes('e')&&cond>0&&chance(.22), tested:!it.flags.includes('e'), listed:0, since:S.day, repaired:false});
  }
  /* split the lot cost across items by value, so profit per item is honest */
  const tv = sum(got, g=>marketValue(g.item,g.cond));
  for (const g of got){ g.paid = round2(cost*marketValue(g.item,g.cond)/tv); S.inv.push(g); }
  gainXp('appraisal',12);
  note('Lot collected', `${p.n} items from "${p.name}" are in your inventory. Test the electronics before listing.`,'good','market');
}
function setStorage(n){
  if (STORAGE[n].cap < storageUsed()) return 'Your inventory will not fit in that space.';
  if (n > S.storage && !spend(STORAGE[n].rent,'Operating','Storage deposit')) return 'You need the first week’s rent up front.';
  S.storage = n;
}
function buyShop(id){
  const it = SHOP.find(s=>s.id===id); if (!it || owns(id)) return;
  if (it.req && !owns(it.req)) return 'Requires the previous computer upgrade first.';
  if (!spend(Math.round(it.price*cpi()),'Equipment',it.name)) return 'Not enough money.';
  S.owned[id] = true; note('Delivery', it.name+' arrived.','good', it.cat==='Computer'?'files':'browser');
}

/* ---------- Jobs ---------- */
function hasReq(tool){
  if (!tool) return true;
  if (tool==='car') return S.cars.length>0;
  if (tool==='nicecar') return S.cars.some(c=>CARS[c.model].prestige>=25);
  if (tool==='pc2') return owns('pc2')||owns('pc3')||owns('pc4');
  if (tool==='pc3') return owns('pc3')||owns('pc4');
  return owns(tool);
}
function toolName(t){ return t==='car'?'a car':t==='nicecar'?'a prestige car':(SHOP.find(s=>s.id===t)||{}).name||t; }
function jobHours(j){ let h=j.hours; if (j.site==='free') h *= owns('pc3')||owns('pc4') ? .8 : owns('pc2') ? .9 : 1; return Math.round(h*4)/4; }
function jobPay(o){ return Math.round(JOBS.find(j=>j.id===o.job).pay * o.mult * (1 + S.rep*.0025) * cpi()); }
function refreshJobs(){
  S.jobs = S.jobs.filter(o=>o.expires > S.day);
  for (const site of ['local','free']){
    const want = site==='local' ? 6 : 6;
    let have = S.jobs.filter(o=>JOBS.find(j=>j.id===o.job).site===site).length;
    /* only a few new postings a day: work is limited by supply as well as time */
    let adds = Math.min(want-have, S.day===1 ? 6 : ri(1,3));
    let guard = 40;
    while (adds>0 && guard--){
      const eligible = JOBS.filter(j=>j.site===site && j.lvl <= skillLvl(j.skill)+2);
      const j = pick(eligible);
      if (S.jobs.some(o=>o.job===j.id)) continue;
      S.jobs.push({id:uid(), job:j.id, mult:round2(rr(.85,1.2)), expires:S.day+ri(1,3)}); adds--;
    }
  }
}
function jobBlock(o){
  const j = JOBS.find(j=>j.id===o.job);
  if (skillLvl(j.skill) < j.lvl) return `Needs ${SKILLS[j.skill]} level ${j.lvl}`;
  if (!hasReq(j.tool)) return `Needs ${toolName(j.tool)}`;
  if (hoursAvail() < jobHours(j)) return 'Not enough hours today';
  return null;
}
/* quality: 1 = perfect minigame, .75 = skipped / rushed */
function doJob(offerId, quality=1){
  const o = S.jobs.find(o=>o.id===offerId); if (!o) return 'That job was taken.';
  const j = JOBS.find(j=>j.id===o.job);
  const why = jobBlock(o); if (why) return why;
  useHours(jobHours(j));
  const base = jobPay(o);
  let pay = Math.round(base*quality);
  const tip = quality>=1 && chance(.2) ? Math.round(base*rr(.08,.25)) : 0;
  pay += tip;
  txn(pay,'Gigs',j.title); taxable('ordinary',pay);
  gainXp(j.skill, Math.round(jobHours(j)*4*(quality>=1?1.2:1)));
  S.rep = Math.min(100, S.rep + (quality>=.95?1.2:quality>=.8?.5:.2));
  S.stats.jobs++; S.stats.gigEarned += pay;
  S.jobs = S.jobs.filter(x=>x!==o);
  if (j.id==='garage' && chance(.5) && storageUsed()+5 <= storageTier().cap){
    const it = pick(['gameold','filmcam','lamp','boardg','comics','turntable','drill']);
    S.inv.push({id:uid(), item:it, cond:ri(1,3), paid:0, fake:false, dead:false, tested:true, listed:0, since:S.day, repaired:false});
    note('Bonus find', `The family let you keep a ${ITEMS[it].name}. Sell it on Swapyard.`,'good','market');
  }
  note('Job paid', `${j.client} paid ${money(pay)}${tip?` including a ${money(tip)} tip`:''}.`,'good','bank');
}
function doShift(id){
  const s = SHIFTS.find(s=>s.id===id);
  if (S.shiftsThisWeek >= 3) return 'You can pick up at most 3 shifts a week.';
  if (S.shiftToday) return 'One shift per day.';
  if (!useHours(s.hours)) return 'Not enough hours left today.';
  const pay = Math.round(s.pay*cpi());
  S.shiftsThisWeek++; S.shiftToday = true;
  txn(pay,'Shifts',s.title); taxable('ordinary',pay); gainXp('labor',s.hours*2);
  note('Shift complete', `${s.org} paid ${money(pay)}.`,'good','bank');
}
