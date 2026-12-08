function openSidebar(){
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sbOverlay').classList.add('open');
}
function closeSidebar(){
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sbOverlay').classList.remove('open');
}
const TAB_TITLES={home:'Trilha da Saúde',register:'Registrar',history:'Histórico',exames:'Exames',cadastro:'Cadastro',gym:'Atividades Físicas',charts:'Análises',backup:'Backup'};
function goTab(name,btn,keepScroll){
  closeSidebar();
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.sb-item').forEach(b=>b.classList.remove('active'));
  document.getElementById('tab-'+name).classList.add('active');
  if(btn)btn.classList.add('active');
  else{document.querySelectorAll('.sb-item').forEach(b=>{if((b.getAttribute('onclick')||'').includes("'"+name+"'"))b.classList.add('active');});}
  document.querySelectorAll('.bn-item').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));
  const tt=document.getElementById('topTitle');
  if(tt)tt.textContent=TAB_TITLES[name]||'Trilha da Saúde';
  const mainEl=document.querySelector('.main');if(mainEl&&!keepScroll)mainEl.scrollTop=0;
  if(name==='home'){renderHome();renderBodyCharts();renderHomeExamCharts();}
  if(name==='charts'){renderCharts();}
  if(name==='history'){renderHistory();renderGymHist();}
  if(name==='register'){renderCustomRegisterCards();fillRegSelects();setDates();prefillMedidas('tirz');prefillMedidas('medida');renderRegister();renderWaterDay();}
  if(name==='cadastro'){renderStocks();renderCats();renderMetas();renderCustomHormones();renderTestTipos();}
  if(name==='gym'){renderGymTab();setGymDate();}
  if(name==='exames'){renderExames();setExDate();}
  if(name==='backup'){renderWater();renderBackupInfo();}
}
// ═══════════════════════════════════════════════════
// AGREGAÇÃO DIÁRIA DE PESO/CINTURA
// Sempre considera o ÚLTIMO peso e a ÚLTIMA cintura registrados
// naquele dia, de qualquer origem (dose ou treino) — nunca duplica dia.
// ═══════════════════════════════════════════════════
function getDailyBodyData(){
  const byDay={}; // day -> {date, peso, cintura, _pesoTs, _cinturaTs}
  const consider=(dateStr,peso,cintura)=>{
    if(!dateStr)return;
    const day=dateStr.split('T')[0];
    if(!byDay[day])byDay[day]={date:day,peso:null,cintura:null,_pesoTs:null,_cinturaTs:null};
    const ts=new Date(dateStr.includes('T')?dateStr:dateStr+'T12:00:00').getTime();
    const rec=byDay[day];
    if(peso!=null&&(rec._pesoTs===null||ts>=rec._pesoTs)){rec.peso=peso;rec._pesoTs=ts;}
    if(cintura!=null&&(rec._cinturaTs===null||ts>=rec._cinturaTs)){rec.cintura=cintura;rec._cinturaTs=ts;}
  };
  doses.forEach(d=>{if(d.peso||d.cintura)consider(d.date,d.peso||null,d.cintura||null);});
  gymLog.forEach(g=>{if(g.peso)consider(g.date+'T12:00:00',g.peso,null);});
  return Object.values(byDay).sort((a,b)=>a.date.localeCompare(b.date));
}

