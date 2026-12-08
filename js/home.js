// ═══════════════════════════════════════════════════
// AGENDA
// ═══════════════════════════════════════════════════
function saveAgenda(){
  agCfg.tirzInt=parseInt(document.getElementById('ag-tirz-int').value)||7;
  agCfg.testInt=parseInt(document.getElementById('ag-test-int').value)||7;
  agCfg.tirzNext=document.getElementById('ag-tirz-next').value;
  agCfg.testNext=document.getElementById('ag-test-next').value;
  agCfg.tirzDose=parseFloat(document.getElementById('ag-tirz-dose').value)||'';
  agCfg.testDose=parseFloat(document.getElementById('ag-test-dose').value)||'';
  save();renderAgenda();toast('✅ Agenda salva!');
}

function renderAgenda(){
  const e=id=>document.getElementById(id);
  if(e('ag-tirz-int'))e('ag-tirz-int').value=agCfg.tirzInt||7;
  if(e('ag-test-int'))e('ag-test-int').value=agCfg.testInt||7;
  if(e('ag-tirz-next'))e('ag-tirz-next').value=agCfg.tirzNext||'';
  if(e('ag-test-next'))e('ag-test-next').value=agCfg.testNext||'';
  if(e('ag-tirz-dose'))e('ag-tirz-dose').value=agCfg.tirzDose||'';
  if(e('ag-test-dose'))e('ag-test-dose').value=agCfg.testDose||'';
  if(e('water-goal-inp'))e('water-goal-inp').value=waterGoal;

  const el=document.getElementById('agendaList');if(!el)return;
  const meses=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const semanas=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  const events=[];

  if(agCfg.tirzNext){
    const base=new Date(agCfg.tirzNext+'T12:00:00');
    for(let i=0;i<12;i++){const d=new Date(base);d.setDate(base.getDate()+i*(agCfg.tirzInt||7));events.push({date:d,nome:'Tirzepetida',dose:agCfg.tirzDose,color:'var(--teal)',icon:'💉'});}
  }
  if(agCfg.testNext){
    const base=new Date(agCfg.testNext+'T12:00:00');
    for(let i=0;i<12;i++){const d=new Date(base);d.setDate(base.getDate()+i*(agCfg.testInt||7));events.push({date:d,nome:'Testosterona',dose:agCfg.testDose,color:'var(--blue)',icon:'🧪'});}
  }
  events.sort((a,b)=>a.date-b.date);

  const now=Date.now();
  const upcoming=events.filter(ev=>ev.date.getTime()>=now);
  if(e('ag-count'))e('ag-count').textContent=upcoming.length+' prev.';

  if(!events.length){el.innerHTML='<div class="empty-st"><div class="ic">📅</div>Configure as datas acima</div>';updateHomeAgenda([]);return;}

  el.innerHTML=events.map(ev=>{
    const isPast=ev.date.getTime()<now;const isToday=ev.date.toISOString().split('T')[0]===today();
    const diff=Math.round((ev.date.getTime()-now)/86400000);
    const label=isPast?'Passado':isToday?'Hoje!':diff===1?'Amanhã':'em '+diff+'d';
    const lCol=isToday?'var(--red)':isPast?'var(--t3)':diff<=3?'var(--amber)':'var(--green)';
    return`<div class="ag-item" style="opacity:${isPast?0.45:1}">
      <div class="ag-date"><div class="ag-day" style="color:${ev.color}">${ev.date.getDate()}</div><div class="ag-mon">${meses[ev.date.getMonth()]}</div><div style="font-size:8px;color:var(--t3)">${semanas[ev.date.getDay()]}</div></div>
      <div class="ag-content"><div class="ag-name">${ev.icon} ${ev.nome}</div><div class="ag-det">${ev.dose?ev.dose+' mg · ':''}${ev.date.getFullYear()}</div></div>
      <span class="ag-badge" style="background:rgba(255,255,255,0.06);color:${lCol}">${label}</span>
    </div>`;
  }).join('');

  updateHomeAgenda(upcoming.slice(0,4));
}

