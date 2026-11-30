/* ===== DATA: securities, coins, NFT collections, auction goods ===== */
const SECTORS = ['Technology','Health','Energy','Finance','Consumer','Industrial','Media','Property','Utilities'];
/* circulating supply, used for market-cap sorting */
const COIN_SUPPLY={KRN:19e6,VTR:120e6,PBL:3e9,MOON:90e9,LAT:410e6,ORB:1.3e9,FRG:75e6,TDL:35e9,QZR:2.5e6,PUG:140e9};
/* [ticker,name,sector,price,shares(millions),P/E,daily vol,beta,annual dividend yield,blurb] */
const STOCK_ROWS = [
 ['PXLR','Pixelloom Systems','Technology',84,410,34,.020,1.35,0,'Design software sold by subscription.'],
 ['QBIT','Quillbit Semiconductors','Technology',146,900,29,.024,1.55,.004,'Chips for data centres. Boom-and-bust orders.'],
 ['NMBL','Nimbalt Cloud','Technology',38,260,60,.031,1.7,0,'Fast-growing and barely profitable.'],
 ['HLX','Helixora Labs','Health',27,120,45,.036,.9,0,'Drug trials make or break this one.'],
 ['MDRA','Medira Hospitals','Health',61,330,18,.012,.65,.016,'Steady hospital operator.'],
 ['VTLS','Vitalis Pharma','Health',112,700,16,.011,.6,.027,'Large, dull, dependable.'],
 ['SOLV','Solvane Energy','Energy',19,210,24,.030,1.2,0,'Solar installer riding policy swings.'],
 ['BRKP','Blackpine Petroleum','Energy',73,1100,10,.017,1.05,.045,'Oil producer with a fat dividend.'],
 ['HRBK','Harborline Bank','Finance',48,880,11,.015,1.15,.034,'The bank you already use.'],
 ['KEEL','Keelstone Insurance','Finance',96,300,13,.010,.75,.029,'Insurer with conservative books.'],
 ['PYWV','Paywave Fintech','Finance',33,190,41,.029,1.6,0,'Payments app chasing scale.'],
 ['MPLR','Maple Row Stores','Consumer',57,520,19,.012,.8,.021,'Neighbourhood retail chain.'],
 ['SNKR','Stridewell Apparel','Consumer',42,240,22,.021,1.15,.008,'Sneakers and sportswear.'],
 ['BRGR','Brickoven Brands','Consumer',69,170,25,.016,.9,.015,'Franchised restaurants.'],
 ['TORQ','Torvik Motors','Consumer',51,640,38,.032,1.65,0,'Electric vehicle maker. Loud investors.'],
 ['IRNW','Ironweld Industries','Industrial',88,410,15,.013,1.05,.022,'Heavy machinery.'],
 ['SKYF','Skyforge Aerospace','Industrial',134,280,27,.020,1.2,.006,'Launch vehicles and satellites.'],
 ['CRGO','Cargonaut Freight','Industrial',29,350,12,.018,1.25,.025,'Trucking and rail.'],
 ['VIVR','Vivarium Studios','Media',23,300,30,.027,1.3,0,'Streaming and games. Hit-driven.'],
 ['SGNL','Signalpost Media','Media',14,150,9,.022,1.0,.05,'Legacy newspapers and radio.'],
 ['HMST','Homestead REIT','Property',36,420,17,.011,.85,.052,'Owns apartments. Pays most of its income out.'],
 ['TWRS','Towerline Commercial REIT','Property',22,260,12,.017,1.1,.064,'Office buildings. Handle with care.'],
 ['WTRG','Waterbridge Utilities','Utilities',65,380,17,.008,.4,.037,'Water and power. Rarely exciting.'],
 ['GRDX','Gridex Power','Utilities',44,290,16,.010,.5,.034,'Regional electricity grid.'],
 ['ZNTH','Zenith Quantum','Technology',6.4,95,0,.055,1.8,0,'No profits. Big promises.'],
 ['LUNR','Lunaris Mining','Energy',3.1,80,0,.062,1.5,0,'Speculative lithium explorer.'],
 ['GLOW','Glowtail Wellness','Health',8.8,70,0,.048,1.3,0,'Supplements with a celebrity face.'],
];
/* new listings that appear when a company fails */
const IPO_POOL = [['AERI','Aeriform Robotics','Industrial'],['MOSS','Mossgrid Software','Technology'],['TIDE','Tidepool Foods','Consumer'],['ORCA','Orcavue Media','Media'],['PEAK','Peakstone Capital','Finance'],['NOVA','Novacell Therapeutics','Health'],['EMBR','Emberline Energy','Energy'],['DUNE','Dunemark Properties','Property'],['KITE','Kitewire Networks','Technology'],['FERN','Fernhollow Markets','Consumer'],['VOLT','Voltaic Storage','Utilities'],['LYNX','Lynxfield Logistics','Industrial']];
const FUNDS = [
 {id:'MBX',name:'Millbrook Total Market Fund',desc:'Owns every listed company. The boring, sensible choice.',fee:.0006,price:100,sectors:null},
 {id:'BOND',name:'Harborline Bond Fund',desc:'Lower risk, lower return. Moves against rate changes.',fee:.001,price:50,bond:true},
 {id:'TECH',name:'Circuit Sector ETF',desc:'Technology companies only.',fee:.004,price:60,sectors:['Technology']},
 {id:'DIVI',name:'Steady Dividend ETF',desc:'Utilities, property and finance.',fee:.0025,price:40,sectors:['Utilities','Property','Finance'],yield:.032},
 {id:'HLTH',name:'Wellspring Health ETF',desc:'Hospitals and drug makers.',fee:.003,price:55,sectors:['Health']},
];
const COINS = [
 {id:'KRN',name:'Kernel',price:2400,vol:.042,drift:.0002,desc:'The oldest coin. Wild by any normal standard.'},
 {id:'VTR',name:'Vector',price:140,vol:.055,drift:.0001,desc:'Smart-contract network.'},
 {id:'PBL',name:'Pebble',price:1.02,vol:.004,drift:0,stable:true,desc:'A “stable” coin. Mostly.'},
 {id:'MOON',name:'MoonYam',price:.031,vol:.13,drift:-.004,meme:true,desc:'A meme with a yam on it.'},
 {id:'LAT',name:'Lattice',price:36,vol:.062,drift:0,desc:'Fast, cheap transfers. Crowded field.'},
 {id:'ORB',name:'Orbit',price:8.9,vol:.060,drift:-.0001,desc:'Connects other networks to each other.'},
 {id:'FRG',name:'Forge',price:74,vol:.050,drift:0,desc:'An older payments coin with loyal holders.'},
 {id:'TDL',name:'Tidal',price:.42,vol:.068,drift:-.0003,desc:'Research-heavy network. Slow to ship.'},
 {id:'QZR',name:'Quasar',price:1260,vol:.075,drift:-.0004,desc:'Tiny supply, violent swings.'},
 {id:'PUG',name:'PuddlePup',price:.082,vol:.12,drift:-.0045,meme:true,desc:'A dog in a puddle. That is the whole pitch.'},
];
const NFT_COLLECTIONS = [
 {id:'moths',name:'Lantern Moths',floor:140,supply:3000,vol:.06},
 {id:'bots',name:'Tinbot Society',floor:620,supply:1500,vol:.075},
 {id:'peaks',name:'Pixel Peaks',floor:45,supply:8000,vol:.1},
 {id:'crowns',name:'Founding Crowns',floor:5200,supply:250,vol:.055},
];
const NFT_TIERS = [['Common',1,.7],['Uncommon',1.6,.2],['Rare',3.5,.08],['Mythic',11,.02]];
/* auction-house goods: [id,name,type,base value,annual drift,annual vol] */
const AUCTION_ROWS = [
 ['a1','Bronze desk sculpture','Art',2400,.04,.12],['a2','Signed championship jersey','Memorabilia',1800,.05,.2],['a3','Mechanical chronograph, 1968','Watches',9500,.06,.14],['a4','First-print fantasy novel set','Books',6800,.05,.13],
 ['a5','Landscape in oil, regional master','Art',28000,.05,.16],['a6','Case of 1990 reserve wine','Wine',4200,.07,.15],['a7','Meteorite slice','Curios',3600,.03,.18],['a8','Prototype game console','Memorabilia',22000,.08,.28],
 ['a9','Perpetual calendar watch','Watches',96000,.06,.13],['a10','Abstract canvas by R. Vell','Art',185000,.07,.24],['a11','Fossil raptor skull','Curios',310000,.05,.2],['a12','Rare gold coin, 1822','Coins',74000,.06,.12],
 ['a13','Blue diamond pendant','Jewels',1400000,.05,.15],['a14','Lost portrait by Ambrose Kell','Art',6500000,.07,.2],['a15','Illuminated manuscript','Books',2900000,.05,.12],['a16','“The Drowned Orchard” triptych','Art',48000000,.065,.18],
];
