// Economy probes: scripted strategies, to look for runaway money and dead ends.
const E=require('./load')();
E.run(`
globalThis.HUSTLE = function(opts){
  if (S.tax.owed){ if (S.cash<S.tax.owed) for (const t of Object.keys(S.port)) sellSec(t, Math.min(1,(S.tax.owed-S.cash+500)/(S.port[t].qty*secPrice(t)))); payTax(); }
  // sensible human-like player: knows rough market values (with error), flips, works gigs
  for (const i of [...S.inv]){ if(!i.tested) testItem(i.id); if(i.knownDead){ if(repairInfo(i)&&repairInfo(i).parts<S.cash) repairItem(i.id); else pawnItem(i.id); continue;} 
    const v=marketValue(i.item,i.cond); if(!i.listed) listItem(i.id, Math.round(v*0.99)); else if (S.day-i.listedDay>5) {i.listed=Math.round(v*.9); i.listedDay=S.day;} if(i.knownFake) pawnItem(i.id); }
  const deals = S.listings.map(l=>({l, edge: marketValue(l.item,l.cond)*Math.exp(gauss()*.08)*(1-feeRate()) - l.ask})).filter(d=>d.l.type!=='sketchy' && !d.l.untested && d.edge>d.l.ask*.18 && d.edge>10).sort((a,b)=>b.edge-a.edge);
  for (const d of deals){ if (S.hours<2) break; if (d.l.ask < S.cash-150 && S.inv.length<14) buyListing(d.l.id); }
  for (const t of ['detailkit','washer','mower','paintkit','techkit']) if (!owns(t) && S.cash>600) buyShop(t);
  if (S.cash>900 && !owns('repairbench')) buyShop('repairbench');
  if (storageUsed()>storageTier().cap-4 && S.storage<3 && S.cash>1500) setStorage(S.storage+1);
  const jobs = S.jobs.slice().sort((a,b)=>{const A=JOBS.find(j=>j.id===a.job),B=JOBS.find(j=>j.id===b.job); return jobPay(b)/jobHours(B)-jobPay(a)/jobHours(A)});
  for (const o of jobs) if (!jobBlock(o)) doJob(o.id, .95);
  if (S.hours>=6) for (const s of SHIFTS) doShift(s.id);
};
globalThis.EMPIRE = function(){
  if (S.day%7!==1) return;
  if (S.tax.owed){ if (S.cash<S.tax.owed) for (const t of Object.keys(S.port)) sellSec(t, Math.min(1,(S.tax.owed-S.cash+500)/(S.port[t].qty*secPrice(t)))); payTax(); }
  for (const m of S.mail) if (m.choices && m.done===undefined && m.biz) resolveChoice(m.id,0);
  const buffer = ()=> 800 + ownBills()*4;
  for (const b of S.biz){ if (!b.manager && S.cash>buffer()+managerSalary(b)*8 && BIZ[b.type].cost>=3000) hireManager(b.id,1); if (!b.manager) b.staff=staffNeeded(b);
    if (b.hist.length>=8 && bizAvgProfit(b,6)< -BIZ[b.type].cost*.005 && b.hist.length>BIZ[b.type].ramp) closeBiz(b.id); }
  // best payback option among expansions and new businesses
  let guard=6;
  while(guard--){
    const opts=[];
    for (const t of Object.keys(BIZ)) if (!canStartBiz(t) && (BIZ[t].ownerH<=2 || ownerHoursNeeded()<4)) opts.push({c:bizCost(t), r:BIZ[t].ret*(t==='airline'?.3:1), f:()=>startBiz(t)});
    for (const b of S.biz) if (b.locs.length<BIZ[b.type].maxLoc && b.hist.length>6 && bizAvgProfit(b,6)>0 && (b.manager||b.locs.length<2) && !b.locs.some(L=>L.age<Math.min(12,BIZ[b.type].ramp*.5))) opts.push({c:expandCost(b), r:bizAvgProfit(b,6)/b.invested, f:()=>expandBiz(b.id)});
    const ok = opts.filter(o=>o.c < S.cash-buffer()).sort((a,b)=>b.r*Math.sqrt(b.c)-a.r*Math.sqrt(a.c));
    if (!ok.length) break; ok[0].f();
  }
};
globalThis.ownBills = function(){ const c=weeklyLivingCosts(); return sum(Object.values(c)) + sum(S.biz,b=>staffNeeded(b)*BIZ[b.type].wage); }
`);
const report = (name, strat, years=4, seed=7) => {
  const out = E.run(`
  newGame('bot',${seed}); const marks=[1000,2500,1e4,1e5,1e6,1e7,1e8,1e9,1e10,1e11,1e12], hit={}; const snaps=[];
  for(let d=0; d<${years*364}; d++){ (${strat})(); endDay(); for(const m of marks) if(!hit[m]&&S.nwCache>=m) hit[m]=S.day; if(S.day%182===1) snaps.push(money(S.nwCache,true)); }
  JSON.stringify({hit:Object.entries(hit).map(([k,v])=>money(+k,true)+'@d'+v).join(' '), snaps:snaps.join(' '), final:money(S.nwCache,true), biz:S.biz.map(b=>b.type+'x'+b.locs.length).join(','), sales:S.stats.sales, jobs:S.stats.jobs})`);
  console.log('\n== '+name+' ==\n'+out);
};
module.exports={E,report};
if (require.main===module){
  report('hustle only (1y)','()=>HUSTLE()',1);
  report('hustle + empire (6y)','()=>{ if(S.nwCache<150000||S.day%7===1) HUSTLE(); EMPIRE(); }',6,7);
  report('hustle + empire (6y) seed2','()=>{ if(S.nwCache<150000) HUSTLE(); EMPIRE(); }',6,99);
  report('all-in index fund after 60 days','()=>{ if(S.day<60) HUSTLE(); else { HUSTLE(); if(S.cash>600) buySec("MBX",S.cash-500);} }',5,3);
  report('idle shifts only','()=>{doShift("ware")}',1,3);
}
