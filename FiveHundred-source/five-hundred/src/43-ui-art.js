/* ===== UI ART: every picture is original and drawn from code ===== */
function seeded(n){ let s=(n*2654435761)>>>0; return ()=>{ s=(Math.imul(s,1664525)+1013904223)>>>0; return s/4294967296; }; }
const hashStr = s => [...s].reduce((a,c)=>(Math.imul(a,31)+c.charCodeAt(0))>>>0, 11);

/* company badges: a colour, a geometric mark and initials */
function stockLogo(t, size=34){
  const h=hashStr(t), hue=h%360, shape=h%5;
  const mark=['<circle cx="20" cy="13" r="7"/>','<path d="M20 5l9 15H11z"/>','<rect x="13" y="6" width="14" height="14" transform="rotate(45 20 13)"/>','<path d="M10 20a10 10 0 0120 0zM15 20a5 5 0 0110 0z" fill-rule="evenodd"/>','<path d="M10 7h20v4H10zM14 15h12v4H14z"/>'][shape];
  return `<svg class="logo" width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="${shape%2?20:9}" fill="hsl(${hue} 58% 38%)"/><g fill="#fff" opacity=".92">${mark}</g><text x="20" y="33" text-anchor="middle" font-size="9.500" font-weight="700" fill="#fff">${t.slice(0,4)}</text></svg>`;
}
const COIN_MARK = {KRN:['#d98a1f','K'],VTR:['#6672c9','V'],PBL:['#6d8a86','P'],MOON:['#b4752f','Y'],LAT:['#1c8f8a','L'],ORB:['#b13a6f','O'],FRG:['#46586b','F'],TDL:['#2667a8','T'],QZR:['#6a3f9e','Q'],PUG:['#c4503c','U']};
function coinLogo(id, size=36){
  const [col,ch]=COIN_MARK[id];
  return `<svg class="logo" width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="${col}"/><circle cx="20" cy="20" r="14" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.500" stroke-dasharray="${2+hashStr(id)%5} 3"/><text x="20" y="27" text-anchor="middle" font-size="19" font-weight="800" fill="#fff">${ch}</text></svg>`;
}

