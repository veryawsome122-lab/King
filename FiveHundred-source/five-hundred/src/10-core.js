/* ===== CORE: utilities, state, money, ledger, taxes, loans ===== */
const G = {};            // engine namespace (no DOM access in any engine file)
let S = null;            // the whole save game. Everything in S must be JSON-safe.

/* --- seeded RNG stored in the save, so reloading does not reroll outcomes --- */
function rnd(){ let t = (S.seed = (S.seed + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const rr = (a,b) => a + rnd()*(b-a);
const ri = (a,b) => Math.floor(rr(a,b+1));
const pick = arr => arr[Math.floor(rnd()*arr.length)];
const chance = p => rnd() < p;
function gauss(){ let u=0,v=0; while(!u)u=rnd(); while(!v)v=rnd(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); }
const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
const sum = (arr,f=x=>x) => arr.reduce((t,x)=>t+f(x),0);
const uid = () => (S.nextId = (S.nextId||0)+1);
const round2 = x => Math.round(x*100)/100;

function money(x, short){
  const neg = x < 0; let a = Math.abs(x); let out;
  if (short && a >= 1e4){
    const u=[[1e15,'Q'],[1e12,'T'],[1e9,'B'],[1e6,'M'],[1e3,'K']].find(u=>a>=u[0]);
    out = (a/u[0]).toFixed(a/u[0] >= 100 ? 0 : a/u[0] >= 10 ? 1 : 2) + u[1];
  } else if (a < 1000 && Math.abs(a-Math.round(a))>0.004) out = a.toFixed(2);
  else out = Math.round(a).toLocaleString('en-US');
  return (neg?'−$':'$') + out;
}
const pct = (x,d=1) => (x>=0?'+':'−') + Math.abs(x*100).toFixed(d) + '%';

/* --- calendar: day 1 is a Monday. 28-day months, 13-month years keeps maths clean --- */
const MONTHS=['Thaw','Seed','Bloom','Rain','Sun','Gold','Heat','Harvest','Amber','Fall','Frost','Snow','Hearth'];
const WEEKDAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
function dateStr(day=S.day){ const d=day-1; return `${WEEKDAYS[d%7]} ${(d%28)+1} ${MONTHS[Math.floor(d/28)%13]}, Y${Math.floor(d/364)+1}`; }
const weekNo = (day=S.day) => Math.floor((day-1)/7)+1;

/* --- price level. Everything priced in "base dollars" is multiplied by this --- */
const cpi = () => S.econ.cpi;

/* ---------- Money movement. ALL cash changes go through here ---------- */
function txn(amount, category, memo){
  amount = round2(amount);
  if (!amount) return;
  S.cash += amount;
  S.ledger.push({d:S.day, a:amount, c:category, m:memo});
  if (S.ledger.length > 600) S.ledger.splice(0, S.ledger.length-600);
  const wk = weekNo();
  let w = S.flows[S.flows.length-1];
  if (!w || w.w !== wk){ w = {w:wk, by:{}}; S.flows.push(w); if (S.flows.length>60) S.flows.shift(); }
  w.by[category] = (w.by[category]||0) + amount;
}
const canPay = x => S.cash + 0.001 >= x;
/* player-initiated purchase: refuses if not enough cash */
function spend(x, cat, memo){ if (!canPay(x)) return false; txn(-x,cat,memo); return true; }
/* mandatory bill: always goes through, can push checking negative (overdraft) */
function bill(x, cat, memo){
  if (S.cash < x && S.savings > 0){ const mv = Math.min(S.savings, x - Math.max(0,S.cash)); S.savings -= mv; txn(mv,'Transfer','Auto-cover from savings'); }
  txn(-x,cat,memo);
}

/* ---------- UI messaging queue (the UI drains this; engine never touches DOM) ---------- */
G.toasts = [];
function toast(title, body, kind='info', app){ G.toasts.push({title, body, kind, app}); if (G.toasts.length>40) G.toasts.shift(); }
function note(title, body, kind, app){ toast(title,body,kind,app); S.notes.unshift({d:S.day,title,body,kind,app}); if (S.notes.length>80) S.notes.pop(); }
function mail(from, subject, body, opts={}){
  const m = {id:uid(), d:S.day, from, subject, body, read:false, ...opts};
  S.mail.unshift(m); if (S.mail.length>120) S.mail.pop();
  toast('New mail · '+from, subject, 'mail', 'mail');
  return m;
}

/* ---------- Player time ---------- */
const DAY_HOURS = 12;
/* G.flow is set by the desktop: time runs on its own, so a task is never refused for lack of hours.
   It moves the clock forward, and anything past the end of the day carries into the next one.
   (Scripted test players leave it off and keep a strict daily budget.) */
function hoursAvail(){ return G.flow ? 99 : Math.max(0, S.hours); }
function useHours(h){ if (!G.flow && S.hours + 1e-9 < h) return false; S.hours = Math.round((S.hours-h)*100)/100; return true; }

/* ---------- Skills ---------- */
const SKILLS = {appraisal:'Appraisal', tech:'Tech', writing:'Writing', design:'Design', labor:'Handiwork', business:'Business', finance:'Finance'};
const skillLvl = k => Math.min(10, Math.floor(Math.sqrt((S.skills[k]||0)/18)));
function gainXp(k, x){ const b=skillLvl(k); S.skills[k]=(S.skills[k]||0)+x; const a=skillLvl(k); if (a>b) note('Skill up', `${SKILLS[k]} is now level ${a}.`, 'good','files'); }

/* ---------- Taxes: accrued as earned, billed every 13 weeks ---------- */
const BRACKETS_PERSONAL = [[3000,0],[12000,.10],[45000,.15],[110000,.22],[300000,.28],[1e6,.34],[Infinity,.38]];
const BRACKETS_CORP     = [[50000,.14],[500000,.19],[5e6,.23],[5e7,.27],[5e8,.31],[Infinity,.35]];
function bracketTax(income, br){ let t=0, lo=0; for (const [hi,r] of br){ if (income>lo) t += (Math.min(income,hi)-lo)*r; lo=hi; } return t; }
/* kinds: ordinary (gigs, flips, rent, interest, dividends), business, stcg, ltcg */
function taxable(kind, amount){ S.tax.q[kind] = (S.tax.q[kind]||0) + amount; }
function estimateTax(){
  const q = S.tax.q, k = cpi();
  let st = q.stcg||0, lt = q.ltcg||0, carry = S.tax.lossCarry||0;
  if (st<0){ lt += st; st=0; } if (lt<0){ st += lt; lt=0; }
  let netLoss = 0; if (st<0){ netLoss = -st; st=0; }
  let useCarry = Math.min(carry, st+lt); const fromSt = Math.min(useCarry, st); st -= fromSt; lt -= (useCarry-fromSt);
  let bizInc = q.business||0, bizCarry = S.tax.bizCarry||0, bizLoss=0, bizUsed=0;
  if (bizInc<0){ bizLoss=-bizInc; bizInc=0; } else { bizUsed=Math.min(bizCarry,bizInc); bizInc-=bizUsed; }
  const annOrd = Math.max(0,(q.ordinary||0) + st) * 4 / k;
  const ord = bracketTax(annOrd, BRACKETS_PERSONAL)/4*k;
  const biz = bracketTax(bizInc*4/k, BRACKETS_CORP)/4*k;
  const ltRate = annOrd + lt*4/k < 40000 ? .07 : annOrd + lt*4/k < 500000 ? .15 : .22;
  const cg = Math.max(0,lt)*ltRate;
  let total = ord+biz+cg;
  const saving = S.perks.accountant===2 ? .09 : S.perks.accountant===1 ? .05 : 0;
  total *= (1-saving);
  return {ordinary:ord, business:biz, capital:cg, saving, total, netLoss, bizLoss, useCarry, bizUsed};
}
function closeTaxQuarter(){
  const e = estimateTax();
  S.tax.lossCarry = (S.tax.lossCarry||0) - e.useCarry + e.netLoss;
  S.tax.bizCarry  = (S.tax.bizCarry||0) - e.bizUsed + e.bizLoss;
  const amt = Math.round(e.total);
  S.tax.history.unshift({d:S.day, amt, q:{...S.tax.q}});
  S.tax.history = S.tax.history.slice(0,12);
  S.tax.q = {};
  if (amt>0){
    S.tax.owed += amt; S.tax.due = S.day + 14;
    if (S.tax.autopay && canPay(S.tax.owed)) payTax();
    else mail('Millbrook Revenue Office', `Quarterly tax bill: ${money(amt)}`, `Your quarterly assessment is ${money(amt)}. Total now owed: ${money(S.tax.owed)}.\n\nPay from the Ledger app by ${dateStr(S.tax.due)} to avoid a penalty. You can also switch on auto-pay there.`, {urgent:true, app:'ledger'});
  }
}
function payTax(){
  const a = Math.min(S.tax.owed, Math.max(0,S.cash)); if (a<=0) return false;
  txn(-a,'Taxes','Tax payment'); S.tax.owed = round2(S.tax.owed-a); S.stats.taxPaid += a;
  if (S.tax.owed<1){ S.tax.owed=0; S.tax.due=0; }
  return true;
}

/* ---------- Loans ---------- */
function creditLabel(c=S.credit){ return c>=780?'Excellent':c>=720?'Very good':c>=660?'Good':c>=600?'Fair':'Poor'; }
function adjustCredit(d){ S.credit = clamp(Math.round((S.credit+d)*10)/10, 350, 850); }
function loanRate(type){
  const base = S.econ.rate, risk = clamp((780 - S.credit)/1000, 0, .2);
  return base + risk + ({personal:.07, business:.05, mortgage:.022, auto:.04, margin:.035}[type]||.06) - cardTier().loan;
}
const weeklyPayment = (P, apr, weeks) => { const r=apr/52; return P*r/(1-Math.pow(1+r,-weeks)); };
function addLoan(type, amount, weeks, label, ref){
  const apr = loanRate(type);
  const L = {id:uid(), type, label, bal:amount, apr, weeks, pay:weeklyPayment(amount,apr,weeks), ref};
  S.loans.push(L); return L;
}
const totalDebt = () => sum(S.loans, l=>l.bal);
const unsecuredDebt = () => sum(S.loans.filter(l=>l.type==='personal'||l.type==='business'), l=>l.bal);
function borrowLimit(type){
  const inc = Math.max(0, recentWeeklyIncome());
  const cs = clamp((S.credit-540)/200, 0, 1.3);
  const assets = Math.max(0, S.nwCache||0);
  let lim;
  if (type==='personal') lim = Math.min(60000*cpi(), (800 + inc*14 + assets*.06) * cs);
  else { const biz = sum(S.biz, b=>bizValue(b)); lim = (inc*20 + biz*.3 + assets*.05) * cs; if (!S.biz.length) lim=0; }
  return Math.max(0, Math.floor((lim - unsecuredDebt())/100)*100);
}
function takeLoan(type, amount, weeks){
  amount = Math.floor(amount);
  if (!(amount>=200)) return 'Minimum loan is $200.';
  if (amount > borrowLimit(type)) return 'That is more than the bank will lend you right now.';
  addLoan(type, amount, weeks, type==='personal'?'Personal loan':'Business loan');
  txn(amount,'Loan','Loan proceeds'); adjustCredit(-4); return null;
}
function payLoan(id, amount){
  const L = S.loans.find(l=>l.id===id); if (!L) return;
  const a = Math.min(amount, L.bal, Math.max(0,S.cash)); if (a<=0) return;
  txn(-a,'Debt principal',L.label+' prepayment'); L.bal -= a;
  if (L.bal<1){ S.loans = S.loans.filter(l=>l!==L); adjustCredit(+6); note('Loan paid off', L.label+' is fully repaid.','good','bank'); }
}
function weeklyLoans(){
  for (const L of [...S.loans]){
    const interest = L.bal*L.apr/52;
    const pay = Math.min(L.pay, L.bal+interest);
    const had = S.cash + S.savings >= pay;
    bill(interest,'Interest', L.label+' interest');
    bill(pay-interest,'Debt principal', L.label+' payment');
    L.bal -= (pay-interest); L.weeks--;
    if (L.type==='business') taxable('business', -interest);
    adjustCredit(had ? +0.35 : -9);
    if (L.bal < 1) S.loans = S.loans.filter(l=>l!==L);
  }
}
function recentWeeklyIncome(){
  const fl = S.flows.slice(-5,-1).length ? S.flows.slice(-5,-1) : S.flows.slice(-1);
  if (!fl.length) return 0;
  const cats = ['Gigs','Resale','Resale cost','Business profit','Rent income','Shifts','Dividends','Property costs','Fees'];
  return sum(fl, w=>sum(cats, c=>w.by[c]||0))/fl.length;
}
