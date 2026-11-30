/* ===== SYSTEM: fleet, collection sets, unique items, insignia, residence, cards ===== */
const cardTier = () => CARD_TIERS.filter(c=>S.peakNW>=c.min).at(-1);
/* --- aircraft and yachts --- */
const fleetOf = kind => S.fleet.filter(f=>f.kind===kind);
const fleetPrice = (kind,i) => Math.round(FLEET[kind][i].price*cpi());
const fleetValue = o => FLEET[o.kind][o.model].price*cpi()*Math.max(.35, .84*Math.pow(.94,(S.day-o.day)/364));
const fleetWeekly = () => sum(S.fleet, o=>FLEET[o.kind][o.model].upkeep*cpi()) + sum(['air','sea'], k=>BERTHS[k][S.berth[k]].rent*cpi());
function setBerth(kind, n){
  const b=BERTHS[kind][n]; if (b.cap < fleetOf(kind).length) return 'That space is too small for what you own.';
  if (n>S.berth[kind] && !spend(b.rent*cpi()*4,'Lifestyle',b.name+' deposit')) return `You need four weeks up front (${money(b.rent*cpi()*4)}).`;
  S.berth[kind]=n;
}
function buyFleet(kind, i){
  const m=FLEET[kind][i];
  if (fleetOf(kind).length >= BERTHS[kind][S.berth[kind]].cap) return kind==='air'?'Lease hangar space first (My World → Hangar).':'Lease a berth first (My World → Marina).';
  if (!spend(fleetPrice(kind,i),'Vehicle buy',m.name)) return 'Not enough money in checking.';
  S.fleet.push({id:uid(),kind,model:i,paid:fleetPrice(kind,i),day:S.day});
  note('Delivered', m.name+' is yours.','good','things');
}
function sellFleet(id){
  const o=S.fleet.find(x=>x.id===id); if (!o) return;
  const net=fleetValue(o)*.93; txn(net,'Vehicle sale','Sold '+FLEET[o.kind][o.model].name); S.fleet=S.fleet.filter(x=>x!==o);
}
/* --- collection sets --- */
const ownedPiece = (set,i) => S.pieces.find(p=>p.set===set && p.i===i);
const setCount = set => S.pieces.filter(p=>p.set===set).length;
const setDone = set => setCount(set)===SETS[set].items.length;
const pieceValue = (set,i) => SETS[set].items[i].p * (S.setIdx[set]||1) * cpi();
const piecePrice = (set,i,mark) => Math.round(pieceValue(set,i)*mark*1.1);
/* dealers show only a few pieces a week, so completing a set takes time and patience */
function refreshDealers(){
  const reach = Math.max(2000, (S.nwCache||500)*1.2);
  for (const k in SETS){
    S.setIdx[k] = clamp((S.setIdx[k]||1)*Math.exp(.035/52 + gauss()*.012), .6, 6);
    const missing = SETS[k].items.map((_,i)=>i).filter(i=>!ownedPiece(k,i) && SETS[k].items[i].p<=reach);
    const tray=[]; while (tray.length<3 && missing.length) tray.push({i:missing.splice(ri(0,missing.length-1),1)[0], mark:rr(.96,1.14)});
    S.trays[k]=tray;
  }
}
function buyPiece(set, i){
  const t=S.trays[set]?.find(t=>t.i===i); if (!t || ownedPiece(set,i)) return 'That piece is no longer on offer.';
  const price=piecePrice(set,i,t.mark);
  if (!spend(price,'Collectible buy',SETS[set].items[i].n)) return 'Not enough money in checking.';
  S.pieces.push({set,i,paid:price,day:S.day}); S.trays[set]=S.trays[set].filter(x=>x!==t);
  checkCollections();
}
function sellPiece(set, i){
  const p=ownedPiece(set,i); if (!p) return;
  if (S.day-p.day<28) return 'Dealers will not buy a piece back within 4 weeks.';
  const net=pieceValue(set,i)*.8; txn(net,'Collectible sale','Sold '+SETS[set].items[i].n);
  if (net>p.paid) taxable(S.day-p.day>364?'ltcg':'stcg', net-p.paid);
  S.pieces=S.pieces.filter(x=>x!==p);
}
/* retro cars form a set too: own each classic */
const CLASSICS = () => CARS.filter(c=>c.cls==='Classic');
const classicCount = () => new Set(S.cars.filter(o=>CARS[o.model].cls==='Classic').map(o=>o.model)).size;
const INSIGNIA = [
 {id:'stamps',name:'Philatelist',test:()=>setDone('stamps')},
 {id:'coins',name:'Numismatist',test:()=>setDone('coins')},
 {id:'jewels',name:'Keeper of Jewels',test:()=>setDone('jewels')},
 {id:'paintings',name:'Patron of the Arts',test:()=>setDone('paintings')},
 {id:'retro',name:'Concours Master',test:()=>classicCount()>=CLASSICS().length},
];
function checkCollections(){
  for (const u of UNIQUES) if (!S.uniques[u.id] && u.test()){ S.uniques[u.id]=S.day; note('Unique item earned', u.name,'goal','collect'); }
  for (const m of INSIGNIA) if (!S.insignia[m.id] && m.test()){ S.insignia[m.id]=S.day; note('Insignia awarded', m.name,'goal','collect'); }
}
const collectionPrestige = () => Math.round(sum(S.pieces, p=>[0,1,3,8,20,45][SETS[p.set].items[p.i].r]) + Object.keys(S.uniques).length*15 + Object.keys(S.insignia).length*250);
/* --- residence upgrades --- */
const upgradePrice = u => Math.round(home().price*u.share*cpi());
const hasUpgrade = id => !!S.home.ups?.includes(id);
function buyUpgrade(id){
  const u=UPGRADES.find(u=>u.id===id);
  if (!home().price) return 'You can only upgrade a home you own.';
  if (hasUpgrade(id)) return;
  if (u.tier>0 && UPGRADES.filter(x=>x.tier===u.tier-1 && hasUpgrade(x.id)).length<3) return `Fit at least three ${UPGRADE_TIERS[u.tier-1]} upgrades first.`;
  if (!spend(upgradePrice(u),'Lifestyle','Residence: '+u.name)) return 'Not enough money in checking.';
  (S.home.ups ||= []).push(id);
}
const upgradeValue = () => sum(UPGRADES.filter(u=>hasUpgrade(u.id)), u=>home().price*u.share*cpi()*.55);
const upgradePrestige = () => Math.round(sum(UPGRADES.filter(u=>hasUpgrade(u.id)), u=>Math.max(1,home().prestige*u.share*1.6)));