/* property illustrations: building shape follows the type, colours follow the listing */
function houseArt(type, seed){
  const r=seeded(hashStr(type)+ +seed), hue=Math.floor(r()*360), wall=`hsl(${hue} ${18+r()*22}% ${62+r()*22}%)`, roof=`hsl(${(hue+150)%360} 22% ${26+r()*14}%)`, glass='#bfe0ee', dusk=r()<.3;
  let g='';
  const win=(x,y,w=10,h=12)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${dusk&&r()<.6?'#ffd978':glass}" stroke="#fff" stroke-width="1.200"/>`;
  const block=(x,w,floors,fh=18,col=wall)=>{ const top=118-floors*fh; let s=`<rect x="${x}" y="${top}" width="${w}" height="${floors*fh}" fill="${col}"/><rect x="${x-2}" y="${top-4}" width="${w+4}" height="5" fill="${roof}"/>`; const n=Math.max(1,Math.floor((w-6)/16)); for(let f=0;f<floors;f++) for(let i=0;i<n;i++) s+=win(x+(w-n*16)/2+i*16+3, top+f*fh+4, 10, fh-8); return s; };
  const gable=(x,w,hh)=>`<path d="M${x-6} ${118-hh}L${x+w/2} ${118-hh-24}L${x+w+6} ${118-hh}z" fill="${roof}"/><rect x="${x}" y="${118-hh}" width="${w}" height="${hh}" fill="${wall}"/>`;
  const door=x=>`<rect x="${x}" y="98" width="12" height="20" fill="${roof}"/><circle cx="${x+9}" cy="109" r="1.200" fill="#f1d27a"/>`;
  if (type==='parking') g=`<rect x="40" y="96" width="140" height="24" fill="#6c7278"/><path d="M60 120V100M95 120V100M130 120V100M165 120V100" stroke="#e8e3c8" stroke-width="2"/><rect x="40" y="62" width="140" height="8" fill="${roof}"/><path d="M48 70v28M172 70v28" stroke="${roof}" stroke-width="4"/><path d="M72 108l6-12h28l8 12z" fill="${wall}"/><circle cx="80" cy="110" r="5" fill="#222"/><circle cx="106" cy="110" r="5" fill="#222"/>`;
  else if (type==='house') g=gable(62,96,48)+win(74,78,16,16)+win(128,78,16,16)+door(104)+`<rect x="136" y="38" width="9" height="20" fill="${roof}"/>`;
  else if (type==='duplex') g=gable(36,70,52)+gable(114,70,52)+win(46,76)+win(86,76)+door(65)+win(124,76)+win(164,76)+door(143);
  else if (type==='studio') g=block(66,88,4)+door(104);
  else if (type==='fourplex') g=block(52,116,3,20)+door(104);
  else if (type==='shopunit') g=block(48,124,2,22)+`<rect x="56" y="94" width="108" height="24" fill="${glass}"/><path d="M52 88h116l6 10H46z" fill="hsl(${hue} 55% 42%)"/>`+door(104);
  else if (type==='warehouse') g=`<path d="M26 118V70Q110 36 194 70V118z" fill="${wall}"/><rect x="48" y="86" width="34" height="32" fill="${roof}"/><rect x="93" y="86" width="34" height="32" fill="${roof}"/><rect x="138" y="86" width="34" height="32" fill="${roof}"/><path d="M48 94h34M48 102h34M93 94h34M93 102h34M138 94h34M138 102h34" stroke="#ffffff55"/>`;
  else if (type==='apartments') g=block(34,70,5,17)+block(114,72,4,17,`hsl(${hue} 20% 55%)`)+door(63);
  else if (type==='strip') g=block(18,184,1,34)+[0,1,2,3].map(i=>`<rect x="${26+i*45}" y="92" width="34" height="26" fill="${glass}"/><path d="M${22+i*45} 86h42l3 8h-48z" fill="hsl(${(hue+i*70)%360} 50% 45%)"/>`).join('');
  else if (type==='complex') g=block(14,58,5,17)+block(80,60,6,16,`hsl(${hue} 16% 56%)`)+block(148,58,5,17);
  else if (type==='office') g=`<rect x="78" y="12" width="64" height="106" fill="#5d7d94"/>`+Array.from({length:10},(_,i)=>`<rect x="82" y="${17+i*10}" width="56" height="6" fill="${dusk&&i%3===0?'#ffd978':glass}" opacity=".8"/>`).join('')+`<rect x="108" y="3" width="3" height="10" fill="#445"/>`+block(38,36,3,18)+block(146,36,4,17);
  else if (type==='mansion') g=block(22,52,2,24)+block(146,52,2,24)+block(74,72,3,22)+`<path d="M68 52L110 26l42 26z" fill="${roof}"/><circle cx="110" cy="43" r="5" fill="${glass}"/>`+[84,96,124,136].map(x=>`<rect x="${x-2}" y="84" width="5" height="34" fill="#f4f1e8"/>`).join('')+door(104);
  else if (type==='villa') g=`<rect x="30" y="76" width="112" height="42" fill="#f1efe9"/><rect x="70" y="48" width="108" height="30" fill="${wall}"/><rect x="26" y="72" width="122" height="5" fill="${roof}"/><rect x="66" y="44" width="116" height="5" fill="${roof}"/><rect x="40" y="86" width="92" height="30" fill="${glass}"/><path d="M63 86v30M86 86v30M109 86v30" stroke="#fff"/><rect x="82" y="54" width="86" height="18" fill="${glass}"/><rect x="146" y="108" width="52" height="10" fill="#4fb7d8"/>`;
  else g=block(12,48,5,18)+block(66,40,6,17,'#6e8799')+block(112,46,4,18,`hsl(${hue} 30% 55%)`)+block(164,44,6,16,'#8d8a86');
  const trees=[18,200].map(x=> r()<.85?`<rect x="${x-2}" y="102" width="4" height="16" fill="#6b4a30"/><circle cx="${x}" cy="98" r="${10+r()*6}" fill="hsl(${100+r()*40} 34% ${30+r()*12}%)"/>`:'').join('');
  return `<svg class="house" viewBox="0 0 220 132" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="220" height="132" fill="${dusk?'#7a6f93':'#a9d3ea'}"/><circle cx="${30+r()*160}" cy="${18+r()*14}" r="9" fill="${dusk?'#ffc98a':'#fff6cf'}"/>${g}<rect y="118" width="220" height="14" fill="#6f9055"/>${trees}</svg>`;
}

