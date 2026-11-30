/* ===== DATA: aircraft, yachts, collection sets, residence upgrades, bank cards ===== */
/* aircraft: [name, class, price, weekly upkeep, prestige, seats, top mph, range mi] */
const AIR_ROWS = [
 ['Finch 150','Piston',140000,380,14,2,140,640],['Finch 182T','Piston',390000,900,30,4,170,1070],['Cumulus SR-4','Piston',860000,1500,48,5,210,1200],['Kestrel R22','Helicopter',420000,1300,35,2,110,250],['Kestrel R66','Helicopter',1250000,2900,62,5,160,350],
 ['Halden PC-9','Turboprop',3900000,7200,110,9,330,1800],['Kingfisher 360','Turboprop',7200000,13000,150,11,360,1800],['Ardent H145','Helicopter',9800000,15000,170,8,170,400],['Swiftline M2','Light jet',6100000,17000,175,7,465,1550],['Swiftline CJ4','Light jet',11500000,26000,240,9,520,2200],
 ['Veyron Sky 300','Light jet',14500000,31000,270,10,540,2000],['Meridian Praetor','Mid jet',23000000,48000,360,12,540,3300],['Northwind CL-650','Large jet',34000000,66000,450,12,560,4600],['Meridian Legacy 8','Large jet',46000000,82000,540,16,555,5200],['Ardent AW189 VIP','Helicopter',27000000,52000,390,16,190,600],
 ['Aubrey G550','Long range',58000000,98000,650,16,585,7700],['Northwind Global 7','Long range',78000000,130000,810,17,590,8800],['Aubrey G700','Long range',92000000,150000,920,19,610,8600],['Lyric Overture','Supersonic',310000000,520000,2100,40,1120,4800],['Corvid BBJ Palace','Airliner',140000000,260000,1250,40,555,7400],
 ['Corvid 787 Sovereign','Airliner',390000000,640000,2400,60,590,11500],['Corvid 747 Imperial','Airliner',560000000,950000,3200,90,590,9800],
];
/* yachts: [name, class, price, weekly upkeep, prestige, length ft, guests, top knots] */
const SEA_ROWS = [
 ['Wren 22 Daysailer','Sail',24000,70,7,22,4,7],['Wren 31 Cruiser','Sail',88000,190,16,31,6,8],['Skerry RIB 28','Tender',135000,240,18,28,8,48],['Marlow 38 Sport','Motor',410000,950,34,38,6,34],['Castellane 46 Fly','Motor',950000,2200,58,46,6,32],
 ['Oyelle 56 Bluewater','Sail',2100000,4200,92,56,8,11],['Castellane 62','Motor',2700000,6000,115,62,8,31],['Riviera Notte 76','Open',5200000,11000,180,76,8,40],['Sunhaven 90','Motor yacht',8400000,18000,250,90,10,26],['Perini-style Aria 125','Sail',17000000,32000,390,125,10,16],
 ['Sunhaven 131','Superyacht',19500000,52000,430,131,12,22],['Valcour 155','Superyacht',34000000,88000,610,155,12,19],['Valcour Explorer 180','Explorer',52000000,125000,800,180,12,16],['Oostveen 197','Superyacht',78000000,180000,1050,197,12,18],['Oostveen 230','Superyacht',130000000,290000,1450,230,14,18],
 ['Brezza Alta 262','Gigayacht',190000000,430000,1900,262,16,24],['Nordhavn-class Glacier 290','Explorer',230000000,520000,2100,290,18,17],['Aurelia 328','Gigayacht',340000000,760000,2800,328,22,20],['Leviathan 400','Gigayacht',560000000,1250000,3900,400,24,22],['Empress of Millbrook','Gigayacht',1100000000,2300000,6200,520,36,23],
];
const FLEET = {
 air: AIR_ROWS.map((r,i)=>({i,kind:'air',name:r[0],cls:r[1],price:r[2],upkeep:r[3],prestige:r[4],specs:`${r[5]} seats · ${r[6]} mph · ${r[7].toLocaleString('en-US')} mi range`})),
 sea: SEA_ROWS.map((r,i)=>({i,kind:'sea',name:r[0],cls:r[1],price:r[2],upkeep:r[3],prestige:r[4],feet:r[5],specs:`${r[5]} ft · ${r[6]} guests · ${r[7]} knots`})),
};
/* berths: you need somewhere to keep them */
const BERTHS = {
 air:[{cap:0,rent:0,name:'No hangar'},{cap:1,rent:120,name:'Shared hangar bay'},{cap:3,rent:2400,name:'Private hangar'},{cap:6,rent:14000,name:'Executive hangar'},{cap:16,rent:60000,name:'Private air terminal'}],
 sea:[{cap:0,rent:0,name:'No berth'},{cap:1,rent:60,name:'Marina slip'},{cap:3,rent:1100,name:'Private dock'},{cap:6,rent:9000,name:'Superyacht berths'},{cap:16,rent:48000,name:'Your own harbor'}],
};

