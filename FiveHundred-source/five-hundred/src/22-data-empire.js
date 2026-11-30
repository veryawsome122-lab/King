/* ===== DATA: businesses, property, cars, homes, luxury =====
   BUSINESS ECONOMICS are calibrated from a few readable numbers:
     cost    start-up cost of the first location
     ret     weekly operating profit of a mature, well-run location, as a share of cost
     margin  operating margin on revenue at that point
     cogs    cost of goods, share of revenue          wage  weekly pay per employee
     staff   employees a mature location needs        ownerH hours/day it eats without a manager
   Small businesses return far more per dollar than big ones. That is the main brake on runaway wealth. */
const BIZ_ROWS = [
 // id, name, group, cost, ret, margin, cogs, staff, wage, ownerH, maxLoc, ramp(weeks), volatility, multiple, minNW, unit, price, blurb
 ['vending','Vending machine route','Street',900,.085,.46,.38,0,0,.5,12,6,.10,1.1,0,'sales',2.25,'Machines in laundromats and lobbies. Low effort, low ceiling per route.'],
 ['lawn','Lawn & yard care crew','Services',1600,.11,.34,.08,1,330,2,6,10,.14,1.1,0,'visits',48,'Seasonal and weather-dependent. Cheap to start.'],
 ['pod','Print-on-demand shop','Online',700,.07,.22,.55,0,0,1,5,14,.35,1.2,0,'orders',26,'No inventory. Sales swing with trends and ad spend.'],
 ['detailing','Mobile car detailing','Services',3200,.085,.33,.10,2,420,2,6,12,.15,1.3,2000,'cars',120,'Reputation travels fast, good or bad.'],
 ['coffee','Coffee cart','Food',6500,.068,.28,.27,1,430,3,8,10,.18,1.4,4000,'cups',5,'Great mornings, dead rainy days.'],
 ['cleaning','Home cleaning service','Services',9000,.06,.26,.09,4,450,2.5,10,16,.10,1.7,7000,'cleans',135,'Labour heavy. Your staff are the product.'],
 ['ecom','Online retail brand','Online',14000,.055,.19,.46,2,640,2.5,8,22,.30,1.9,9000,'orders',54,'Stock, shipping and ads. Margins live or die on marketing.'],
 ['foodtruck','Food truck','Food',48000,.046,.19,.31,3,520,4,6,14,.24,1.8,25000,'meals',13,'High energy, breakdowns included.'],
 ['laundry','Laundromat','Services',95000,.028,.33,.06,2,470,1.5,10,20,.07,3.1,45000,'loads',7,'Slow and steady. Machines wear out.'],
 ['channel','Media channel studio','Media',22000,.04,.30,.05,2,820,3,4,40,.40,1.8,15000,'thousand views',9,'Takes ages to build an audience. Then ad rates rise and fall.'],
 ['cafe','Neighbourhood café','Food',140000,.033,.16,.30,7,500,4,12,26,.18,2.6,70000,'tickets',11,'Rent and wages never take a day off.'],
 ['boutique','Retail boutique','Retail',180000,.029,.15,.48,5,540,3,15,26,.22,2.4,90000,'sales',62,'Inventory risk. Fashion moves.'],
 ['restaurant','Full-service restaurant','Food',420000,.03,.13,.31,18,590,4,15,36,.25,2.6,200000,'covers',34,'The classic way to lose money. Or build a chain.'],
 ['autoshop','Auto repair garage','Services',360000,.028,.22,.28,7,860,3,10,28,.12,3.0,170000,'jobs',390,'Skilled mechanics are hard to keep.'],
 ['gym','Fitness club','Services',650000,.025,.24,.05,11,620,2.5,20,40,.11,3.5,300000,'visits',14,'Members sign up in waves and drift away.'],
 ['saas','Software company','Tech',250000,.036,.27,.14,5,1900,4,3,60,.30,4.4,150000,'subscriptions',29,'Burns cash for a long time. Valuable if it works.'],
 ['carwash','Express car wash','Services',1100000,.022,.36,.09,6,540,1.5,18,30,.13,3.6,500000,'washes',16,'Capital heavy, high margin, weather sensitive.'],
 ['trucking','Trucking company','Transport',1900000,.0205,.14,.38,22,1250,4,8,30,.22,3.0,900000,'loads',1450,'Fuel prices can erase your margin overnight.'],
 ['construction','Construction firm','Construction',3200000,.02,.12,.46,34,1300,4,6,40,.30,2.8,1500000,'project units',8800,'Feast or famine with the property cycle.'],
 ['brewery','Craft brewery','Manufacturing',4500000,.018,.19,.27,26,900,3,8,52,.18,3.4,2200000,'cases',38,'Long payback, loyal fans.'],
 ['factory','Consumer goods factory','Manufacturing',14000000,.0155,.16,.50,110,980,3,10,60,.18,3.8,6000000,'units',19,'Scale economics and union talks.'],
 ['hotel','Hotel','Hospitality',26000000,.0126,.25,.10,85,720,2,25,52,.20,4.3,11000000,'room nights',190,'Travel booms and busts hit hard.'],
 ['medianet','Media network','Media',55000000,.012,.22,.12,160,2100,4,4,80,.30,4.5,25000000,'ad blocks',900,'Influence is expensive.'],
 ['logistics','Logistics network','Transport',120000000,.011,.11,.44,700,1150,3,12,70,.16,4.2,50000000,'shipments',46,'A backbone business with thin margins.'],
 ['techco','Platform tech company','Tech',300000000,.011,.26,.14,450,3100,4,5,110,.34,6.0,130000000,'seats',60,'Enormous upside, brutal competition.'],
 ['airline','Regional airline','Transport',900000000,.0082,.09,.46,1600,1500,4,6,80,.38,3.6,400000000,'passengers',210,'A famous way to turn billions into millions.'],
 ['chipfab','Semiconductor foundry','Manufacturing',3500000000,.0075,.28,.30,3000,2400,4,6,130,.28,5.2,1500000000,'wafers',6200,'Takes years and nerves of steel.'],
 ['space','Orbital launch company','Aerospace',12000000000,.0065,.17,.35,5200,2900,4,4,156,.45,5.5,5000000000,'payload slots',2400000,'The frontier. Failures are spectacular.'],
];
const BIZ = {};
for (const r of BIZ_ROWS){
  const [id,name,group,cost,ret,margin,cogs,staff,wage,ownerH,maxLoc,ramp,vol,multiple,minNW,unit,price,blurb]=r;
  const profit = cost*ret;
  const wages = staff*wage*1.09;                       // incl. payroll tax
  /* revenue must be big enough to carry the payroll */
  const rev = Math.max(profit/margin, (profit+wages)/(1-cogs-.04-.07), wages*2.1/(1-cogs));
  const baseAds = rev*.04;
  let fixed = rev - rev*cogs - wages - baseAds - profit; // rent, utilities, upkeep
  BIZ[id] = {id,name,group,cost,ret,margin,cogs,staff,wage,ownerH,maxLoc,ramp,vol,multiple,minNW,unit,price,blurb,rev,baseAds,
    fixed:Math.max(rev*.03,fixed), demand:rev/price};
}
const MANAGER_NOTE = 'A manager runs day-to-day operations so the business stops eating your hours.';