function planeArt(m){
  const r=seeded(m.i+91), col=['#e9ecef','#dfe6ee','#f2efe8','#2b3340'][Math.floor(r()*4)], trim=`hsl(${Math.floor(r()*360)} 55% 45%)`;
  let g;
  if (m.cls==='Helicopter') g=`<path d="M40 34h120M100 34v10" stroke="#39424d" stroke-width="3"/><path d="M62 62Q62 44 92 44h24q24 0 28 20l-8 10H78q-16-2-16-12z" fill="${col}"/><path d="M118 49q18 2 21 16h-24z" fill="#7fb4d6"/><path d="M64 56L22 50l-4 6 48 12z" fill="${col}"/><circle cx="20" cy="52" r="11" fill="none" stroke="#39424d" stroke-width="2"/><path d="M80 74v10M126 74v10M66 85h78" stroke="#39424d" stroke-width="3"/><path d="M66 62h74" stroke="${trim}" stroke-width="3"/>`;
  else {
    const big=m.cls==='Airliner'||m.cls==='Long range', fat=m.cls==='Airliner'?17:big?13:11, sonic=m.cls==='Supersonic', prop=m.cls==='Piston'||m.cls==='Turboprop';
    g=`<path d="M${sonic?4:18} 60Q${sonic?60:40} ${60-fat} 80 ${60-fat}H150Q188 ${60-fat} ${sonic?214:194} 60Q184 ${60+fat*.8} 150 ${60+fat*.8}H70Q40 68 ${sonic?4:18} 60z" fill="${col}"/>
    <path d="M30 ${60-fat+5}L18 ${28-fat/2}h16l28 ${32}z" fill="${trim}"/>
    <path d="${sonic?'M70 64L40 90h30l70-24z':'M92 64L66 94h18l44-30z'}" fill="#9aa5b1"/>
    <path d="M22 61h26l-16 8H18z" fill="#9aa5b1"/>
    <path d="M${sonic?22:40} 63H${sonic?196:182}" stroke="${trim}" stroke-width="2.500"/>
    <path d="M${150+fat} ${60-fat*.62}q14 2 20 9h-22z" fill="#56829f"/>
    ${Array.from({length:big?14:prop?3:7},(_,i)=>`<circle cx="${(big?64:prop?112:90)+i*(big?6.800:9)}" cy="55" r="2" fill="#56829f"/>`).join('')}
    ${prop?`<rect x="193" y="40" width="3" height="40" rx="1.500" fill="#39424d"/><path d="M112 74v10M168 70v14" stroke="#39424d" stroke-width="2"/><circle cx="112" cy="87" r="4" fill="#222"/><circle cx="168" cy="87" r="4" fill="#222"/>`:`<rect x="${big?92:48}" y="${big?76:48}" width="28" height="10" rx="5" fill="#707c89"/>`}`;
  }
  return `<svg class="craft sky" viewBox="0 0 220 108" aria-hidden="true">${g}<path d="M0 100h220" stroke="#ffffff66" stroke-width="1" stroke-dasharray="14 9"/></svg>`;
}
function yachtArt(m){
  const r=seeded(m.i+401), hull=['#f4f5f6','#1f2c44','#f4f5f6','#2d3b3a','#e8e2d4'][Math.floor(r()*5)], trim=`hsl(${Math.floor(r()*360)} 50% 45%)`;
  let g;
  if (m.cls==='Sail') g=`<path d="M108 8v66" stroke="#4a4038" stroke-width="3"/><path d="M111 12Q158 40 170 68H111z" fill="#fbfaf5"/><path d="M105 20L56 68h49z" fill="#e9e4d8"/><path d="M36 74h150l-18 16H62z" fill="${hull}"/><path d="M42 79h138" stroke="${trim}" stroke-width="2.500"/>`;
  else if (m.cls==='Tender'||m.cls==='Open') g=`<path d="M34 70h128q30 0 36-6-6 22-34 26H56q-18-2-22-20z" fill="${hull}"/><path d="M74 70q10-18 40-18l22 18z" fill="#cfd8df"/><path d="M104 55l24 15h-28z" fill="#56829f"/><path d="M42 77h140" stroke="${trim}" stroke-width="3"/>`;
  else {
    const decks=Math.min(4, 1+Math.floor((m.feet||60)/75)), len=Math.min(190, 118+(m.feet||60)/5);
    const x0=110-len/2; let up='';
    for (let d=0;d<decks;d++){ const y=68-(d+1)*11, a=x0+22+d*14, b=x0+len-48-d*19; up+=`<path d="M${a} ${y+11}V${y}H${b}L${b+16} ${y+11}z" fill="#f4f5f6"/><path d="M${a+6} ${y+3}H${b-1}L${b+5} ${y+8}H${a+6}z" fill="#35536b"/>`; }
    g=up+`<path d="M${x0+len*.46} ${68-decks*11}v-12M${x0+len*.42} ${68-decks*11-8}h18" stroke="#556" stroke-width="2"/><path d="M${x0} 68H${x0+len+8}Q${x0+len-8} 90 ${x0+len-30} 91H${x0+10}z" fill="${hull}"/><path d="M${x0+5} 77H${x0+len-6}" stroke="${trim}" stroke-width="2"/>`+Array.from({length:Math.floor(len/20)},(_,i)=>`<circle cx="${x0+22+i*16}" cy="83" r="1.800" fill="#56829f"/>`).join('');
  }
  return `<svg class="craft water" viewBox="0 0 220 108" aria-hidden="true">${g}<path d="M0 93q14-6 28 0t28 0 28 0 28 0 28 0 28 0 28 0 28 0V108H0z" fill="#2f7196"/></svg>`;
}
const fleetArt = m => m.kind==='air' ? planeArt(m) : yachtArt(m);

