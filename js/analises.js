// ═══════════════════════════════════════════════════
// CHARTS
// ═══════════════════════════════════════════════════
let charts={};
function kc(id){if(charts[id]){charts[id].destroy();delete charts[id];}}
const cO={responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{backgroundColor:'#162840',titleColor:'#e8f4fd',bodyColor:'#8badc4',borderColor:'rgba(0,212,170,0.3)',borderWidth:1}},scales:{x:{grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:'#4a6b82',font:{size:9}}},y:{grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:'#4a6b82',font:{size:9}}}}};

function renderGymWeekChart(weekLogs){
  const el=document.getElementById('cGymWeek');if(!el)return;
  kc('gymWeek');
  const ws=getWeekStart();const dias=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
  const data=dias.map((d,i)=>{
    const dt=new Date(ws);dt.setDate(ws.getDate()+i);
    const ds=dt.toISOString().split('T')[0];
    return weekLogs.filter(g=>g.date===ds).reduce((a,g)=>a+g.totalMin,0);
  });
  // y-axis começa em 0 e mostra inteiros
  charts.gymWeek=new Chart(el,{type:'bar',data:{labels:dias,datasets:[{data,backgroundColor:data.map(v=>v>0?'rgba(52,211,153,0.7)':'rgba(255,255,255,0.06)'),borderRadius:4}]},options:{...cO,scales:{x:{...cO.scales.x},y:{...cO.scales.y,beginAtZero:true,ticks:{...cO.scales.y.ticks,precision:0}}}}});
}

// ═══════════════════════════════════════════════════
// REFERÊNCIAS LABORATORIAIS (homem adulto — variam por laboratório/método)
// ═══════════════════════════════════════════════════
const LAB_REFS={
  testoTotal:{label:'Testosterona Total',short:'Testo Total',unit:'ng/dL',min:264,max:916,color:'#4a9eff'},
  testoLivre:{label:'Testosterona Livre',short:'Testo Livre',unit:'pg/mL',min:9,max:30,color:'#22d3ee'},
  dht:{label:'DHT',short:'DHT',unit:'pg/mL',min:300,max:850,color:'#a78bfa'},
  estradiol:{label:'Estradiol (E2)',short:'Estradiol',unit:'pg/mL',min:10,max:40,color:'#f472b6'},
  prolactina:{label:'Prolactina',short:'Prolactina',unit:'ng/mL',min:4,max:15,color:'#fb923c'},
  lh:{label:'LH',short:'LH',unit:'mUI/mL',min:1.7,max:8.6,color:'#34d399'},
  fsh:{label:'FSH',short:'FSH',unit:'mUI/mL',min:1.5,max:12.4,color:'#00d4aa'},
  shbg:{label:'SHBG',short:'SHBG',unit:'nmol/L',min:10,max:57,color:'#f59e0b'},
  hematocrito:{label:'Hematócrito',short:'Hematócrito',unit:'%',min:40,max:50,color:'#f87171'},
  hemoglobina:{label:'Hemoglobina',short:'Hemoglobina',unit:'g/dL',min:13.5,max:17.5,color:'#fb7185'},
  colTotal:{label:'Colesterol Total',short:'Col. Total',unit:'mg/dL',min:null,max:190,color:'#f87171'},
  ldl:{label:'LDL',short:'LDL',unit:'mg/dL',min:null,max:130,color:'#f59e0b'},
  hdl:{label:'HDL',short:'HDL',unit:'mg/dL',min:40,max:null,color:'#34d399'},
  trig:{label:'Triglicerídeos',short:'Triglicérides',unit:'mg/dL',min:null,max:150,color:'#4a9eff'},
  glicose:{label:'Glicose',short:'Glicose',unit:'mg/dL',min:70,max:99,color:'#a78bfa'},
  psa:{label:'PSA',short:'PSA',unit:'ng/mL',min:null,max:4,color:'#22d3ee'}
};
const HORM_KEYS=['testoTotal','testoLivre','dht','estradiol','prolactina','shbg','lh','fsh'];
const LIPID_KEYS=['colTotal','ldl','hdl','trig','hematocrito','hemoglobina','glicose','psa'];

function fmtN(v,dec){
  if(v==null||isNaN(v))return'—';
  const d=dec!=null?dec:(Math.abs(v)>=100?0:Math.abs(v)>=10?1:2);
  return Number(v).toLocaleString('pt-BR',{maximumFractionDigits:d});
}
function refStatus(v,r){
  if(!r||v==null)return{lbl:'',cls:'na'};
  if(r.min!=null&&v<r.min)return{lbl:'Baixo',cls:'low'};
  if(r.max!=null&&v>r.max)return{lbl:'Alto',cls:'high'};
  return{lbl:'Normal',cls:'ok'};
}
function refText(r){
  if(!r)return'';
  if(r.min!=null&&r.max!=null)return fmtN(r.min)+'–'+fmtN(r.max);
  if(r.max!=null)return'< '+fmtN(r.max);
  if(r.min!=null)return'> '+fmtN(r.min);
  return'';
}
function escH(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

// ═══════════════════════════════════════════════════
// TEMA DOS GRÁFICOS (segue claro/escuro)
// ═══════════════════════════════════════════════════
function cssVar(n){return getComputedStyle(document.body).getPropertyValue(n).trim();}
function hexA(c,a){
  if(!c)return`rgba(0,212,170,${a})`;
  if(c.startsWith('#')){let h=c.slice(1);if(h.length===3)h=h.split('').map(x=>x+x).join('');const n=parseInt(h,16);return`rgba(${n>>16&255},${n>>8&255},${n&255},${a})`;}
  const m=c.match(/[\d.]+/g);return m?`rgba(${m[0]},${m[1]},${m[2]},${a})`:c;
}
function isLight(){return document.body.classList.contains('light');}
function gridColor(){return isLight()?'rgba(15,30,50,0.07)':'rgba(255,255,255,0.05)';}
function applyChartTheme(){
  if(typeof Chart==='undefined')return;
  const t3=cssVar('--t3')||'#4a6b82';
  Chart.defaults.color=t3;
  Chart.defaults.borderColor=gridColor();
  Chart.defaults.font.family="-apple-system,'SF Pro Text','Segoe UI',system-ui,sans-serif";
  Chart.defaults.font.size=10;
  Chart.defaults.elements.line.borderWidth=2;
  Chart.defaults.elements.point.hoverRadius=5;
  Object.assign(Chart.defaults.plugins.tooltip,{
    backgroundColor:isLight()?'rgba(255,255,255,0.97)':'rgba(8,16,30,0.96)',
    titleColor:isLight()?'#0d1a28':'#e6f1fc',bodyColor:isLight()?'#3d5870':'#a9c2d8',
    borderColor:isLight()?'rgba(0,0,0,0.1)':'rgba(255,255,255,0.1)',borderWidth:1,
    padding:10,cornerRadius:10,boxPadding:4,usePointStyle:true,
    titleFont:{weight:'600',size:11},bodyFont:{size:11}
  });
  // gráficos antigos que usam cO herdam o tema
  if(typeof cO!=='undefined'){
    cO.plugins.tooltip={};
    cO.scales.x={grid:{color:gridColor()},ticks:{color:t3,font:{size:10},maxRotation:0,autoSkipPadding:14}};
    cO.scales.y={grid:{color:gridColor()},ticks:{color:t3,font:{size:10}}};
  }
}

// Faixa de referência sombreada atrás das séries
const refBandPlugin={
  id:'refBand',
  beforeDatasetsDraw(chart,args,o){
    if(!o||(o.min==null&&o.max==null))return;
    const{ctx,chartArea:a,scales}=chart;const y=scales[o.axis||'y'];if(!y||!a)return;
    const top=o.max!=null?y.getPixelForValue(o.max):a.top;
    const bot=o.min!=null?y.getPixelForValue(o.min):a.bottom;
    const col=o.color||'#34d399';
    ctx.save();ctx.beginPath();ctx.rect(a.left,a.top,a.width,a.height);ctx.clip();
    ctx.fillStyle=hexA(col,0.09);
    ctx.fillRect(a.left,Math.min(top,bot),a.width,Math.abs(bot-top));
    ctx.strokeStyle=hexA(col,0.55);ctx.lineWidth=1;ctx.setLineDash([4,4]);
    ctx.font='600 9px -apple-system,Segoe UI,sans-serif';ctx.textAlign='right';ctx.fillStyle=hexA(col,0.9);
    [o.min,o.max].forEach(v=>{
      if(v==null)return;const py=y.getPixelForValue(v);
      if(py<a.top-1||py>a.bottom+1)return;
      ctx.beginPath();ctx.moveTo(a.left,py);ctx.lineTo(a.right,py);ctx.stroke();
      ctx.fillText((o.prefix||'')+fmtN(v),a.right-4,py-4);
    });
    ctx.restore();
  }
};
if(typeof Chart!=='undefined')Chart.register(refBandPlugin);

function gradFill(color,a1){
  return ctx=>{
    const c=ctx.chart,a=c.chartArea;if(!a)return hexA(color,0.15);
    const g=c.ctx.createLinearGradient(0,a.top,0,a.bottom);
    g.addColorStop(0,hexA(color,a1||0.30));g.addColorStop(1,hexA(color,0));return g;
  };
}

// Registro próprio dos gráficos novos
const CH={};
function killCh(id){if(CH[id]){try{CH[id].destroy();}catch(e){}delete CH[id];}}

// ═══════════════════════════════════════════════════
// PAINEL DE MARCADORES NA TELA INICIAL
// ═══════════════════════════════════════════════════
function monthLabelPt(dateStr){
  const d=new Date(dateStr+'T12:00:00');
  const meses=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  return meses[d.getMonth()]+'/'+String(d.getFullYear()).slice(2);
}
function markerPoints(k){
  return [...exames].filter(e=>e[k]!=null&&e[k]!==''&&!isNaN(e[k]))
    .sort((a,b)=>a.date.localeCompare(b.date)).map(e=>({d:e.date,v:+e[k],obs:e.obs||''}));
}
function sparkSVG(pts,r,color){
  if(pts.length<2)return'';
  const W=100,H=30,vals=pts.map(p=>p.v);
  let lo=Math.min(...vals),hi=Math.max(...vals);
  if(r){if(r.min!=null)lo=Math.min(lo,r.min);if(r.max!=null)hi=Math.max(hi,r.max);}
  const pad=(hi-lo)*0.12||1;lo-=pad;hi+=pad;
  const X=i=>(i/(pts.length-1))*W, Y=v=>H-((v-lo)/(hi-lo))*H;
  let band='';
  if(r&&(r.min!=null||r.max!=null)){
    const y1=r.max!=null?Y(r.max):0,y2=r.min!=null?Y(r.min):H;
    band=`<rect x="0" y="${Math.min(y1,y2).toFixed(1)}" width="${W}" height="${Math.abs(y2-y1).toFixed(1)}" fill="${hexA('#34d399',0.12)}"/>`;
  }
  const line=pts.map((p,i)=>X(i).toFixed(1)+','+Y(p.v).toFixed(1)).join(' ');
  const lx=X(pts.length-1),ly=Y(pts[pts.length-1].v);
  return`<svg class="mk-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${band}<polyline points="${line}" fill="none" stroke="${color}" stroke-width="1.8" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="2.6" fill="${color}" vector-effect="non-scaling-stroke"/></svg>`;
}
function rangeBar(v,r){
  if(!r||(r.min==null&&r.max==null))return'';
  const vals=[v];if(r.min!=null)vals.push(r.min);if(r.max!=null)vals.push(r.max);
  let lo=Math.min(...vals),hi=Math.max(...vals);
  const span=(hi-lo)||Math.abs(hi)||1;lo-=span*0.18;hi+=span*0.18;if(r.min==null||lo<0)lo=Math.max(0,lo);
  const P=x=>Math.max(0,Math.min(100,(x-lo)/(hi-lo)*100));
  const zl=r.min!=null?P(r.min):0,zr=r.max!=null?P(r.max):100;
  const st=refStatus(v,r);
  return`<div class="mk-range"><div class="mk-zone" style="left:${zl}%;width:${Math.max(2,zr-zl)}%"></div><div class="mk-dot ${st.cls}" style="left:${P(v)}%"></div></div>`;
}
function markerTile(k){
  const r=LAB_REFS[k],pts=markerPoints(k);if(!pts.length)return'';
  const last=pts[pts.length-1],prev=pts[pts.length-2],st=refStatus(last.v,r);
  let delta='';
  if(prev){
    const dv=last.v-prev.v;const arrow=dv>0?'▲':dv<0?'▼':'■';
    delta=`<span class="mk-delta">${arrow} ${fmtN(Math.abs(dv))}</span>`;
  }
  return`<button class="mk-tile st-${st.cls}" onclick="openMarkerSheet('${k}')">
    <div class="mk-top"><span class="mk-name">${r.short}</span>${st.lbl?`<span class="mk-pill ${st.cls}">${st.lbl}</span>`:''}</div>
    <div class="mk-val">${fmtN(last.v)}<small>${r.unit}</small></div>
    ${rangeBar(last.v,r)}
    <div class="mk-foot"><span>ref ${refText(r)}</span>${delta}</div>
    ${sparkSVG(pts,r,r.color)}
  </button>`;
}
function renderMarkerCard(cardId,gridId,subId,keys){
  const card=document.getElementById(cardId),grid=document.getElementById(gridId);
  if(!card||!grid)return[];
  const avail=keys.filter(k=>markerPoints(k).length);
  if(!avail.length){card.style.display='none';return[];}
  card.style.display='';
  grid.innerHTML=avail.map(markerTile).join('');
  const dates=[...new Set(avail.flatMap(k=>markerPoints(k).map(p=>p.d)))].sort();
  const sub=document.getElementById(subId);
  if(sub)sub.textContent=`Último exame ${fmtD(dates[dates.length-1])} · ${dates.length} coleta${dates.length>1?'s':''} · toque para ver a evolução`;
  return avail;
}
function renderHormonalHome(){renderMarkerCard('hormonalHomeCard','hormonalGrid','hormonalHomeSub',HORM_KEYS);}
function renderLipidHome(){
  renderMarkerCard('lipidHomeCard','lipidGrid','lipidHomeSub',LIPID_KEYS);
  const obsEl=document.getElementById('lipidHomeObs');
  if(obsEl){
    const lastObs=[...exames].sort((a,b)=>b.date.localeCompare(a.date)).find(e=>e.obs&&e.obs.trim());
    obsEl.innerHTML=lastObs?`<b>Obs. ${fmtD(lastObs.date)}:</b> ${escH(lastObs.obs.trim())}`:'';
    obsEl.style.display=lastObs?'':'none';
  }
}

// ═══════════════════════════════════════════════════
// BOTTOM SHEET
// ═══════════════════════════════════════════════════
let sheetLocked=false;
function openSheet(html,opts){
  sheetLocked=!!(opts&&opts.locked);
  document.getElementById('sheetBody').innerHTML=html;
  document.getElementById('sheetBg').classList.add('open');
  document.getElementById('sheet').classList.add('open');
}
function closeSheet(force){
  if(sheetLocked&&force!==true)return;
  sheetLocked=false;
  document.getElementById('sheetBg').classList.remove('open');
  document.getElementById('sheet').classList.remove('open');
  killCh('sheet');
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet();});

