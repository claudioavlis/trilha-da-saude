// ═══════════════════════════════════════════════════
// EXAMES LABORATORIAIS
// ═══════════════════════════════════════════════════
function setExDate(){const e=document.getElementById('ex-date');if(e&&!e.value)e.value=today();}

function calcExLDL(){
  const ct=parseFloat(document.getElementById('ex-col-total').value);
  const hdl=parseFloat(document.getElementById('ex-hdl').value);
  const trig=parseFloat(document.getElementById('ex-trig').value);
  const hint=document.getElementById('ex-lip-hint');
  const ldlEl=document.getElementById('ex-ldl');
  if(ct&&hdl&&trig){
    if(trig<=400){
      const ldl=ct-hdl-(trig/5);
      ldlEl.value=ldl.toFixed(0);
      const parts=[];
      if(ct<200)parts.push('✅ CT ótimo');else if(ct<240)parts.push('⚠️ CT limítrofe');else parts.push('🔴 CT alto');
      if(hdl>=60)parts.push('✅ HDL protetor');else if(hdl>=40)parts.push('⚠️ HDL baixo');else parts.push('🔴 HDL muito baixo');
      if(ldl<100)parts.push('✅ LDL ótimo');else if(ldl<130)parts.push('⚠️ LDL desejável');else if(ldl<160)parts.push('⚠️ LDL limítrofe');else parts.push('🔴 LDL alto');
      if(trig<150)parts.push('✅ TG normal');else if(trig<200)parts.push('⚠️ TG limítrofe');else parts.push('🔴 TG alto');
      hint.innerHTML=parts.join(' · ');
    } else { hint.textContent='⚠️ Triglicerídeos >400: LDL não calculável (Friedewald)'; }
  }
}

function checkHct(){
  const h=parseFloat(document.getElementById('ex-hematocrito').value);
  const hint=document.getElementById('ex-hct-hint');
  if(!h){hint.textContent='';return;}
  // Faixas de referência típicas masculinas; >54% é alerta
  if(h<40)hint.innerHTML='🔵 Hematócrito abaixo do esperado';
  else if(h<=50)hint.innerHTML='✅ Hematócrito normal';
  else if(h<=54)hint.innerHTML='⚠️ Hematócrito elevado — monitorar';
  else hint.innerHTML='🔴 Hematócrito alto (>54%) — atenção, risco de policitemia';
}

