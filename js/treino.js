// ═══════════════════════════════════════════════════
// ACADEMIA / GYM
// ═══════════════════════════════════════════════════
const gymTypes=['cardio','caminhada','corrida','ciclismo','natacao','musculacao','luta','outros'];
function toggleGymType(btn){
  btn.classList.toggle('sel');
  const tipo=btn.getAttribute('data-tipo');
  document.getElementById(tipo+'-section').style.display=btn.classList.contains('sel')?'block':'none';
}


// ═══════════════════════════════════════════════════
// CRONÔMETROS DE TREINO
// ═══════════════════════════════════════════════════
const gymTimers={cardio:{elapsed:0,running:false,interval:null,startTs:0},caminhada:{elapsed:0,running:false,interval:null,startTs:0},corrida:{elapsed:0,running:false,interval:null,startTs:0},ciclismo:{elapsed:0,running:false,interval:null,startTs:0},natacao:{elapsed:0,running:false,interval:null,startTs:0},musc:{elapsed:0,running:false,interval:null,startTs:0},luta:{elapsed:0,running:false,interval:null,startTs:0},outros:{elapsed:0,running:false,interval:null,startTs:0}};

function fmtTimer(sec){
  const h=Math.floor(sec/3600),m=Math.floor((sec%3600)/60),s=sec%60;
  return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
}
function updateTimerDisplay(tipo){
  const t=gymTimers[tipo];
  const el=document.getElementById('gym-'+tipo+'-timer');
  if(el)el.textContent=fmtTimer(t.elapsed);
  const minEl=document.getElementById('gym-'+tipo+'-min-display');
  if(minEl)minEl.textContent=Math.round(t.elapsed/60)+' min';
  updateTimerProgress(tipo);
  calcGymCal(tipo);
}

function calcGymCal(tipo){
  const t=gymTimers[tipo];
  const manual=parseInt(document.getElementById('gym-'+tipo+'-min').value);
  const min=manual || Math.round(t.elapsed/60);
  if(!min)return;
  const lastPeso = doses.find(d=>(d.tipo==='tirz'||d.tipo==='test')&&d.peso)?.peso || 80;
  // MET (Metabolic Equivalent of Task) — estimativa de intensidade moderada por atividade
  let met;
  if(tipo==='cardio'){
    const mod=document.getElementById('gym-cardio-modal').value;
    const cardioMETS={Esteira:9,'Dança':5.5,Escada:8,Bicicleta:7,'Elíptico':7,'Pular corda':12,Outro:6};
    met=cardioMETS[mod]||6;
  } else {
    const METS={caminhada:3.5,corrida:9.8,ciclismo:8,natacao:8,musc:5,luta:10,outros:4};
    met=METS[tipo]||4;
  }
  const cal = Math.round(met * lastPeso * (min/60));
  const el=document.getElementById('gym-'+tipo+'-cal');
  if(el) el.value = cal;
}