/* ---------- Property ---------- */
const HOODS = [
 {id:'eastgate',name:'Eastgate',desc:'Cheap, high rent for the price, more trouble.',px:.75,yld:1.22,app:.020,risk:1.5},
 {id:'cole',name:'Cole Street',desc:'Up and coming. Might arrive, might not.',px:.95,yld:1.06,app:.045,risk:1.15},
 {id:'mosswood',name:'Mosswood',desc:'Quiet family streets.',px:1.15,yld:.94,app:.032,risk:.8},
 {id:'harbor',name:'Harbor District',desc:'Expensive and prized. Low yield, steady demand.',px:1.7,yld:.8,app:.038,risk:.7},
];
/* [id,name,base price, gross annual rent yield, repair risk, minNW, commercial] */
const PROP_TYPES = [
 {id:'parking',name:'Parking space',price:14000,yld:.095,risk:.2,min:6000},
 {id:'studio',name:'Studio condo',price:68000,yld:.098,risk:.6,min:8000},
 {id:'house',name:'Two-bed house',price:165000,yld:.092,risk:1,min:25000},
 {id:'duplex',name:'Duplex',price:260000,yld:.101,risk:1.2,min:50000},
 {id:'fourplex',name:'Fourplex',price:490000,yld:.103,risk:1.4,min:110000},
 {id:'shopunit',name:'Retail storefront',price:620000,yld:.100,risk:.8,min:160000,com:true},
 {id:'warehouse',name:'Light-industrial warehouse',price:1600000,yld:.096,risk:.8,min:450000,com:true},
 {id:'apartments',name:'24-unit apartment building',price:3900000,yld:.093,risk:1.3,min:1000000},
 {id:'strip',name:'Shopping plaza',price:11000000,yld:.092,risk:1,min:3000000,com:true},
 {id:'complex',name:'Apartment complex',price:34000000,yld:.087,risk:1.2,min:9000000},
 {id:'office',name:'Downtown office tower',price:145000000,yld:.088,risk:1,min:40000000,com:true},
 {id:'district',name:'Mixed-use city block',price:620000000,yld:.080,risk:1,min:180000000,com:true},
];
const STREETS=['Alder','Birch','Canal','Dunmore','Elm','Foundry','Garnet','Hollis','Ivy','Juniper','Kestrel','Lantern','Mill','Nettle','Orchard','Poplar','Quarry','Rowan','Sable','Thistle'];
/* ground-up development: buy a plot, pay to build, wait, then sell or rent */
const PROJECTS = [
 {id:'tiny',name:'Backyard cottage',land:45000,build:70000,weeks:14,out:'studio',value:132000,min:60000},
 {id:'spec',name:'Spec house',land:90000,build:190000,weeks:26,out:'house',value:342000,min:180000},
 {id:'town',name:'Townhome fourplex',land:230000,build:520000,weeks:40,out:'fourplex',value:925000,min:450000},
 {id:'mid',name:'Mid-rise apartments',land:1300000,build:3600000,weeks:70,out:'apartments',value:6050000,min:2500000},
 {id:'tower',name:'Residential tower',land:18000000,build:62000000,weeks:130,out:'complex',value:99000000,min:35000000},
];