function openMarkerSheet(k){
  const r=LAB_REFS[k],pts=markerPoints(k);if(!pts.length)return;
  const last=pts[pts.length-1],st=refStatus(last.v,r);
  const rows=[...pts].reverse().map((p,i,arr)=>{
    const s=refStatus(p.v,r),nx=arr[i+1];
    const dv=nx?p.v-nx.v:null;
    return`<tr><td>${fmtD(p.d)}</td><td class="num">${fmtN(p.v)}</td><td>${s.lbl?`<span class="mk-pill ${s.cls}">${s.lbl}</span>`:''}</td><td class="num muted">${dv==null?'':(dv>0?'+':'')+fmtN(dv)}</td></tr>`;
  }).join('');
  openSheet(`
    <div class="sh-hd"><div><div class="sh-title">${r.label}</div><div class="sh-sub">Referência ${refText(r)} ${r.unit} · ${pts.length} resultado${pts.length>1?'s':''}</div></div><button class="sh-x" onclick="closeSheet()">✕</button></div>
    <div class="sh-hero"><span class="sh-big" style="color:${r.color}">${fmtN(last.v)}</span><span class="sh-unit">${r.unit}</span>${st.lbl?`<span class="mk-pill ${st.cls}">${st.lbl}</span>`:''}<span class="sh-date">em ${fmtD(last.d)}</span></div>
    <div class="chart-wrap" style="height:220px"><canvas id="sheetCanvas"></canvas></div>
    <table class="sh-table"><thead><tr><th>Data</th><th class="num">Valor</th><th>Status</th><th class="num">Δ</th></tr></thead><tbody>${rows}</tbody></table>
  `);
  requestAnimationFrame(()=>{
    const el=document.getElementById('sheetCanvas');if(!el)return;
    killCh('sheet');
    const vals=pts.map(p=>p.v);
    let lo=Math.min(...vals),hi=Math.max(...vals);if(r.min!=null)lo=Math.min(lo,r.min);if(r.max!=null)hi=Math.max(hi,r.max);
    const pad=(hi-lo)*0.12||1;
    CH.sheet=new Chart(el,{type:'line',
      data:{labels:pts.map(p=>fmtD(p.d)),datasets:[{label:r.short,data:vals,borderColor:r.color,backgroundColor:gradFill(r.color),fill:true,tension:0.35,cubicInterpolationMode:'monotone',
        pointRadius:4,pointBackgroundColor:pts.map(p=>{const s=refStatus(p.v,r).cls;return s==='high'?'#f87171':s==='low'?'#f59e0b':r.color;}),pointBorderColor:'transparent'}]},
      options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},
        plugins:{legend:{display:false},refBand:{min:r.min,max:r.max},tooltip:{callbacks:{label:c=>` ${fmtN(c.parsed.y)} ${r.unit} · ${refStatus(c.parsed.y,r).lbl}`}}},
        scales:{x:{grid:{display:false},ticks:{maxRotation:0,autoSkipPadding:14}},y:{grid:{color:gridColor()},suggestedMin:Math.max(0,lo-pad),suggestedMax:hi+pad,ticks:{callback:v=>fmtN(v)}}}}});
  });
}

// ═══════════════════════════════════════════════════
// GRÁFICOS CONFIGURÁVEIS — fontes de dados
// ═══════════════════════════════════════════════════
const dKey=t=>String(t).slice(0,10);
function seriesFromDoses(f,field){field=field||'dose';return doses.filter(f).filter(d=>d[field]!=null&&d[field]!==''&&!isNaN(d[field])).map(d=>({t:d.date,v:+d[field]}));}
function countRows(list,keyFn,valFn){
  const m={};list.forEach(x=>{const k=keyFn(x)||'(sem nome)';m[k]=(m[k]||0)+(valFn?valFn(x):1);});
  return Object.entries(m).map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value);
}
function getChartSources(){
  const S=[];
  const add=o=>S.push(Object.assign({kind:'series',agg:'avg',grp:'record',ref:null},o));
  const G1='Doses',G2='Corpo',G3='Exames',G4='Rotina',G5='Contagens';
  add({id:'dose:tirz',group:G1,label:'Tirzepatida — dose',unit:'mg',color:'#00d4aa',get:()=>seriesFromDoses(d=>d.tipo==='tirz')});
  add({id:'dose:test',group:G1,label:'Testosterona — dose',unit:'mg',color:'#4a9eff',get:()=>seriesFromDoses(d=>d.tipo==='test')});
  add({id:'dose:testml',group:G1,label:'Testosterona — volume',unit:'ml',color:'#a78bfa',get:()=>seriesFromDoses(d=>d.tipo==='test','ml')});
  add({id:'dose:tirzml',group:G1,label:'Tirzepatida — volume',unit:'ml',color:'#22d3ee',get:()=>seriesFromDoses(d=>d.tipo==='tirz','ml')});
  add({id:'dose:klow',group:G1,label:'Klow — dose',unit:'mg',color:'#34d399',get:()=>seriesFromDoses(d=>d.tipo==='klow')});
  customHormones.forEach(h=>add({id:'dose:custom:'+h.id,group:G1,label:h.nome+' — dose',unit:'mg',color:h.cor||'#a78bfa',get:()=>seriesFromDoses(d=>d.tipo==='custom'&&d.hormoneId===h.id)}));
  add({id:'body:peso',group:G2,label:'Peso',unit:'kg',color:'#00d4aa',grp:'day',get:()=>getDailyBodyData().filter(d=>d.peso!=null).map(d=>({t:d.date,v:+d.peso}))});
  add({id:'body:cintura',group:G2,label:'Cintura',unit:'cm',color:'#f59e0b',grp:'day',get:()=>getDailyBodyData().filter(d=>d.cintura!=null).map(d=>({t:d.date,v:+d.cintura}))});
  add({id:'body:imc',group:G2,label:'IMC',unit:'',color:'#f59e0b',grp:'day',ref:{min:18.5,max:24.9},get:()=>{
    const m={};[...doses].filter(d=>d.imc).sort((a,b)=>String(a.date).localeCompare(String(b.date))).forEach(d=>m[dKey(d.date)]=+d.imc);
    return Object.entries(m).map(([t,v])=>({t,v}));}});
  Object.entries(LAB_REFS).forEach(([k,r])=>add({id:'lab:'+k,group:G3,label:r.label,unit:r.unit,color:r.color,ref:{min:r.min,max:r.max},
    get:()=>exames.filter(e=>e[k]!=null&&e[k]!==''&&!isNaN(e[k])).map(e=>({t:e.date,v:+e[k]}))}));
  add({id:'rot:water',group:G4,label:'Água ingerida',unit:'ml',color:'#4a9eff',agg:'sum',grp:'day',refFn:()=>({min:waterGoal,max:null}),
    get:()=>Object.entries(waterLog).filter(([k,v])=>v>0).map(([t,v])=>({t,v:+v}))});
  add({id:'rot:sleep',group:G4,label:'Sono',unit:'h',color:'#a78bfa',grp:'day',ref:{min:8,max:null},
    get:()=>sleepLog.filter(s=>s.hours!=null).map(s=>({t:s.date,v:+s.hours}))});
  add({id:'rot:gymMin',group:G4,label:'Atividade física — minutos',unit:'min',color:'#34d399',agg:'sum',grp:'day',
    get:()=>gymLog.map(g=>({t:g.date,v:+g.totalMin||0}))});
  add({id:'rot:gymCal',group:G4,label:'Atividade física — calorias',unit:'kcal',color:'#fb923c',agg:'sum',grp:'day',
    get:()=>gymLog.map(g=>({t:g.date,v:(g.treinos||[]).reduce((a,t)=>a+(+t.cal||0),0)}))});
  const inCut=(t,cut)=>!cut||dKey(t)>=cut;
  S.push({id:'cat:med',kind:'cat',group:G5,label:'Medicamentos — registros por item',unit:'reg.',color:'#f59e0b',
    get:cut=>countRows(doses.filter(d=>d.tipo==='med'&&inCut(d.date,cut)),d=>d.nome)});
  S.push({id:'cat:supl',kind:'cat',group:G5,label:'Suplementos — registros por item',unit:'reg.',color:'#a78bfa',
    get:cut=>countRows(doses.filter(d=>d.tipo==='supl'&&inCut(d.date,cut)),d=>d.nome)});
  S.push({id:'cat:gymType',group:G5,kind:'cat',label:'Atividades — minutos por modalidade',unit:'min',color:'#34d399',
    get:cut=>countRows(gymLog.filter(g=>inCut(g.date,cut)).flatMap(g=>g.treinos||[]),t=>t.label||t.tipo,t=>+t.min||0)});
  S.push({id:'cat:local',group:G5,kind:'cat',label:'Locais de aplicação',unit:'apl.',color:'#4a9eff',
    get:cut=>countRows(doses.filter(d=>d.local&&inCut(d.date,cut)),d=>d.local)});
  return S;
}
function srcById(id){return getChartSources().find(s=>s.id===id);}

