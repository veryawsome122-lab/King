/* ===== UI: the Tinbox OS shell (windows, dock, notifications, saves) ===== */
const $ = s => document.querySelector(s);
const esc = s => String(s??'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const V = {};                // view registry: app id -> {title, render(win)}
const A = {};                // action registry
const UI = {wins:[], z:10, started:false, tray:false, menu:false, speed:1, ticks:0, pointer:false, seenApps:null, installing:{}};

/* ---- tiny storage wrapper: the game must still run if storage is blocked ---- */
const Store = {
  mem:{}, ok:true,
  get(k){ try{ return localStorage.getItem(k) ?? this.mem[k] ?? null; }catch(e){ this.ok=false; return this.mem[k]??null; } },
  set(k,v){ this.mem[k]=v; try{ localStorage.setItem(k,v); return true; }catch(e){ this.ok=false; return false; } },
};
const SLOT = n => 'fivehundred.'+n;
function autosave(){ if (S && UI.started) Store.set(SLOT('auto'), JSON.stringify(S)); }
function readSave(text){
  let o; try { o = JSON.parse(text.trim()); } catch(e) { return null; }
  if (!(o && o.v===SAVE_VERSION && typeof o.cash==='number' && o.econ && o.stocks)) return null;
  o.visited = Array.isArray(o.visited) ? o.visited : [];
  return o;
}

/* ---- icons: all drawn here, 24x24 line art ---- */
const ICON = {
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.500 0 18M12 3c-3 3.500-3 14.500 0 18"/>',
 tag:'<path d="M3 3h8l10 10-8 8L3 11z"/><circle cx="7.500" cy="7.500" r="1.500"/>',
 bank:'<path d="M3 9l9-5 9 5M4 20h16M6 10v8M10 10v8M14 10v8M18 10v8"/>',
 mail:'<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 6l9 7 9-7"/>',
 folder:'<path d="M3 6h6l2 2h10v11H3z"/>',
 calc:'<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M8 7h8M8 12h1M12 12h1M16 12h0M8 16h1M12 16h1M16 16h0"/>',
 book:'<path d="M5 4h13v16H6a2 2 0 010-4h12M9 8h6M9 11h4"/>',
 chart:'<path d="M4 4v16h16M7 15l4-5 3 3 5-7"/>',
 shop:'<path d="M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-6h4v6"/>',
 car:'<path d="M3 16v-4l3-5h11l4 5v4zM3 12h18"/><circle cx="7.500" cy="17" r="2"/><circle cx="16.500" cy="17" r="2"/>',
 house:'<path d="M3 11l9-7 9 7M6 10v10h12V10M10 20v-5h4v5"/>',
 coin:'<circle cx="12" cy="12" r="9"/><path d="M9 8v8M9 12l6-4M9 12l6 4"/>',
 gavel:'<path d="M9 4l7 7M6 7l7 7M7.500 5.500l7 7M10 11l-7 7M12 20h9"/>',
 hex:'<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM8 12l4-3 4 3-4 3z"/>',
 candle:'<path d="M7 3v4M7 15v6M17 3v8M17 19v2"/><rect x="5" y="7" width="4" height="8"/><rect x="15" y="11" width="4" height="8"/>',
 tower:'<path d="M6 21V4h9v17M15 9h4v12M3 21h18M9 8h3M9 12h3M9 16h3"/>',
 box:'<path d="M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9"/>',
 key:'<circle cx="8" cy="14" r="4.500"/><path d="M11.500 11L20 3M16 7l3 3M13 10l2 2"/>',
 medal:'<circle cx="12" cy="15" r="6"/><path d="M8 10L5 3h5l2 5 2-5h5l-3 7M12 12v6"/>',
 bell:'<path d="M6 17V11a6 6 0 0112 0v6zM4 17h16M10 20h4"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/><path d="M7.5 10.5a3 3 0 013-3"/>',
 wallet:'<path d="M4 7.5h14a2 2 0 012 2V18a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2.5 2.5 0 012.5-2.5H16v3"/><path d="M20 11.5h-4.5a2.25 2.25 0 000 4.5H20"/>',
 power:'<path d="M12 3v8M7 6.5a8 8 0 1010 0"/>',
 flag:'<path d="M6 21V4M6 4h11l-2.5 4L17 12H6"/>',
 disk:'<path d="M4 4h13l3 3v13H4zM8 4v5h7V4M8 20v-6h8v6"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-1 .700-1.500 1.200-1.500 2.500M12 17.300v.200"/>',
};
const icon = (n, size=22) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]||ICON.box}</svg>`;

/* ---- shared widgets ---- */
const btn = (label, act, params=[], cls='', dis='') => `<button class="btn ${cls}" data-a="${act}" data-p="${esc(params.join('|'))}"${dis?` disabled title="${esc(typeof dis==='string'?dis:'')}"`:''}>${label}</button>`;
const link = (label, act, params=[], cls='') => `<button class="lnk ${cls}" data-a="${act}" data-p="${esc(params.join('|'))}">${label}</button>`;
const tabs = (win, key, list) => `<nav class="tabs">${list.map(([id,label])=>`<button class="tab ${(win.view[key]||list[0][0])===id?'on':''}" data-a="view" data-p="${win.id}|${key}|${id}">${label}</button>`).join('')}</nav>`;
const signed = (x, short) => `<span class="${x>=0?'up':'down'}">${x>=0?'+':''}${money(x,short)}</span>`;
const chg = x => `<span class="${x>=0?'up':'down'}">${pct(x)}</span>`;
const meter = (v, cls='') => `<span class="meter ${cls}"><i style="width:${clamp(v,0,1)*100}%"></i></span>`;
const stat = (label, value, sub='') => `<div class="stat"><small>${label}</small><b>${value}</b>${sub?`<em>${sub}</em>`:''}</div>`;
const empty = (t, extra='') => `<div class="empty">${t}${extra?`<div>${extra}</div>`:''}</div>`;
function spark(data, w=120, h=32){
  if (!data || data.length<2) return '';
  const lo=Math.min(...data), hi=Math.max(...data), r=hi-lo||1;
  const pts=data.map((v,i)=>`${(i/(data.length-1)*w).toFixed(1)},${(h-2-(v-lo)/r*(h-4)).toFixed(1)}`).join(' ');
  return `<svg class="spark ${data[data.length-1]>=data[0]?'up':'down'}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;
}
function lineChart(data, label, fmt=v=>money(v,true), h=150){
  if (!data || data.length<2) return empty('The chart fills in as time passes.');
  const W=560, L=58, lo=Math.min(...data), hi=Math.max(...data), r=(hi-lo)||Math.abs(hi)||1;
  const x=i=>L+i/(data.length-1)*(W-L-6), y=v=>10+(1-(v-lo)/r)*(h-28);
  const pts=data.map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const grid=[0,.5,1].map(f=>{const v=lo+(hi-lo)*f; return `<line x1="${L}" x2="${W-6}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L-6}" y="${y(v)+3}" text-anchor="end">${fmt(v)}</text>`;}).join('');
  return `<figure class="chart"><svg viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(label)}">${grid}<polygon class="area" points="${L},${h-18} ${pts} ${W-6},${h-18}"/><polyline class="line" points="${pts}"/><circle cx="${x(data.length-1)}" cy="${y(data[data.length-1])}" r="3.5" class="dot"/></svg><figcaption>${label}</figcaption></figure>`;
}