/* collection pieces */
function pieceArt(set, i){
  const r=seeded(hashStr(set)+i*97+5), hue=Math.floor(r()*360), rar=SETS[set].items[i].r;
  if (set==='coins'){
    const metal=rar<=1?['#c98b5c','#8d5a36']:rar<=2?['#d8dbe0','#8d939c']:['#f1cd68','#a97f1f'];
    const motif=['<path d="M32 17l4.500 10 11 1-8.500 7 3 11-10-6-10 6 3-11-8.500-7 11-1z"/>','<path d="M18 42l14-24 14 24z"/>','<circle cx="32" cy="28" r="8"/><path d="M19 47q13-16 26 0z"/>','<path d="M32 17v30M22 25h20M20 38q12 14 24 0"/>','<path d="M20 40V26l6 6 6-12 6 12 6-6v14z"/>'][Math.floor(r()*5)];
    return `<svg class="piece" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="${metal[0]}" stroke="${metal[1]}" stroke-width="3"/><circle cx="32" cy="32" r="23" fill="none" stroke="${metal[1]}" stroke-dasharray="2 3"/><g fill="${metal[1]}" stroke="${metal[1]}" stroke-width="2" stroke-linejoin="round">${motif}</g></svg>`;
  }
  if (set==='stamps') return `<svg class="piece" viewBox="0 0 64 64"><rect x="9" y="5" width="46" height="54" fill="#f6f0de"/><rect x="9" y="5" width="46" height="54" fill="none" stroke="var(--panel)" stroke-width="5" stroke-dasharray="0 6" stroke-linecap="round"/><rect x="15" y="11" width="34" height="36" fill="hsl(${hue} 45% 45%)"/><circle cx="${22+r()*20}" cy="${18+r()*8}" r="5" fill="#ffffffb0"/><path d="M15 47L${24+r()*8} ${26+r()*10}L${36+r()*4} 40L${42+r()*4} ${30+r()*8}L49 47z" fill="hsl(${(hue+140)%360} 35% 28%)"/><text x="32" y="55" text-anchor="middle" font-size="7" font-weight="700" fill="#5b5140">${1+Math.floor(r()*24)}¢</text></svg>`;
  if (set==='jewels'){
    const c=`hsl(${hue} 68% 52%)`, cut=Math.floor(r()*3);
    const gem=cut===0?'M20 20h24l10 12-22 26-22-26z':cut===1?'M32 8l18 14v22L32 58 14 44V22z':'M32 8q22 22 18 34a19 17 0 01-36 0q-4-12 18-34z';
    return `<svg class="piece" viewBox="0 0 64 64"><path d="${gem}" fill="${c}"/><path d="${gem}" fill="#fff" opacity=".35" transform="translate(32 33) scale(.55) translate(-32 -33)"/><path d="M32 12L24 33l8 22 9-22zM12 31h40" stroke="#ffffff80" fill="none"/>${rar>=4?'<path d="M50 8l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#f7e3a1"/>':''}</svg>`;
  }
  const sky=`hsl(${hue} 45% ${30+r()*40}%)`, kind=Math.floor(r()*3); let art;
  if (kind===0) art=`<rect x="9" y="9" width="46" height="46" fill="${sky}"/><circle cx="${20+r()*24}" cy="${20+r()*10}" r="${4+r()*5}" fill="hsl(${(hue+60)%360} 80% 72%)"/><path d="M9 ${38+r()*6}Q24 ${24+r()*12} 34 40T55 ${34+r()*8}V55H9z" fill="hsl(${(hue+150)%360} 35% 32%)"/><path d="M9 48q20-8 46 0v7H9z" fill="hsl(${(hue+200)%360} 35% 22%)"/>`;
  else if (kind===1) art=`<rect x="9" y="9" width="46" height="46" fill="#e9e1cf"/>`+Array.from({length:7},()=>`<rect x="${10+r()*30}" y="${10+r()*30}" width="${6+r()*18}" height="${6+r()*18}" fill="hsl(${(hue+Math.floor(r()*3)*120)%360} 60% 48%)" opacity=".85"/>`).join('');
  else art=`<rect x="9" y="9" width="46" height="46" fill="${sky}"/><circle cx="32" cy="27" r="9" fill="#d9b194"/><path d="M16 55q2-20 16-20t16 20z" fill="hsl(${(hue+180)%360} 40% 28%)"/><path d="M22 25q2-14 14-11t6 15q-4-9-20-4z" fill="#3a2b22"/>`;
  return `<svg class="piece" viewBox="0 0 64 64"><rect x="3" y="3" width="58" height="58" fill="#b8924a"/><rect x="6" y="6" width="52" height="52" fill="#6d5326"/>${art}</svg>`;
}
const SET_ICON = k => k==='retro' ? carArt(CARS.find(c=>c.cls==='Classic'),'#e9e6df') : k==='unique' ? '<svg class="piece" viewBox="0 0 64 64"><path d="M16 6h32v52l-16-12-16 12z" fill="#5b46b8"/><path d="M32 15l4 9 10 1-8 7 3 10-9-5-9 5 3-10-8-7 10-1z" fill="#e9e7f5"/></svg>' : pieceArt(k, {coins:9,stamps:5,jewels:6,paintings:5}[k]);
const medalArt = on => `<svg class="piece" viewBox="0 0 64 64" style="${on?'':'filter:grayscale(1);opacity:.4'}"><path d="M20 34v26l12-8 12 8V34z" fill="#a83a4e"/><circle cx="32" cy="26" r="22" fill="#e8bd4d" stroke="#9c7417" stroke-width="3"/><path d="M32 13l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#9c7417"/></svg>`;