// ═══════════════════════════════════════════════════
// DEFINIÇÕES DOS GRÁFICOS (CRUD + ordem)
// ═══════════════════════════════════════════════════
// Blocos da aba Análises (ordem e recolhidos ficam em chartSecs, sincronizado)
const CHART_SECS=[
  {id:'saude', title:'Saúde',                              ic:'❤️', color:'var(--teal)',   sub:'Sono, peso, cintura e água'},
  {id:'exames',title:'Exames',                             ic:'🧪', color:'var(--blue)',   sub:'Resultados laboratoriais e evolução'},
  {id:'ativ',  title:'Atividades físicas',                 ic:'🏃', color:'var(--green)',  sub:'Treinos, minutos e modalidades'},
  {id:'med',   title:'Medicamentos e suplementos',         ic:'💊', color:'var(--amber)',  sub:'Frequência de uso'},
  {id:'inj',   title:'Injetáveis (Hormônios e Peptídeos)', ic:'💉', color:'var(--purple)', sub:'Doses, volumes e locais de aplicação'},
  {id:'custom',title:'Customizados',                       ic:'✨', color:'var(--pink)',   sub:'Gráficos criados por você'}
];
const SEC_IDS=CHART_SECS.map(x=>x.id);
function secForSrc(id){
  id=String(id||'');
  if(id.startsWith('dose:')||id==='cat:local')return'inj';
  if(id.startsWith('lab:'))return'exames';
  if(id.startsWith('rot:gym')||id==='cat:gymType')return'ativ';
  if(id==='cat:med'||id==='cat:supl')return'med';
  return'saude';
}
function orderedSecs(){
  const o=(chartSecs&&chartSecs.order)||[];
  const pos=id=>{const i=o.indexOf(id);return i<0?100+SEC_IDS.indexOf(id):i;};
  return[...CHART_SECS].sort((a,b)=>pos(a.id)-pos(b.id));
}
function isAnSecCollapsed(id){return!!(chartSecs&&chartSecs.collapsed&&chartSecs.collapsed.includes(id));}

const DEFAULT_CHARTS=[
  {id:'cPeso',title:'Peso',src:'body:peso',type:'area',period:'180',grp:'day',sec:'saude'},
  {id:'cCintura',title:'Cintura',src:'body:cintura',type:'area',period:'180',grp:'day',sec:'saude'},
  {id:'cIMC',title:'Evolução do IMC',src:'body:imc',type:'line',period:'all',grp:'day',sec:'saude'},
  {id:'cSleep',title:'Sono — horas por noite',src:'rot:sleep',type:'bar',period:'30',grp:'day',sec:'saude'},
  {id:'cWater',title:'Água — por dia',src:'rot:water',type:'bar',period:'30',grp:'day',sec:'saude'},
  {id:'cExTesto',title:'Testosterona Total',src:'lab:testoTotal',type:'area',period:'all',grp:'record',sec:'exames'},
  {id:'cExHematocrito',title:'Hematócrito',src:'lab:hematocrito',type:'area',period:'all',grp:'record',sec:'exames'},
  {id:'cExColesterol',title:'Colesterol Total',src:'lab:colTotal',type:'area',period:'all',grp:'record',sec:'exames'},
  {id:'cExEstradiol',title:'Estradiol E2',src:'lab:estradiol',type:'area',period:'all',grp:'record',sec:'exames'},
  {id:'cExProlactina',title:'Prolactina',src:'lab:prolactina',type:'area',period:'all',grp:'record',sec:'exames'},
  {id:'cGym',title:'Atividades físicas — minutos por semana',src:'rot:gymMin',type:'bar',period:'180',grp:'week',sec:'ativ'},
  {id:'cGymTipo',title:'Minutos por modalidade',src:'cat:gymType',type:'hbar',period:'90',sec:'ativ'},
  {id:'cMed',title:'Medicamentos — registros',src:'cat:med',type:'hbar',period:'all',sec:'med'},
  {id:'cSupl',title:'Suplementos — frequência',src:'cat:supl',type:'donut',period:'all',sec:'med'},
  {id:'cTest',title:'Testosterona — dose e volume',src:'dose:test',src2:'dose:testml',type:'bar',period:'all',grp:'record',sec:'inj'},
  {id:'cTirz',title:'Tirzepatida — doses e volumes',src:'dose:tirz',src2:'dose:tirzml',type:'area',period:'all',grp:'record',sec:'inj'},
  {id:'cKlow',title:'Klow — doses',src:'dose:klow',type:'area',period:'all',grp:'record',sec:'inj'},
  {id:'cLocal',title:'Locais de aplicação',src:'cat:local',type:'donut',period:'90',sec:'inj'}
];
// gráficos padrão que entraram junto com os blocos (adicionados uma vez a quem já tinha gráficos)
const NEW_WITH_SECS=['cPeso','cCintura','cGymTipo','cLocal'];
function buildDefaultCharts(){
  const defs=DEFAULT_CHARTS.map(d=>Object.assign({refMode:'auto',size:'m',color:''},d));
  if(chartOrder&&chartOrder.length){
    const pos=id=>{const i=chartOrder.indexOf(id);return i<0?999:i;};
    defs.sort((a,b)=>pos(a.id)-pos(b.id));
  }
  return defs;
}
function initChartDefs(){
  if(!Array.isArray(chartDefs)||!chartDefs.length){chartDefs=buildDefaultCharts();return;}
  // migração: gráficos sem bloco ganham um (criados pelo usuário → Customizados)
  if(chartDefs.some(d=>!d.sec)){
    chartDefs.forEach(d=>{
      if(d.sec)return;
      const o=DEFAULT_CHARTS.find(x=>x.id===d.id);
      d.sec=String(d.id).startsWith('u_')?'custom':o?o.sec:secForSrc(d.src);
      if(d.id==='cTirz'&&d.src==='dose:tirz'&&!d.src2){d.src2='dose:tirzml';if(d.title==='Tirzepatida — doses')d.title='Tirzepatida — doses e volumes';}
    });
    NEW_WITH_SECS.forEach(id=>{if(!chartDefs.find(x=>x.id===id))chartDefs.push(Object.assign({refMode:'auto',size:'m',color:''},DEFAULT_CHARTS.find(x=>x.id===id)));});
  }
  chartDefs.forEach(d=>{if(!SEC_IDS.includes(d.sec))d.sec='custom';});
}
initChartDefs();
function saveChartDefs(){chartOrder=chartDefs.map(d=>d.id);save();}

let chartPeriod=(()=>{try{return localStorage.getItem('tds_chart_period')||'def';}catch(e){return'def';}})();
const PERIOD_LBL={'7':'7 dias','30':'30 dias','90':'90 dias','180':'6 meses','365':'1 ano','all':'Tudo'};
function periodCut(p){if(!p||p==='all')return null;const d=new Date();d.setDate(d.getDate()-(+p)+1);return localISO(d);}
function effPeriod(def){return chartPeriod!=='def'?chartPeriod:(def.period||'all');}

function weekKey(ds){const d=new Date(ds+'T12:00:00');const day=(d.getDay()+6)%7;d.setDate(d.getDate()-day);return localISO(d);}
const MESES=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
function fmtKeyShort(k,grp){
  const ds=dKey(k),[y,m,d]=ds.split('-');
  if(grp==='month')return MESES[+m-1]+'/'+y.slice(2);
  return d+'/'+m;
}
function fmtKeyLong(k,grp){
  const ds=dKey(k),[y,m,d]=ds.split('-');
  if(grp==='month')return MESES[+m-1]+' de '+y;
  if(grp==='week')return'Semana de '+d+'/'+m+'/'+y.slice(2);
  const hm=String(k).length>10?' '+String(k).slice(11,16):'';
  return d+'/'+m+'/'+y.slice(2)+hm;
}
function buildSeries(src,grp,cut){
  let pts=src.get().filter(p=>p.t&&isFinite(p.v));
  if(cut)pts=pts.filter(p=>dKey(p.t)>=cut);
  pts.sort((a,b)=>String(a.t).localeCompare(String(b.t)));
  grp=grp||src.grp||'record';
  if(grp==='record')return pts.map(p=>({k:String(p.t),v:p.v}));
  const kf=grp==='day'?p=>dKey(p.t):grp==='week'?p=>weekKey(dKey(p.t)):p=>dKey(p.t).slice(0,7)+'-01';
  const m=new Map();pts.forEach(p=>{const k=kf(p);if(!m.has(k))m.set(k,[]);m.get(k).push(p.v);});
  return[...m.entries()].map(([k,vs])=>{const s=vs.reduce((a,b)=>a+b,0);return{k,v:+(src.agg==='sum'?s:s/vs.length).toFixed(2)};});
}
function defRef(def,src){
  if(def.refMode==='off')return null;
  if(def.refMode==='custom'){
    const mn=def.refMin===''||def.refMin==null?null:+def.refMin,mx=def.refMax===''||def.refMax==null?null:+def.refMax;
    return mn==null&&mx==null?null:{min:mn,max:mx};
  }
  const r=src.refFn?src.refFn():src.ref;
  return r&&(r.min!=null||r.max!=null)?r:null;
}

// ═══════════════════════════════════════════════════
// RENDER DA ABA GRÁFICOS
// ═══════════════════════════════════════════════════
// Indicadores de cada bloco (os valores são preenchidos por renderChartKpis)
const SEC_KPIS={
  saude:[['⚖️ Peso','s-peso','var(--teal)','s-peso-d','sem registro'],['📐 Cintura','s-cintura','var(--blue)','s-cintura-d','sem registro'],
         ['🔢 IMC','s-imc','var(--amber)','s-imc-label','—'],['💧 Água hoje','s-water','var(--blue)','','ingeridos'],
         ['😴 Sono hoje','s-sleep','var(--purple)','s-sleep-d','sem registro'],['😴 Sono 7d','s-sleep-avg','var(--purple)','','média h/noite']],
  ativ:[['🏃 Treinos','s-gym','var(--green)','','nesta semana'],['⏱ Minutos','s-gym-min','var(--green)','','treino na semana']],
  med:[['💊 Medicamentos','s-med','var(--amber)','','registros em 30 dias'],['🌿 Suplementos','s-supl','var(--purple)','','registros em 30 dias']],
  inj:[['💉 Tirz média','s-tirz','var(--teal)','','mg/aplicação'],['🧪 Test. média','s-test','var(--blue)','','mg/aplicação']]
};
function secKpisHTML(id){
  const k=SEC_KPIS[id];if(!k)return'';
  return`<div class="kpi-grid an-kpis">${k.map(([l,vid,c,sid,s])=>`<div class="kpi"><div class="kpi-l">${l}</div><div class="kpi-v" id="${vid}" style="color:${c}">—</div><div class="kpi-s"${sid?` id="${sid}"`:''}>${s}</div></div>`).join('')}</div>`;
}
// No bloco Exames: todos os marcadores com resultado (toque abre a evolução)
function secExamesHTML(){
  const keys=Object.keys(LAB_REFS).filter(k=>markerPoints(k).length);
  if(!keys.length)return`<div class="muted small" style="margin:0 2px 12px">Nenhum exame registrado ainda. Cadastre em <b>Exames</b>.</div>`;
  const dates=[...new Set(keys.flatMap(k=>markerPoints(k).map(p=>p.d)))].sort();
  const lastObs=[...exames].sort((a,b)=>b.date.localeCompare(a.date)).find(e=>e.obs&&e.obs.trim());
  return`<div class="an-ex-sub">Último exame ${fmtD(dates[dates.length-1])} · ${dates.length} coleta${dates.length>1?'s':''} · toque num marcador para ver a evolução</div>
    <div class="mk-grid an-mk">${keys.map(markerTile).join('')}</div>
    ${lastObs?`<div class="mk-obs"><b>Obs. ${fmtD(lastObs.date)}:</b> ${escH(lastObs.obs.trim())}</div>`:''}`;
}
function chartBlockHTML(def){
  const src=srcById(def.src);
  const title=escH(def.title||(src?src.label:'Gráfico'));
  return`<div class="chart-block size-${def.size||'m'}" data-chart="${def.id}">
      <div class="cb-card">
        <div class="cb-hd">
          <span class="drag-handle" title="Arrastar dentro do bloco">⠿</span>
          <div class="cb-ttl"><div class="cb-title">${title}</div><div class="cb-sub" id="cbs_${def.id}"></div></div>
          <div class="cb-act">
            <button class="ic-btn" title="Editar" onclick="openChartEditor('${def.id}')">✎</button>
            <button class="ic-btn danger" title="Excluir" onclick="deleteChart('${def.id}')">🗑</button>
          </div>
        </div>
        <div class="cb-stat" id="cbv_${def.id}"></div>
        <div class="chart-wrap cb-wrap"><canvas id="cv_${def.id}"></canvas></div>
        <div class="cb-ins" id="cbi_${def.id}"></div>
      </div>
    </div>`;
}
function renderCharts(){
  syncPeriodSeg();
  const cont=document.getElementById('chartsContainer');if(!cont)return;
  Object.keys(CH).filter(k=>k.startsWith('d_')).forEach(killCh);
  cont.innerHTML=orderedSecs().map(sec=>{
    const defs=chartDefs.filter(d=>d.sec===sec.id);
    const col=isAnSecCollapsed(sec.id);
    const empty=sec.id==='custom'
      ?`Os gráficos que você criar em <b>＋ Novo gráfico</b> aparecem aqui.`
      :`Nenhum gráfico neste bloco. Toque em <b>＋</b> para criar.`;
    return`<section class="card reg-sec an-sec${col?' collapsed':''}" data-sec="${sec.id}" style="--sec:${sec.color}">
      <div class="reg-hd">
        <span class="drag-handle sec-handle" title="Arrastar o bloco">⠿</span>
        <button class="reg-ttl" onclick="toggleAnSec('${sec.id}')" aria-expanded="${!col}">
          <span class="reg-ic">${sec.ic}</span>
          <span class="an-ttl-txt"><span class="reg-name">${escH(sec.title)}</span><span class="an-sub">${escH(sec.sub)}</span></span>
          <span class="reg-count">${defs.length}</span><span class="reg-chev">⌄</span>
        </button>
        <button class="ic-btn" title="Novo gráfico neste bloco" onclick="openChartEditor(null,'${sec.id}')">＋</button>
      </div>
      <div class="reg-body">
        ${secKpisHTML(sec.id)}
        ${sec.id==='exames'?secExamesHTML():''}
        ${defs.length?`<div class="charts-grid" data-sec="${sec.id}">${defs.map(chartBlockHTML).join('')}</div>`
          :`<div class="cb-empty an-empty">${empty}</div>`}
      </div>
    </section>`;
  }).join('');
  renderChartKpis();
  initChartDnD();
  initSecDnD();
  requestAnimationFrame(()=>chartDefs.forEach(def=>{
    if(isAnSecCollapsed(def.sec))return;   // bloco recolhido não desenha
    try{drawChartDef(def);}catch(e){console.warn('chart',def.id,e);}
  }));
}
function toggleAnSec(id){
  const c=chartSecs.collapsed;const i=c.indexOf(id);
  if(i<0)c.push(id);else c.splice(i,1);
  save();renderCharts();
}