/* ---------- Homes (where you live) ---------- */
const HOMES = [
 {id:'room',name:'Rented room',price:0,rent:85,upkeep:0,prestige:0,garage:1,desc:'A mattress, a desk and a very old computer.'},
 {id:'studioapt',name:'Studio apartment (rent)',price:0,rent:240,upkeep:0,prestige:3,garage:1,desc:'Your own front door. +0.5 hour a day (shorter commute).',hours:.5},
 {id:'loft',name:'Downtown loft (rent)',price:0,rent:620,upkeep:0,prestige:10,garage:2,desc:'+1 hour a day.',hours:1},
 {id:'bungalow',name:'Mosswood bungalow',price:285000,rent:0,upkeep:150,prestige:14,garage:2,desc:'Your first home.',hours:.5},
 {id:'townhome',name:'Harbor townhouse',price:760000,rent:0,upkeep:420,prestige:28,garage:3,desc:'Three floors by the water.',hours:1},
 {id:'penthouse',name:'Skyline penthouse',price:3400000,rent:0,upkeep:2100,prestige:60,garage:4,desc:'The whole city at your feet.',hours:1},
 {id:'villa',name:'Hillside modern villa',price:8800000,rent:0,upkeep:5200,prestige:100,garage:10,desc:'Glass, stone, infinity pool.',hours:1.5},
 {id:'mansion',name:'Ravenscroft mansion',price:27000000,rent:0,upkeep:17000,prestige:190,garage:20,desc:'Staff quarters and a gallery wing.',hours:1.5},
 {id:'estate',name:'Cliffside estate',price:95000000,rent:0,upkeep:62000,prestige:380,garage:50,desc:'Private cove and helipad.',hours:2},
 {id:'island',name:'Private island compound',price:420000000,rent:0,upkeep:240000,prestige:850,garage:150,desc:'Your own coastline.',hours:2},
];

