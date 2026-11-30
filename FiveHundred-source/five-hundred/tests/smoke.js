const E=require('./load')();
console.log(E.run(`
newGame('T',12345);
for(let i=0;i<728;i++) endDay();
JSON.stringify({day:S.day, cash:Math.round(S.cash), nw:Math.round(S.nwCache), idx:Math.round(S.indexHist.at(-1)), cpi:S.econ.cpi.toFixed(3), rate:S.econ.rate, stocks:Object.keys(S.stocks).length, save:JSON.stringify(S).length})
`));
// calibration: mature single-location weekly profit vs target
console.log(E.run(`
newGame('T',5); S.econ.regime='flat';
Object.keys(BIZ).map(t=>{ const T=BIZ[t]; S.biz=[{type:t,locs:[{age:500}],staff:T.staff,price:1,pay:1,ads:T.baseAds,quality:1,rep:.65,upkeep:1,manager:false,mods:[],hist:[],invested:T.cost}];
 S.day=1; const r=simulateBiz(S.biz[0],true); const m=managerSalary(S.biz[0]);
 return t.padEnd(13)+' target '+Math.round(T.cost*T.ret)+' got '+Math.round(r.profit)+' payback(wk) '+(T.cost/r.profit).toFixed(0)+' mgr '+Math.round(m)+' fixed% '+(T.fixed/T.rev*100).toFixed(0)+' util '+(r.units/r.capacity).toFixed(2)}).join('\\n')
`));