function drawChartDef(def){
  const el=document.getElementById('cv_'+def.id);if(!el)return;
  const key='d_'+def.id;killCh(key);
  const src=srcById(def.src);
  const sub=document.getElementById('cbs_'+def.id),stat=document.getElementById('cbv_'+def.id);
  const wrap=el.parentElement;
  const per=effPeriod(def),cut=periodCut(per);
  const perLbl=PERIOD_LBL[per]||'Tudo';
  if(!src){wrap.innerHTML='<div class="cb-empty">Fonte de dados indisponível — edite este gráfico.</div>';return;}
  const color=def.color||src.color;

  // ── Categorias (rosca / barras horizontais)
  if(src.kind==='cat'){
    const rows=src.get(cut);
    renderAnalysis(def,src,{cut,rows});
    const total=rows.reduce((a,r)=>a+r.value,0);
    if(sub)sub.textContent=`${perLbl} · ${rows.length} ite${rows.length===1?'m':'ns'}`;
    if(stat)stat.innerHTML=rows.length?`<span class="cb-big">${fmtN(total,0)}</span><span class="cb-unit">${src.unit}</span><span class="cb-meta">mais frequente: <b>${escH(rows[0].label)}</b></span>`:'';
    if(!rows.length){wrap.innerHTML='<div class="cb-empty">Sem dados no período</div>';return;}
    const pal=['#00d4aa','#4a9eff','#a78bfa','#f59e0b','#f87171','#34d399','#f472b6','#fb923c','#22d3ee','#facc15'];
    if(def.type==='donut'){
      const top=rows.slice(0,8),rest=rows.slice(8).reduce((a,r)=>a+r.value,0);
      if(rest)top.push({label:'Outros',value:rest});
      CH[key]=new Chart(el,{type:'doughnut',data:{labels:top.map(r=>r.label),datasets:[{data:top.map(r=>r.value),backgroundColor:top.map((r,i)=>pal[i%pal.length]),borderColor:cssVar('--card'),borderWidth:2,hoverOffset:6}]},
        options:{responsive:true,maintainAspectRatio:false,cutout:'64%',layout:{padding:4},
          plugins:{legend:{position:'right',labels:{boxWidth:9,boxHeight:9,usePointStyle:true,pointStyle:'circle',padding:8,font:{size:10},color:cssVar('--t2')}},
            tooltip:{callbacks:{label:c=>` ${c.label}: ${fmtN(c.parsed,0)} ${src.unit} (${Math.round(c.parsed/total*100)}%)`}}}}});
    }else{
      const top=rows.slice(0,10);
      wrap.style.height=Math.max(140,top.length*30+30)+'px';
      CH[key]=new Chart(el,{type:'bar',data:{labels:top.map(r=>r.label),datasets:[{data:top.map(r=>r.value),backgroundColor:top.map((r,i)=>hexA(def.color||pal[i%pal.length],0.8)),borderRadius:6,barThickness:16}]},
        options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,
          plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>` ${fmtN(c.parsed.x,0)} ${src.unit}`}}},
          scales:{x:{beginAtZero:true,grid:{color:gridColor()},ticks:{precision:0}},y:{grid:{display:false},ticks:{color:cssVar('--t2'),font:{size:11}}}}}});
    }
    return;
  }

  // ── Séries temporais
  const grp=def.grp||src.grp;
  const s1=buildSeries(src,grp,cut);
  const src2=def.src2?srcById(def.src2):null;
  const s2=src2&&src2.kind!=='cat'?buildSeries(src2,grp,cut):null;
  const ref=defRef(def,src);
  renderAnalysis(def,src,{cut,ref,s1,s2,src2});

  if(sub){
    const grpLbl={record:'por registro',day:'por dia',week:'por semana',month:'por mês'}[grp]||'';
    sub.innerHTML=`${perLbl} · ${grpLbl}${ref?` · ref ${refText(ref)}`:''}${src2?` · <span style="color:${def.color2||src2.color}">● ${escH(src2.label)}</span>`:''}`;
  }
  if(!s1.length){if(stat)stat.innerHTML='';wrap.innerHTML='<div class="cb-empty">Sem dados no período selecionado</div>';return;}

  // destaque: último valor + variação
  if(stat){
    const last=s1[s1.length-1],prev=s1[s1.length-2];
    const st=ref?refStatus(last.v,ref):null;
    let dl='';
    if(prev){const dv=last.v-prev.v;const pct=prev.v?Math.round(dv/prev.v*100):0;dl=`<span class="cb-delta ${dv>0?'up':dv<0?'down':''}">${dv>0?'▲':dv<0?'▼':'■'} ${fmtN(Math.abs(dv))}${pct?` (${Math.abs(pct)}%)`:''}</span>`;}
    const avg=s1.reduce((a,p)=>a+p.v,0)/s1.length;
    stat.innerHTML=`<span class="cb-big" style="color:${color}">${fmtN(last.v)}</span><span class="cb-unit">${src.unit}</span>${dl}${st&&st.lbl?`<span class="mk-pill ${st.cls}">${st.lbl}</span>`:''}<span class="cb-meta">média ${fmtN(avg)} · ${s1.length} pts</span>`;
  }

  const keys=[...new Set([...s1.map(p=>p.k),...(s2?s2.map(p=>p.k):[])])].sort();
  const m1=new Map(s1.map(p=>[p.k,p.v])),m2=s2?new Map(s2.map(p=>[p.k,p.v])):null;
  const d1=keys.map(k=>m1.has(k)?m1.get(k):null);
  const n=keys.length;
  const pr=n>60?0:n>25?2:3.5;
  const isBar=def.type==='bar';
  const ds=[];
  const outCol='#f59e0b';
  ds.push({
    type:isBar?'bar':'line',label:src.label,data:d1,yAxisID:'y',order:2,
    borderColor:color,
    backgroundColor:isBar?(ref?d1.map(v=>v==null?'transparent':refStatus(v,ref).cls==='ok'?hexA(color,0.8):hexA(outCol,0.8)):hexA(color,0.78)):(def.type==='area'?gradFill(color):'transparent'),
    fill:!isBar&&def.type==='area',tension:0.35,cubicInterpolationMode:'monotone',spanGaps:true,
    pointRadius:pr,pointBackgroundColor:color,pointBorderColor:'transparent',
    borderRadius:isBar?5:0,borderSkipped:false,maxBarThickness:28,borderWidth:isBar?0:2.2
  });
  if(s2){
    const c2=def.color2||src2.color;
    ds.push({type:'line',label:src2.label,data:keys.map(k=>m2.has(k)?m2.get(k):null),yAxisID:'y2',order:1,
      borderColor:c2,backgroundColor:c2,fill:false,tension:0.35,cubicInterpolationMode:'monotone',spanGaps:true,pointRadius:Math.min(pr,2.5),pointBackgroundColor:c2,borderWidth:2,borderDash:[]});
  }
  const vals=d1.filter(v=>v!=null);
  let lo=Math.min(...vals),hi=Math.max(...vals);
  if(ref){if(ref.min!=null)lo=Math.min(lo,ref.min);if(ref.max!=null)hi=Math.max(hi,ref.max);}
  const pad=(hi-lo)*0.1||Math.abs(hi)*0.1||1;
  const scales={
    x:{grid:{display:false},ticks:{maxRotation:0,autoSkip:true,autoSkipPadding:16,maxTicksLimit:8,callback:(v,i)=>fmtKeyShort(keys[i],grp)}},
    y:{position:'left',grid:{color:gridColor()},beginAtZero:isBar,suggestedMin:isBar?0:Math.max(0,lo-pad),suggestedMax:hi+pad,
      ticks:{maxTicksLimit:6,callback:v=>fmtN(v)},title:{display:!!s2,text:src.unit,color:color,font:{size:10}}}
  };
  if(s2)scales.y2={position:'right',grid:{drawOnChartArea:false},ticks:{maxTicksLimit:6,callback:v=>fmtN(v),color:def.color2||src2.color},title:{display:true,text:src2.unit,color:def.color2||src2.color,font:{size:10}}};
  CH[key]=new Chart(el,{type:isBar?'bar':'line',data:{labels:keys,datasets:ds},
    options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},
      plugins:{legend:{display:false},refBand:ref?{min:ref.min,max:ref.max}:{},
        tooltip:{callbacks:{
          title:it=>fmtKeyLong(keys[it[0].dataIndex],grp),
          label:c=>{const s=c.datasetIndex===0?src:src2;if(c.parsed.y==null)return null;let t=` ${s.label}: ${fmtN(c.parsed.y)} ${s.unit}`;if(c.datasetIndex===0&&ref){const st=refStatus(c.parsed.y,ref);if(st.lbl)t+=` · ${st.lbl}`;}return t;}
        }}},
      scales}});
}