function updateTimerProgress(tipo){
  const t=gymTimers[tipo];
  const goalEl=document.getElementById('gym-'+tipo+'-goal');
  const wrap=document.getElementById('gym-'+tipo+'-prog-wrap');
  if(!goalEl||!wrap)return;
  const goalMin=parseFloat(goalEl.value);
  if(!goalMin||goalMin<=0){wrap.style.display='none';return;}
  wrap.style.display='block';
  const elapsedMin=t.elapsed/60;
  let pct=goalMin>0?(elapsedMin/goalMin*100):0;
  const pctClamped=Math.max(0,Math.min(100,pct));
  const bar=document.getElementById('gym-'+tipo+'-prog-bar');
  const lbl=document.getElementById('gym-'+tipo+'-prog-label');
  const pctEl=document.getElementById('gym-'+tipo+'-prog-pct');
  if(bar)bar.style.width=pctClamped+'%';
  if(lbl)lbl.textContent=elapsedMin.toFixed(1)+' / '+goalMin+' min';
  // Cor: verde quando atinge/passa a meta, senão a cor padrão
  if(pct>=100){
    if(bar)bar.style.background='var(--green)';
    if(pctEl){pctEl.textContent='🎯 '+Math.round(pct)+'%';pctEl.style.color='var(--green)';}
  } else {
    const colors={cardio:'var(--pink)',caminhada:'var(--green)',corrida:'var(--blue)',ciclismo:'var(--orange)',natacao:'var(--teal)',musc:'var(--purple)',luta:'var(--red)',outros:'var(--amber)'};
    if(bar)bar.style.background=colors[tipo]||'var(--teal)';
    if(pctEl){pctEl.textContent=Math.round(pct)+'%';pctEl.style.color=colors[tipo]||'var(--teal)';}
  }
}
function timerStart(tipo){
  const t=gymTimers[tipo];
  if(t.running)return;
  t.running=true;t.startTs=Date.now()-t.elapsed*1000;
  t.interval=setInterval(()=>{t.elapsed=Math.floor((Date.now()-t.startTs)/1000);updateTimerDisplay(tipo);},1000);
  const st=document.getElementById('gym-'+tipo+'-timer-status');if(st){st.textContent='⏱ Em andamento...';st.style.color='var(--green)';}
}
function timerPause(tipo){
  const t=gymTimers[tipo];
  if(!t.running)return;
  t.running=false;clearInterval(t.interval);
  const st=document.getElementById('gym-'+tipo+'-timer-status');if(st){st.textContent='⏸ Pausado em '+fmtTimer(t.elapsed);st.style.color='var(--amber)';}
}
function timerStop(tipo){
  const t=gymTimers[tipo];
  t.running=false;clearInterval(t.interval);
  const mins=Math.round(t.elapsed/60);
  const minInput=document.getElementById('gym-'+tipo+'-min');
  if(minInput)minInput.value=mins;
  updateTimerProgress(tipo);
  // Status com info da meta
  const goalEl=document.getElementById('gym-'+tipo+'-goal');
  const goalMin=goalEl?parseFloat(goalEl.value):0;
  const st=document.getElementById('gym-'+tipo+'-timer-status');
  if(st){
    let txt='✅ Concluído: '+mins+' min ('+fmtTimer(t.elapsed)+')';
    if(goalMin>0){const pct=Math.round(t.elapsed/60/goalMin*100);txt+=' · '+(pct>=100?'🎯 meta atingida!':pct+'% da meta');}
    st.textContent=txt;st.style.color=goalMin>0&&(t.elapsed/60>=goalMin)?'var(--green)':'var(--blue)';
  }
  if(mins>0)toast('⏱ '+mins+' min registrados');
}
function timerReset(tipo){
  const t=gymTimers[tipo];
  t.running=false;clearInterval(t.interval);t.elapsed=0;t.startTs=0;
  updateTimerDisplay(tipo);
  const st=document.getElementById('gym-'+tipo+'-timer-status');if(st){st.textContent='Cronômetro parado';st.style.color='var(--t3)';}
  // Limpa também a meta e a barra
  const goalEl=document.getElementById('gym-'+tipo+'-goal');if(goalEl)goalEl.value='';
  const wrap=document.getElementById('gym-'+tipo+'-prog-wrap');if(wrap)wrap.style.display='none';
}
function resetAllTimers(){['cardio','caminhada','corrida','ciclismo','natacao','musc','luta','outros'].forEach(timerReset);}