/* ---- window manager ---- */
const WIN_SIZE = {things:[960,640], collect:[900,620], browser:[1060,640], calc:[270,420], mail:[820,540], bank:[720,560], files:[720,560]};
function openApp(id, view){
  if (!S.apps[id]) return;
  UI.menu=false;
  /* the secondhand marketplace is a website, so it opens inside Search */
  if (id==='market') return A.go('swap');
  let w = UI.wins.find(w=>w.app===id);
  if (!w){
    const desk=$('#desk').getBoundingClientRect(), [dw,dh]=WIN_SIZE[id]||[880,600];
    const W=Math.min(dw, desk.width-(desk.width>900?128:16)), H=Math.min(dh, desk.height-16), n=UI.wins.length;
    w = {id:'w'+(++UI.z), app:id, x:Math.max(8, Math.min((desk.width>900?112:8)+n*26, desk.width-W-8)), y:Math.max(8, Math.min(14+n*24, desk.height-H-8)), w:W, h:H, min:false, max:desk.width<760, view:{}};
    UI.wins.push(w);
    const el=document.createElement('section'); el.className='win'; el.id=w.id; el.setAttribute('aria-label',id);
    el.innerHTML=`<header class="bar"><span class="wicon"></span><b></b><span class="wbtns"><button data-w="min" aria-label="Minimize">–</button><button data-w="max" aria-label="Maximize">▢</button><button data-w="close" aria-label="Close">✕</button></span></header><div class="body" tabindex="-1"></div><span class="grip"></span>`;
    $('#desk').appendChild(el); makeDraggable(el, w);
  }
  w.min=false; Object.assign(w.view, view||{}); focusWin(w); render();
}
function focusWin(w){ w.z=++UI.z; const el=document.getElementById(w.id); if (el) el.style.zIndex=w.z; UI.focus=w.id; }
function closeWin(w){ UI.wins=UI.wins.filter(x=>x!==w); document.getElementById(w.id)?.remove(); }
function makeDraggable(el, w){
  el.addEventListener('pointerdown', ()=>{ if (UI.focus!==w.id){ focusWin(w); renderDock(); } }, true);
  const drag=(handle, fn)=>handle.addEventListener('pointerdown', e=>{
    if (e.target.closest('button') || w.max) return; e.preventDefault();
    const s={x:e.clientX,y:e.clientY,wx:w.x,wy:w.y,ww:w.w,wh:w.h};
    const mv=ev=>{ fn(s, ev.clientX-s.x, ev.clientY-s.y); place(el,w); };
    const up=()=>{ removeEventListener('pointermove',mv); removeEventListener('pointerup',up); };
    addEventListener('pointermove',mv); addEventListener('pointerup',up);
  });
  const desk=()=>$('#desk').getBoundingClientRect();
  drag(el.querySelector('.bar'), (s,dx,dy)=>{ w.x=clamp(s.wx+dx, 80-w.w, desk().width-80); w.y=clamp(s.wy+dy, 0, desk().height-36); });
  drag(el.querySelector('.grip'), (s,dx,dy)=>{ w.w=Math.max(300,s.ww+dx); w.h=Math.max(240,s.wh+dy); });
  el.querySelector('.bar').addEventListener('dblclick', e=>{ if(!e.target.closest('button')){ w.max=!w.max; place(el,w); } });
  el.querySelector('.wbtns').addEventListener('click', e=>{ const k=e.target.dataset.w; if (k==='close') closeWin(w); else if (k==='min') w.min=true; else if (k==='max') w.max=!w.max; render(); });
}
function place(el,w){
  el.classList.toggle('max', w.max); el.hidden=w.min;
  if (!w.max) Object.assign(el.style,{left:w.x+'px',top:w.y+'px',width:w.w+'px',height:w.h+'px'});
  else Object.assign(el.style,{left:'',top:'',width:'',height:''});
}