/* ---------- My World: garage, hangar, marina, residence ---------- */
V.things={render(w){
  const sec=w.view.sec||'home', h=home(); let body='';
  if (sec==='home'){
    const places=[['garage','Garage',S.cars.length, S.cars.length?carArt(CARS[S.cars.at(-1).model],S.cars.at(-1).color):carArt(CARS[4],'#59636e')],['hangar','Hangar',fleetOf('air').length, planeArt(FLEET.air[fleetOf('air').at(-1)?.model??9])],['marina','Marina',fleetOf('sea').length, yachtArt(FLEET.sea[fleetOf('sea').at(-1)?.model??10])]];
    const tierBars=UPGRADE_TIERS.map((n,t)=>`<span><small>${n}</small>${meter(UPGRADES.filter(u=>u.tier===t&&hasUpgrade(u.id)).length/4,'t'+t)}</span>`).join('');
    body=`<div class="places">${places.map(([k,n,c,art])=>`<button class="place" data-a="view" data-p="${w.id}|sec|${k}">${art}<b>${n}</b><small>${c?c+' owned':'Empty'}</small></button>`).join('')}</div>
     <div class="row wrap center">${btn('Car showroom','open',['cars'],'',S.apps.cars?'':'Unlocks at $3,000')}${btn('Aircraft shop','view',[w.id,'sec','airshop'])}${btn('Yacht shop','view',[w.id,'sec','seashop'])}</div>
     <button class="residence" data-a="view" data-p="${w.id}|sec|residence">${houseArt({room:'studio',studioapt:'studio',loft:'fourplex',bungalow:'house',townhome:'duplex',penthouse:'office',villa:'villa',mansion:'mansion',estate:'mansion',island:'villa'}[h.id], 12)}<span><b>Residence</b><small>${h.name}</small><span class="tiers">${tierBars}</span><strong>${h.price?money(homeValue()+upgradeValue(),true):'Renting'}</strong></span></button>
     <div class="stats">${stat('Prestige',prestige())}${stat('Weekly cost of this lifestyle',money(fleetWeekly()+sum(S.cars,carWeekly),true))}</div>`;
  } else if (sec==='garage'){
    body=S.cars.length?`<div class="cards cars">${S.cars.map(o=>{const c=CARS[o.model]; return `<article class="card">${carArt(c,o.color)}<h4>${c.make} ${c.model}</h4><small>${c.cls} · ${c.hp} hp · prestige ${c.prestige} · worth ${money(carValue(o),true)}</small></article>`;}).join('')}</div><p>${link('Paint or sell cars in MotorLot','open',['cars'])}</p>`:empty('Your garage is empty.', S.apps.cars?btn('Visit the car showroom','open',['cars'],'primary'):'The car showroom opens at $3,000 net worth.');
  } else if (sec==='hangar'||sec==='marina'){
    const kind=sec==='hangar'?'air':'sea', mine=fleetOf(kind), b=BERTHS[kind][S.berth[kind]];
    body=`<p><b>${b.name}</b> · ${mine.length}/${b.cap} used · ${money(b.rent*cpi(),true)}/wk</p>
     ${mine.length?`<div class="cards">${mine.map(o=>{const m=FLEET[kind][o.model]; return `<article class="card">${fleetArt(m)}<h4>${m.name}</h4><small>${m.specs}</small><small>Worth ${money(fleetValue(o),true)} · ${money(m.upkeep*cpi(),true)}/wk</small>${btn('Sell','sellfleet',[o.id])}</article>`;}).join('')}</div>`:empty(kind==='air'?'No aircraft yet.':'No boats yet.', btn(kind==='air'?'Browse aircraft':'Browse yachts','view',[w.id,'sec',kind+'shop'],'primary'))}
     <h3>Space</h3><div class="scrollx"><table class="tbl"><tbody>${BERTHS[kind].map((x,n)=>`<tr><td>${x.name}</td><td>${x.cap} ${kind==='air'?'aircraft':'boats'}</td><td class="num">${money(x.rent*cpi())}/wk</td><td>${S.berth[kind]===n?'<span class="pill">Current</span>':btn('Switch','berth',[kind,n])}</td></tr>`).join('')}</tbody></table></div>`;
  } else if (sec==='airshop'||sec==='seashop'){
    const kind=sec.slice(0,3), classes=['All',...new Set(FLEET[kind].map(m=>m.cls))], cl=w.view['f'+kind]||'All';
    body=`<div class="chips">${classes.map(x=>`<button class="chip ${x===cl?'on':''}" data-a="view" data-p="${w.id}|f${kind}|${x}">${x}</button>`).join('')}</div><div class="cards">${FLEET[kind].filter(m=>cl==='All'||m.cls===cl).slice().sort((a,b)=>a.price-b.price).map(m=>`<article class="card">${fleetArt(m)}<small class="eyebrow">${m.cls}</small><h4>${m.name}</h4><small>${m.specs}</small><small>${money(m.upkeep*cpi(),true)}/wk to run · prestige ${m.prestige}</small><div class="row between"><b class="price">${money(fleetPrice(kind,m.i),true)}</b>${btn('Buy','buyfleet',[kind,m.i],'primary')}</div></article>`).join('')}</div>`;
  } else {
    body=`<div class="row between wrap"><div><h3>${h.name}</h3><small>${h.desc}</small></div>${btn('Move house','go',['homes'])}</div>${!h.price?'<div class="notice">You rent this place. Buy a home on NestFinder to start upgrading it.</div>':''}
    ${UPGRADE_TIERS.map((n,t)=>`<h3>${n} <small>${UPGRADES.filter(u=>u.tier===t&&hasUpgrade(u.id)).length}/4</small></h3><div class="cards">${UPGRADES.filter(u=>u.tier===t).map(u=>`<article class="card ${hasUpgrade(u.id)?'current':''}"><h4>${u.name}</h4>${hasUpgrade(u.id)?'<span class="pill">Fitted</span>':h.price?`<div class="row between"><b>${money(upgradePrice(u),true)}</b>${btn('Fit','homeup',[u.id])}</div>`:'<small>Needs a home you own</small>'}</article>`).join('')}</div>`).join('')}<p class="muted">Upgrades add prestige. When you move, you recover only part of what you spent.</p>`;
  }
  const back = sec==='home' ? '' : link('← My World','view',[w.id,'sec','home']);
  return appHead({home:'My World',garage:'Garage',hangar:'Hangar',marina:'Marina',airshop:'Aircraft Shop',seashop:'Yacht Shop',residence:'Residence'}[sec], back)+`<div class="inner">${body}</div>`;
}};
A.berth=(k,n)=>setBerth(k,+n);
A.buyfleet=(k,i)=>{ const m=FLEET[k][+i]; ask(`Buy the ${m.name} for ${money(fleetPrice(k,+i))}? It costs ${money(m.upkeep*cpi())} a week to run.`,'Buy it','buyfleetok',[k,i]); };
A.buyfleetok=(k,i)=>buyFleet(k,+i);
A.sellfleet=id=>{ const o=S.fleet.find(x=>x.id===+id); ask(`Sell the ${FLEET[o.kind][o.model].name} for about ${money(fleetValue(o)*.93)}?`,'Sell','sellfleetok',[id]); };
A.sellfleetok=id=>sellFleet(+id);
A.homeup=id=>buyUpgrade(id);

