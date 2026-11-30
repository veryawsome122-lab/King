const E=require('./load')();
console.log(E.run(`
const out=[]; const check=(n,ok,x='')=>out.push((ok?'PASS ':'FAIL ')+n+' '+x);
newGame('c',9); S.cash=5e9; refresh(); refreshDealers();
const rt=(n,buy,sell)=>{ const b=S.cash; const e=buy(), e2=sell(); check(n+' round trip loses', S.cash<b, (e||'')+(e2||'')); };
check('aircraft needs hangar', !!buyFleet('air',3)); setBerth('air',2); setBerth('sea',2);
rt('aircraft',()=>buyFleet('air',3),()=>sellFleet(S.fleet.at(-1).id));
rt('yacht',()=>buyFleet('sea',3),()=>sellFleet(S.fleet.at(-1).id));
const t=S.trays.coins[0]; buyPiece('coins',t.i); check('piece bought', S.pieces.length===1); check('4-week hold', !!sellPiece('coins',t.i));
const c0=S.cash; S.day+=28; sellPiece('coins',t.i); check('piece resale below cost', S.cash-c0 < piecePrice('coins',t.i,t.mark));
check('upgrade needs owned home', !!buyUpgrade('kitchen')); moveHome('villa'); check('premium locked first', !!buyUpgrade('gym'));
['kitchen','garden','office'].forEach(buyUpgrade); buyUpgrade('gym'); check('premium opens', hasUpgrade('gym'));
/* completing a set */
let weeks=0; while(!setDone('stamps') && weeks<400){ for(const x of [...S.trays.stamps]) buyPiece('stamps',x.i); refresh(); refreshDealers(); weeks++; }
check('stamp set completable', setDone('stamps'), 'in '+weeks+' weeks'); check('insignia awarded', !!S.insignia.stamps);
for(let i=0;i<200;i++) endDay(); check('still finite', isFinite(netWorth().total));
out.join('\\n')
`));