/* ---------- Collection sets: [name, base price, rarity 1-5] ---------- */
const rows = s => s.split(';').map(x=>{ const [n,p,r]=x.split('|'); return {n,p:+p,r:+r}; });
const SETS = {
 stamps:{name:'Stamps',min:2500,items:rows('Millbrook Centenary 2c|45|1;Harbor Lighthouse|90|1;Songbird Series: Wren|140|1;Songbird Series: Kingfisher|210|1;Airmail Biplane|380|2;Winter Fair Block of Four|520|2;Founders’ Portrait|760|2;Comet Year Issue|1200|2;Mountain Pass, Blue|2100|3;Expedition Overprint|3600|3;Inverted Ferry Error|8800|4;Royal Visit Proof|14500|4;Penny Violet, 1851|31000|4;The Unissued Eclipse|96000|5;Crimson One-Cent Magenta Sea|420000|5')},
 coins:{name:'Coins',min:3500,items:rows('Copper Half-Penny, 1790|120|1;Harbor Trade Token|180|1;Silver Dime, 1894|320|1;Frontier Nickel|450|1;Centennial Half-Dollar|700|2;Silver Crown, 1821|1300|2;Lighthouse Dollar|2100|2;Gold Quarter-Eagle|3400|2;Republic Silver Thaler|5200|3;Gold Sovereign, 1838|8600|3;Mint-Error Dollar|14000|3;Byzantine Gold Solidus|19000|3;Athenian Owl Tetradrachm|34000|4;Pioneer Gold Slug|68000|4;Imperial Aureus|130000|4;Pattern Eagle, 1879|240000|4;Draped Bust Dollar, 1804|2900000|5;Florin of the Lost Mint|5600000|5;Double Eagle, 1933 pattern|11000000|5;The First Millbrook Crown|24000000|5')},
 jewels:{name:'Jewels',min:12000,items:rows('River Pearl Brooch|2400|1;Garnet Signet Ring|4100|1;Opal Pendant|7600|1;Art Deco Bracelet|16000|2;Aquamarine Parure|29000|2;Sapphire Cocktail Ring|52000|2;Emerald Drop Earrings|110000|3;Ruby Rivière|240000|3;Black Pearl Rope|390000|3;Tsarina’s Hair Comb|880000|4;Padparadscha Ring|1700000|4;Canary Diamond Solitaire|3800000|4;Maharaja’s Turban Jewel|9500000|4;Coronet of the North|21000000|5;The Midnight Sapphire|46000000|5;The Rose of Harbor Diamond|120000000|5')},
 paintings:{name:'Paintings',min:15000,items:rows('Ferry at Dawn|900|1;Pears on a Blue Cloth|1700|1;Study of a Sleeping Dog|2900|1;Eastgate Rooftops|4800|1;The Red Umbrella|8200|1;Salt Marsh, Evening|14000|2;Portrait of a Clockmaker|23000|2;Three Boats|38000|2;Orchard in Snow|61000|2;Nocturne in Green|98000|2;The Violinist’s Window|170000|3;Harbor Regatta|290000|3;Woman with Lantern|480000|3;Fields Beyond Cole Street|760000|3;Composition No. 9|1300000|3;The Glassblowers|2400000|4;Storm over Ravenscroft|4100000|4;Blue Interior|6900000|4;The Cartographer|11000000|4;Seven Herons|18000000|4;Midsummer Procession|29000000|5;The Weeping Gardener|47000000|5;Cathedral of Light|76000000|5;Girl Holding the Sea|140000000|5;The Sun King’s Breakfast|320000000|5')},
};
/* one-of-a-kind items: never sold, only earned */
const UNIQUES = [
 {id:'u1',name:'The Framed Dollar',how:'Make your first sale or finish your first job.',test:()=>S.stats.sales+S.stats.jobs>=1},
 {id:'u2',name:'Founder’s Seal',how:'Sell a business you built.',test:()=>S.stats.bizSold>=1},
 {id:'u3',name:'Key to the City',how:'Own your home and reach 150 prestige.',test:()=>!!home().price && prestige()>=150},
 {id:'u4',name:'Storm Medal',how:'Hold at least $10,000 of investments through a market crash.',test:()=>S.econ.regime==='crash' && sum(Object.entries(S.port),([t,h])=>h.qty*secPrice(t))>=10000},
 {id:'u5',name:'The Old Monitor, Gilded',how:'Reach $100M net worth.',test:()=>S.peakNW>=1e8},
];
/* ---------- Residence upgrades (only for a home you own). cost = share of the home price ---------- */
const UPGRADE_TIERS=['Comfort','Premium','Signature'];
const UPGRADES = [
 ['kitchen','Chef’s kitchen',0,.05],['garden','Landscaped garden',0,.04],['office','Home office',0,.03],['smart','Smart-home system',0,.03],
 ['gym','Private gym',1,.06],['cinema','Screening room',1,.07],['pool','Pool and terrace',1,.1],['cellar','Wine cellar',1,.06],
 ['gallery','Art gallery wing',2,.12],['spa','Spa and sauna',2,.09],['library','Two-storey library',2,.08],['rooftop','Observatory deck',2,.11],
].map(([id,name,tier,share])=>({id,name,tier,share}));
/* ---------- Harborline cards: status plus small, real perks ---------- */
const CARD_TIERS = [
 {id:'slate',name:'Slate',min:0,save:0,loan:0},
 {id:'silver',name:'Silver',min:10000,save:.001,loan:.0025},
 {id:'gold',name:'Gold',min:100000,save:.002,loan:.005},
 {id:'platinum',name:'Platinum',min:1e6,save:.003,loan:.0075},
 {id:'obsidian',name:'Obsidian',min:25e6,save:.004,loan:.01},
 {id:'aurora',name:'Aurora',min:250e6,save:.005,loan:.0125},
];