/* ---------- Collections ---------- */
V.collect={render(w){
  const sec=w.view.cs||'all';
  if (sec==='all'){
    const tiles=[...Object.entries(SETS).map(([k,s])=>[k,s.name,setCount(k),s.items.length]),['retro','Retro cars',classicCount(),CLASSICS().length],['unique','Unique items',Object.keys(S.uniques).length,UNIQUES.length]];
    return appHead('Collections',`<span class="muted">Collection prestige ${collectionPrestige()}</span>`)+`<div class="inner"><div class="sets">${tiles.map(([k,n,c,t])=>`<button class="settile" data-a="view" data-p="${w.id}|cs|${k}">${SET_ICON(k)}<b>${n}</b><small>${c} of ${t}</small>${meter(c/t)}</button>`).join('')}</div>
     <button class="insig" data-a="view" data-p="${w.id}|cs|insignia">${medalArt(true)}<span><b>Insignia</b><small>${Object.keys(S.insignia).length} of ${INSIGNIA.length}</small></span></button>
     <p class="muted">One-off art and curios are sold separately by the ${S.apps.auction?link('Gavel & Vale auction house','open',['auction']):'Gavel & Vale auction house (opens at $18,000)'}.</p></div>`;
  }
  const back=link('← All collections','view',[w.id,'cs','all']); let title, body;
  if (SETS[sec]){
    const s=SETS[sec], tray=S.trays[sec]||[]; title=`${s.name} · ${setCount(sec)} of ${s.items.length}`;
    body=`<h3>On the dealer’s tray this week</h3>${tray.length?`<div class="pieces">${tray.map(t=>`<article class="card pc">${pieceArt(sec,t.i)}<h4>${s.items[t.i].n}</h4><small>${'◆'.repeat(s.items[t.i].r)}</small><b>${money(piecePrice(sec,t.i,t.mark),true)}</b>${btn('Buy','buypiece',[sec,t.i],'primary')}</article>`).join('')}</div>`:empty('Nothing suitable this week.','Dealers show rarer pieces as your net worth grows. The tray changes every Monday.')}
    <h3>Your album</h3><div class="pieces">${s.items.map((it,i)=>{const p=ownedPiece(sec,i); return p?`<article class="card pc">${pieceArt(sec,i)}<h4>${it.n}</h4><small>Worth ${money(pieceValue(sec,i),true)}</small>${link('Sell','sellpiece',[sec,i])}</article>`:`<article class="card pc missing"><span class="qm">?</span><h4>${it.n}</h4><small>${'◆'.repeat(it.r)}</small></article>`;}).join('')}</div>`;
  } else if (sec==='retro'){
    title=`Retro cars · ${classicCount()} of ${CLASSICS().length}`;
    body=`<p class="muted">Own every classic at once to earn the insignia. Buy them in MotorLot and give yourself somewhere to park them.</p><div class="cards cars">${CLASSICS().slice().sort((a,b)=>a.price-b.price).map(c=>{const has=S.cars.some(o=>o.model===c.i); return `<article class="card ${has?'current':'missing'}">${carArt(c, has?S.cars.find(o=>o.model===c.i).color:'#7b8289')}<h4>${c.make} ${c.model}</h4><small>${has?'In your garage':money(carAsk(c.i,true),true)}</small></article>`;}).join('')}</div>`;
  } else if (sec==='unique'){
    title='Unique items'; body=`<p class="muted">These can’t be bought.</p><div class="pieces">${UNIQUES.map(u=>`<article class="card pc ${S.uniques[u.id]?'':'missing'}">${S.uniques[u.id]?SET_ICON('unique'):'<span class="qm">?</span>'}<h4>${S.uniques[u.id]?u.name:'Not yet earned'}</h4><small>${u.how}</small></article>`).join('')}</div>`;
  } else {
    title='Insignia'; body=`<div class="pieces">${INSIGNIA.map(m=>`<article class="card pc ${S.insignia[m.id]?'':'missing'}">${medalArt(!!S.insignia[m.id])}<h4>${m.name}</h4><small>${S.insignia[m.id]?'Awarded '+dateStr(S.insignia[m.id]):'Complete the '+(m.id==='retro'?'retro car':SETS[m.id].name.toLowerCase())+' set'}</small></article>`).join('')}</div>`;
  }
  return appHead(title, back)+`<div class="inner">${body}</div>`;
}};
A.buypiece=(s,i)=>buyPiece(s,+i);
A.sellpiece=(s,i)=>ask(`Sell “${SETS[s].items[+i].n}” back to a dealer for about ${money(pieceValue(s,+i)*.8)}?`,'Sell','sellpieceok',[s,i]);
A.sellpieceok=(s,i)=>sellPiece(s,+i);