function saveExame(){
  const date=document.getElementById('ex-date').value;
  if(!date){toast('⚠️ Informe a data da coleta','#f59e0b');return;}
  const ex={
    id:uid(), date,
    testoTotal:parseFloat(document.getElementById('ex-testo-total').value)||null,
    testoLivre:parseFloat(document.getElementById('ex-testo-livre').value)||null,
    dht:parseFloat(document.getElementById('ex-dht').value)||null,
    estradiol:parseFloat(document.getElementById('ex-estradiol').value)||null,
    prolactina:parseFloat(document.getElementById('ex-prolactina').value)||null,
    lh:parseFloat(document.getElementById('ex-lh').value)||null,
    fsh:parseFloat(document.getElementById('ex-fsh').value)||null,
    shbg:parseFloat(document.getElementById('ex-shbg').value)||null,
    colTotal:parseFloat(document.getElementById('ex-col-total').value)||null,
    hdl:parseFloat(document.getElementById('ex-hdl').value)||null,
    ldl:parseFloat(document.getElementById('ex-ldl').value)||null,
    trig:parseFloat(document.getElementById('ex-trig').value)||null,
    hematocrito:parseFloat(document.getElementById('ex-hematocrito').value)||null,
    hemoglobina:parseFloat(document.getElementById('ex-hemoglobina').value)||null,
    glicose:parseFloat(document.getElementById('ex-glicose').value)||null,
    psa:parseFloat(document.getElementById('ex-psa').value)||null,
    obs:document.getElementById('ex-obs').value||null,
  };
  const hasData=Object.entries(ex).some(([k,v])=>!['id','date','obs'].includes(k)&&v!==null);
  if(!hasData){toast('⚠️ Preencha ao menos um exame','#f59e0b');return;}
  if(editingExameId){
    // Modo edição: substitui o exame existente preservando o id
    const idx=exames.findIndex(e=>e.id===editingExameId);
    if(idx>=0){ex.id=editingExameId;exames[idx]=ex;}
    editingExameId=null;
    const btn=document.getElementById('btn-save-exame');
    if(btn)btn.textContent='🔬 Registrar Exames';
    toast('✅ Exame atualizado!');
  } else {
    exames.unshift(ex);
    toast('✅ Exames registrados!');
  }
  save();
  ['ex-testo-total','ex-testo-livre','ex-dht','ex-estradiol','ex-prolactina','ex-lh','ex-fsh','ex-shbg','ex-col-total','ex-hdl','ex-ldl','ex-trig','ex-hematocrito','ex-hemoglobina','ex-glicose','ex-psa','ex-obs'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('ex-lip-hint').innerHTML='';document.getElementById('ex-hct-hint').innerHTML='';
  setExDate();
  renderExames();renderHomeExamCharts();renderExamesCharts();
}


function editExame(id){
  const ex=exames.find(e=>e.id===id);if(!ex)return;
  editingExameId=id;
  // Campos de data e texto
  document.getElementById('ex-date').value=ex.date||'';
  document.getElementById('ex-obs').value=ex.obs||'';
  // Campos numéricos — usa string vazia se null para limpar o campo
  const setN=(field,val)=>{const el=document.getElementById(field);if(el)el.value=val!=null?val:'';};
  setN('ex-testo-total',ex.testoTotal);
  setN('ex-testo-livre',ex.testoLivre);
  setN('ex-dht',ex.dht);
  setN('ex-estradiol',ex.estradiol);
  setN('ex-prolactina',ex.prolactina);
  setN('ex-lh',ex.lh);
  setN('ex-fsh',ex.fsh);
  setN('ex-shbg',ex.shbg);
  setN('ex-col-total',ex.colTotal);
  setN('ex-hdl',ex.hdl);
  setN('ex-ldl',ex.ldl);
  setN('ex-trig',ex.trig);
  setN('ex-hematocrito',ex.hematocrito);
  setN('ex-hemoglobina',ex.hemoglobina);
  setN('ex-glicose',ex.glicose);
  setN('ex-psa',ex.psa);
  // Recalcula hints se tiver dados
  calcExLDL();checkHct();
  // Atualiza botão
  const btn=document.getElementById('btn-save-exame');
  if(btn)btn.textContent='💾 Salvar Alterações';
  // Vai para a aba de exames e rola até o topo do formulário
  goTab('exames',null);
  setTimeout(()=>{
    const el=document.getElementById('ex-date');
    if(el)el.scrollIntoView({behavior:'smooth',block:'center'});
  },120);
  toast('✏️ Editando exame de '+fmtD(ex.date));
}
function delExame(id){if(!confirm('Remover este exame?'))return;exames=exames.filter(e=>e.id!==id);save();renderExames();renderHomeExamCharts();toast('🗑 Removido');}

function renderExames(){
  const el=document.getElementById('examesList');if(!el)return;
  if(!exames.length){el.innerHTML='<div class="empty-st"><div class="ic">🔬</div>Nenhum exame registrado</div>';return;}
  const sorted=[...exames].sort((a,b)=>b.date.localeCompare(a.date));
  const lbl={testoTotal:['Testo Total','ng/dL'],testoLivre:['Testo Livre','pg/mL'],dht:['DHT','pg/mL'],estradiol:['Estradiol','pg/mL'],prolactina:['Prolactina','ng/mL'],lh:['LH','mUI/mL'],fsh:['FSH','mUI/mL'],shbg:['SHBG','nmol/L'],colTotal:['Colesterol','mg/dL'],hdl:['HDL','mg/dL'],ldl:['LDL','mg/dL'],trig:['Triglicerídeos','mg/dL'],hematocrito:['Hematócrito','%'],hemoglobina:['Hemoglobina','g/dL'],glicose:['Glicose','mg/dL'],psa:['PSA','ng/mL']};
  const colors={testoTotal:'var(--blue)',testoLivre:'var(--blue)',dht:'var(--purple)',estradiol:'var(--pink)',prolactina:'var(--pink)',lh:'var(--teal)',fsh:'var(--teal)',shbg:'var(--teal)',colTotal:'var(--amber)',hdl:'var(--green)',ldl:'var(--orange)',trig:'var(--red)',hematocrito:'var(--red)',hemoglobina:'var(--red)',glicose:'var(--amber)',psa:'var(--purple)'};
  el.innerHTML=sorted.map(ex=>{
    const dObj=new Date(ex.date+'T12:00:00');
    const dia=dObj.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric'});
    const badges=Object.keys(lbl).filter(k=>ex[k]!=null).map(k=>{
      const c=colors[k]||'var(--t2)';
      return `<span class="hist-badge" style="background:rgba(255,255,255,0.05);color:${c}">${lbl[k][0]}: <b>${ex[k]}</b> ${lbl[k][1]}</span>`;
    }).join('');
    return`<div class="card" style="padding:11px 13px;margin-bottom:8px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
        <div style="font-size:12px;font-weight:700;color:var(--blue);text-transform:capitalize">🔬 ${dia}</div>
        <div style="display:flex;gap:5px">
          <button class="edit-btn" onclick="editExame('${ex.id}')">✏️ Editar</button>
          <button class="del-btn" onclick="delExame('${ex.id}')">✕</button>
        </div>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap">${badges}</div>
      ${ex.obs?`<div style="font-size:10px;color:var(--t3);margin-top:6px">📝 ${ex.obs}</div>`:''}
    </div>`;
  }).join('');
}

// Exames charts
function renderExamesCharts(){
  const sorted=[...exames].sort((a,b)=>a.date.localeCompare(b.date));
  const labels=sorted.map(e=>{const d=new Date(e.date+'T12:00:00');return d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'2-digit'});});
  // ref={min,max} faixa de referência para homens adultos
  const mk=(canvasId,key,color,unit,ref)=>{
    const el=document.getElementById(canvasId);if(!el)return;
    kc(canvasId);
    const data=sorted.map(e=>e[key]!=null?e[key]:null);
    const n=labels.length||1;
    const datasets=[{label:key,data,borderColor:color,backgroundColor:color.replace('rgb','rgba').replace(')',',0.08)'),tension:0.3,fill:true,pointBackgroundColor:color,pointRadius:4,spanGaps:true,order:1}];
    if(ref){
      if(ref.min!=null)datasets.push({label:'Mín ('+ref.min+')',data:Array(n).fill(ref.min),borderColor:'rgba(248,113,113,0.7)',borderDash:[5,4],borderWidth:1.5,pointRadius:0,fill:false,tension:0,order:2});
      if(ref.max!=null)datasets.push({label:'Máx ('+ref.max+')',data:Array(n).fill(ref.max),borderColor:'rgba(245,158,11,0.7)',borderDash:[5,4],borderWidth:1.5,pointRadius:0,fill:false,tension:0,order:2});
    }
    // Calcula limites do eixo Y incluindo as referências
    const allVals=data.filter(v=>v!=null);
    if(ref){if(ref.min!=null)allVals.push(ref.min);if(ref.max!=null)allVals.push(ref.max);}
    const yMin=allVals.length?Math.min(...allVals):0;
    const yMax=allVals.length?Math.max(...allVals):100;
    const pad=(yMax-yMin)*0.12||5;
    charts[canvasId]=new Chart(el,{
      type:'line',
      data:{labels,datasets},
      options:{...cO,
        plugins:{...cO.plugins,
          legend:{display:!!ref,labels:{color:'#8badc4',font:{size:9},boxWidth:14,padding:6,filter:i=>i.text!==key}},
          tooltip:{...cO.plugins.tooltip,callbacks:{label:ctx=>{
            if(ctx.dataset.label&&ctx.dataset.label.startsWith('M'))return ' '+ctx.dataset.label;
            return ' '+ctx.parsed.y+' '+unit;
          }}}
        },
        scales:{x:{...cO.scales.x},y:{...cO.scales.y,min:Math.max(0,yMin-pad),max:yMax+pad}}
      }
    });
  };
  // Referências para homens adultos
  mk('cExTesto','testoTotal','rgb(74,158,255)','ng/dL',{min:264,max:916});
  mk('cExEstradiol','estradiol','rgb(167,139,250)','pg/mL',{min:10,max:40});
  mk('cExColesterol','colTotal','rgb(245,158,11)','mg/dL',{min:null,max:200});
  mk('cExProlactina','prolactina','rgb(244,114,182)','ng/mL',{min:4,max:15});
  mk('cExHematocrito','hematocrito','rgb(248,113,113)','%',{min:40,max:50});
}
