const {E}=require('./bots');
for (const [start,years] of [[5e6,6],[2e8,8],[5e9,8]]){
  console.log(E.run(`
  newGame('rich',11); S.cash=${start}; S.peakNW=S.nwCache=${start}; S.credit=800; for(const k in SKILLS) S.skills[k]=1000;
  const snaps=[];
  for(let d=0; d<364*${years}; d++){ EMPIRE(); if(d%7===0){ const spare=S.cash-ownBills()*12; if(spare>${start}*.1) buySec('MBX',spare*.7); if(S.nwCache>1e8 && S.subs.length<4){ for(const t of Object.keys(S.stocks)){ if(S.stocks[t].eps>0 && acquirePrice(t)<S.cash*.8) {acquire(t,0); break;} } } } endDay(); if(d%364===363) snaps.push(money(S.nwCache,true)); }
  'start ${start.toExponential()}: '+snaps.join(' → ')+'  | biz '+S.biz.length+' subs '+S.subs.length+' idx '+Math.round(S.indexHist.at(-1))
  `));
}