/* ---------- Cars: [make, model, class, base price, hp, 0-60 s, top mph, rarity 1-5, value trend/yr] ---------- */
const CAR_ROWS = [
 ['Pallas','Dart 1.2 (rough)','Beater',1400,74,14.8,96,1,-.06],['Hoshi','Kei Runner','Beater',2200,63,15.9,88,1,-.05],['Bramford','Estate LX (high miles)','Beater',2900,115,11.9,112,1,-.07],['Vantor','Pickup 150, faded','Beater',4300,160,10.8,104,1,-.04],
 ['Hoshi','Civetta','Economy',9800,132,9.6,118,1,-.09],['Pallas','Dart GT','Economy',14500,158,8.4,127,1,-.10],['Kovra','Niva Trail','Economy',16900,148,9.8,112,1,-.08],['Lumen','e-Pod','Economy',23500,170,7.9,105,1,-.13],['Hoshi','Meridian','Sedan',27500,203,7.4,130,1,-.11],['Bramford','Regent 2.0','Sedan',31000,228,6.9,138,1,-.12],
 ['Vantor','Ranger Crew','Truck',38500,290,7.1,112,1,-.07],['Vantor','Titan HD','Truck',62000,430,6.2,115,1,-.07],['Kovra','Basalt 4x4','SUV',44000,276,7.0,118,2,-.07],['Aurel','Corsa SUV','SUV',56500,335,5.6,148,2,-.12],['Bramford','Highland','SUV',89000,395,5.3,140,2,-.10],['Wexley','Moorland Autograph','SUV',138000,523,4.4,155,3,-.11],
 ['Lumen','Arc Sedan','Electric',46000,346,4.9,145,1,-.14],['Lumen','Arc Plaid-line','Electric',92000,680,3.0,175,2,-.14],['Volari','Halo GT-E','Electric',168000,760,2.6,171,3,-.13],
 ['Hoshi','Kitsune S','Sports',33500,276,5.5,150,2,-.05],['Pallas','Spider 2.0','Sports',29000,181,6.4,134,2,-.06],['Raiden','RX Hachi','Sports',41000,300,5.0,155,2,-.03],['Stallard','Bronco-Kick V8','Muscle',47500,480,4.3,163,2,-.07],['Stallard','Warhorse SRT','Muscle',86000,717,3.6,196,3,-.04],['Aurel','Vento Coupé','Sports',64000,382,4.1,174,2,-.11],['Kaltner','K3 Alpine','Sports',72000,379,4.0,182,2,-.04],['Kaltner','K9 Turbo','Sports',214000,640,2.7,205,3,-.02],['Raiden','GT-Zero','Sports',121000,565,2.9,196,3,.01],
 ['Aurel','Imperia','Luxury',99000,429,4.8,155,2,-.14],['Wexley','Sovereign','Luxury',176000,493,4.6,168,3,-.12],['Montclair','Seraph','Luxury',365000,563,5.0,155,4,-.07],['Montclair','Seraph Long','Luxury',468000,563,5.1,155,4,-.06],['Montclair','Wraithwood Coachbuilt','Luxury',1250000,591,4.8,160,5,.01],['Wexley','Crown Phaeton','Luxury',298000,626,3.8,198,4,-.09],['Montclair','Dawnbreak Cabriolet','Luxury',520000,593,4.9,155,4,-.05],['Maravel','GT Monaco','Grand Tourer',238000,630,3.3,202,3,-.08],['Maravel','Superleggera','Grand Tourer',335000,715,3.1,211,4,-.05],
 ['Ferrano','Sprint 296','Supercar',328000,819,2.8,205,4,-.03],['Ferrano','Tempesta','Supercar',455000,986,2.4,211,4,.0],['Toro Vero','Huracan Blu','Supercar',262000,610,2.9,202,3,-.05],['Toro Vero','Revolto','Supercar',610000,1001,2.5,217,4,.0],['Macran','720R','Supercar',305000,710,2.7,212,3,-.07],['Macran','Artemis','Supercar',248000,671,3.0,205,3,-.08],['Ferrano','Competizione','Supercar',890000,819,2.8,211,5,.05],['Toro Vero','Sterrato Rally','Supercar',320000,601,3.4,162,4,-.01],['Kaltner','GT3 Ring Edition','Supercar',385000,518,3.0,196,4,.04],['Macran','Longtail 765','Supercar',560000,755,2.6,205,5,.02],
 ['Koenig & Ahl','Jesper Absolute','Hypercar',3400000,1600,2.4,300,5,.05],['Bellamont','Chiron-nuit','Hypercar',3900000,1500,2.3,261,5,.04],['Bellamont','Tourbillon One','Hypercar',4600000,1775,2.0,276,5,.05],['Pagane','Utopia','Hypercar',2900000,852,2.8,218,5,.06],['Rimora','Never-still','Hypercar',2400000,1888,1.8,258,5,-.02],['Ferrano','La Corona','Hypercar',5200000,949,2.4,217,5,.07],['Macran','P-One','Hypercar',2100000,903,2.7,217,5,.04],['Aurel','Project Valhall','Hypercar',3100000,1160,2.5,225,5,.03],['Gordon Mayfield','T.50-S','Hypercar',3700000,654,2.8,226,5,.06],
 ['Pallas','Dart 500 (1971)','Classic',24000,40,22,84,3,.05],['Stallard','Fastback 390 (1968)','Classic',98000,320,6.5,130,3,.05],['Kaltner','911-pattern 2.7 RS (1973)','Classic',640000,207,5.8,152,5,.06],['Hoshi','2000 Tourer (1969)','Classic',860000,148,8.4,137,5,.06],['Aurel','DB-Argent (1964)','Classic',990000,282,7.1,145,5,.05],['Toro Vero','Miura-style SV (1972)','Classic',2800000,380,5.8,180,5,.07],['Ferrano','250 Berlinetta (1961)','Classic',9800000,280,6.1,168,5,.07],['Ferrano','250 Competition (1963)','Classic',52000000,300,5.4,174,5,.075],['Bellamont','Atlantic Coupé (1937)','Classic',44000000,200,10,125,5,.07],['Mercer-Benning','300 Gullwing (1955)','Classic',1750000,215,8.5,161,5,.06],
 ['Raiden','Supra-Kai A80 (1997)','Classic',118000,320,4.6,155,4,.06],['Hoshi','NSX-pattern (1992)','Classic',135000,270,5.2,168,4,.05],
];
const CARS = CAR_ROWS.map((r,i)=>{ const [make,model,cls,price,hp,accel,top,rarity,trend]=r;
  const prestige = Math.max(1, Math.round(Math.pow(price/1000, .62) * (.6+rarity*.2) * (cls==='Beater'?.4:1)));
  return {i,make,model,cls,price,hp,accel,top,rarity,trend,prestige}; });