function updateHomeAgenda(next){
  const homeAg=document.getElementById('homeAgenda');if(!homeAg)return;
  if(!next.length){homeAg.innerHTML='<div class="empty-st">Configure a agenda na aba Agenda</div>';return;}
  const now=Date.now();
  homeAg.innerHTML=next.map(ev=>{
    const diff=Math.round((ev.date.getTime()-now)/86400000);
    const label=diff===0?'🔴 Hoje':diff===1?'⚡ Amanhã':'em '+diff+'d';
    return`<div class="tl-item"><div class="tl-dot" style="background:rgba(255,255,255,0.05)">${ev.icon}</div><div style="flex:1"><div class="tl-name">${ev.nome}</div><div class="tl-det">${ev.dose?ev.dose+' mg':''} · ${ev.date.toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'short'})}</div></div><div class="tl-time" style="color:${diff<=1?'var(--amber)':'var(--teal)'}">${label}</div></div>`;
  }).join('');
}

// ═══════════════════════════════════════════════════
// HOME
// ═══════════════════════════════════════════════════
function dInfo(d){
  if(d.tipo==='klow')return{icon:'💚',bg:'rgba(52,211,153,0.12)'};
  if(d.tipo==='tirz')return{icon:'💉',bg:'rgba(0,212,170,0.12)'};
  if(d.tipo==='test')return{icon:'🧪',bg:'rgba(74,158,255,0.12)'};
  if(d.tipo==='supl')return{icon:'🌿',bg:'rgba(167,139,250,0.12)'};
  if(d.tipo==='med')return{icon:'💊',bg:'rgba(245,158,11,0.12)'};
  if(d.tipo==='water')return{icon:'💧',bg:'rgba(74,158,255,0.12)'};
  if(d.tipo==='custom')return{icon:'💉',bg:'rgba(167,139,250,0.12)'};
  if(d.tipo==='medida')return{icon:'⚖️',bg:'rgba(0,212,170,0.12)'};
  return{icon:'📋',bg:'rgba(255,255,255,0.05)'};
}
function renderHome(){
  const e=id=>document.getElementById(id);
  const lt=doses.find(d=>d.tipo==='tirz');
  if(lt){e('h-tirz').innerHTML=lt.dose+'<span style="font-size:10px;color:var(--t2);margin-left:2px">mg</span>';e('h-tirz-d').textContent=fmtDT(lt.date);}
  const lte=doses.find(d=>d.tipo==='test');
  if(lte){e('h-test').innerHTML=lte.dose+'<span style="font-size:10px;color:var(--t2);margin-left:2px">mg</span>';e('h-test-d').textContent=fmtDT(lte.date);}
  
  // Dados agregados por dia (um peso e uma cintura por dia, sempre o último registro do dia)
  const dailyBody=getDailyBodyData();

  // Peso: inicial (mais antigo) e atual (mais recente)
  const allPeso=dailyBody.filter(d=>d.peso!=null).map(d=>({date:d.date,peso:d.peso,imc:null}));
  if(allPeso.length){
    const pIni=allPeso[0].peso, pAtual=allPeso[allPeso.length-1].peso;
    const pDiff=+(pAtual-pIni).toFixed(1);
    const pColor=pDiff<0?'var(--green)':pDiff>0?'var(--red)':'var(--t2)';
    const pSign=pDiff>0?'+':'';
    const mPeso=getMetaVigente(metasPeso);
    if(e('h-peso-ini'))e('h-peso-ini').textContent=pIni;
    // Atual / Meta
    if(e('h-peso'))e('h-peso').innerHTML=mPeso?pAtual+'<span style="font-size:13px;color:var(--t3)">/'+mPeso.val+'</span>':pAtual;
    // Variação: mostra diff total e % vs meta
    if(e('h-peso-diff')){
      let txt=pSign+pDiff+' kg';
      if(mPeso){const pct=Math.abs(pIni-mPeso.val)>0?Math.abs((pAtual-pIni)/(pIni-mPeso.val)*100):0;txt=pSign+pDiff+' kg ('+Math.abs((pDiff/pIni*100)).toFixed(2)+'%)';}
      e('h-peso-diff').textContent=txt;e('h-peso-diff').style.color=pColor;
    }
    // Progress bar towards meta
    if(mPeso&&e('h-peso-prog-wrap')){
      e('h-peso-prog-wrap').style.display='block';
      const total=pIni-mPeso.val; // total a perder (positivo se meta<inicial)
      const done=pIni-pAtual;     // já perdido
      let prog=total!==0?(done/total*100):100;
      prog=Math.max(0,Math.min(100,prog));
      e('h-peso-prog-bar').style.width=prog+'%';
      const reached=(total>0&&pAtual<=mPeso.val)||(total<0&&pAtual>=mPeso.val);
      e('h-peso-prog-bar').style.background=reached?'var(--green)':'var(--teal)';
      e('h-peso-prog-pct').textContent=(reached?'🎯 ':'')+prog.toFixed(0)+'%';
    } else if(e('h-peso-prog-wrap')){e('h-peso-prog-wrap').style.display='none';}
    const lp=allPeso[allPeso.length-1];
    if(e('h-peso-d'))e('h-peso-d').textContent='Atualizado: '+fmtD(lp.date);
  }
  const allCin=dailyBody.filter(d=>d.cintura!=null).map(d=>({date:d.date,cintura:d.cintura}));
  if(allCin.length){
    const cIni=allCin[0].cintura, cAtual=allCin[allCin.length-1].cintura;
    const cDiff=+(cAtual-cIni).toFixed(1);
    const cColor=cDiff<0?'var(--green)':cDiff>0?'var(--red)':'var(--t2)';
    const cSign=cDiff>0?'+':'';
    const mCin=getMetaVigente(metasCintura);
    if(e('h-cintura-ini'))e('h-cintura-ini').textContent=cIni;
    if(e('h-cintura'))e('h-cintura').innerHTML=mCin?cAtual+'<span style="font-size:13px;color:var(--t3)">/'+mCin.val+'</span>':cAtual;
    if(e('h-cintura-diff')){e('h-cintura-diff').textContent=cSign+cDiff+' cm';e('h-cintura-diff').style.color=cColor;}
    if(mCin&&e('h-cintura-prog-wrap')){
      e('h-cintura-prog-wrap').style.display='block';
      const total=cIni-mCin.val, done=cIni-cAtual;
      let prog=total!==0?(done/total*100):100;prog=Math.max(0,Math.min(100,prog));
      e('h-cintura-prog-bar').style.width=prog+'%';
      const reached=(total>0&&cAtual<=mCin.val)||(total<0&&cAtual>=mCin.val);
      e('h-cintura-prog-bar').style.background=reached?'var(--green)':'var(--blue)';
      e('h-cintura-prog-pct').textContent=(reached?'🎯 ':'')+prog.toFixed(0)+'%';
    } else if(e('h-cintura-prog-wrap')){e('h-cintura-prog-wrap').style.display='none';}
    const lc=allCin[allCin.length-1];
    if(e('h-cintura-d'))e('h-cintura-d').textContent='Atualizado: '+fmtD(lc.date);
  }
  renderWater();
  // Stocks
  const hs=document.getElementById('homeStocks');
  const all=[...klowStocks.map(s=>({name:`💚 Klow ${s.mgUnit}mg/${s.mlUnit}ml ${s.obs?'('+s.obs+')':''}`,rem:+(s.totalMl-s.usedMl).toFixed(4),total:s.totalMl,remMg:+(s.totalMg-s.usedMg).toFixed(4),color:'var(--green)'})),...tirzStocks.map(s=>({name:`💉 Tirz ${s.mgUnit}mg/${s.mlUnit}ml ${s.obs?'('+s.obs+')':''}`,rem:+(s.totalMl-s.usedMl).toFixed(4),total:s.totalMl,remMg:+(s.totalMg-s.usedMg).toFixed(4),color:'var(--teal)'})),...testStocks.map(s=>({name:`🧪 ${s.comp} ${s.conc}mg/ml`,rem:+(s.totalMl-s.usedMl).toFixed(4),total:s.totalMl,remMg:+(s.totalMg-s.usedMg).toFixed(4),color:'var(--blue)'})),...customStocks.map(s=>{const h=customHormones.find(x=>x.id===s.hormoneId);return{name:`💉 ${h?h.nome:'?'} ${s.conc}mg/ml`,rem:+(s.totalMl-s.usedMl).toFixed(4),total:s.totalMl,remMg:+(s.totalMg-s.usedMg).toFixed(4),color:h?h.cor:'var(--purple)'};})];
  if(!all.length)hs.innerHTML='<div class="empty-st">Cadastre estoques na aba Cadastro</div>';
  else hs.innerHTML=all.map(s=>{const pct=Math.max(0,Math.min(100,Math.round(s.rem/s.total*100)));const c=pct>40?s.color:pct>15?'var(--amber)':'var(--red)';return`<div style="margin-bottom:9px"><div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px"><span style="font-weight:600">${s.name}</span><span style="color:${c};font-weight:700">${pct}%</span></div><div class="stock-bar"><div class="stock-fill" style="background:${c};width:${pct}%"></div></div><div class="stock-row"><span>${s.rem.toFixed(2)}ml · ${s.remMg.toFixed(2)}mg restantes</span></div></div>`;}).join('');
  // Gym week summary
  const weekLogs=getWeekGym();const weekDays=new Set(weekLogs.map(g=>g.date)).size;const weekMin=weekLogs.reduce((a,g)=>a+g.totalMin,0);
  if(e('gym-week-badge'))e('gym-week-badge').textContent=weekDays+' dias';
  const gws=document.getElementById('gymWeekSummary');
  if(gws){
    if(!weekLogs.length)gws.innerHTML='<div class="empty-st">Registre atividades na aba Atividades Físicas</div>';
    else gws.innerHTML=`<div style="display:flex;gap:14px;margin-bottom:6px"><div class="sc" style="flex:1;padding:8px"><div class="sl">Dias</div><div class="sv" style="color:var(--green);font-size:20px">${weekDays}</div></div><div class="sc" style="flex:1;padding:8px"><div class="sl">Minutos</div><div class="sv" style="color:var(--green);font-size:20px">${weekMin}</div></div></div>`+weekLogs.slice(0,3).map(g=>`<div class="tl-item"><div class="tl-dot" style="background:rgba(52,211,153,0.12)">🏋️</div><div style="flex:1"><div class="tl-name">${fmtD(g.date)} — ${g.treinos.map(t=>t.icon+t.label).join(', ')}</div><div class="tl-det">${g.totalMin} min total ${g.peso?'· '+g.peso+' kg':''}</div></div></div>`).join('');
  }
  // Agenda
  renderAgenda();
  // Recent doses
  e('tot-badge').textContent=doses.length+' reg.';
  const rd=document.getElementById('recentDoses');
  const recent=doses.filter(d=>d.tipo!=='water').slice(0,6);
  if(!recent.length){rd.innerHTML='<div class="empty-st"><div class="ic">📝</div>Nenhum registro ainda</div>';return;}
  rd.innerHTML=recent.map(d=>{const info=dInfo(d);return`<div class="tl-item"><div class="tl-dot" style="background:${info.bg}">${info.icon}</div><div style="flex:1"><div class="tl-name">${d.nome}</div><div class="tl-det">${d.dose?d.dose+' '+(d.unit||(d.tipo==='tirz'||d.tipo==='test'?'mg':'')):''} ${d.ui?'· '+d.ui+'UI':''} ${d.ml?'· '+d.ml.toFixed(2)+'ml':''} ${d.local?'· '+d.local:''}</div></div><div class="tl-time">${fmtDT(d.date)}</div></div>`;}).join('');
}
