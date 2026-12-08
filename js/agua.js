// ═══════════════════════════════════════════════════
// ÁGUA
// Cada ingestão é um registro próprio {id, date:'AAAA-MM-DDTHH:MM', ml}.
// O total por dia (waterLog) é recalculado a partir deles em save().
// ═══════════════════════════════════════════════════
let editingWaterId=null;

function getTodayWater(){return waterLog[today()]||0;}
function waterOfDay(day){return waterEntries.filter(e=>String(e.date).slice(0,10)===day).sort((a,b)=>String(a.date).localeCompare(String(b.date)));}
function nowTimeHM(){const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');}

function addWater(ml){
  waterEntries.push({id:uid(),date:today()+'T'+nowTimeHM(),ml});
  save();renderWater();renderWaterDay();
  if(getTodayWater()>=waterGoal)toast('🎉 Meta de hidratação atingida!','var(--green)');else toast('💧 +'+ml+' ml');
}
function resetWater(){
  const n=waterOfDay(today()).length;
  if(!n){toast('Nenhum registro de água hoje');return;}
  if(!confirm('Apagar os '+n+' registros de água de hoje?'))return;
  waterEntries=waterEntries.filter(e=>String(e.date).slice(0,10)!==today());
  save();renderWater();renderWaterDay();toast('🗑 Água de hoje zerada');
}

function setWaterQuick(ml){document.getElementById('r-water-ml').value=ml;}
function saveWaterLog(){
  const ml=parseFloat(document.getElementById('r-water-ml').value);
  if(!ml||ml<=0){toast('⚠️ Informe o volume','#f59e0b');return;}
  const day=document.getElementById('r-water-day').value;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)){toast('⚠️ Informe a data','#f59e0b');return;}
  if(day>today()){toast('⚠️ Data no futuro','#f59e0b');return;}
  const time=document.getElementById('r-water-time').value||'12:00';
  const date=day+'T'+time;
  if(editingWaterId){
    const e=waterEntries.find(x=>x.id===editingWaterId);
    if(e){e.date=date;e.ml=ml;}
    cancelEditWater(true);
    toast('✅ Registro de água atualizado');
  }else{
    waterEntries.push({id:uid(),date,ml});
    const tot=waterLog[day]||0;
    toast(day===today()?((tot+ml)>=waterGoal?'🎉 Meta de hidratação atingida!':'💧 +'+ml+' ml hoje'):'💧 +'+ml+' ml em '+fmtD(day));
  }
  save();
  document.getElementById('r-water-ml').value='';
  // A data escolhida é mantida, para lançar vários registros no mesmo dia
  renderWater();renderWaterDay();renderRegRecent('water');
}
function editWater(id){
  const e=waterEntries.find(x=>x.id===id);if(!e)return;
  editingWaterId=id;
  if(!document.getElementById('tab-register').classList.contains('active'))goTab('register',null);
  document.getElementById('r-water-day').value=String(e.date).slice(0,10);
  document.getElementById('r-water-time').value=String(e.date).slice(11,16)||'12:00';
  document.getElementById('r-water-ml').value=e.ml;
  const b=document.getElementById('btn-water-save');if(b)b.textContent='💾 Salvar alteração';
  const c=document.getElementById('btn-water-cancel');if(c)c.style.display='';
  renderWaterDay();
  setTimeout(()=>document.getElementById('r-water-ml').scrollIntoView({behavior:'smooth',block:'center'}),80);
}
function cancelEditWater(silent){
  editingWaterId=null;
  const b=document.getElementById('btn-water-save');if(b)b.textContent='💧 Registrar água';
  const c=document.getElementById('btn-water-cancel');if(c)c.style.display='none';
  if(!silent){document.getElementById('r-water-ml').value='';toast('Edição cancelada');}
}
function delWater(id){
  const e=waterEntries.find(x=>x.id===id);if(!e)return;
  if(!confirm('Apagar '+e.ml+' ml de '+fmtDT(e.date)+'?'))return;
  waterEntries=waterEntries.filter(x=>x.id!==id);
  if(editingWaterId===id)cancelEditWater(true);
  save();renderWater();renderWaterDay();renderRegRecent('water');toast('🗑 Removido');
}
// Lista dos registros do dia escolhido no formulário
function renderWaterDay(){
  const el=document.getElementById('r-water-daylist');if(!el)return;
  const dayEl=document.getElementById('r-water-day');
  const day=dayEl&&dayEl.value?dayEl.value:today();
  const list=waterOfDay(day);
  const tot=list.reduce((a,e)=>a+(+e.ml),0);
  const pct=Math.min(100,Math.round(tot/waterGoal*100));
  el.innerHTML=`<div class="wd-head"><span>${day===today()?'Hoje':fmtD(day)}</span><b>${fmtN(tot,0)} ml</b><span class="muted">${pct}% da meta</span></div>
    <div class="prog"><div class="prog-fill" style="background:var(--blue);width:${pct}%"></div></div>
    ${list.length?`<div class="rec-list">${list.map(e=>`<div class="rec-item${e.id===editingWaterId?' editing':''}">
      <div class="rec-ic" style="background:rgba(74,158,255,.12)">💧</div>
      <div class="rec-main"><div class="rec-t">${fmtN(+e.ml,0)} ml</div><div class="rec-d">${String(e.date).slice(11,16)}</div></div>
      <button class="ic-btn" title="Editar" onclick="editWater('${e.id}')">✎</button>
      <button class="ic-btn danger" title="Excluir" onclick="delWater('${e.id}')">🗑</button>
    </div>`).join('')}</div>`:'<div class="empty-mini">Nenhum registro neste dia</div>'}`;
}

function setWGoal(){const v=parseInt(document.getElementById('water-goal-inp').value);if(v>=1000&&v<=6000){waterGoal=v;save();renderWater();renderWaterDay();toast('💾 Meta: '+v+' ml/dia');}else toast('⚠️ Entre 1000 e 6000 ml','#f59e0b');}
function renderWater(){
  const cur=getTodayWater(),pct=Math.min(100,Math.round(cur/waterGoal*100));
  const e=id=>document.getElementById(id);
  if(e('w-ml'))e('w-ml').textContent=fmtN(cur,0);
  if(e('w-sub'))e('w-sub').textContent=fmtN(cur,0)+' ml de '+fmtN(waterGoal,0)+' ml';
  if(e('w-badge'))e('w-badge').textContent=pct+'%';
  if(e('wBar'))e('wBar').style.width=pct+'%';
  if(e('w-goal-txt'))e('w-goal-txt').textContent='Meta: '+fmtN(waterGoal,0)+' ml';
  if(e('water-goal-inp'))e('water-goal-inp').value=waterGoal;
}
