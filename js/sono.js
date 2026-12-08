// ═══════════════════════════════════════════════════
// SONO
// ═══════════════════════════════════════════════════
let selectedSleepQuality = 0;
let editingSleepId = null;

function selectSleepQuality(q){
  selectedSleepQuality = q;
  document.getElementById('r-sleep-quality').value = q;
  document.querySelectorAll('.sleep-q-btn').forEach(btn=>{
    const bq = parseInt(btn.getAttribute('data-q'));
    btn.classList.toggle('on', bq === q);
    btn.classList.toggle('dim', bq !== q);
  });
}

function calcSleepHours(start, end){
  const [sh,sm] = start.split(':').map(Number);
  const [eh,em] = end.split(':').map(Number);
  let mins = (eh*60+em) - (sh*60+sm);
  if(mins <= 0) mins += 24*60;
  return mins/60;
}

function updateSleepHint(){
  const s = document.getElementById('r-sleep-start').value;
  const e = document.getElementById('r-sleep-end').value;
  const hint = document.getElementById('r-sleep-hint');
  if(!s || !e){ hint.textContent=''; return; }
  const h = calcSleepHours(s, e);
  const hStr = h.toFixed(1).replace('.',',');
  if(h >= 8){ hint.textContent='✅ '+hStr+'h — Meta de 8h atingida!'; hint.style.color='var(--teal)'; }
  else if(h >= 6){ hint.textContent='⚠️ '+hStr+'h — Abaixo da meta de 8h'; hint.style.color='var(--amber)'; }
  else { hint.textContent='❌ '+hStr+'h — Sono insuficiente!'; hint.style.color='var(--red)'; }
}

function saveSleepLog(){
  const start   = document.getElementById('r-sleep-start').value;
  const end     = document.getElementById('r-sleep-end').value;
  const date    = document.getElementById('r-sleep-date').value;
  const obs     = document.getElementById('r-sleep-obs').value;
  const quality = selectedSleepQuality || 0;
  if(!start || !end){ toast('⚠️ Informe os horários de sono','#f59e0b'); return; }
  if(!date){ toast('⚠️ Informe a data','#f59e0b'); return; }
  const hours = calcSleepHours(start, end);
  if(editingSleepId){
    const s=sleepLog.find(x=>x.id===editingSleepId);
    if(s)Object.assign(s,{date,start,end,hours:+hours.toFixed(2),quality,obs});
    cancelEditSleep(true);
  } else sleepLog.unshift({id:uid(), date, start, end, hours:+hours.toFixed(2), quality, obs});
  save();
  renderHome();
  // Reset form
  document.getElementById('r-sleep-start').value='';
  document.getElementById('r-sleep-end').value='';
  document.getElementById('r-sleep-obs').value='';
  document.getElementById('r-sleep-hint').textContent='';
  document.getElementById('r-sleep-quality').value='';
  selectedSleepQuality=0;
  document.querySelectorAll('.sleep-q-btn').forEach(btn=>{ btn.classList.remove('on','dim'); });
  const hStr=hours.toFixed(1).replace('.',',');
  toast('😴 Sono registrado! '+hStr+'h'+(hours>=8?' ✅':hours>=6?' ⚠️':' ❌'));
}

function editSleep(id){
  const s=sleepLog.find(x=>x.id===id);if(!s)return;
  editingSleepId=id;
  if(!document.getElementById('tab-register').classList.contains('active'))goTab('register',null);
  expandRegSection('sleep');
  document.getElementById('r-sleep-start').value=s.start||'';
  document.getElementById('r-sleep-end').value=s.end||'';
  document.getElementById('r-sleep-date').value=s.date||'';
  document.getElementById('r-sleep-obs').value=s.obs||'';
  if(s.quality)selectSleepQuality(s.quality);
  updateSleepHint();
  const b=document.getElementById('btn-sleep-save');if(b)b.textContent='💾 Salvar alteração';
  const c=document.getElementById('btn-sleep-cancel');if(c)c.style.display='';
  renderRegRecent('sleep');
  setTimeout(()=>document.getElementById('r-sleep-start').scrollIntoView({behavior:'smooth',block:'center'}),80);
}
function cancelEditSleep(silent){
  editingSleepId=null;
  const b=document.getElementById('btn-sleep-save');if(b)b.textContent='😴 Registrar sono';
  const c=document.getElementById('btn-sleep-cancel');if(c)c.style.display='none';
  if(!silent){
    ['r-sleep-start','r-sleep-end','r-sleep-obs'].forEach(i=>document.getElementById(i).value='');
    document.getElementById('r-sleep-hint').textContent='';
    selectedSleepQuality=0;document.querySelectorAll('.sleep-q-btn').forEach(b=>{b.classList.remove('on','dim');});
    renderRegRecent('sleep');toast('Edição cancelada');
  }
}
function delSleep(id){
  const s=sleepLog.find(x=>x.id===id);if(!s)return;
  if(!confirm('Apagar o registro de sono de '+fmtD(s.date)+'?'))return;
  sleepLog=sleepLog.filter(x=>x.id!==id);
  if(editingSleepId===id)cancelEditSleep(true);
  save();renderHome();toast('🗑 Removido');
}
