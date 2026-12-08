// ═══════════════════════════════════════════════════
// ABA REGISTRAR — seções reorganizáveis + últimos registros
// Cada formulário fica numa <section class="reg-sec" data-sec="...">.
// A ordem, as seções ocultas e as recolhidas ficam em regLayout (sincronizado).
// ═══════════════════════════════════════════════════
const REG_SECTIONS=[
  {id:'tirz',  title:'Tirzepatida',         ic:'💉', color:'var(--teal)'},
  {id:'klow',  title:'Klow',                ic:'💚', color:'var(--green)'},
  {id:'test',  title:'Testosterona',        ic:'🧪', color:'var(--blue)'},
  {id:'medida',title:'Medidas corporais',   ic:'⚖️', color:'var(--pink)'},
  {id:'supl',  title:'Suplementos',         ic:'🌿', color:'var(--purple)'},
  {id:'med',   title:'Medicamentos',        ic:'💊', color:'var(--amber)'},
  {id:'water', title:'Água',                ic:'💧', color:'var(--blue)'},
  {id:'sleep', title:'Sono',                ic:'😴', color:'var(--purple)'},
];
function allRegSections(){
  const custom=customHormones.map(h=>({id:'custom:'+h.id,title:h.nome,ic:'💉',color:h.cor||'var(--purple)'}));
  // personalizados entram logo após a Testosterona por padrão
  const base=[...REG_SECTIONS];const i=base.findIndex(s=>s.id==='test');
  base.splice(i+1,0,...custom);
  return base;
}
function orderedRegSections(){
  const all=allRegSections();
  const pos=id=>{const i=regLayout.order.indexOf(id);return i<0?1000+all.findIndex(s=>s.id===id):i;};
  return [...all].sort((a,b)=>pos(a.id)-pos(b.id));
}
function isSecHidden(id){return regLayout.hidden.includes(id);}
function isSecCollapsed(id){return (regLayout.collapsed||[]).includes(id);}

// Monta os cabeçalhos e aplica ordem/visibilidade
function renderRegister(){
  const cont=document.getElementById('regSections');if(!cont)return;
  const secs=orderedRegSections();
  secs.forEach(s=>{
    const el=cont.querySelector(`.reg-sec[data-sec="${CSS.escape(s.id)}"]`);if(!el)return;
    cont.appendChild(el);                          // reordena
    el.style.display=isSecHidden(s.id)?'none':'';
    el.classList.toggle('collapsed',isSecCollapsed(s.id));
    el.style.setProperty('--sec',s.color);
    let hd=el.querySelector(':scope > .reg-hd');
    if(!hd){hd=document.createElement('div');hd.className='reg-hd';el.prepend(hd);}
    hd.innerHTML=`<span class="drag-handle" title="Arrastar para reordenar" aria-label="Arrastar">⠿</span>
      <button class="reg-ttl" onclick="toggleRegCollapse('${s.id}')" aria-expanded="${!isSecCollapsed(s.id)}">
        <span class="reg-ic">${s.ic}</span><span class="reg-name">${escH(s.title)}</span><span class="reg-count" id="rc_${cssId(s.id)}"></span>
        <span class="reg-chev">⌄</span></button>
      <button class="ic-btn" title="Ocultar seção" onclick="hideRegSection('${s.id}')">👁‍🗨</button>`;
  });
  const hiddenN=secs.filter(s=>isSecHidden(s.id)).length;
  const hb=document.getElementById('regHiddenNote');
  if(hb){hb.style.display=hiddenN?'':'none';hb.innerHTML=`${hiddenN} seção${hiddenN>1?'ões ocultas':' oculta'} · <button class="link-btn" onclick="openRegManager()">mostrar</button>`;}
  initRegDnD();
  renderRegRecent();
}
function cssId(id){return id.replace(/[^a-z0-9_-]/gi,'_');}

function toggleRegCollapse(id){
  regLayout.collapsed=regLayout.collapsed||[];
  const i=regLayout.collapsed.indexOf(id);
  if(i<0)regLayout.collapsed.push(id);else regLayout.collapsed.splice(i,1);
  save();renderRegister();
}
function expandRegSection(id){
  if(regLayout.collapsed&&regLayout.collapsed.includes(id)){regLayout.collapsed=regLayout.collapsed.filter(x=>x!==id);}
  if(regLayout.hidden.includes(id)){regLayout.hidden=regLayout.hidden.filter(x=>x!==id);}
  save();renderRegister();
}
function hideRegSection(id){
  const s=allRegSections().find(x=>x.id===id);
  if(!confirm(`Ocultar a seção "${s?s.title:id}" da aba Registrar?\n\nNenhum dado é apagado. Você pode mostrá-la de novo em “Organizar”.`))return;
  if(!regLayout.hidden.includes(id))regLayout.hidden.push(id);
  save();renderRegister();toast('Seção oculta');
}
function saveRegOrderFromDom(){
  const cont=document.getElementById('regSections');
  regLayout.order=[...cont.querySelectorAll('.reg-sec')].map(e=>e.dataset.sec);
  save();
}

