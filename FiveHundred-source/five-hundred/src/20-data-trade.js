/* ===== DATA: marketplace goods, work, shop ===== */
/* [id, name, category, base resale value, size (storage units), flags]
   flags: e=electronic (may be dead), f=fakeable, r=repairable/cleanable */
const ITEM_ROWS = [
 ['paper','Box of paperback novels','Books',24,1,''],['textbk','College textbook bundle','Books',70,1,''],['comics','Short box of 90s comics','Books',95,1,'r'],['firsted','Signed first-edition novel','Books',420,1,'f'],
 ['lamp','Brass desk lamp','Home',32,1,'er'],['mixer','Stand mixer','Home',165,1,'er'],['vacuum','Cordless vacuum','Home',130,1,'er'],['espresso','Home espresso machine','Home',290,1,'er'],['cast','Cast-iron skillet set','Home',55,1,'r'],['aircon','Portable air conditioner','Home',210,2,'er'],['sewing','Vintage sewing machine','Home',140,1,'er'],
 ['chair','Mesh office chair','Furniture',95,2,'r'],['desk','Sit-stand desk','Furniture',190,3,'er'],['dresser','Solid wood dresser','Furniture',230,4,'r'],['midcent','Mid-century lounge chair','Furniture',640,3,'rf'],['sofa','Leather sofa','Furniture',480,5,'r'],['aeron','Designer ergonomic chair','Furniture',560,2,'rf'],
 ['gameold','Retro game console','Games',85,1,'er'],['gamenew','Current-gen game console','Games',330,1,'e'],['cartridge','Lot of retro cartridges','Games',120,1,'f'],['handheld','Handheld gaming PC','Games',390,1,'e'],['boardg','Out-of-print board game','Games',75,1,''],['arcade','Arcade cabinet','Games',1150,5,'er'],
 ['earbuds','Wireless earbuds','Electronics',68,1,'ef'],['headph','Noise-cancelling headphones','Electronics',180,1,'ef'],['phone','Recent smartphone','Electronics',410,1,'ef'],['phoneold','Older smartphone','Electronics',110,1,'er'],['laptop','Used work laptop','Electronics',340,1,'er'],['gaminglap','Gaming laptop','Electronics',880,1,'er'],['tablet','Drawing tablet','Electronics',240,1,'e'],['gpu','Graphics card','Electronics',520,1,'ef'],['tv','55-inch television','Electronics',260,3,'e'],['drone','Camera drone','Electronics',470,1,'er'],['turntable','Hi-fi turntable','Electronics',230,1,'er'],['amp','Tube guitar amplifier','Electronics',690,2,'er'],
 ['dslr','Mirrorless camera body','Cameras',720,1,'ef'],['lens','Fast prime lens','Cameras',430,1,'f'],['filmcam','35mm film camera','Cameras',150,1,'r'],['rangefinder','Collectible rangefinder','Cameras',1650,1,'rf'],
 ['sneak','Limited sneakers','Fashion',240,1,'f'],['jacket','Vintage leather jacket','Fashion',130,1,'r'],['handbag','Designer handbag','Fashion',980,1,'fr'],['denim','Bundle of vintage denim','Fashion',90,1,''],['watchmid','Automatic dress watch','Fashion',520,1,'frq'],['watchlux','Luxury sport watch','Fashion',7800,1,'f'],
 ['drill','Cordless drill kit','Tools',90,1,'er'],['saw','Compound miter saw','Tools',175,2,'er'],['toolchest','Mechanic tool chest','Tools',410,3,'r'],['generator','Portable generator','Tools',520,3,'er'],['welder','MIG welder','Tools',610,2,'er'],
 ['bike','Commuter bicycle','Sports',170,3,'r'],['roadbike','Carbon road bike','Sports',1250,3,'rf'],['golf','Golf club set','Sports',280,2,''],['weights','Adjustable dumbbells','Sports',190,2,''],['kayak','Fishing kayak','Sports',590,5,'r'],['snowb','Snowboard and bindings','Sports',165,2,'r'],
 ['guitar','Electric guitar','Music',360,2,'rf'],['synth','Analog synthesizer','Music',940,2,'er'],['violin','Old violin','Music',310,1,'r'],['vintguitar','1960s electric guitar','Music',9400,2,'f'],
 ['cards','Binder of trading cards','Collectible',150,1,'f'],['gradedcard','Graded rookie card','Collectible',1350,1,'f'],['toysealed','Sealed vintage action figure','Collectible',380,1,'f'],['coins','Silver coin lot','Collectible',640,1,'f'],['poster','Original concert poster','Collectible',260,1,'f'],
];
const ITEMS = {}; for (const [id,name,cat,val,size,flags] of ITEM_ROWS) ITEMS[id]={id,name,cat,val,size,flags};
const MARKET_CATS = [...new Set(ITEM_ROWS.map(r=>r[2]))];
const CONDITIONS = [['For parts',.28],['Worn',.6],['Good',.85],['Very good',1],['Like new',1.18]];