function renderBodyCharts(){
  if(!window.charts) window.charts={};
  if(window.charts.body){try{window.charts.body.destroy();}catch(e){} delete window.charts.body;}

  const daily=getDailyBodyData();
  const labels=daily.map(d=>{const dt=new Date(d.date+'T12:00:00');return dt.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});});

  // Subtítulo: total de registros, período e novo mínimo de peso
  const sub=document.getElementById('bodyChartSub');
  if(sub){
    if(!daily.length){sub.textContent='Sem registros ainda';}
    else{
      const pesos=daily.filter(d=>d.peso!=null);
      const dtFmt=d=>{const dt=new Date(d+'T12:00:00');return dt.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});};
      let txt=`Dados de ${daily.length} registro${daily.length>1?'s':''} · ${dtFmt(daily[0].date)}–${dtFmt(daily[daily.length-1].date)}`;
      if(pesos.length){
        const minP=pesos.reduce((m,d)=>d.peso<m.peso?d:m,pesos[0]);
        txt+=` · <b style="color:var(--teal)">Novo mínimo: ${minP.peso} kg em ${dtFmt(minP.date)}</b>`;
      }
      sub.innerHTML=txt;
    }
  }

  const cO2={responsive:true,maintainAspectRatio:false,
    interaction:{mode:'index',intersect:false},
    plugins:{legend:{display:false},tooltip:{callbacks:{title:it=>{const d=daily[it[0].dataIndex];return d?fmtD(d.date):'';},label:ctx=>{if(ctx.parsed.y==null)return null;const u=ctx.dataset.yAxisID==='y1'?'cm':'kg';return` ${ctx.dataset.label}: ${fmtN(ctx.parsed.y,1)} ${u}`;}}}},
    scales:{
      x:{grid:{display:false},ticks:{maxRotation:0,autoSkipPadding:16,maxTicksLimit:7}},
      y:{position:'left',grid:{color:gridColor()},ticks:{color:'#00d4aa',maxTicksLimit:6}},
      y1:{position:'right',grid:{drawOnChartArea:false},ticks:{color:'#f5a623',maxTicksLimit:6}}
    }
  };

  // Legenda customizada (evita disputar espaço com o card-hd)
  const legEl=document.getElementById('bodyChartLegend');

  function drawHomeChart(attempt){
    const el=document.getElementById('cBody');
    if(!el)return;
    const ready=el.clientWidth>0;
    if(!ready&&attempt<20){requestAnimationFrame(()=>drawHomeChart(attempt+1));return;}

    const pesoData=daily.map(d=>d.peso);
    const cinData=daily.map(d=>d.cintura);
    const pesoMetaLine=daily.map(d=>{const m=getMetaVigente(metasPeso,d.date);return m?m.val:null;});
    const cinMetaLine=daily.map(d=>{const m=getMetaVigente(metasCintura,d.date);return m?m.val:null;});
    const hasPesoMeta=pesoMetaLine.some(v=>v!=null);
    const hasCinMeta=cinMetaLine.some(v=>v!=null);

    const datasets=[
      {label:'Peso',data:pesoData,borderColor:'#00d4aa',backgroundColor:gradFill('#00d4aa',0.22),tension:0.35,cubicInterpolationMode:'monotone',fill:true,pointBackgroundColor:'#00d4aa',pointBorderColor:'transparent',pointRadius:daily.length>40?0:2.5,pointStyle:'circle',spanGaps:true,yAxisID:'y'},
      {label:'Cintura',data:cinData,borderColor:'#f5a623',backgroundColor:'rgba(245,166,35,0.08)',tension:0.35,cubicInterpolationMode:'monotone',fill:false,pointBackgroundColor:'#f5a623',pointBorderColor:'transparent',pointRadius:daily.length>40?0:2.5,pointStyle:'circle',spanGaps:true,yAxisID:'y1'}
    ];
    if(hasPesoMeta)datasets.push({label:'Meta Peso',data:pesoMetaLine,borderColor:'rgba(0,212,170,0.55)',borderDash:[6,4],backgroundColor:'transparent',tension:0,fill:false,pointRadius:0,spanGaps:true,borderWidth:2,yAxisID:'y'});
    if(hasCinMeta)datasets.push({label:'Meta Cintura',data:cinMetaLine,borderColor:'rgba(245,166,35,0.55)',borderDash:[6,4],backgroundColor:'transparent',tension:0,fill:false,pointRadius:0,spanGaps:true,borderWidth:2,yAxisID:'y1'});

    try{
      window.charts.body=new Chart(el,{type:'line',data:{labels,datasets},options:cO2});
    }catch(e){}

    // Monta legenda customizada abaixo do título
    if(legEl){
      legEl.innerHTML=`
        <div class="ld"><div class="ldot" style="background:#00d4aa"></div>Peso (kg)</div>
        <div class="ld"><div class="ldot" style="background:#f5a623"></div>Cintura (cm)</div>
        ${hasPesoMeta||hasCinMeta?'<div class="ld"><div class="ldot" style="background:transparent;border:1.5px dashed var(--t3)"></div>Meta</div>':''}
      `;
    }
  }
  requestAnimationFrame(()=>drawHomeChart(0));
}

// ═══════════════════════════════════════════════════
// GRÁFICOS DE EXAMES NA TELA INICIAL
// (Perfil Hormonal — Evolução · Lipidograma Completo)
// ═══════════════════════════════════════════════════
function updateHero(){
  const el=document.getElementById('heroHi');if(!el)return;
  const hr=new Date().getHours();
  const nm=(typeof currentUser!=='undefined'&&currentUser&&currentUser.name)?currentUser.name.split(' ')[0]:'';
  el.textContent=(hr<12?'Bom dia':hr<18?'Boa tarde':'Boa noite')+(nm?', '+nm:'');
  const sub=document.getElementById('heroSub');
  if(sub){const d=new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});sub.textContent=d.charAt(0).toUpperCase()+d.slice(1);}
}
function renderHomeExamCharts(){updateHero();renderHormonalHome();renderLipidHome();}