/* ---- rendering ---- */
const APP = id => APPS.find(a=>a.id===id);
const unread = () => S.mail.filter(m=>!m.read).length;
const openChoices = () => S.mail.filter(m=>m.choices && m.done===undefined && m.biz).length;
function badge(id){ if (id==='mail') return unread()||''; if (id==='ledger') return S.tax.owed>0?'!':''; if (id==='venture') return openChoices()||''; return ''; }
function wallpaperTier(){ const n=S.peakNW; return n>=1e9?5 : n>=1e7?4 : n>=1e6?3 : n>=1e5?2 : (n>=1e4||owns('pc2'))?1 : 0; }
/* ---- desktop ---- */
const DESK_HIDDEN = ['market','files','calc'];        // reachable from the Start menu or a website
const PINNED = ['browser','bank','mail'];
const appIcon = (a, size) => `<span class="tile t-${a.id}">${icon(a.icon,size)}${badge(a.id)?`<i class="badge">${badge(a.id)}</i>`:''}</span>`;
function trackInstalls(){
  const have=Object.keys(S.apps);
  if (!UI.seenApps){ UI.seenApps=new Set(have); return; }
  for (const id of have) if (!UI.seenApps.has(id)){
    UI.seenApps.add(id); if (DESK_HIDDEN.includes(id)) continue;
    UI.installing[id]=true; const game=S;
    setTimeout(()=>{ delete UI.installing[id]; if (S===game) render(); }, 3200);
  }
}
function renderDesk(){
  trackInstalls();
  $('#wall').className='tier'+wallpaperTier();
  $('#icons').innerHTML = APPS.filter(a=>S.apps[a.id] && !DESK_HIDDEN.includes(a.id) && !UI.installing[a.id]).map(a=>`<button class="dicon" data-a="open" data-p="${a.id}">${appIcon(a,27)}<span>${a.name}</span></button>`).join('');
  const sav = S.savings>=.005 ? `<em>+ ${money(S.savings, S.savings>=1e5)} in savings</em>` : '';
  $('#balance').innerHTML = `<button data-a="open" data-p="bank" aria-label="Open Wallet"><span class="tile t-bank">${icon('wallet',24)}</span><span><b class="${S.cash<0?'down':''}">${money(S.cash, Math.abs(S.cash)>=1e7)}</b><small>Wallet balance</small>${sav}</span></button>`;
  $('#installs').innerHTML = Object.keys(UI.installing).map(id=>`<div class="install">${appIcon(APP(id),18)}<span><b>Installing: ${APP(id).name}</b><i><i></i></i></span></div>`).join('');
}
/* ---- taskbar ---- */
function gameTime(){
  const mins = Math.round(clamp(8*60 + (dayHours()-Math.max(0,S.hours))*60, 0, 23*60+55)/5)*5;
  const h=Math.floor(mins/60), m=mins%60;
  return `${h%12||12}:${String(m).padStart(2,'0')} ${h<12?'AM':'PM'}`;
}
const SPEEDS = [[0,'❚❚','Pause time'],[1,'1×','Normal speed'],[3,'3×','Fast'],[10,'10×','Very fast']];
function renderDock(){
  const openIds=[...new Set(UI.wins.map(w=>w.app))];
  const ids=[...PINNED, ...openIds.filter(i=>!PINNED.includes(i))];
  $('#dock').innerHTML = ids.map(id=>{ const a=APP(id), mine=UI.wins.filter(w=>w.app===id), on=mine.some(w=>w.id===UI.focus && !w.min);
    return `<button class="dk ${mine.length?'run':''} ${on?'on':''}" data-a="task" data-p="${id}" title="${a.name}" aria-label="${a.name}">${appIcon(a,19)}</button>`; }).join('');
  $('#startbtn').classList.toggle('on', UI.menu);
  const un=S.notes.length ? S.notes.filter(n=>n.d>=S.day-1).length : 0;
  $('#sys').innerHTML = `<span class="speeds" role="group" aria-label="Time speed">${SPEEDS.map(([v,l,t])=>`<button class="${UI.speed===v?'on':''}" data-a="speed" data-p="${v}" title="${t}" aria-label="${t}">${l}</button>`).join('')}</span>
    <button class="trayb" data-a="tray" aria-label="Notifications">${icon('bell',18)}${un?'<i></i>':''}</button>
    <span class="clock"><b id="clocktime">${gameTime()}</b><small>${dateStr()}</small></span>`;
}
function renderStart(){
  const el=$('#startmenu'); el.hidden=!UI.menu; if (!UI.menu) return;
  const apps=APPS.filter(a=>S.apps[a.id] && a.id!=='market');
  const done=Object.keys(S.goals).length;
  el.innerHTML = `<h3>${esc(S.name)}’s computer</h3><small>Net worth ${money(S.nwCache, Math.abs(S.nwCache)>=1e5)}</small>
   <div class="sapps">${apps.map(a=>`<button data-a="open" data-p="${a.id}">${appIcon(a,20)}<span>${a.name}</span></button>`).join('')}</div>
   <div class="slinks"><button data-a="goals">${icon('flag',17)}Goals <small>${done}/${GOALS.length}</small></button><button data-a="menu">${icon('disk',17)}Save, load, new game</button><button data-a="help">${icon('help',17)}How to play</button><button data-a="poweroff">${icon('power',17)}Power off</button></div>`;
}
function renderWin(w){
  const el=document.getElementById(w.id); if (!el) return;
  place(el,w); el.style.zIndex=w.z; if (w.min) return;
  const body=el.querySelector('.body');
  const keep={}; body.querySelectorAll('input[id],select[id],textarea[id]').forEach(i=>keep[i.id]=i.value);
  const focusId=document.activeElement?.id, scroll=body.scrollTop, sc2=[...body.querySelectorAll('[data-scroll]')].map(e=>e.scrollTop);
  const view=V[w.app];
  const caret=document.activeElement?.selectionStart;
  let html; try { html=view.render(w); } catch(err){ console.error(err); html=empty('This app hit an error. Close the window and open it again.'); }
  const sig=w.app+JSON.stringify(w.view);
  body.innerHTML=html;
  el.querySelector('.bar b').textContent = view.title ? view.title(w) : APP(w.app).name;
  el.querySelector('.wicon').innerHTML = icon(APP(w.app).icon,15);
  for (const id in keep){ const i=body.querySelector('#'+CSS.escape(id)); if (i) i.value=keep[id]; }
  if (focusId){ const i=body.querySelector('#'+CSS.escape(focusId)); if (i){ i.focus({preventScroll:true}); if (caret!=null && i.setSelectionRange) try{ i.setSelectionRange(caret,caret); }catch(e){} } }
  if (w.sig===sig){ body.scrollTop=scroll; body.querySelectorAll('[data-scroll]').forEach((e,i)=>e.scrollTop=sc2[i]||0); } else body.scrollTop=0;
  w.sig=sig;
}
function render(){
  if (!UI.started) return;
  renderDesk(); UI.wins.forEach(renderWin); renderDock(); renderStart(); renderTray(); flushToasts();
}
function flushToasts(){
  const list=G.toasts.splice(0); const box=$('#toasts');
  for (const t of list.slice(-4)){
    const el=document.createElement('div'); el.className='toast '+t.kind;
    el.innerHTML=`<b>${esc(t.title)}</b><span>${esc(t.body)}</span>`;
    if (t.app && S.apps[t.app]) { el.dataset.a='open'; el.dataset.p=t.app; }
    box.appendChild(el); setTimeout(()=>el.remove(), t.kind==='bad'||t.kind==='goal'?7000:4500);
  }
  while (box.children.length>4) box.firstChild.remove();
}
function say(msg, kind='info'){ toast('Tinbox', msg, kind); }
function renderTray(){
  const el=$('#tray'); el.hidden=!UI.tray; if (!UI.tray) return;
  el.innerHTML=`<h3>Notifications</h3><div class="traylist">${S.notes.slice(0,40).map(n=>`<div class="n ${n.kind||''}"><small>${dateStr(n.d)}</small><b>${esc(n.title)}</b><span>${esc(n.body)}</span></div>`).join('')||empty('Nothing yet.')}</div>`;
}

