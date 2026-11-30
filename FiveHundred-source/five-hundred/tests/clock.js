/* the flowing clock: long tasks carry into the next day and are never refused */
const E=require('./load')();
console.log(E.run(`(()=>{
 const ok=[], need=(c,m)=>ok.push((c?'PASS ':'FAIL ')+m);
 newGame('T',7); G.flow=true;
 need(S.cash===500&&S.savings===0,'starts with $500 in the wallet');
 const o=S.jobs.find(o=>!jobBlock(o)); const h=jobHours(JOBS.find(j=>j.id===o.job));
 S.hours=.5; const cash=S.cash, day=S.day; const why=doJob(o.id,.95);
 need(!why && S.cash>cash,'job accepted with only 30 minutes left');
 const debt=S.hours; let n=0; while(S.hours<=.001&&n++<8) endDay();
 need(S.day===day+n && n>=1 && Math.abs(S.hours-(dayHours()*n+debt-dayHours()*(n-1)))<.02,'extra time comes out of the next day ('+S.hours+'h left)');
 /* owners with no spare time must not trap the clock */
 for(const t of ['restaurant','saas','trucking','factory']) S.biz.push({id:uid(),type:t,name:t,since:1,locs:[{age:0}],staff:BIZ[t].staff,price:1,pay:1,ads:0,quality:1,rep:.6,upkeep:1,manager:false,managerQ:0,invested:1,hist:[],reserve:0,mods:[],devSpend:0});
 S.cash=1e7; S.hours=-6; n=0; while(S.hours<=.001&&n++<8) endDay();
 need(S.hours>0&&n<=7,'overbooked owner still gets time ('+n+' days, '+S.hours+'h)');
 G.flow=false; newGame('T',7); S.hours=.1; const o2=S.jobs.find(o=>JOBS.find(j=>j.id===o.job).site==='local');
 need(!!jobBlock(o2),'strict budget still applies to scripted players');
 return ok.join('\\n');
})()`));