function saveGym(){
  const date=document.getElementById('gym-date').value;
  if(!date){toast('⚠️ Selecione a data','#f59e0b');return;}
  const treinos=[];
  // Helper: minutos do timer (se rodou) ou do campo manual
  const getMin=(tipo)=>{const manual=parseInt(document.getElementById('gym-'+tipo+'-min').value);if(manual)return manual;return Math.round(gymTimers[tipo].elapsed/60);};

  // Cardio genérico (Esteira, Dança, Escada, Bicicleta, etc. — via modalidade)
  const cardioBtn=document.querySelector('[data-tipo=cardio]');
  if(cardioBtn&&cardioBtn.classList.contains('sel')){
    const min=getMin('cardio');
    const bpm=parseInt(document.getElementById('gym-cardio-bpm').value)||null;
    const km=parseFloat(document.getElementById('gym-cardio-km').value)||null;
    const goal=parseFloat(document.getElementById('gym-cardio-goal').value)||null;
    const cal=parseInt(document.getElementById('gym-cardio-cal').value)||0;
    const modal=document.getElementById('gym-cardio-modal').value;
    treinos.push({tipo:'cardio',label:'Cardio',modal,min,bpm,km,goal,cal,icon:'🔥',color:'var(--pink)'});
  }

  // Atividades de distância (mesmo padrão: bpm + km + meta + cronômetro + calorias)
  const distActivities=[
    {tipo:'caminhada',label:'Caminhada',icon:'🚶',color:'var(--green)'},
    {tipo:'corrida',label:'Corrida',icon:'🏃',color:'var(--blue)'},
    {tipo:'ciclismo',label:'Ciclismo',icon:'🚴',color:'var(--orange)'},
    {tipo:'natacao',label:'Natação',icon:'🏊',color:'var(--teal)'}
  ];
  distActivities.forEach(act=>{
    const btn=document.querySelector('[data-tipo='+act.tipo+']');
    if(!btn||!btn.classList.contains('sel'))return;
    const min=getMin(act.tipo);
    const bpm=parseInt(document.getElementById('gym-'+act.tipo+'-bpm').value)||null;
    const km=parseFloat(document.getElementById('gym-'+act.tipo+'-km').value)||null;
    const goal=parseFloat(document.getElementById('gym-'+act.tipo+'-goal').value)||null;
    const cal=parseInt(document.getElementById('gym-'+act.tipo+'-cal').value)||0;
    treinos.push({tipo:act.tipo,label:act.label,modal:act.label,min,bpm,km,goal,cal,icon:act.icon,color:act.color});
  });

  const muscBtn=document.querySelector('[data-tipo=musculacao]');
  const lutaBtn=document.querySelector('[data-tipo=luta]');
  const outrosBtn=document.querySelector('[data-tipo=outros]');
  if(muscBtn&&muscBtn.classList.contains('sel')){
    const min=getMin('musc');
    const bpm=parseInt(document.getElementById('gym-musc-bpm').value)||null;
    const goal=parseFloat(document.getElementById('gym-musc-goal').value)||null;
    const cal=parseInt(document.getElementById('gym-musc-cal').value)||0;
    treinos.push({tipo:'musculacao',label:'Musculação',modal:document.getElementById('gym-musc-foco').value,min,bpm,goal,cal,icon:'💪',color:'var(--purple)'});
  }
  if(lutaBtn&&lutaBtn.classList.contains('sel')){
    const min=getMin('luta');
    const bpm=parseInt(document.getElementById('gym-luta-bpm').value)||null;
    const goal=parseFloat(document.getElementById('gym-luta-goal').value)||null;
    const cal=parseInt(document.getElementById('gym-luta-cal').value)||0;
    treinos.push({tipo:'luta',label:'Luta',modal:document.getElementById('gym-luta-modal').value,min,bpm,goal,cal,icon:'🥊',color:'var(--red)'});
  }
  if(outrosBtn&&outrosBtn.classList.contains('sel')){
    const min=getMin('outros');
    const bpm=parseInt(document.getElementById('gym-outros-bpm').value)||null;
    const km=parseFloat(document.getElementById('gym-outros-km').value)||null;
    const desc=document.getElementById('gym-outros-desc').value;
    const goal=parseFloat(document.getElementById('gym-outros-goal').value)||null;
    const cal=parseInt(document.getElementById('gym-outros-cal').value)||0;
    treinos.push({tipo:'outros',label:desc||'Outros',modal:desc,min,bpm,km,goal,cal,icon:'⚡',color:'var(--amber)'});
  }
  if(!treinos.length){toast('⚠️ Selecione pelo menos uma atividade','#f59e0b');return;}
  const totalMin=treinos.reduce((acc,t)=>acc+t.min,0);
  const peso=parseFloat(document.getElementById('gym-peso').value)||null;
  const obs=document.getElementById('gym-obs').value;
  // Merge with existing entry on same date if exists
  const existIdx=gymLog.findIndex(g=>g.date===date);
  if(existIdx>=0){
    const ex=gymLog[existIdx];
    // Merge treinos (avoid duplicating same tipo)
    treinos.forEach(t=>{
      const dup=ex.treinos.findIndex(et=>et.tipo===t.tipo);
      if(dup>=0){ex.treinos[dup].min+=t.min;if(t.bpm)ex.treinos[dup].bpm=t.bpm;if(t.km)ex.treinos[dup].km=(ex.treinos[dup].km||0)+t.km;}
      else{ex.treinos.push(t);}
    });
    ex.totalMin=ex.treinos.reduce((a,t)=>a+t.min,0);
    if(peso)ex.peso=peso;
    if(obs)ex.obs=(ex.obs?ex.obs+' | ':'')+obs;
  } else {
    gymLog.unshift({id:uid(),date,treinos,totalMin,peso,obs});
  }
  save();
  // Reset
  document.querySelectorAll('.gym-type-btn').forEach(b=>{b.classList.remove('sel');});
  gymTypes.forEach(t=>document.getElementById(t+'-section').style.display='none');
  ['gym-cardio-min','gym-caminhada-min','gym-corrida-min','gym-ciclismo-min','gym-natacao-min','gym-musc-min','gym-luta-min','gym-outros-min','gym-peso',
   'gym-cardio-bpm','gym-cardio-km','gym-caminhada-bpm','gym-caminhada-km','gym-corrida-bpm','gym-corrida-km','gym-ciclismo-bpm','gym-ciclismo-km','gym-natacao-bpm','gym-natacao-km',
   'gym-musc-bpm','gym-luta-bpm','gym-outros-bpm','gym-outros-km',
   'gym-cardio-goal','gym-caminhada-goal','gym-corrida-goal','gym-ciclismo-goal','gym-natacao-goal','gym-musc-goal','gym-luta-goal','gym-outros-goal',
   'gym-cardio-cal','gym-caminhada-cal','gym-corrida-cal','gym-ciclismo-cal','gym-natacao-cal','gym-musc-cal','gym-luta-cal','gym-outros-cal'
  ].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
  document.getElementById('gym-obs').value='';
  resetAllTimers();
  renderGymTab();renderHome();toast('🏃 Atividade registrada!');
}