/* ---- modal ---- */
function modal(html, cls=''){ const m=$('#modal'); m.hidden=false; m.innerHTML=`<div class="sheet ${cls}" role="dialog" aria-modal="true">${html}</div>`; m.querySelector('button,input,textarea')?.focus(); }
function closeModal(){ $('#modal').hidden=true; $('#modal').innerHTML=''; UI.game=null; }
function ask(text, yes, act, params=[]){ modal(`<p>${text}</p><div class="row end">${btn('Cancel','closemodal')}${btn(yes,'confirmed',[act,...params],'primary')}</div>`,'small'); }

/* ---- time: runs by itself. No "end day" button. ---- */
const HOURS_PER_SECOND = .05;            // at 1×, one in-game day lasts about four real minutes
function rollover(){
  let n=0;
  while (S.hours<=.001 && n++<8){
    const closing=S.day, before=S.nwCache;
    endDay();
    if (closing%7===0){
      const rows=S.ledger.filter(t=>t.d>closing-7 && t.d<=closing && t.c!=='Transfer');
      note('Your week', `In ${money(sum(rows.filter(t=>t.a>0),t=>t.a))} · out ${money(-sum(rows.filter(t=>t.a<0),t=>t.a))} · net worth ${S.nwCache>=before?'up':'down'} today. Details are in Wallet.`, 'info', 'bank');
    }
  }
  return n;
}
const timeHeld = () => !UI.started || !$('#modal').hidden || document.hidden || UI.pointer || document.activeElement?.tagName==='SELECT';
function tick(){
  if (!UI.speed || timeHeld()) return;
  S.hours = Math.round((S.hours - HOURS_PER_SECOND*UI.speed)*100)/100;
  if (S.hours<=.001){ rollover(); autosave(); render(); return; }
  const c=$('#clocktime'); if (c) c.textContent=gameTime();
  if (++UI.ticks%10===0) autosave();
}