const SELLERS = ['Dana K.','Marcus T.','Priya S.','OldAttic','Jules R.','Benny’s Garage','K. Okafor','Rosa M.','TheDeclutterer','Hal W.','Mina C.','Estate_Clearouts','Theo B.','Quinn A.','Lou P.','Sam Ortiz','NightOwlSales','Greta V.','Dev N.','Aunt Carol'];
const PITCH = {
  urgent:['Moving Saturday. Need it gone.','Rent is due, price reflects that.','Clearing out my storage unit this week.','Taking the first reasonable offer.'],
  clueless:['Found this in my uncle’s closet. No idea what it’s worth.','Not my thing. Just want the space back.','Came with the house.','My ex left it. Make it disappear.'],
  fair:['Used it for about a year. Works as it should.','Well looked after, from a smoke-free home.','Upgraded recently so selling the old one.','Pickup near the Eastgate library.'],
  firm:['I know what I have. No lowballs.','Price is firm. Do not ask.','Checked what these go for. This is fair.'],
  sketchy:['100% REAL trust me. Cash only, today only!!','Got a bunch of these. Don’t ask where from.','No returns no questions. Photos are of a similar one.','Too good a deal to explain. Hurry.'],
  untested:['Untested, sold as-is.','Don’t have the cable to check it.','It worked last time I tried. That was a while ago.'],
};
const BUYER_MAIL = ['Would you take a bit less?','I can pick up today if you meet me on price.','Cash ready. How flexible are you?'];

/* ---------- Work ---------- */
/* site: local (NeighborBoard) or free (TaskHarbor) */
const GIGS = [
 // local — [id,title,client,hours,pay,skill,minLvl,tool,desc,game]
 ['dogwalk','Walk two friendly dogs','The Pattersons',1.5,24,'labor',0,null,'Biscuit pulls. Waffle does not move. Good luck.'],
 ['yard','Rake and bag leaves','Mrs. Adeyemi',3,58,'labor',0,null,'Front and back yard. Bags provided.'],
 ['move','Help carry boxes to a truck','Ravi on Cole St.',4,96,'labor',0,null,'Second-floor walk-up. Lunch included.'],
 ['assemble','Assemble flat-pack furniture','Nadia F.',2.5,65,'labor',0,null,'One wardrobe, two nightstands, many tiny dowels.'],
 ['errand','Run errands for a neighbor','Mr. Lindqvist',2,34,'labor',0,null,'Pharmacy, post office, groceries.'],
 ['garage','Clear out a garage','The Moreno family',5,125,'labor',0,null,'Sort, haul, sweep. They may let you keep something.'],
 ['wifi','Fix a home Wi-Fi setup','Grandpa Wellesley',1.5,55,'tech',1,null,'The router is in the microwave cabinet. He has reasons.'],
 ['tutor','Tutor algebra for an hour','Parent on Fern Ave.',1.5,45,'writing',1,null,'A patient 13-year-old and a less patient parent.'],
 ['paint','Paint a bedroom','Corinne L.',6,190,'labor',2,'paintkit','Walls only. Needs your own rollers and drop cloths.'],
 ['wash','Pressure-wash a driveway','Duke’s Auto Shop',3,135,'labor',0,'washer','Needs your own pressure washer.'],
 ['wash2','Pressure-wash a storefront row','Maple Row Merchants',6,330,'labor',3,'washer','Five shop fronts before opening hours.'],
 ['detail','Detail a family minivan','Soo-jin P.',4,150,'labor',1,'detailkit','There are crackers in places crackers should not be.'],
 ['mow','Mow and edge a corner lot','Pastor Gil',2.5,75,'labor',0,'mower','Needs your own mower.'],
 ['pcrepair','Diagnose a dead desktop PC','Linh’s Bakery',3,140,'tech',3,'techkit','Their register system is down.'],
 ['handyman','Handyman half-day','Property Co-op',5,240,'labor',5,'toolset','Doors, drywall patches, a stubborn faucet.'],
 ['courier','Same-day courier run','QuickDrop dispatch',3,92,'labor',0,'car','Requires any car you own.'],
 ['airport','Airport pickup for an executive','Concierge desk',2.5,140,'business',2,'nicecar','Requires a car with prestige 25 or higher.'],
];
const FREELANCE = [
 ['entry','Enter receipts into a spreadsheet','Brightfold Accounting',2,28,'tech',0,null,'Sort a stack of receipts into the right columns.','sort'],
 ['tag','Tag product photos','Parcel & Pine',2,26,'design',0,null,'Put each product in the right shop category.','sort'],
 ['records','Clean up a customer list','Harbor Dental',2.5,44,'tech',0,null,'Find the record that does not match its source.','match'],
 ['proof','Proofread a café menu','Little Fig Café',1.5,32,'writing',0,null,'Catch the typos before the printer does.','proof'],
 ['desc','Write 10 product descriptions','Parcel & Pine',3,75,'writing',1,null,'Short, friendly, no exaggeration.','proof'],
 ['flyer','Design a bake-sale flyer','PTA Committee',2,50,'design',1,null,'Make it readable from across a hallway.','order'],
 ['transcribe','Tidy an interview transcript','The Eastgate Ledger',3,70,'writing',2,null,'Check names and figures against the notes.','match'],
 ['logo','Logo concepts for a barber shop','Fade Theory',4,165,'design',3,null,'Three directions, one revision round.','order'],
 ['landing','Build a one-page website','Mosswood Yoga',6,300,'tech',3,null,'Mobile-friendly, with a booking button.','order'],
 ['blog','Article series for a gear retailer','Trailhead Supply',5,240,'writing',4,null,'Four buyer guides.','proof'],
 ['brand','Brand kit for a startup','Orbitly',7,520,'design',5,'pc2','Needs a capable computer.','order'],
 ['shop','Set up an online store','Hollis Ceramics',7,610,'tech',5,'pc2','Needs a capable computer.','order'],
 ['audit','Review a company’s books','Varga Logistics',6,780,'finance',4,null,'Spot entries that don’t reconcile.','match'],
 ['appdev','Ship a booking app prototype','Kestrel Clinics',9,1400,'tech',7,'pc3','Needs a workstation.','order'],
 ['campaign','Run a launch campaign','Nimbus Drinks',8,1250,'business',5,'pc2','Strategy, copy and schedule.','order'],
 ['consult','Growth consulting sprint','Ardent Foods',8,2400,'business',8,null,'They have heard what you built.','match'],
];
const toJob = (site) => r => ({id:r[0],title:r[1],client:r[2],hours:r[3],pay:r[4],skill:r[5],lvl:r[6],tool:r[7],desc:r[8],game:r[9]||null,site});
const JOBS = [...GIGS.map(toJob('local')), ...FREELANCE.map(toJob('free'))];
const SHIFTS = [
 {id:'stock',title:'Night stocking shift',org:'ValuBarn Grocery',hours:6,pay:78},
 {id:'ware',title:'Warehouse picking shift',org:'Corridor Fulfilment',hours:8,pay:112},
 {id:'event',title:'Event setup crew',org:'Lantern Events',hours:5,pay:72},
];