function getWeekGym(){
  const wsStr=getWeekStartStr();
  const weStr=getWeekEndStr();
  return gymLog.filter(g=>g.date>=wsStr&&g.date<=weStr);
}

function renderGymTab(){
  const weekLogs=getWeekGym();
  const weekDays=new Set(weekLogs.map(g=>g.date)).size;
  const totalMin=weekLogs.reduce((a,g)=>a+g.totalMin,0);
  const ewd=document.getElementById('gym-week-days');
  const ewst=document.getElementById('gym-week-stat');
  if(ewd)ewd.textContent=weekDays+' dias';
  if(ewst)ewst.textContent=weekDays+' treinos · '+totalMin+' min total';

  // Mini calendar dots for current week
  const wdEl=document.getElementById('gymWeekDays');
  if(wdEl){
    const dias=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
    const ws=getWeekStart();
    const dots=dias.map((d,i)=>{
      const dt=new Date(ws);dt.setDate(ws.getDate()+i);
      const ds=dt.toISOString().split('T')[0];
      const hasGym=weekLogs.some(g=>g.date===ds);
      const isToday=ds===today();
      return`<div style="flex:1;text-align:center">
        <div style="font-size:9px;color:var(--t3);margin-bottom:3px">${d}</div>
        <div style="width:28px;height:28px;border-radius:50%;margin:0 auto;display:flex;align-items:center;justify-content:center;font-size:13px;${hasGym?'background:rgba(52,211,153,0.2);border:1.5px solid var(--green)':isToday?'border:1.5px solid var(--teal)':'border:1px solid var(--b2)'}">
          ${hasGym?'✓':isToday?'·':''}
        </div>
      </div>`;
    });
    wdEl.innerHTML=dots.join('');
  }

  // Chart weekly minutes by day
  renderGymWeekChart(weekLogs);

  // List
  const el=document.getElementById('gymList');
  if(!el)return;
  if(!gymLog.length){el.innerHTML='<div class="empty-st"><div class="ic">🏋️</div>Nenhum treino registrado</div>';return;}
  el.innerHTML=[...gymLog].sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,30).map(g=>{
    const dObj=new Date(g.date+'T12:00:00');
    const diaSemana=dObj.toLocaleDateString('pt-BR',{weekday:'short'});
    return`<div class="gym-day-card">
      <div class="gym-day-hd">
        <div>
          <div style="font-size:12px;font-weight:700">${diaSemana.toUpperCase()} — ${fmtD(g.date)}</div>
          <div style="font-size:10px;color:var(--t3)">${g.totalMin} min total ${g.peso?'· '+g.peso+' kg':''}</div>
        </div>
        <div class="gym-day-act">
          <button class="ic-btn" title="Adicionar atividade neste dia" onclick="openGymActEditor('${g.id}',-1)">＋</button>
          <button class="ic-btn" title="Editar dia (data, peso, observações)" onclick="openGymDayEditor('${g.id}')">✎</button>
          <button class="del-btn" title="Excluir o dia inteiro" onclick="delGym('${g.id}')">✕</button>
        </div>
      </div>
      ${g.treinos.map((t,i)=>`<div class="gym-act-row">
        <span style="font-size:16px">${t.icon}</span>
        <div style="flex:1;min-width:0">
          <div style="font-size:11px;font-weight:600;color:${t.color}">${escH(t.label)}</div>
          <div style="font-size:10px;color:var(--t3)">${escH(t.modal||'')} · ${t.min} min${t.goal?' <span style="color:'+(t.min>=t.goal?'var(--green)':'var(--amber)')+'">(meta '+t.goal+'min · '+Math.round(t.min/t.goal*100)+'%)</span>':''}${t.bpm?' · ❤️ '+t.bpm+' bpm':''}${t.km?' · 📏 '+t.km+' km':''}${t.cal?' · 🔥 '+t.cal+' kcal':''}</div>
        </div>
        <button class="ic-btn sm" title="Editar atividade" onclick="openGymActEditor('${g.id}',${i})">✎</button>
        <button class="ic-btn sm danger" title="Excluir só esta atividade" onclick="delGymAct('${g.id}',${i})">🗑</button>
      </div>`).join('')}
      ${g.obs?`<div style="font-size:10px;color:var(--t3);margin-top:4px;padding-top:4px;border-top:1px solid var(--b2)">📝 ${escH(g.obs)}</div>`:''}
    </div>`;
  }).join('');
}