/* ---- global actions ---- */
A.open=id=>openApp(id);
A.view=(wid,key,val)=>{ const w=UI.wins.find(w=>w.id===wid); if (w) w.view[key]=val; };
A.task=id=>{
  const mine=UI.wins.filter(w=>w.app===id);
  if (!mine.length) return openApp(id);
  const w=mine.find(w=>w.id===UI.focus) || mine[mine.length-1];
  if (UI.focus===w.id && !w.min) w.min=true; else { w.min=false; focusWin(w); }
  UI.menu=false;
};
A.startmenu=()=>{ UI.menu=!UI.menu; UI.tray=false; };
A.speed=v=>{ UI.speed=+v; };
A.goals=()=>openApp('files',{sec:'goals'});
A.poweroff=()=>{ autosave(); UI.menu=false; closeModal(); showBoot(false); };
A.tray=()=>{ UI.tray=!UI.tray; UI.menu=false; };
A.closemodal=()=>closeModal();
A.confirmed=(act,...p)=>{ closeModal(); return A[act](...p); };
A.menu=()=>{ UI.menu=false; modal(`<h2>Tinbox OS</h2><p class="muted">The game autosaves as you play${Store.ok?'':' — but this browser is blocking storage, so use “Export save”'}.</p>
  <h3>Save slots</h3>${[1,2,3].map(n=>{const t=Store.get(SLOT(n)), o=t&&readSave(t); return `<div class="row between slot"><span><b>Slot ${n}</b><small>${o?`${esc(o.name)} · ${dateStr(o.day)} · ${money(o.nwCache,true)}`:'Empty'}</small></span><span class="row">${btn('Save here','saveslot',[n])}${btn('Load','loadslot',[n],'',!o)}</span></div>`;}).join('')}
  <div class="row wrap">${btn('Export save','exportsave')}${btn('Import save','importsave')}${btn('How to play','help')}${btn('New game','newconfirm')}</div>
  <div class="row end">${btn('Close','closemodal',[],'primary')}</div>`); };