// ═══════════════════════════════════════════════════
// ANÁLISES AUTOMÁTICAS (texto + indicadores abaixo de cada gráfico)
// ═══════════════════════════════════════════════════
const DAY_MS=864e5;
function toDt(t){const s=String(t);return new Date(s.length>10?s:s+'T12:00:00');}
function fmtDays(x){
  if(x==null||!isFinite(x))return'—';
  if(Math.abs(x)<1){const h=Math.round(Math.abs(x)*24);return h+' h';}
  const r=Math.round(x*10)/10;return fmtN(r,1)+(Math.abs(r)===1?' dia':' dias');
}
function fmtDM(t){const d=toDt(t);return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0');}
function pctTxt(a,b){if(!b)return'';const p=Math.round((a-b)/Math.abs(b)*100);return(p>0?'+':'')+p+'%';}
function arrowOf(d){return d>0?'▲':d<0?'▼':'■';}
function rawPts(src,cut){
  let p=src.get().filter(x=>x.t&&isFinite(x.v));
  if(cut)p=p.filter(x=>dKey(x.t)>=cut);
  return p.sort((a,b)=>String(a.t).localeCompare(String(b.t)));
}
function dayMap(src){const m={};src.get().forEach(p=>{if(!p.t||!isFinite(p.v))return;const k=dKey(p.t);m[k]=(m[k]||0)+p.v;});return m;}
function dayMapAvg(src){const m={},c={};src.get().forEach(p=>{if(!p.t||!isFinite(p.v))return;const k=dKey(p.t);m[k]=(m[k]||0)+p.v;c[k]=(c[k]||0)+1;});Object.keys(m).forEach(k=>m[k]/=c[k]);return m;}
function daysBack(n,offset){const out=[];for(let i=n-1+(offset||0);i>=(offset||0);i--){const d=new Date();d.setDate(d.getDate()-i);out.push(localISO(d));}return out;}
function slopePerDay(pts){
  if(pts.length<3)return null;
  const t0=toDt(pts[0].t).getTime();
  const xs=pts.map(p=>(toDt(p.t).getTime()-t0)/DAY_MS),ys=pts.map(p=>p.v);
  const n=xs.length,mx=xs.reduce((a,b)=>a+b,0)/n,my=ys.reduce((a,b)=>a+b,0)/n;
  let num=0,den=0;xs.forEach((x,i)=>{num+=(x-mx)*(ys[i]-my);den+=(x-mx)**2;});
  return den?num/den:null;
}
function pearson(a,b){
  const n=a.length;if(n<4)return null;
  const ma=a.reduce((x,y)=>x+y,0)/n,mb=b.reduce((x,y)=>x+y,0)/n;
  let s=0,sa=0,sb=0;for(let i=0;i<n;i++){s+=(a[i]-ma)*(b[i]-mb);sa+=(a[i]-ma)**2;sb+=(b[i]-mb)**2;}
  return sa&&sb?s/Math.sqrt(sa*sb):null;
}
function weekStartISO(offsetWeeks){const d=new Date();const day=(d.getDay()+6)%7;d.setDate(d.getDate()-day-7*(offsetWeeks||0));return localISO(d);}

// ── Doses (tirzepatida, testosterona, klow, personalizados)
function anDose(src,cut){
  const all=rawPts(src,null),r=rawPts(src,cut);if(!r.length)return null;
  const I=[],T=[],u=src.unit,nome=src.label.replace(/ — .*/,'');
  const last=r[r.length-1],lastD=toDt(last.t);
  const ints=[];for(let i=1;i<r.length;i++)ints.push((toDt(r[i].t)-toDt(r[i-1].t))/DAY_MS);
  const since=(Date.now()-lastD)/DAY_MS;
  I.push({ic:'🕒',l:'Última aplicação',v:'há '+fmtDays(since),d:fmtD(dKey(last.t))+(String(last.t).length>10?' às '+String(last.t).slice(11,16):'')});
  if(ints.length){
    const sorted=[...ints].sort((a,b)=>a-b),med=sorted[Math.floor(sorted.length/2)];
    const pausas=ints.filter(x=>x>Math.max(med*2.5,med+5));
    const regs=ints.filter(x=>!pausas.includes(x));
    const avg=regs.reduce((a,b)=>a+b,0)/regs.length,lastI=ints[ints.length-1];
    const mn=Math.min(...regs),mx=Math.max(...regs);
    I.push({ic:'⏱',l:'Intervalo típico',v:fmtDays(avg),d:'último: '+fmtDays(lastI)+(regs.length>1&&mx-mn>=0.5?` · variou ${fmtDays(mn)}–${fmtDays(mx)}`:'')});
    const paused=since>Math.max(avg*2.5,avg+5);
    if(paused){
      I.push({ic:'⏸',l:'Sem aplicações',v:'há '+fmtDays(since),d:'parece pausado',tone:'warn'});
    }else{
      const next=new Date(lastD.getTime()+avg*DAY_MS),dt=(next-Date.now())/DAY_MS,late=dt<-1;
      I.push({ic:'📅',l:'Próxima prevista',v:fmtDM(next.toISOString()),d:dt>=0?'em '+fmtDays(dt):(late?'atrasada '+fmtDays(-dt):'hoje'),tone:late?'warn':''});
    }
    if(pausas.length)I.push({ic:'⏸',l:'Pausas longas',v:String(pausas.length),d:'maior: '+fmtDays(Math.max(...pausas))});
    const reg=(mx-mn)<=1.5;
    T.push(`Em ${r.length} aplicações de ${nome.toLowerCase()} no período, o intervalo típico entre doses foi de ${fmtDays(avg)}${reg?' (bem regular)':`, variando de ${fmtDays(mn)} a ${fmtDays(mx)}`}${pausas.length?`, com ${pausas.length} pausa${pausas.length>1?'s':''} mais longa${pausas.length>1?'s':''}`:''}.`);
    if(paused)T.push(`Não há aplicação registrada há ${fmtDays(since)}.`);
    else if(Math.abs(lastI-avg)>=1.5)T.push(`O último intervalo (${fmtDays(lastI)}) foi ${lastI>avg?'maior':'menor'} que o habitual.`);
  }
  // tendência da dose
  const idxAll=all.findIndex(p=>p.t===last.t&&p.v===last.v);
  const prevAll=idxAll>0?all[idxAll-1]:null;
  let k=idxAll;while(k>0&&all[k-1].v===last.v)k--;
  const streak=idxAll-k+1,streakSince=all[k];
  if(prevAll){
    const dv=last.v-prevAll.v;
    if(dv!==0){
      I.push({ic:dv>0?'⬆️':'⬇️',l:'Dose atual',v:fmtN(last.v)+' '+u,d:`${dv>0?'aumentou':'diminuiu'} de ${fmtN(prevAll.v)} para ${fmtN(last.v)} ${u}`,tone:dv>0?'up':'down'});
      T.push(`A dose ${dv>0?'aumentou':'diminuiu'} ${fmtN(Math.abs(dv))} ${u} (${pctTxt(last.v,prevAll.v)}) na última aplicação.`);
    }else{
      I.push({ic:'➡️',l:'Dose atual',v:fmtN(last.v)+' '+u,d:`mantida há ${streak} aplicaç${streak>1?'ões':'ão'} (desde ${fmtD(dKey(streakSince.t))})`});
      T.push(`A dose está estável em ${fmtN(last.v)} ${u} há ${streak} aplicaç${streak>1?'ões':'ão'}.`);
    }
  }else I.push({ic:'💉',l:'Dose atual',v:fmtN(last.v)+' '+u,d:'primeiro registro'});
  const sum=r.reduce((a,p)=>a+p.v,0),vals=r.map(p=>p.v);
  const changes=r.reduce((a,p,i)=>a+(i&&p.v!==r[i-1].v?1:0),0);
  I.push({ic:'Σ',l:'Total no período',v:fmtN(sum)+' '+u,d:r.length+' aplicaç'+(r.length>1?'ões':'ão')});
  I.push({ic:'↕️',l:'Faixa de dose',v:Math.min(...vals)===Math.max(...vals)?fmtN(vals[0])+' '+u:`${fmtN(Math.min(...vals))}–${fmtN(Math.max(...vals))} ${u}`,d:`média ${fmtN(sum/r.length)} · ${changes} mudança${changes===1?'':'s'} de dose`});
  // ritmo semanal (mg/semana nos últimos 28 dias)
  const c28=localISO(new Date(Date.now()-27*DAY_MS));
  const s28=all.filter(p=>dKey(p.t)>=c28).reduce((a,p)=>a+p.v,0);
  if(s28)I.push({ic:'📆',l:'Média semanal (28d)',v:fmtN(s28/4)+' '+u,d:'total '+fmtN(s28)+' '+u+' em 4 semanas'});
  return{I,T};
}

// ── Corpo (peso, cintura, IMC)
function anBody(src,cut){
  const r=rawPts(src,cut);if(!r.length)return null;
  const I=[],T=[],u=src.unit?(' '+src.unit):'';
  const first=r[0],last=r[r.length-1],dv=last.v-first.v;
  if(r.length>1){
    I.push({ic:dv<0?'📉':dv>0?'📈':'➡️',l:'Variação no período',v:(dv>0?'+':'')+fmtN(dv,1)+u,d:`${fmtN(first.v,1)} → ${fmtN(last.v,1)}${u} (${pctTxt(last.v,first.v)||'0%'})`,tone:dv<0?'ok':dv>0?'bad':''});
  }
  const sl=slopePerDay(r);
  if(sl!=null&&r.length>=4){
    const wk=sl*7;
    I.push({ic:'🏃',l:'Ritmo',v:(wk>0?'+':'')+fmtN(wk,2)+u+'/sem',d:wk<-0.05?'tendência de queda':wk>0.05?'tendência de alta':'estável'});
  }
  const m=dayMapAvg(src);
  const a7=daysBack(7).map(k=>m[k]).filter(v=>v!=null),b7=daysBack(7,7).map(k=>m[k]).filter(v=>v!=null);
  if(a7.length&&b7.length){
    const A=a7.reduce((x,y)=>x+y,0)/a7.length,B=b7.reduce((x,y)=>x+y,0)/b7.length,d=A-B;
    I.push({ic:'🗓',l:'7 dias vs 7 anteriores',v:`${arrowOf(d)} ${fmtN(Math.abs(d),1)}${u}`,d:`média ${fmtN(A,1)} vs ${fmtN(B,1)}${u}`,tone:d<0?'ok':d>0?'bad':''});
  }
  const mn=r.reduce((a,p)=>p.v<a.v?p:a),mx=r.reduce((a,p)=>p.v>a.v?p:a);
  I.push({ic:'🔻',l:'Mínimo',v:fmtN(mn.v,1)+u,d:fmtD(dKey(mn.t))});
  I.push({ic:'🔺',l:'Máximo',v:fmtN(mx.v,1)+u,d:fmtD(dKey(mx.t))});
  if(src.id==='body:peso'||src.id==='body:cintura'){
    const metas=src.id==='body:peso'?metasPeso:metasCintura;
    const mt=metas&&metas.length?getMetaVigente(metas):null;
    if(mt&&mt.val){
      const falta=last.v-(+mt.val);
      let d=falta>0?`faltam ${fmtN(falta,1)}${u}`:'meta atingida';
      if(falta>0&&sl!=null&&sl<0){const dias=falta/(-sl);d+=` · ~${Math.ceil(dias/7)} semanas no ritmo atual`;}
      I.push({ic:'🎯',l:'Meta',v:fmtN(+mt.val,1)+u,d,tone:falta<=0?'ok':''});
      T.push(falta>0?`Faltam ${fmtN(falta,1)}${u} para a meta de ${fmtN(+mt.val,1)}${u}${sl!=null&&sl<0?`; mantendo o ritmo atual, a meta seria alcançada em cerca de ${Math.ceil(falta/(-sl)/7)} semanas`:sl!=null&&sl>0?', mas a tendência recente é de alta':''}.`:'A meta atual já foi atingida.');
    }
  }
  if(src.id==='body:imc'){const inf=imcInfo(last.v);I.push({ic:'🔢',l:'Classificação',v:inf.label,d:'IMC '+fmtN(last.v,1)});}
  if(r.length>1)T.unshift(`No período, ${src.label.toLowerCase()} ${dv<0?'caiu':dv>0?'subiu':'ficou estável'}${dv?` ${fmtN(Math.abs(dv),1)}${u}`:''}, de ${fmtN(first.v,1)} para ${fmtN(last.v,1)}${u}. O menor valor foi ${fmtN(mn.v,1)}${u} em ${fmtD(dKey(mn.t))}.`);
  return{I,T};
}

// ── Exames
function anLab(src,cut,ref){
  const all=rawPts(src,null),r=rawPts(src,cut);if(!r.length)return null;
  const I=[],T=[],u=' '+src.unit;
  const last=r[r.length-1],prev=r[r.length-2];
  const st=refStatus(last.v,ref);
  I.push({ic:'🧪',l:'Resultado atual',v:fmtN(last.v)+u,d:(st.lbl?st.lbl+' · ':'')+'ref '+refText(ref),tone:st.cls==='ok'?'ok':st.cls==='high'?'bad':st.cls==='low'?'warn':''});
  if(prev){const d=last.v-prev.v;I.push({ic:arrowOf(d),l:'Vs exame anterior',v:(d>0?'+':'')+fmtN(d),d:`${pctTxt(last.v,prev.v)} · ${fmtD(dKey(prev.t))}`});}
  const age=Math.floor((Date.now()-toDt(last.t))/DAY_MS);
  I.push({ic:'📅',l:'Último exame',v:'há '+fmtDays(age),d:fmtD(dKey(last.t)),tone:age>180?'warn':''});
  if(ref){const out=r.filter(p=>refStatus(p.v,ref).cls!=='ok').length;I.push({ic:'🎯',l:'Fora da referência',v:`${out} de ${r.length}`,d:out?'coletas fora da faixa':'todas dentro da faixa',tone:out?'warn':'ok'});}
  const mn=all.reduce((a,p)=>p.v<a.v?p:a),mx=all.reduce((a,p)=>p.v>a.v?p:a);
  if(all.length>1)I.push({ic:'↕️',l:'Histórico',v:`${fmtN(mn.v)}–${fmtN(mx.v)}`,d:`mín ${fmtD(dKey(mn.t))} · máx ${fmtD(dKey(mx.t))}`});
  let t=`${src.label}: ${fmtN(last.v)}${u} em ${fmtD(dKey(last.t))}${st.lbl?`, ${st.lbl.toLowerCase()} pela referência ${refText(ref)}`:''}.`;
  if(prev)t+=` Em relação ao exame anterior, ${last.v>prev.v?'subiu':last.v<prev.v?'caiu':'ficou igual'}${last.v!==prev.v?` ${pctTxt(last.v,prev.v).replace('+','').replace('-','')}`:''}.`;
  if(r.length>=3){const a=r.slice(-3).map(p=>p.v);if(a[0]<a[1]&&a[1]<a[2])t+=' Os três últimos resultados mostram alta contínua.';else if(a[0]>a[1]&&a[1]>a[2])t+=' Os três últimos resultados mostram queda contínua.';}
  if(age>180)t+=` O último exame tem mais de 6 meses.`;
  T.push(t);
  return{I,T};
}

// ── Rotina (água, sono, atividade física)
function anRoutine(src,cut,ref){
  const isSum=src.agg==='sum',m=isSum?dayMap(src):dayMapAvg(src),u=' '+src.unit;
  const keys=Object.keys(m).filter(k=>!cut||k>=cut).sort();
  if(!keys.length)return null;
  const I=[],T=[];
  const isGym=src.id.startsWith('rot:gym'),isWater=src.id==='rot:water',isSleep=src.id==='rot:sleep';
  const tot=a=>a.reduce((x,y)=>x+y,0);
  // 7 dias vs 7 anteriores
  const A=daysBack(7).map(k=>m[k]).filter(v=>v!=null&&v>0),B=daysBack(7,7).map(k=>m[k]).filter(v=>v!=null&&v>0);
  if(isGym){
    const a=tot(A),b=tot(B),d=a-b;
    I.push({ic:'🗓',l:'Últimos 7 dias',v:fmtN(a,0)+u,d:`${A.length} dia${A.length===1?'':'s'} ativo${A.length===1?'':'s'}`});
    I.push({ic:arrowOf(d),l:'Vs 7 dias anteriores',v:b?pctTxt(a,b):(a?'novo':'—'),d:`${fmtN(b,0)}${u} em ${B.length} dia${B.length===1?'':'s'}`,tone:d>0?'ok':d<0?'warn':''});
    // semana calendário
    const ws=weekStartISO(0),wp=weekStartISO(1);
    const cw=tot(Object.entries(m).filter(([k])=>k>=ws).map(([,v])=>v));
    const pw=tot(Object.entries(m).filter(([k])=>k>=wp&&k<ws).map(([,v])=>v));
    I.push({ic:'📆',l:'Semana atual (seg→hoje)',v:fmtN(cw,0)+u,d:`semana passada: ${fmtN(pw,0)}${u}`});
    // sequência e dias sem treino
    const active=new Set(Object.keys(m).filter(k=>m[k]>0));
    let streak=0;const d0=new Date();if(!active.has(localISO(d0)))d0.setDate(d0.getDate()-1);
    while(active.has(localISO(d0))){streak++;d0.setDate(d0.getDate()-1);}
    const lastK=[...active].sort().pop();
    const gap=lastK?Math.round((toDt(today())-toDt(lastK))/DAY_MS):null;
    I.push({ic:'🔥',l:'Sequência atual',v:streak+' dia'+(streak===1?'':'s'),d:gap?`último treino há ${gap} dia${gap===1?'':'s'}`:'treinou hoje',tone:gap>3?'warn':streak>=3?'ok':''});
    const ak=keys.filter(k=>m[k]>0);
    const weeks=Math.max(1,(toDt(today())-toDt(keys[0]))/DAY_MS/7);
    I.push({ic:'📊',l:'Média semanal no período',v:fmtN(tot(ak.map(k=>m[k]))/weeks,0)+u,d:`${fmtN(ak.length/weeks,1)} dias ativos/semana`});
    const best=ak.reduce((x,k)=>m[k]>m[x]?k:x,ak[0]);
    if(best)I.push({ic:'🏆',l:'Melhor dia',v:fmtN(m[best],0)+u,d:fmtD(best)});
    T.push(d>0?`Nos últimos 7 dias você fez ${fmtN(a,0)}${u} de atividade, ${b?pctTxt(a,b).replace('+','')+' a mais':'mais'} que nos 7 dias anteriores (${fmtN(b,0)}${u}).`:
      d<0?`Nos últimos 7 dias você fez ${fmtN(a,0)}${u}, ${pctTxt(a,b).replace('-','')} a menos que nos 7 dias anteriores (${fmtN(b,0)}${u}).`:
      `Volume igual aos 7 dias anteriores (${fmtN(a,0)}${u}).`);
    T.push(`Semana atual: ${fmtN(cw,0)}${u} até agora, contra ${fmtN(pw,0)}${u} na semana passada.`+(gap>3?` Já são ${gap} dias sem registrar treino.`:''));
    return{I,T};
  }
  const avg=a=>a.length?tot(a)/a.length:null;
  const vals=keys.map(k=>m[k]).filter(v=>v>0);
  const av=avg(vals);
  const goal=ref&&ref.min!=null?ref.min:null;
  const fh=h=>{const H=Math.floor(h),M=Math.round((h-H)*60);return H+'h'+(M?String(M).padStart(2,'0'):'');};
  const fv=v=>isSleep?fh(v):fmtN(v,0)+u;
  I.push({ic:'📊',l:'Média por dia',v:fv(av),d:`${vals.length} dia${vals.length===1?'':'s'} registrado${vals.length===1?'':'s'}`});
  if(goal!=null){const hit=vals.filter(v=>v>=goal).length;I.push({ic:'🎯',l:'Dias na meta',v:`${hit} de ${vals.length}`,d:`meta ${isSleep?fh(goal):fmtN(goal,0)+u} · ${Math.round(hit/vals.length*100)}%`,tone:hit/vals.length>=0.7?'ok':'warn'});}
  const a7=avg(A),b7=avg(B);
  if(a7!=null){const d=b7!=null?a7-b7:0;I.push({ic:b7!=null?arrowOf(d):'🗓',l:'7 dias vs 7 anteriores',v:fv(a7),d:b7!=null?`antes: ${fv(b7)} (${pctTxt(a7,b7)})`:'sem dados anteriores',tone:d>0?'ok':d<0?'warn':''});}
  const best=keys.reduce((x,k)=>m[k]>m[x]?k:x,keys[0]),worst=keys.filter(k=>m[k]>0).reduce((x,k)=>m[k]<m[x]?k:x,keys[0]);
  I.push({ic:'🏆',l:'Melhor dia',v:fv(m[best]),d:fmtD(best)});
  I.push({ic:'⚠️',l:'Pior dia',v:fv(m[worst]),d:fmtD(worst)});
  if(isWater){const td=m[today()]||0;I.push({ic:'💧',l:'Hoje',v:fmtN(td,0)+u,d:goal?`${Math.round(td/goal*100)}% da meta`:''});}
  T.push(`${isWater?'Você bebeu':'Você dormiu'} em média ${fv(av)} por dia no período${goal!=null?`, atingindo a meta em ${vals.filter(v=>v>=goal).length} de ${vals.length} dias`:''}.`+
    (a7!=null&&b7!=null?` Nos últimos 7 dias a média ${a7>b7?'subiu':a7<b7?'caiu':'ficou igual'} (${fv(a7)} vs ${fv(b7)}).`:''));
  return{I,T};
}

// ── Contagens (categorias)
function anCat(src,cut,rows){
  if(!rows||!rows.length)return null;
  const I=[],T=[],tot=rows.reduce((a,r)=>a+r.value,0);
  rows.slice(0,3).forEach((r,i)=>I.push({ic:['🥇','🥈','🥉'][i],l:r.label,v:fmtN(r.value,0)+' '+src.unit,d:Math.round(r.value/tot*100)+'% do total'}));
  const c7=localISO(new Date(Date.now()-6*DAY_MS)),c14=localISO(new Date(Date.now()-13*DAY_MS));
  const sum=x=>x.reduce((a,r)=>a+r.value,0);
  const a=sum(src.get(c7)),b=sum(src.get(c14))-a;
  I.push({ic:arrowOf(a-b),l:'Últimos 7 dias',v:fmtN(a,0)+' '+src.unit,d:`7 dias anteriores: ${fmtN(b,0)}`});
  I.push({ic:'📋',l:'Itens diferentes',v:String(rows.length),d:'total '+fmtN(tot,0)+' '+src.unit});
  T.push(`${rows[0].label} é o mais frequente, com ${Math.round(rows[0].value/tot*100)}% dos registros do período. Nos últimos 7 dias foram ${fmtN(a,0)} registros, contra ${fmtN(b,0)} nos 7 dias anteriores.`);
  return{I,T};
}

// ── Genérica
function anGeneric(src,cut){
  const r=rawPts(src,cut);if(r.length<1)return null;
  const I=[],u=' '+src.unit,f=r[0],l=r[r.length-1],vals=r.map(p=>p.v);
  if(r.length>1)I.push({ic:arrowOf(l.v-f.v),l:'Variação',v:(l.v-f.v>0?'+':'')+fmtN(l.v-f.v)+u,d:pctTxt(l.v,f.v)});
  I.push({ic:'📊',l:'Média',v:fmtN(vals.reduce((a,b)=>a+b,0)/vals.length)+u,d:r.length+' registros'});
  I.push({ic:'↕️',l:'Faixa',v:`${fmtN(Math.min(...vals))}–${fmtN(Math.max(...vals))}`+u,d:''});
  return{I,T:[]};
}

function buildAnalysis(def,src,ctx){
  let res=null;
  try{
    if(src.kind==='cat')res=anCat(src,ctx.cut,ctx.rows);
    else if(src.id.startsWith('dose:'))res=anDose(src,ctx.cut);
    else if(src.id.startsWith('body:'))res=anBody(src,ctx.cut);
    else if(src.id.startsWith('lab:'))res=anLab(src,ctx.cut,ctx.ref);
    else if(src.id.startsWith('rot:'))res=anRoutine(src,ctx.cut,ctx.ref);
    else res=anGeneric(src,ctx.cut);
  }catch(e){console.warn('analise',def.id,e);res=null;}
  if(res&&ctx.s1&&ctx.s2&&ctx.src2&&src.label.replace(/ — .*/,'')!==ctx.src2.label.replace(/ — .*/,'')){
    const m2=new Map(ctx.s2.map(p=>[p.k,p.v]));
    const pairs=ctx.s1.filter(p=>m2.has(p.k));
    let r=pearson(pairs.map(p=>p.v),pairs.map(p=>m2.get(p.k)));
    if(r==null){ // tenta casar por dia
      const d2=new Map();ctx.s2.forEach(p=>d2.set(dKey(p.k),p.v));
      const pp=ctx.s1.filter(p=>d2.has(dKey(p.k)));r=pearson(pp.map(p=>p.v),pp.map(p=>d2.get(dKey(p.k))));
    }
    if(r!=null){
      const a=Math.abs(r),force=a>=0.7?'forte':a>=0.4?'moderada':a>=0.2?'fraca':'praticamente nenhuma';
      res.I.push({ic:'🔗',l:'Relação com '+ctx.src2.label.replace(/ — .*/,''),v:fmtN(r,2),d:`correlação ${force}${a>=0.2?(r>0?' positiva':' negativa'):''}`});
      if(a>=0.4)res.T.push(`Há correlação ${force} ${r>0?'positiva':'negativa'} entre ${src.label.toLowerCase()} e ${ctx.src2.label.toLowerCase()} no período (quando um sobe, o outro tende a ${r>0?'subir':'cair'}).`);
    }
  }
  return res;
}
function renderAnalysis(def,src,ctx){
  const el=document.getElementById('cbi_'+def.id);if(!el)return;
  const res=src?buildAnalysis(def,src,ctx):null;
  if(!res||(!res.I.length&&!res.T.length)){el.innerHTML='';el.style.display='none';return;}
  el.style.display='';
  el.innerHTML=`<div class="ins-hd">📋 Análise</div>
    ${res.T.length?`<p class="ins-txt">${res.T.map(escH).join(' ')}</p>`:''}
    <div class="ins-grid">${res.I.map(i=>`<div class="ins-it ${i.tone?'t-'+i.tone:''}"><div class="ins-l"><span class="ins-ic">${i.ic}</span>${escH(i.l)}</div><div class="ins-v">${escH(i.v)}</div>${i.d?`<div class="ins-d">${escH(i.d)}</div>`:''}</div>`).join('')}</div>`;
}

function renderChartKpis(){
  const tA=doses.filter(d=>d.tipo==='tirz'&&d.dose),teA=doses.filter(d=>d.tipo==='test'&&d.dose);
  const wk=getWeekGym();
  const set=(id,h)=>{const e=document.getElementById(id);if(e)e.innerHTML=h;};
  const u=s=>`<small>${s}</small>`;
  const c30=localISO(new Date(Date.now()-29*DAY_MS));
  set('s-med',fmtN(doses.filter(d=>d.tipo==='med'&&dKey(d.date)>=c30).length,0));
  set('s-supl',fmtN(doses.filter(d=>d.tipo==='supl'&&dKey(d.date)>=c30).length,0));
  set('s-tirz',tA.length?fmtN(tA.reduce((s,d)=>s+(+d.dose),0)/tA.length,1)+u('mg'):'—');
  set('s-test',teA.length?fmtN(teA.reduce((s,d)=>s+(+d.dose),0)/teA.length,0)+u('mg'):'—');
  set('s-water',fmtN(getTodayWater(),0)+u('ml'));
  set('s-gym',new Set(wk.map(g=>g.date)).size+u('dias'));
  set('s-gym-min',fmtN(wk.reduce((a,g)=>a+(+g.totalMin||0),0),0)+u('min'));
  const daily=getDailyBodyData();
  const lp=[...daily].reverse().find(d=>d.peso!=null);
  if(lp){set('s-peso',fmtN(lp.peso,1)+u('kg'));set('s-peso-d',fmtD(lp.date));}
  const lc=[...daily].reverse().find(d=>d.cintura!=null);
  if(lc){set('s-cintura',fmtN(lc.cintura,1)+u('cm'));set('s-cintura-d',fmtD(lc.date));}
  const li=[...doses].sort((a,b)=>String(b.date).localeCompare(String(a.date))).find(d=>d.imc);
  if(li){const info=imcInfo(li.imc);set('s-imc',fmtN(+li.imc,1));const e=document.getElementById('s-imc');if(e)e.style.color=info.color;set('s-imc-label',info.label);}
  const fh=h=>{const H=Math.floor(h),M=Math.round((h-H)*60);return H+u('h'+(M?String(M).padStart(2,'0'):''));};
  const ts=sleepLog.find(s=>s.date===today());
  if(ts){set('s-sleep',fh(ts.hours));set('s-sleep-d',ts.hours>=8?'meta atingida':ts.hours>=6?'aceitável':'insuficiente');}
  const l7=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);l7.push(localISO(d));}
  const vs=l7.map(k=>sleepLog.find(s=>s.date===k)).filter(Boolean);
  set('s-sleep-avg',vs.length?fh(vs.reduce((a,x)=>a+x.hours,0)/vs.length):'—');
}