function delGym(id){
  const g=gymLog.find(x=>x.id===id);if(!g)return;
  const n=(g.treinos||[]).length;
  if(!confirm(`Excluir o dia ${fmtD(g.date)} inteiro?\n\n${n} atividade${n===1?'':'s'} ser${n===1?'á':'ão'} apagada${n===1?'':'s'}. Para apagar só uma, use o 🗑 ao lado dela.`))return;
  gymLog=gymLog.filter(x=>x.id!==id);gymChanged('🗑 Dia removido');
}
function gymChanged(msg){save();renderGymTab();renderHome();if(msg)toast(msg);}
function recalcGymDay(g){g.totalMin=(g.treinos||[]).reduce((a,t)=>a+(+t.min||0),0);}

// ── Editar / excluir uma atividade do dia ──
const GYM_TIPOS={
  cardio:    {label:'Cardio',icon:'🔥',color:'var(--pink)',  km:true, sug:['Esteira','Dança','Escada','Bicicleta','Elíptico','Pular corda','Outro']},
  caminhada: {label:'Caminhada',icon:'🚶',color:'var(--green)',km:true, sug:['Caminhada']},
  corrida:   {label:'Corrida',icon:'🏃',color:'var(--blue)',  km:true, sug:['Corrida','Esteira']},
  ciclismo:  {label:'Ciclismo',icon:'🚴',color:'var(--orange)',km:true,sug:['Ciclismo','Bicicleta ergométrica']},
  natacao:   {label:'Natação',icon:'🏊',color:'var(--teal)',  km:true, sug:['Natação']},
  musculacao:{label:'Musculação',icon:'💪',color:'var(--purple)',km:false,sug:['Peito e Tríceps','Costas e Bíceps','Pernas','Ombro e Trapézio','Full Body','Superior','Inferior','Abdômen','Outro']},
  luta:      {label:'Luta',icon:'🥊',color:'var(--red)',     km:false,sug:['Muay Thai','Jiu-Jitsu','Boxe','MMA','Judô','Karatê','Outro']},
  outros:    {label:'Outros',icon:'⚡',color:'var(--amber)',  km:true, sug:['Pilates','Yoga','Alongamento']}
};
function delGymAct(id,i){
  const g=gymLog.find(x=>x.id===id);if(!g||!g.treinos[i])return;
  const t=g.treinos[i];
  if(!confirm(`Excluir "${t.label}${t.modal&&t.modal!==t.label?' — '+t.modal:''}" (${t.min} min) de ${fmtD(g.date)}?\n\nAs outras atividades do dia continuam.`))return;
  g.treinos.splice(i,1);
  if(!g.treinos.length){gymLog=gymLog.filter(x=>x.id!==id);gymChanged('🗑 Atividade removida (o dia ficou vazio)');return;}
  recalcGymDay(g);gymChanged('🗑 Atividade removida');
}
let gymEdit=null;
function openGymActEditor(id,i){
  const g=gymLog.find(x=>x.id===id);if(!g)return;
  const isNew=i<0;
  const t=isNew?{tipo:'musculacao',modal:'',min:'',bpm:'',km:'',cal:'',goal:''}:g.treinos[i];if(!t)return;
  gymEdit={id,i};
  const tipo=GYM_TIPOS[t.tipo]?t.tipo:'outros';
  const v=x=>x==null?'':escH(x);
  openSheet(`
    <div class="sh-hd"><div><div class="sh-title">${isNew?'Nova atividade':'Editar atividade'}</div><div class="sh-sub">${isNew?'Adicionar em ':'Treino de '}${fmtD(g.date)}</div></div><button class="sh-x" onclick="closeSheet()">✕</button></div>
    <div class="fg"><label>Tipo</label><select id="ga-tipo" onchange="gaSync()">${Object.entries(GYM_TIPOS).map(([k,o])=>`<option value="${k}"${k===tipo?' selected':''}>${o.icon} ${o.label}</option>`).join('')}</select></div>
    <div class="fg"><label id="ga-modal-l">Modalidade / foco</label><input type="text" id="ga-modal" list="ga-sug" value="${v(t.modal)}" placeholder="Escolha ou digite"><datalist id="ga-sug"></datalist></div>
    <div class="frow">
      <div class="fg"><label>⏱ Minutos</label><input type="number" inputmode="numeric" id="ga-min" min="0" step="1" value="${v(t.min)}"></div>
      <div class="fg"><label>❤️ Batimentos (bpm)</label><input type="number" inputmode="numeric" id="ga-bpm" min="30" max="230" step="1" value="${v(t.bpm)}"></div>
    </div>
    <div class="frow">
      <div class="fg" id="ga-km-box"><label>📏 Distância (km)</label><input type="number" inputmode="decimal" id="ga-km" min="0" step="0.01" value="${v(t.km)}"></div>
      <div class="fg"><label>🔥 Calorias (kcal)</label><input type="number" inputmode="numeric" id="ga-cal" min="0" step="1" value="${v(t.cal||'')}"></div>
    </div>
    <div class="frow">
      <div class="fg"><label>🎯 Meta (min)</label><input type="number" inputmode="numeric" id="ga-goal" min="0" step="1" value="${v(t.goal)}"></div>
      <div class="fg"><label>📅 Data</label><input type="date" id="ga-date" value="${g.date}"></div>
    </div>
    <div class="ce-actions">
      ${isNew?'':`<button class="btn ce-del" onclick="closeSheet();setTimeout(()=>delGymAct('${id}',${i}),220)">Excluir</button>`}
      <button class="btn btn-g" onclick="saveGymAct()">${isNew?'Adicionar':'Salvar alterações'}</button>
    </div>`);
  gaSync(true);
}
function gaSync(first){
  const k=document.getElementById('ga-tipo').value,o=GYM_TIPOS[k];
  document.getElementById('ga-sug').innerHTML=o.sug.map(x=>`<option value="${escH(x)}">`).join('');
  document.getElementById('ga-km-box').style.display=o.km?'':'none';
  document.getElementById('ga-modal-l').textContent=k==='musculacao'?'Foco muscular':k==='outros'?'Descrição':'Modalidade';
  const m=document.getElementById('ga-modal');
  const isSug=Object.values(GYM_TIPOS).some(x=>x.sug.includes(m.value)||x.label===m.value);
  // ao trocar o tipo, troca a modalidade padrão (texto digitado por você é mantido)
  if(!first&&(!m.value||isSug))m.value=o.sug.length===1?o.sug[0]:'';
  if(first&&!m.value&&o.sug.length===1)m.value=o.sug[0];
}
function saveGymAct(){
  if(!gymEdit)return;
  const g=gymLog.find(x=>x.id===gymEdit.id);if(!g)return;
  const num=(id,int)=>{const s=document.getElementById(id).value;if(s==='')return null;const n=int?parseInt(s):parseFloat(s);return isFinite(n)?n:null;};
  const tipo=document.getElementById('ga-tipo').value,o=GYM_TIPOS[tipo];
  const min=num('ga-min',true);
  if(!min||min<=0){toast('⚠️ Informe os minutos','#f59e0b');return;}
  const date=document.getElementById('ga-date').value;
  if(!date){toast('⚠️ Informe a data','#f59e0b');return;}
  const modal=document.getElementById('ga-modal').value.trim();
  const upd={tipo,label:tipo==='outros'?(modal||'Outros'):o.label,modal:modal||o.label,icon:o.icon,color:o.color,
    min,bpm:num('ga-bpm',true),km:o.km?num('ga-km'):null,cal:num('ga-cal',true)||0,goal:num('ga-goal',true)};
  const isNew=gymEdit.i<0;
  let t;
  if(isNew)t=upd;
  else{t=Object.assign({},g.treinos[gymEdit.i],upd);g.treinos.splice(gymEdit.i,1);}
  if(date===g.date){
    if(isNew)g.treinos.push(t);else g.treinos.splice(gymEdit.i,0,t);
  }else{
    let dst=gymLog.find(x=>x.date===date&&x.id!==g.id);
    if(!dst){dst={id:uid(),date,treinos:[],totalMin:0,peso:null,obs:''};gymLog.push(dst);}
    dst.treinos.push(t);recalcGymDay(dst);
    if(!g.treinos.length)gymLog=gymLog.filter(x=>x.id!==g.id);
  }
  recalcGymDay(g);
  gymEdit=null;closeSheet();
  gymChanged(isNew?'✅ Atividade adicionada':date!==g.date?'✅ Atividade movida para '+fmtD(date):'✅ Atividade atualizada');
}
// ── Editar o dia (data, peso, observações) ──
function openGymDayEditor(id){
  const g=gymLog.find(x=>x.id===id);if(!g)return;
  openSheet(`
    <div class="sh-hd"><div><div class="sh-title">Editar dia de treino</div><div class="sh-sub">${(g.treinos||[]).length} atividade(s) · ${g.totalMin} min</div></div><button class="sh-x" onclick="closeSheet()">✕</button></div>
    <div class="frow">
      <div class="fg"><label>📅 Data</label><input type="date" id="gd-date" value="${g.date}"></div>
      <div class="fg"><label>⚖️ Peso (kg)</label><input type="number" inputmode="decimal" id="gd-peso" step="0.1" value="${g.peso??''}"></div>
    </div>
    <div class="fg"><label>📝 Observações</label><textarea id="gd-obs">${escH(g.obs||'')}</textarea></div>
    <div class="ce-actions"><button class="btn btn-g" onclick="saveGymDay('${id}')">Salvar alterações</button></div>`);
}
function saveGymDay(id){
  const g=gymLog.find(x=>x.id===id);if(!g)return;
  const date=document.getElementById('gd-date').value;
  if(!date){toast('⚠️ Informe a data','#f59e0b');return;}
  const p=parseFloat(document.getElementById('gd-peso').value);
  g.peso=isFinite(p)?p:null;
  g.obs=document.getElementById('gd-obs').value.trim();
  let msg='✅ Dia atualizado';
  if(date!==g.date){
    const dst=gymLog.find(x=>x.date===date&&x.id!==g.id);
    if(dst){
      if(!confirm(`Já existe treino em ${fmtD(date)}. Juntar as atividades nesse dia?`))return;
      dst.treinos.push(...g.treinos);recalcGymDay(dst);
      if(g.peso&&!dst.peso)dst.peso=g.peso;
      if(g.obs)dst.obs=(dst.obs?dst.obs+' | ':'')+g.obs;
      gymLog=gymLog.filter(x=>x.id!==g.id);msg='✅ Atividades juntadas em '+fmtD(date);
    }else g.date=date;
  }
  closeSheet();gymChanged(msg);
}
function clearAllGym(){if(confirm('Apagar todos os treinos?')){gymLog=[];save();renderGymTab();renderHome();toast('🗑 Treinos apagados');}}