// ── Organizar (lista com ↑ ↓ e mostrar/ocultar) ────
function openRegManager(){
  const secs=orderedRegSections();
  openSheet(`
    <div class="sh-hd"><div><div class="sh-title">Organizar Registrar</div><div class="sh-sub">Mude a ordem e escolha quais seções aparecem</div></div><button class="sh-x" onclick="closeSheet()">✕</button></div>
    <div id="regMgrList" class="mgr-list">${secs.map((s,i)=>`
      <div class="mgr-item${isSecHidden(s.id)?' off':''}" data-sec="${escH(s.id)}">
        <span class="mgr-ic">${s.ic}</span><span class="mgr-name">${escH(s.title)}</span>
        <button class="ic-btn" title="Subir" ${i===0?'disabled':''} onclick="moveRegSec('${s.id}',-1)">↑</button>
        <button class="ic-btn" title="Descer" ${i===secs.length-1?'disabled':''} onclick="moveRegSec('${s.id}',1)">↓</button>
        <label class="switch" title="Mostrar"><input type="checkbox" ${isSecHidden(s.id)?'':'checked'} onchange="toggleRegHidden('${s.id}',this.checked)"><span></span></label>
      </div>`).join('')}</div>
    <div class="ce-actions"><button class="btn btn-ghost" onclick="resetRegLayout()">↺ Ordem original</button><button class="btn btn-t" onclick="closeSheet()">Concluir</button></div>
  `);
}
function moveRegSec(id,dir){
  const ids=orderedRegSections().map(s=>s.id);
  const i=ids.indexOf(id),j=i+dir;if(j<0||j>=ids.length)return;
  [ids[i],ids[j]]=[ids[j],ids[i]];
  regLayout.order=ids;save();renderRegister();openRegManager();
}
function toggleRegHidden(id,show){
  regLayout.hidden=regLayout.hidden.filter(x=>x!==id);
  if(!show)regLayout.hidden.push(id);
  save();renderRegister();
  const it=document.querySelector(`#regMgrList .mgr-item[data-sec="${CSS.escape(id)}"]`);if(it)it.classList.toggle('off',!show);
}
function resetRegLayout(){
  regLayout.order=[];regLayout.hidden=[];regLayout.collapsed=[];
  save();renderRegister();openRegManager();toast('↺ Ordem original restaurada');
}

// ── Arrastar (mouse e toque) pelo ícone ⠿ ──────────
let regDrag=null;
function initRegDnD(){
  const cont=document.getElementById('regSections');if(!cont)return;
  cont.querySelectorAll('.reg-sec > .reg-hd .drag-handle').forEach(h=>{
    if(h.dataset.dnd)return;h.dataset.dnd='1';
    h.addEventListener('pointerdown',regDragStart);
  });
}
function regDragStart(e){
  if(e.button!=null&&e.button!==0)return;
  e.preventDefault();
  const sec=e.currentTarget.closest('.reg-sec');if(!sec)return;
  regDrag={sec,y:e.clientY,pid:e.pointerId,moved:false};
  sec.classList.add('dragging');
  if(navigator.vibrate)try{navigator.vibrate(10);}catch(_){}
  document.addEventListener('pointermove',regDragMove,{passive:false});
  document.addEventListener('pointerup',regDragEnd);
  document.addEventListener('pointercancel',regDragEnd);
  regDrag.timer=setInterval(()=>{
    const main=document.querySelector('.main');if(!main||!regDrag)return;
    const vh=window.innerHeight;
    if(regDrag.y<120)main.scrollTop-=12;else if(regDrag.y>vh-130)main.scrollTop+=12;
  },16);
}
function regDragMove(e){
  if(!regDrag)return;e.preventDefault();
  regDrag.y=e.clientY;regDrag.moved=true;
  const cont=document.getElementById('regSections');
  const others=[...cont.querySelectorAll('.reg-sec')].filter(x=>x!==regDrag.sec&&x.style.display!=='none');
  for(const o of others){
    const r=o.getBoundingClientRect();
    if(e.clientY>r.top&&e.clientY<r.bottom&&e.clientX>=r.left&&e.clientX<=r.right){
      const before=e.clientY<r.top+r.height/2;
      if(before&&o.previousElementSibling!==regDrag.sec)cont.insertBefore(regDrag.sec,o);
      else if(!before&&o.nextElementSibling!==regDrag.sec)cont.insertBefore(regDrag.sec,o.nextElementSibling);
      break;
    }
  }
}
function regDragEnd(){
  if(!regDrag)return;
  clearInterval(regDrag.timer);
  regDrag.sec.classList.remove('dragging');
  const moved=regDrag.moved;regDrag=null;
  document.removeEventListener('pointermove',regDragMove);
  document.removeEventListener('pointerup',regDragEnd);
  document.removeEventListener('pointercancel',regDragEnd);
  if(moved){saveRegOrderFromDom();toast('✅ Ordem salva');}
}