function syncPeriodSeg(){
  const seg=document.getElementById('chartPeriodSeg');if(!seg)return;
  seg.querySelectorAll('button').forEach(b=>{
    b.classList.toggle('on',b.dataset.p===chartPeriod);
    b.onclick=()=>{chartPeriod=b.dataset.p;try{localStorage.setItem('tds_chart_period',chartPeriod);}catch(e){}renderCharts();};
  });
}

// ── CRUD
function deleteChart(id){
  const d=chartDefs.find(x=>x.id===id);if(!d)return;
  if(!confirm(`Excluir o gráfico "${d.title}"?\n\nVocê pode recriá-lo depois em "↺ Padrões" ou "＋ Novo gráfico".`))return;
  chartDefs=chartDefs.filter(x=>x.id!==id);saveChartDefs();renderCharts();toast('🗑 Gráfico excluído');
}
function restoreDefaultCharts(){
  const missing=DEFAULT_CHARTS.filter(d=>!chartDefs.find(x=>x.id===d.id));
  if(!missing.length){
    if(!confirm('Todos os gráficos padrão já existem.\n\nDeseja redefinir os gráficos padrão para as configurações originais? (Gráficos personalizados são mantidos.)'))return;
    chartDefs=chartDefs.map(d=>{const o=DEFAULT_CHARTS.find(x=>x.id===d.id);return o?Object.assign({refMode:'auto',size:'m',color:''},o):d;});
    saveChartDefs();renderCharts();toast('↺ Padrões redefinidos');return;
  }
  missing.forEach(d=>chartDefs.push(Object.assign({refMode:'auto',size:'m',color:''},d)));
  saveChartDefs();renderCharts();toast(`↺ ${missing.length} gráfico(s) restaurado(s)`);
}