// ── Monta os blocos de cada atividade (mesmos IDs de antes) ──
const GYM_DEFS=[
  {sec:'cardio',key:'cardio',label:'Cardio',ic:'🔥',c:'pink',pre:'<div class="fg"><label>Modalidade</label><select id="gym-cardio-modal"><option>Esteira</option><option>Dança</option><option>Escada</option><option>Bicicleta</option><option>Elíptico</option><option>Pular corda</option><option>Outro</option></select></div>',bpm:140,km:'se aplicável',cal:true},
  {sec:'caminhada',key:'caminhada',label:'Caminhada',ic:'🚶',c:'green',bpm:110,km:'ex: 3.0',cal:true},
  {sec:'corrida',key:'corrida',label:'Corrida',ic:'🏃',c:'blue',bpm:155,km:'ex: 5.0',cal:true},
  {sec:'ciclismo',key:'ciclismo',label:'Ciclismo',ic:'🚴',c:'orange',bpm:135,km:'ex: 15.0',cal:true},
  {sec:'natacao',key:'natacao',label:'Natação',ic:'🏊',c:'teal',bpm:130,km:'ex: 1.0',cal:true},
  {sec:'musculacao',key:'musc',label:'Musculação',ic:'💪',c:'purple',pre:'<div class="fg"><label>Foco muscular</label><select id="gym-musc-foco"><option>Peito e Tríceps</option><option>Costas e Bíceps</option><option>Pernas</option><option>Ombro e Trapézio</option><option>Full Body</option><option>Superior</option><option>Inferior</option><option>Abdômen</option><option>Outro</option></select></div>',bpm:120,km:null,cal:true},
  {sec:'luta',key:'luta',label:'Luta',ic:'🥊',c:'red',pre:'<div class="fg"><label>Modalidade</label><select id="gym-luta-modal"><option>Muay Thai</option><option>Jiu-Jitsu</option><option>Boxe</option><option>MMA</option><option>Judô</option><option>Karatê</option><option>Outro</option></select></div>',bpm:150,km:null,cal:true},
  {sec:'outros',key:'outros',label:'Outros',ic:'⚡',c:'amber',pre:'<div class="fg"><label>Descrição</label><input type="text" id="gym-outros-desc" placeholder="ex: Pilates, Yoga..."></div>',bpm:110,km:'opcional',cal:true},
];
function buildGymSections(){
  const box=document.getElementById('gymSections');if(!box||box.dataset.built)return;
  box.dataset.built='1';
  box.innerHTML=GYM_DEFS.map(d=>{const k=d.key,col=`var(--${d.c})`;return`
  <div id="${d.sec}-section" class="gym-sec" style="display:none">
    <div class="gym-sec-t" style="color:${col}">${d.ic} ${d.label}</div>
    ${d.pre||''}
    <div class="timer-box">
      <div class="timer-goal"><label for="gym-${k}-goal">🎯 Meta (min)</label><input type="number" inputmode="numeric" id="gym-${k}-goal" placeholder="ex: 30" min="1" step="1" oninput="updateTimerProgress('${k}')"></div>
      <div class="timer-big" style="color:${col}" id="gym-${k}-timer">00:00:00</div>
      <div class="timer-st" id="gym-${k}-timer-status">Cronômetro parado</div>
      <div id="gym-${k}-prog-wrap" style="display:none;margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--t3);margin-bottom:3px"><span id="gym-${k}-prog-label">0 / 0 min</span><span id="gym-${k}-prog-pct" style="font-weight:700;color:${col}">0%</span></div>
        <div class="prog"><div class="prog-fill" id="gym-${k}-prog-bar" style="background:${col};width:0%"></div></div>
      </div>
      <div class="timer-btns">
        <button type="button" class="btn-sm" style="background:rgba(63,217,156,.15);color:var(--green)" onclick="timerStart('${k}')" id="gym-${k}-btn-start">▶ Iniciar</button>
        <button type="button" class="btn-sm" style="background:rgba(245,176,61,.15);color:var(--amber)" onclick="timerPause('${k}')" id="gym-${k}-btn-pause">⏸ Pausar</button>
        <button type="button" class="btn-sm" style="background:rgba(90,168,255,.15);color:var(--blue)" onclick="timerStop('${k}')" id="gym-${k}-btn-stop">⏹ Concluir</button>
      </div>
      <div class="timer-dur">Duração: <b id="gym-${k}-min-display" style="color:${col}">0 min</b> · ou digite abaixo</div>
      <input type="number" inputmode="numeric" class="min" id="gym-${k}-min" placeholder="minutos (manual)" min="0" step="1" oninput="calcGymCal('${k}')">
    </div>
    <div class="frow">
      <div class="fg"><label>❤️ Batimentos (bpm)</label><input type="number" inputmode="numeric" id="gym-${k}-bpm" placeholder="ex: ${d.bpm}" min="30" max="230" step="1"></div>
      ${d.km?`<div class="fg"><label>📏 Distância (km)</label><input type="number" inputmode="decimal" id="gym-${k}-km" placeholder="${d.km}" min="0" step="0.1"></div>`:`<div class="fg"><label>🔥 Calorias (kcal)</label><input type="number" inputmode="numeric" id="gym-${k}-cal" placeholder="calculado" step="1"></div>`}
    </div>
    ${d.km?`<div class="fg"><label>🔥 Calorias estimadas (kcal)</label><input type="number" inputmode="numeric" id="gym-${k}-cal" placeholder="calculado" step="1"></div>`:''}
  </div>`;}).join('');
}