// ── Últimos registros de cada seção (editar / excluir) ──
function regItemsFor(secId,limit){
  const byDate=(a,b)=>String(b.date).localeCompare(String(a.date));
  if(secId==='water')return waterEntries.slice().sort(byDate).slice(0,limit).map(e=>({
    id:e.id,ic:'💧',t:fmtN(+e.ml,0)+' ml',d:fmtDT(e.date),edit:`editWater('${e.id}')`,del:`delWater('${e.id}')`}));
  if(secId==='sleep')return sleepLog.slice().sort(byDate).slice(0,limit).map(s=>({
    id:s.id,ic:'😴',t:fmtHours(s.hours)+(s.quality?' · '+['','😫','😕','😐','😊','😴'][s.quality]:''),d:fmtD(s.date)+' · '+s.start+'→'+s.end,edit:`editSleep('${s.id}')`,del:`delSleep('${s.id}')`}));
  let f;
  if(secId.startsWith('custom:')){const hid=secId.slice(7);f=d=>d.tipo==='custom'&&d.hormoneId===hid;}
  else f=d=>d.tipo===secId;
  return doses.filter(f).sort(byDate).slice(0,limit).map(d=>{
    const info=dInfo(d);
    let t;
    if(d.tipo==='medida')t=[d.peso?fmtN(d.peso,1)+' kg':'',d.cintura?fmtN(d.cintura,1)+' cm':'',d.imc?'IMC '+d.imc:''].filter(Boolean).join(' · ');
    else t=(d.tipo==='supl'||d.tipo==='med'?d.nome+' · ':'')+(d.dose!=null?fmtN(+d.dose)+' '+(d.unit||'mg'):'')+(d.ui?' · '+d.ui+' UI':'');
    return{id:d.id,ic:info.icon,t,d:fmtDT(d.date)+(d.local?' · '+d.local:''),edit:`editDose('${d.id}')`,del:`deleteDose('${d.id}')`};
  });
}
function fmtHours(h){if(h==null)return'—';const H=Math.floor(h),M=Math.round((h-H)*60);return H+'h'+(M?String(M).padStart(2,'0'):'');}
function regCountFor(secId){
  if(secId==='water')return waterEntries.length;
  if(secId==='sleep')return sleepLog.length;
  if(secId.startsWith('custom:')){const hid=secId.slice(7);return doses.filter(d=>d.tipo==='custom'&&d.hormoneId===hid).length;}
  return doses.filter(d=>d.tipo===secId).length;
}
let regRecentOpen={};
function renderRegRecent(only){
  allRegSections().forEach(s=>{
    if(only&&only!==s.id)return;
    const sec=document.querySelector(`.reg-sec[data-sec="${CSS.escape(s.id)}"]`);if(!sec)return;
    let box=sec.querySelector(':scope > .reg-body > .reg-recent');
    if(!box){const body=sec.querySelector(':scope > .reg-body');if(!body)return;box=document.createElement('div');box.className='reg-recent';body.appendChild(box);}
    const n=regCountFor(s.id);
    const cnt=document.getElementById('rc_'+cssId(s.id));if(cnt)cnt.textContent=n?String(n):'';
    const open=regRecentOpen[s.id]!==false;
    const lim=regRecentOpen[s.id+'_all']?30:5;
    const items=regItemsFor(s.id,lim);
    if(!items.length){box.innerHTML='';return;}
    box.innerHTML=`<button class="rr-toggle" onclick="toggleRegRecent('${s.id}')"><span>Últimos registros</span><span class="muted">${n}</span><span class="reg-chev ${open?'':'rot'}">⌄</span></button>
      ${open?`<div class="rec-list">${items.map(it=>`<div class="rec-item${(it.id===editingDoseId||it.id===editingWaterId||it.id===editingSleepId)?' editing':''}">
        <div class="rec-ic">${it.ic}</div>
        <div class="rec-main"><div class="rec-t">${escH(it.t)}</div><div class="rec-d">${escH(it.d)}</div></div>
        <button class="ic-btn" title="Editar" onclick="${it.edit}">✎</button>
        <button class="ic-btn danger" title="Excluir" onclick="${it.del}">🗑</button>
      </div>`).join('')}</div>
      ${n>5?`<button class="link-btn rr-more" onclick="toggleRegRecentAll('${s.id}')">${lim>5?'Mostrar menos':'Ver mais ('+Math.min(n,30)+')'}</button>`:''}`:''}`;
  });
}
function toggleRegRecent(id){regRecentOpen[id]=regRecentOpen[id]===false;renderRegRecent(id);}
function toggleRegRecentAll(id){regRecentOpen[id+'_all']=!regRecentOpen[id+'_all'];renderRegRecent(id);}

// Atualiza as listas quando algum dado muda (chamado por save())
let _regRefresh=0;
function onDataChanged(){
  cancelAnimationFrame(_regRefresh);
  _regRefresh=requestAnimationFrame(()=>{
    const t=document.getElementById('tab-register');
    if(t&&t.classList.contains('active')){renderRegRecent();renderWaterDay();}
  });
}