const SWATCHES=['#00d4aa','#4a9eff','#a78bfa','#f59e0b','#f87171','#34d399','#f472b6','#fb923c','#22d3ee','#facc15'];
let editingChartId=null;
function sourceOptions(sel,includeCat,blank){
  const S=getChartSources().filter(s=>includeCat||s.kind!=='cat');
  const groups=[...new Set(S.map(s=>s.group))];
  return(blank?`<option value="">— nenhum —</option>`:'')+groups.map(g=>`<optgroup label="${g}">${S.filter(s=>s.group===g).map(s=>`<option value="${s.id}"${s.id===sel?' selected':''}>${escH(s.label)}${s.unit&&s.kind!=='cat'?' ('+s.unit+')':''}</option>`).join('')}</optgroup>`).join('');
}
function openChartEditor(id,sec){
  editingChartId=id||null;
  const d=id?chartDefs.find(x=>x.id===id):{title:'',src:'body:peso',src2:'',type:'area',period:'all',grp:'',refMode:'auto',size:'m',color:'',sec:sec||'custom'};
  if(!d)return;
  openSheet(`
    <div class="sh-hd"><div><div class="sh-title">${id?'Editar gráfico':'Novo gráfico'}</div><div class="sh-sub">Escolha o dado, o formato e o período</div></div><button class="sh-x" onclick="closeSheet()">✕</button></div>
    <div class="fg"><label>Dado</label><select id="ce-src" onchange="ceSync(true)">${sourceOptions(d.src,true)}</select></div>
    <div class="fg"><label>Bloco</label><select id="ce-sec">${orderedSecs().map(x=>`<option value="${x.id}"${x.id===(d.sec||'custom')?' selected':''}>${x.ic} ${escH(x.title)}</option>`).join('')}</select></div>
    <div class="fg"><label>Título</label><input type="text" id="ce-title" oninput="this.dataset.auto=''" value="${escH(d.title)}" placeholder="Usa o nome do dado se ficar vazio"></div>
    <div class="fg"><label>Formato</label><div class="seg full" id="ce-type"></div></div>
    <div class="frow ce-series">
      <div class="fg"><label>Agrupar</label><select id="ce-grp">
        <option value="">Automático</option><option value="record">Cada registro</option><option value="day">Por dia</option><option value="week">Por semana</option><option value="month">Por mês</option></select></div>
      <div class="fg"><label>Período padrão</label><select id="ce-period">
        <option value="7">7 dias</option><option value="30">30 dias</option><option value="90">90 dias</option><option value="180">6 meses</option><option value="365">1 ano</option><option value="all">Tudo</option></select></div>
    </div>
    <div class="fg ce-cat-only"><label>Período padrão</label><select id="ce-period-cat">
      <option value="7">7 dias</option><option value="30">30 dias</option><option value="90">90 dias</option><option value="180">6 meses</option><option value="365">1 ano</option><option value="all">Tudo</option></select></div>
    <div class="fg ce-series"><label>Comparar com (eixo direito)</label><select id="ce-src2">${sourceOptions(d.src2||'',false,true)}</select></div>
    <div class="fg ce-series"><label>Faixa de referência / meta</label>
      <select id="ce-ref" onchange="ceSync()"><option value="auto">Automática (padrão do dado)</option><option value="custom">Personalizada</option><option value="off">Não mostrar</option></select></div>
    <div class="frow ce-series" id="ce-refrow">
      <div class="fg"><label>Mínimo</label><input type="number" step="any" id="ce-rmin" value="${d.refMin??''}"></div>
      <div class="fg"><label>Máximo</label><input type="number" step="any" id="ce-rmax" value="${d.refMax??''}"></div>
    </div>
    <div class="fg"><label>Cor</label><div class="swatches" id="ce-color">${['',...SWATCHES].map(c=>`<button type="button" data-c="${c}" class="sw${(d.color||'')===c?' on':''}" style="${c?'background:'+c:''}" title="${c?c:'Cor padrão do dado'}">${c?'':'A'}</button>`).join('')}</div></div>
    <div class="fg"><label>Tamanho</label><div class="seg full" id="ce-size">${[['s','Compacto'],['m','Médio'],['l','Grande']].map(([v,l])=>`<button type="button" data-v="${v}" class="${(d.size||'m')===v?'on':''}">${l}</button>`).join('')}</div></div>
    <div class="ce-actions">
      ${id?`<button class="btn ce-del" onclick="deleteChartFromEditor()">Excluir</button>`:''}
      <button class="btn btn-t" onclick="saveChartEditor()">${id?'Salvar alterações':'Criar gráfico'}</button>
    </div>
  `);
  document.getElementById('ce-grp').value=d.grp||'';
  document.getElementById('ce-period').value=d.period||'all';
  document.getElementById('ce-period-cat').value=d.period||'all';
  document.getElementById('ce-ref').value=d.refMode||'auto';
  document.getElementById('ce-type').dataset.v=d.type;
  document.querySelectorAll('#ce-color .sw').forEach(b=>b.onclick=()=>{document.querySelectorAll('#ce-color .sw').forEach(x=>x.classList.remove('on'));b.classList.add('on');});
  document.querySelectorAll('#ce-size button').forEach(b=>b.onclick=()=>{document.querySelectorAll('#ce-size button').forEach(x=>x.classList.remove('on'));b.classList.add('on');});
  ceSync(!id);
}
function ceSync(srcChanged){
  const src=srcById(document.getElementById('ce-src').value);if(!src)return;
  const isCat=src.kind==='cat';
  document.querySelectorAll('.ce-series').forEach(e=>e.style.display=isCat?'none':'');
  document.querySelectorAll('.ce-cat-only').forEach(e=>e.style.display=isCat?'':'none');
  const tbox=document.getElementById('ce-type');
  const opts=isCat?[['donut','Rosca'],['hbar','Barras']]:[['line','Linha'],['area','Área'],['bar','Barras']];
  let cur=tbox.dataset.v;if(!opts.find(o=>o[0]===cur))cur=opts[isCat?1:1][0];
  tbox.dataset.v=cur;
  tbox.innerHTML=opts.map(([v,l])=>`<button type="button" data-v="${v}" class="${v===cur?'on':''}">${l}</button>`).join('');
  tbox.querySelectorAll('button').forEach(b=>b.onclick=()=>{tbox.dataset.v=b.dataset.v;tbox.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));});
  if(srcChanged){
    const t=document.getElementById('ce-title');if(!t.value||t.dataset.auto)t.value=src.label,t.dataset.auto='1';
    const r=src.refFn?src.refFn():src.ref;
    document.getElementById('ce-rmin').value=r&&r.min!=null?r.min:'';
    document.getElementById('ce-rmax').value=r&&r.max!=null?r.max:'';
  }
  const rm=document.getElementById('ce-ref').value;
  document.getElementById('ce-refrow').style.display=(!isCat&&rm==='custom')?'':'none';
}
function saveChartEditor(){
  const src=srcById(document.getElementById('ce-src').value);if(!src){toast('⚠️ Escolha um dado','#f59e0b');return;}
  const isCat=src.kind==='cat';
  const swOn=document.querySelector('#ce-color .sw.on');
  const szOn=document.querySelector('#ce-size button.on');
  const def={
    title:document.getElementById('ce-title').value.trim()||src.label,
    src:src.id,
    src2:isCat?'':document.getElementById('ce-src2').value,
    type:document.getElementById('ce-type').dataset.v,
    grp:isCat?'':document.getElementById('ce-grp').value,
    period:isCat?document.getElementById('ce-period-cat').value:document.getElementById('ce-period').value,
    refMode:document.getElementById('ce-ref').value,
    refMin:document.getElementById('ce-rmin').value,
    refMax:document.getElementById('ce-rmax').value,
    color:swOn?swOn.dataset.c:'',
    size:szOn?szOn.dataset.v:'m',
    sec:document.getElementById('ce-sec').value||'custom'
  };
  if(def.src2===def.src)def.src2='';
  let newId=null;
  if(editingChartId){
    const d=chartDefs.find(x=>x.id===editingChartId);if(d)Object.assign(d,def);
    toast('✅ Gráfico atualizado');
  }else{
    def.id=newId='u_'+Date.now().toString(36);
    chartDefs.unshift(def);
    toast('✅ Gráfico criado em '+(CHART_SECS.find(x=>x.id===def.sec)||{title:''}).title);
  }
  // garante o bloco aberto para o gráfico aparecer
  chartSecs.collapsed=chartSecs.collapsed.filter(x=>x!==def.sec);
  saveChartDefs();closeSheet();renderCharts();
  if(newId)setTimeout(()=>{const e=document.querySelector(`[data-chart="${newId}"]`);if(e)e.scrollIntoView({behavior:'smooth',block:'center'});},120);
}
function deleteChartFromEditor(){
  const id=editingChartId;closeSheet();setTimeout(()=>deleteChart(id),220);
}