const CAR_COLORS = ['#c0392b','#2c5f8a','#e0a526','#2f7d5b','#8e8f94','#1d1f24','#e9e6df','#6b3fa0','#d96c2c','#3aa6a0'];

/* ---------- Luxury & lifestyle: resale = fraction of price recovered ---------- */
const LUXURY_ROWS = [
 ['bike_lux','Hand-built city bicycle','Everyday',2800,.55,0,2],['wardrobe','Tailored wardrobe','Everyday',6500,.15,0,4],['hifi','Listening-room hi-fi','Everyday',12000,.5,0,5],['trip1','Two weeks in the Lantern Isles','Experiences',8500,0,0,5],
 ['w1','Maison Aubert field watch','Watches',7200,.8,0,6],['w2','Aubert Nautic, steel','Watches',38000,.92,0,15],['w3','Valmont tourbillon','Watches',260000,.82,0,45],['w4','Valmont grand complication','Watches',1900000,.9,0,130],
 ['j1','Signature diamond necklace','Jewels',85000,.62,0,22],['j2','Emerald parure','Jewels',640000,.7,0,68],
 ['trip2','Round-the-world sabbatical','Experiences',140000,0,0,35],['trip3','Seat on a suborbital flight','Experiences',900000,0,0,120],['gala','Host the Harbor Gala','Experiences',2500000,0,0,160],
 ['team1','Minor-league hockey team','Trophy',14000000,.85,45000,260],['vine','Hillside vineyard','Trophy',9000000,.85,11000,170],['team2','Top-flight football club','Trophy',1800000000,.9,2400000,2600],
 ['phil1','Fund a library wing','Giving',250000,0,0,55],['phil2','Endow a scholarship fund','Giving',5000000,0,0,260],['phil3','Build a children’s hospital','Giving',180000000,0,0,1500],['phil4','Launch a global foundation','Giving',2500000000,0,0,6000],
];
const LUXURY = {}; for (const [id,name,cat,price,resale,upkeep,prestige] of LUXURY_ROWS) LUXURY[id]={id,name,cat,price,resale,upkeep,prestige,repeat:cat==='Experiences'};