/* ---------- ToolShed store: one-off purchases that open new opportunities ---------- */
const SHOP = [
 {id:'paintkit',name:'Painting kit',price:60,cat:'Tools',desc:'Unlocks painting jobs.'},
 {id:'detailkit',name:'Car detailing kit',price:110,cat:'Tools',desc:'Unlocks detailing jobs.'},
 {id:'mower',name:'Used gas mower',price:140,cat:'Tools',desc:'Unlocks lawn jobs.'},
 {id:'washer',name:'Pressure washer',price:230,cat:'Tools',desc:'Unlocks well-paid washing jobs.'},
 {id:'techkit',name:'PC repair toolkit',price:120,cat:'Tools',desc:'Unlocks computer repair jobs.'},
 {id:'toolset',name:'Pro hand-tool set',price:380,cat:'Tools',desc:'Unlocks handyman half-days.'},
 {id:'repairbench',name:'Repair & cleaning bench',price:175,cat:'Reselling',desc:'Refurbish items faster, with better odds.'},
 {id:'photokit',name:'Product photo kit',price:150,cat:'Reselling',desc:'Your listings sell about 15% faster.'},
 {id:'uvkit',name:'Authentication kit',price:320,cat:'Reselling',desc:'Inspections expose fakes far more reliably.'},
 {id:'pc2',name:'Tinbox Studio computer',price:1400,cat:'Computer',desc:'A real upgrade. Freelance jobs take 10% less time. New wallpaper.'},
 {id:'pc3',name:'Tinbox Pro workstation',price:6500,cat:'Computer',req:'pc2',desc:'Freelance jobs take 20% less time. Unlocks the biggest contracts.'},
 {id:'pc4',name:'Command-center rig',price:48000,cat:'Computer',req:'pc3',desc:'Six screens. +1 hour in every day.'},
];
const STORAGE = [
 {id:0,name:'Your bedroom',cap:12,rent:0},
 {id:1,name:'Self-storage locker',cap:30,rent:35},
 {id:2,name:'Garage-size unit',cap:70,rent:95},
 {id:3,name:'Small warehouse bay',cap:180,rent:310},
 {id:4,name:'Distribution unit',cap:450,rent:900},
];
const PALLETS = [
 {id:'p1',name:'Returns box: home goods',cost:260,n:6,cats:['Home','Books','Games'],lvl:2},
 {id:'p2',name:'Electronics returns pallet',cost:1300,n:9,cats:['Electronics','Cameras','Games'],lvl:3},
 {id:'p3',name:'Contractor liquidation lot',cost:2100,n:10,cats:['Tools','Sports','Furniture'],lvl:4},
 {id:'p4',name:'Boutique closure inventory',cost:6200,n:14,cats:['Fashion','Collectible','Music'],lvl:5},
];