// ═══════════════════════════════════════════════════
// REORDENAR — arrastar (mouse + toque), funciona em grade
// ═══════════════════════════════════════════════════
function applyChartOrder(){/* ordem vem de chartDefs */}
function readOrderFromDom(){
  const cont=document.getElementById('chartsContainer');if(!cont)return;
  const ids=[...cont.querySelectorAll('.chart-block')].map(b=>b.dataset.chart);
  const pos=id=>{const i=ids.indexOf(id);return i<0?9999:i;};
  chartDefs.sort((a,b)=>pos(a.id)-pos(b.id));
  saveChartDefs();
}
function placeDragged(cont,blk,x,y){
  const els=[...cont.querySelectorAll(':scope > .chart-block')].filter(e=>e!==blk);
  let best=null,bd=Infinity;
  els.forEach(e=>{const r=e.getBoundingClientRect();const d=Math.hypot(x-(r.left+r.width/2),y-(r.top+r.height/2));if(d<bd){bd=d;best={e,r};}});
  if(!best)return;
  const r=best.r;
  const sameRow=y>=r.top&&y<=r.bottom;
  const before=sameRow&&r.width<cont.clientWidth*0.8?x<r.left+r.width/2:y<r.top+r.height/2;
  if(before){if(best.e.previousElementSibling!==blk)cont.insertBefore(blk,best.e);}
  else if(best.e.nextElementSibling!==blk)cont.insertBefore(blk,best.e.nextElementSibling);
}
function initChartDnD(){
  document.querySelectorAll('#chartsContainer .charts-grid').forEach(grid=>{
    grid.addEventListener('dragover',e=>{const blk=grid.querySelector(':scope > .chart-block.dragging');if(!blk)return;e.preventDefault();placeDragged(grid,blk,e.clientX,e.clientY);});
    grid.querySelectorAll(':scope > .chart-block').forEach(blk=>{
      const h=blk.querySelector('.drag-handle');
      h.addEventListener('mousedown',()=>{blk.draggable=true;});
      blk.addEventListener('dragstart',e=>{e.stopPropagation();blk.classList.add('dragging');e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',blk.dataset.chart);}catch(_){}});
      blk.addEventListener('dragend',()=>{blk.classList.remove('dragging');blk.draggable=false;readOrderFromDom();});
      h.addEventListener('touchstart',onChartTouchStart,{passive:false});
    });
  });
}
let tBlk=null,tScrollTimer=null,tLastY=0;
function autoScrollMain(){
  const main=document.querySelector('.main');
  return setInterval(()=>{
    if(!main)return;const vh=window.innerHeight;
    if(tLastY<130)main.scrollTop-=12;else if(tLastY>vh-140)main.scrollTop+=12;
  },16);
}
function onChartTouchStart(e){
  e.preventDefault();e.stopPropagation();
  tBlk=e.currentTarget.closest('.chart-block');if(!tBlk)return;
  tBlk.classList.add('dragging','lifted');
  if(navigator.vibrate)try{navigator.vibrate(12);}catch(_){}
  tLastY=e.touches[0].clientY;
  document.addEventListener('touchmove',onChartTouchMove,{passive:false});
  document.addEventListener('touchend',onChartTouchEnd);
  document.addEventListener('touchcancel',onChartTouchEnd);
  tScrollTimer=autoScrollMain();
}
function onChartTouchMove(e){
  if(!tBlk)return;e.preventDefault();
  const t=e.touches[0];tLastY=t.clientY;
  placeDragged(tBlk.parentElement,tBlk,t.clientX,t.clientY);
}
function onChartTouchEnd(){
  if(!tBlk)return;
  tBlk.classList.remove('dragging','lifted');tBlk=null;
  clearInterval(tScrollTimer);
  document.removeEventListener('touchmove',onChartTouchMove);
  document.removeEventListener('touchend',onChartTouchEnd);
  document.removeEventListener('touchcancel',onChartTouchEnd);
  readOrderFromDom();toast('✅ Ordem salva');
}

// ═══════════════════════════════════════════════════
// REORDENAR BLOCOS — arrastar pelo ⠿ do título (mouse e toque)
// Durante o arraste os blocos ficam recolhidos para caber na tela.
// ═══════════════════════════════════════════════════
let sDrag=null;
function initSecDnD(){
  document.querySelectorAll('#chartsContainer .sec-handle').forEach(h=>{
    h.addEventListener('pointerdown',onSecPointerDown);
  });
}
function onSecPointerDown(e){
  if(e.button!=null&&e.button!==0)return;
  e.preventDefault();
  const sec=e.currentTarget.closest('.an-sec');const cont=document.getElementById('chartsContainer');
  if(!sec||!cont)return;
  cont.classList.add('sec-dragging');sec.classList.add('dragging');
  sec.scrollIntoView({block:'nearest'});
  if(navigator.vibrate)try{navigator.vibrate(12);}catch(_){}
  sDrag={sec,cont};
  tLastY=e.clientY;tScrollTimer=autoScrollMain();
  document.addEventListener('pointermove',onSecPointerMove,{passive:false});
  document.addEventListener('pointerup',onSecPointerUp);
  document.addEventListener('pointercancel',onSecPointerUp);
}
function onSecPointerMove(e){
  if(!sDrag)return;e.preventDefault();
  tLastY=e.clientY;
  const{sec,cont}=sDrag;
  const others=[...cont.querySelectorAll(':scope > .an-sec')].filter(x=>x!==sec);
  let target=null;
  for(const o of others){const r=o.getBoundingClientRect();if(e.clientY<r.top+r.height/2){target=o;break;}}
  if(target){if(sec.nextElementSibling!==target)cont.insertBefore(sec,target);}
  else if(cont.lastElementChild!==sec)cont.appendChild(sec);
}
function onSecPointerUp(){
  if(!sDrag)return;
  const{sec,cont}=sDrag;sDrag=null;
  clearInterval(tScrollTimer);
  document.removeEventListener('pointermove',onSecPointerMove);
  document.removeEventListener('pointerup',onSecPointerUp);
  document.removeEventListener('pointercancel',onSecPointerUp);
  const ord=[...cont.querySelectorAll(':scope > .an-sec')].map(x=>x.dataset.sec);
  const changed=ord.join()!==orderedSecs().map(x=>x.id).join();
  cont.classList.remove('sec-dragging');sec.classList.remove('dragging');
  if(changed){chartSecs.order=ord;save();toast('✅ Ordem dos blocos salva');}
  renderCharts();
  const id=sec.dataset.sec;
  setTimeout(()=>{const e=document.querySelector(`.an-sec[data-sec="${id}"]`);if(e)e.scrollIntoView({block:'nearest'});},60);
}


// ── Organizar blocos (lista com ↑ ↓ e recolher)
function openSecManager(){
  const secs=orderedSecs();
  openSheet(`
    <div class="sh-hd"><div><div class="sh-title">Organizar blocos</div><div class="sh-sub">Mude a ordem ou recolha os blocos da aba Análises</div></div><button class="sh-x" onclick="closeSheet()">✕</button></div>
    <div class="sec-mgr">${secs.map((x,i)=>{
      const n=chartDefs.filter(d=>d.sec===x.id).length,col=isAnSecCollapsed(x.id);
      return`<div class="sec-mgr-it" style="--sec:${x.color}">
        <span class="reg-ic">${x.ic}</span>
        <div class="sec-mgr-t"><b>${escH(x.title)}</b><span>${n} gráfico${n===1?'':'s'}${col?' · recolhido':''}</span></div>
        <button class="ic-btn" title="Subir" ${i===0?'disabled':''} onclick="moveAnSec('${x.id}',-1)">↑</button>
        <button class="ic-btn" title="Descer" ${i===secs.length-1?'disabled':''} onclick="moveAnSec('${x.id}',1)">↓</button>
        <button class="ic-btn" title="${col?'Abrir':'Recolher'}" onclick="toggleAnSecMgr('${x.id}')">${col?'▸':'▾'}</button>
      </div>`;}).join('')}</div>
    <div class="ce-actions"><button class="btn btn-ghost" onclick="resetAnSecs()">Ordem original</button><button class="btn btn-t" onclick="closeSheet()">Pronto</button></div>
  `);
}
function moveAnSec(id,dir){
  const ord=orderedSecs().map(x=>x.id),i=ord.indexOf(id),j=i+dir;
  if(j<0||j>=ord.length)return;
  [ord[i],ord[j]]=[ord[j],ord[i]];
  chartSecs.order=ord;save();renderCharts();openSecManager();
}
function toggleAnSecMgr(id){
  const c=chartSecs.collapsed;const i=c.indexOf(id);if(i<0)c.push(id);else c.splice(i,1);
  save();renderCharts();openSecManager();
}
function resetAnSecs(){chartSecs.order=[];chartSecs.collapsed=[];save();renderCharts();openSecManager();toast('↺ Ordem original dos blocos');}