A.saveslot=n=>{ const ok=Store.set(SLOT(n), JSON.stringify(S)); closeModal(); say(ok?`Saved to slot ${n}.`:'Storage is blocked. Use Export save.'); };
A.loadslot=n=>{ const o=readSave(Store.get(SLOT(n))||''); if (o) loadGame(o); };
A.exportsave=()=>{ modal(`<h2>Export save</h2><p class="muted">Keep this text somewhere safe. Paste it into Import save to continue on any computer.</p><textarea id="savetext" readonly>${esc(JSON.stringify(S))}</textarea><div class="row end">${btn('Download file','downloadsave')}${btn('Copy','copysave')}${btn('Close','closemodal',[],'primary')}</div>`); };
A.copysave=()=>{ const t=$('#savetext'); const sel=()=>{t.select(); say('Press Ctrl+C or ⌘C to copy.');render();}; try{ navigator.clipboard.writeText(t.value).then(()=>{say('Save copied.'); flushToasts();}, sel);}catch(e){sel();} };
A.downloadsave=()=>{ try{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'})); a.download=`five-hundred-day${S.day}.json`; document.body.appendChild(a); a.click(); a.remove(); }catch(e){} say('If no file appears, this viewer blocks downloads. Use Copy.'); };
A.importsave=()=>modal(`<h2>Import save</h2><p class="muted">Paste exported save text, or choose a save file.</p><input type="file" id="savefile" accept=".json,.txt"><textarea id="savein" placeholder="Paste save text here"></textarea><div class="row end">${btn('Cancel','closemodal')}${btn('Load it','doimport',[],'primary')}</div>`);
A.doimport=()=>{ const o=readSave($('#savein').value); if (!o) return 'That is not a Five Hundred save.'; loadGame(o); };
A.newconfirm=()=>ask('Start over with $500? Your autosave is replaced. Save slots are kept.','Start over','newgame');
A.newgame=()=>{ closeModal(); showBoot(true); };
A.help=()=>{ UI.menu=false; modal(`<h2>How to play</h2><ul class="help">
 <li><b>Look around.</b> Nothing is assigned to you. Open Search, type simple words such as “jobs”, “business” or “investing”, and see what exists. Ads lead to real places too.</li>
 <li><b>Time runs on its own.</b> Pause or speed it up from the taskbar. Jobs, pickups and repairs move the clock forward. Time stops while a pop-up is open.</li>
 <li><b>Wallet.</b> Your balance, what came in and what went out.</li>
 <li><b>Bills.</b> Rent, living costs, wages and loan payments leave every Sunday night. Taxes are billed every 13 weeks.</li>
 <li><b>Risk is real.</b> Shares, property, coins and businesses can all lose money.</li></ul><div class="row end">${btn('Got it','closemodal',[],'primary')}</div>`); };

function loadGame(o){ S=o; closeModal(); UI.wins.slice().forEach(closeWin); UI.tray=false; UI.menu=false; UI.installing={}; UI.speed=1; UI.started=true; $('#boot').hidden=true; $('#os').hidden=false; G.toasts=[]; refresh(); UI.seenApps=null; autosave(); render(); say('Game loaded.'); flushToasts(); }
function showBoot(forceNew){
  UI.started=false; $('#os').hidden=true; const b=$('#boot'); b.hidden=false;
  const saved = !forceNew && readSave(Store.get(SLOT('auto'))||'');
  b.innerHTML=`<div class="bootbox"><div class="bootlogo">$500</div><h1>Five Hundred</h1><p>A rented room, an old computer, and five hundred dollars. What you build from here is up to you.</p>
   ${saved?`<button class="btn primary wide" id="cont">Continue as ${esc(saved.name)} · ${dateStr(saved.day)} · ${money(saved.nwCache,true)}</button>`:''}
   <label for="pname">Your name</label><div class="row"><input id="pname" maxlength="24" placeholder="Alex" autocomplete="off"><button class="btn ${saved?'':'primary'}" id="start">Power on</button></div>
   <button class="lnk" id="bootimport">Import a save</button></div>`;
  $('#cont')?.addEventListener('click',()=>loadGame(saved));
  const go=()=>{ UI.wins.slice().forEach(closeWin); UI.tray=false; UI.menu=false; UI.installing={}; UI.speed=1; UI.seenApps=null; newGame($('#pname').value.trim()||'Alex'); UI.started=true; b.hidden=true; $('#os').hidden=false; $('#deskq').value=''; $('#taskq').value=''; $('#toasts').innerHTML=''; autosave(); render();
    /* the computer just sits there. A message arrives a moment later. */
    const game=S; setTimeout(()=>{ if (S===game && UI.started){ toast('New mail · Jo (old roommate)','you made it!!','mail','mail'); flushToasts(); } }, 2500); };
  $('#start').addEventListener('click',go); $('#pname').addEventListener('keydown',e=>{ if(e.key==='Enter') go(); });
  $('#bootimport').addEventListener('click',()=>A.importsave());
}
function boot(){
  G.flow=true;
  setInterval(tick, 1000);
  addEventListener('pointerdown', ()=>UI.pointer=true, true);
  for (const ev of ['pointerup','pointercancel','blur']) addEventListener(ev, ()=>setTimeout(()=>UI.pointer=false,60), true);
  document.addEventListener('pointerdown', e=>{ if (UI.menu && !e.target.closest('#startmenu,#startbtn')){ UI.menu=false; renderStart(); $('#startbtn').classList.remove('on'); } });
  for (const id of ['deskform','taskform']) $('#'+id).addEventListener('submit', e=>{ e.preventDefault(); if (!UI.started) return; const i=e.target.querySelector('input'); runSearch(i.value); i.value=''; i.blur(); refresh(); autosave(); render(); });
  document.addEventListener('click', e=>{
    const el=e.target.closest('[data-a]'); if (!el || el.disabled) return;
    e.preventDefault();
    const name=el.dataset.a, params=el.dataset.p? el.dataset.p.split('|') : [];
    if (!A[name]) return;
    if (el.classList.contains('toast')) el.remove();
    const msg=A[name](...params);
    if (UI.started){ if (typeof msg==='string') say(msg); if (S.hours<=.001) rollover(); refresh(); autosave(); render(); flushToasts(); }
    else if (typeof msg==='string') { const t=$('#savein'); if (t){ t.value=''; t.placeholder=msg; } }
  });
  document.addEventListener('change', e=>{ if (e.target.id==='savefile'){ const f=e.target.files[0]; if (f) f.text().then(t=>$('#savein').value=t); } });
  document.addEventListener('keydown', e=>{
    if (e.key==='Escape'){ if (!$('#modal').hidden) closeModal(); else if (UI.tray||UI.menu){ UI.tray=false; UI.menu=false; renderTray(); renderStart(); renderDock(); } }
    if (e.key==='Enter' && e.target.dataset?.enter){ e.preventDefault(); e.target.closest('.body')?.querySelector(`[data-a="${e.target.dataset.enter}"]`)?.click(); }
  });
  showBoot(false);
}
