// ═══════════════════════════════════════════════════
// LIPID CALCULATOR (Friedewald formula: LDL = ColTotal - HDL - Trig/5)
// ═══════════════════════════════════════════════════
function calcLDL(){
  const ctEl=document.getElementById('r-test-col-total');if(!ctEl)return;
  const ct=parseFloat(ctEl.value);
  const hdl=parseFloat(document.getElementById('r-test-hdl').value);
  const trig=parseFloat(document.getElementById('r-test-trig').value);
  const hint=document.getElementById('r-test-lip-hint');
  const ldlEl=document.getElementById('r-test-ldl');
  if(ct&&hdl&&trig){
    const ldl=ct-hdl-(trig/5);
    if(trig<=400){
      ldlEl.value=ldl.toFixed(0);
      // Classification hints
      const parts=[];
      if(ct<200)parts.push('✅ CT ótimo');else if(ct<240)parts.push('⚠️ CT limítrofe');else parts.push('🔴 CT alto');
      if(hdl>=60)parts.push('✅ HDL protetor');else if(hdl>=40)parts.push('⚠️ HDL baixo');else parts.push('🔴 HDL muito baixo');
      if(ldl<100)parts.push('✅ LDL ótimo');else if(ldl<130)parts.push('⚠️ LDL desejável');else if(ldl<160)parts.push('⚠️ LDL limítrofe');else parts.push('🔴 LDL alto');
      if(trig<150)parts.push('✅ TG normal');else if(trig<200)parts.push('⚠️ TG limítrofe');else parts.push('🔴 TG alto');
      hint.innerHTML=parts.join(' · ');
    } else {
      hint.textContent='⚠️ Triglicerídeos >400: fórmula de Friedewald não aplicável';
    }
  }
}
// ═══════════════════════════════════════════════════
// TIRZ REGISTER
// ═══════════════════════════════════════════════════
function getTirzS(){return tirzStocks.find(s=>s.id===document.getElementById('r-tirz-stock').value);}
function onTirzStock(){
  const s=getTirzS();const info=document.getElementById('r-tirz-info');
  if(!s){info.style.display='none';document.getElementById('r-tirz-hint').textContent='';return;}
  info.style.display='block';
  const rem=+(s.totalMl-s.usedMl).toFixed(4);const remMg=+(s.totalMg-s.usedMg).toFixed(4);
  const pct=Math.max(0,Math.min(100,Math.round(rem/s.totalMl*100)));
  document.getElementById('r-tirz-avail-ml').textContent=rem.toFixed(2)+' ml disp.';
  document.getElementById('r-tirz-avail-mg').textContent=remMg.toFixed(2)+' mg disp.';
  document.getElementById('r-tirz-sbar').style.width=pct+'%';
  document.getElementById('r-tirz-hint').textContent=`Concentração: ${s.conc.toFixed(1)}mg/ml · Seringa U-100: 1 UI = ${(s.conc*0.01).toFixed(3)}mg`;
}
// ═══ IMC CALCULATOR ═══════════════════════════════
function imcInfo(imc){
  if(imc<18.5)return{label:'Abaixo do peso',color:'var(--blue)'};
  if(imc<25)  return{label:'Peso normal',color:'var(--green)'};
  if(imc<30)  return{label:'Sobrepeso',color:'var(--amber)'};
  if(imc<35)  return{label:'Obesidade I',color:'var(--orange)'};
  if(imc<40)  return{label:'Obesidade II',color:'var(--red)'};
  return{label:'Obesidade III',color:'var(--red)'};
}
function calcIMC(pesoId,alturaId,imcId,labelId){
  const peso=parseFloat(document.getElementById(pesoId).value);
  const altura=parseFloat(document.getElementById(alturaId).value);
  const imcEl=document.getElementById(imcId);
  const lblEl=document.getElementById(labelId);
  if(peso>0&&altura>0){
    const altM=altura/100;
    const imc=peso/(altM*altM);
    const info=imcInfo(imc);
    imcEl.value=imc.toFixed(1);
    imcEl.style.color=info.color;
    lblEl.textContent=info.label;
    lblEl.style.color=info.color;
  } else {
    imcEl.value='';lblEl.textContent='';
  }
}
function calcTirzIMC(){calcIMC('r-tirz-peso','r-tirz-altura','r-tirz-imc','r-tirz-imc-label');}
function calcTestIMC(){calcIMC('r-test-peso','r-test-altura','r-test-imc','r-test-imc-label');}

// Preenchimento da altura salva (última registrada)
function prefillMedidas(tipo){
  const altId=tipo==='tirz'?'r-tirz-altura':'r-medida-altura';
  const el=document.getElementById(altId);
  if(!el||el.value)return;
  // Última altura registrada; se não houver, a do perfil
  const last=doses.find(d=>d.altura);
  if(last){el.value=last.altura;return;}
  const p=currentUser&&userProfiles[currentUser.uid];
  if(p&&p.altura)el.value=p.altura;
}

function calcTirzUI(){
  const s=getTirzS();const dose=parseFloat(document.getElementById('r-tirz-dose').value);
  if(!s||!dose){document.getElementById('r-tirz-ui').value='';return;}
  document.getElementById('r-tirz-ui').value=Math.round(dose/s.conc*100);
}
function calcTirzFromUI(){
  const s=getTirzS();const ui=parseFloat(document.getElementById('r-tirz-ui').value);
  if(!s||!ui){document.getElementById('r-tirz-dose').value='';return;}
  document.getElementById('r-tirz-dose').value=(ui*0.01*s.conc).toFixed(3);
}
function saveTirzDose(){
  const s=getTirzS();const dose=parseFloat(document.getElementById('r-tirz-dose').value);const ui=parseFloat(document.getElementById('r-tirz-ui').value);
  if(!dose){toast('⚠️ Informe a dose!','#f59e0b');return;}
  const isEditing=editingDoseId?doses.find(x=>x.id===editingDoseId&&x.tipo==='tirz'):null;
  // Calcula quanto será "liberado" do estoque antigo (só conta se for o MESMO estoque selecionado agora)
  const oldStock=isEditing&&isEditing.stockId?tirzStocks.find(x=>x.id===isEditing.stockId):null;
  const freedMl=(oldStock&&s&&oldStock.id===s.id)?(isEditing.ml||0):0;
  if(s){
    const ml=dose/s.conc;
    const availableMl=(s.totalMl-s.usedMl)+freedMl;
    if(ml>availableMl+0.001){toast('⚠️ Dose excede estoque disponível!','#f87171');return;}
  }
  // Validação passou — agora aplica: primeiro reverte o antigo (se houver), depois consome o novo
  if(isEditing)reverseDoseStock(isEditing);
  if(s){const ml=dose/s.conc;s.usedMl=+(s.usedMl+ml).toFixed(4);s.usedMg=+(s.usedMg+dose).toFixed(4);}
  const peso=parseFloat(document.getElementById('r-tirz-peso').value)||null;
  const cintura=parseFloat(document.getElementById('r-tirz-cintura').value)||null;
  const altura=parseFloat(document.getElementById('r-tirz-altura').value)||null;
  const imc=peso&&altura?+(peso/((altura/100)**2)).toFixed(1):null;
  const novo={tipo:'tirz',nome:'Tirzepetida',dose,ui:ui||null,ml:s?+(dose/s.conc).toFixed(4):null,stockId:s?s.id:null,date:document.getElementById('r-tirz-date').value||nowLocal(),local:document.getElementById('r-tirz-local').value,obs:document.getElementById('r-tirz-obs').value,peso,cintura,altura,imc};
  if(isEditing){
    novo.id=isEditing.id;
    const idx=doses.findIndex(x=>x.id===isEditing.id);
    doses[idx]=novo;
    editingDoseId=null;hideEditDoseBanner();
    const btn=document.querySelector('button[onclick="saveTirzDose()"]');if(btn)btn.textContent='💉 Registrar Aplicação';
    toast('✅ Registro atualizado!');
  } else {
    doses.unshift({id:uid(),...novo});
    toast('✅ Tirzepetida registrada!');
  }
  save();document.getElementById('r-tirz-dose').value='';document.getElementById('r-tirz-ui').value='';document.getElementById('r-tirz-obs').value='';
  document.getElementById('r-tirz-peso').value='';document.getElementById('r-tirz-cintura').value='';
  document.getElementById('r-tirz-imc').value='';document.getElementById('r-tirz-imc-label').textContent='';
  onTirzStock();renderHome();renderHistory();
  prefillMedidas('tirz');
}

// ═══════════════════════════════════════════════════
// TEST REGISTER
// ═══════════════════════════════════════════════════
function getTestS(){return testStocks.find(s=>s.id===document.getElementById('r-test-stock').value);}
function onTestStock(){
  const s=getTestS();const info=document.getElementById('r-test-info');
  if(!s){info.style.display='none';document.getElementById('r-test-hint').textContent='';return;}
  info.style.display='block';
  const rem=+(s.totalMl-s.usedMl).toFixed(4);const remMg=+(s.totalMg-s.usedMg).toFixed(4);
  const pct=Math.max(0,Math.min(100,Math.round(rem/s.totalMl*100)));
  document.getElementById('r-test-avail-ml').textContent=rem.toFixed(2)+' ml disp.';
  document.getElementById('r-test-avail-mg').textContent=remMg.toFixed(2)+' mg disp.';
  document.getElementById('r-test-sbar').style.width=pct+'%';
  document.getElementById('r-test-hint').textContent=`${s.comp} ${s.conc}mg/ml — volume calculado automaticamente`;
}
function calcTestML(){
  const s=getTestS();const dose=parseFloat(document.getElementById('r-test-dose').value);
  if(!s||!dose){document.getElementById('r-test-ml').value='';return;}
  document.getElementById('r-test-ml').value=(dose/s.conc).toFixed(3);
}
function saveTestDose(){
  const s=getTestS();const dose=parseFloat(document.getElementById('r-test-dose').value);
  if(!dose){toast('⚠️ Informe a dose!','#f59e0b');return;}
  const isEditing=editingDoseId?doses.find(x=>x.id===editingDoseId&&x.tipo==='test'):null;
  const oldStock=isEditing&&isEditing.stockId?testStocks.find(x=>x.id===isEditing.stockId):null;
  const freedMl=(oldStock&&s&&oldStock.id===s.id)?(isEditing.ml||0):0;
  let ml=null;
  if(s){
    ml=dose/s.conc;
    const availableMl=(s.totalMl-s.usedMl)+freedMl;
    if(ml>availableMl+0.001){toast('⚠️ Dose excede estoque disponível!','#f87171');return;}
  }
  if(isEditing)reverseDoseStock(isEditing);
  if(s){s.usedMl=+(s.usedMl+ml).toFixed(4);s.usedMg=+(s.usedMg+dose).toFixed(4);}
  const novo={tipo:'test',nome:'Testosterona'+(s?' '+s.comp:''),dose,ml:ml?+ml.toFixed(4):null,stockId:s?s.id:null,date:document.getElementById('r-test-date').value||nowLocal(),local:document.getElementById('r-test-local').value,obs:document.getElementById('r-test-obs').value};
  if(isEditing){
    novo.id=isEditing.id;
    const idx=doses.findIndex(x=>x.id===isEditing.id);
    doses[idx]=novo;
    editingDoseId=null;hideEditDoseBanner();
    const btn=document.querySelector('button[onclick="saveTestDose()"]');if(btn)btn.textContent='🧪 Registrar Testosterona';
    toast('✅ Registro atualizado!');
  } else {
    doses.unshift({id:uid(),...novo});
    toast('✅ Testosterona registrada!');
  }
  save();document.getElementById('r-test-dose').value='';document.getElementById('r-test-ml').value='';document.getElementById('r-test-obs').value='';
  onTestStock();renderHome();renderHistory();
}

function calcIndepIMC(){
  const p=parseFloat(document.getElementById('r-medida-peso').value);
  const a=parseFloat(document.getElementById('r-medida-altura').value)/100;
  const el=document.getElementById('r-medida-imc');
  const lbl=document.getElementById('r-medida-imc-label');
  if(p&&a&&a>0.5){const imc=(p/(a*a)).toFixed(1);el.value=imc;const info=imcInfo(imc);lbl.textContent=info.label;lbl.style.color=info.color;}
  else{el.value='';lbl.textContent='';}
}

function saveMedidaIndep(){
  const peso=parseFloat(document.getElementById('r-medida-peso').value);
  const cintura=parseFloat(document.getElementById('r-medida-cintura').value);
  const altura=parseFloat(document.getElementById('r-medida-altura').value);
  const imc=parseFloat(document.getElementById('r-medida-imc').value);
  const date=document.getElementById('r-medida-date').value || nowLocal();
  if(!peso && !cintura){toast('⚠️ Informe ao menos o peso ou cintura!','#f59e0b');return;}
  const isEditing=editingDoseId?doses.find(x=>x.id===editingDoseId&&x.tipo==='medida'):null;
  const novo={tipo:'medida',nome:'Medidas Corporais',date,peso:peso||null,cintura:cintura||null,altura:altura||null,imc:imc||null};
  if(isEditing){
    novo.id=isEditing.id;
    const idx=doses.findIndex(x=>x.id===isEditing.id);
    doses[idx]=novo;
    editingDoseId=null;hideEditDoseBanner();
    const btn=document.querySelector('button[onclick="saveMedidaIndep()"]');if(btn)btn.textContent='⚖️ Registrar Medidas';
    toast('✅ Registro atualizado!');
  } else {
    doses.unshift({id:uid(),...novo});
    toast('⚖️ Medidas registradas!');
  }
  save();
  ['r-medida-peso','r-medida-cintura','r-medida-altura','r-medida-imc'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('r-medida-imc-label').textContent='';
  renderHome();renderHistory();
}


// ═══════════════════════════════════════════════════
// KLOW STOCK & REGISTER
// ═══════════════════════════════════════════════════
function updKlowCalc(){
  const mgUnit=parseFloat(document.getElementById('c-klow-mg-unit').value)||0;
  const mlUnit=parseFloat(document.getElementById('c-klow-ml-unit').value)||0;
  const qty   =parseFloat(document.getElementById('c-klow-qty').value)||0;
  const box   =document.getElementById('c-klow-calc');
  if(mgUnit&&mlUnit&&qty){
    box.style.display='block';
    document.getElementById('c-klow-tot-ml').textContent=(mlUnit*qty).toFixed(2)+' ml';
    document.getElementById('c-klow-tot-mg').textContent=(mgUnit*qty).toFixed(2)+' mg';
    document.getElementById('c-klow-conc-display').textContent='Concentração: '+(mgUnit/mlUnit).toFixed(1)+' mg/ml';
  } else box.style.display='none';
}
function saveKlowStock(){
  const tipo  =document.getElementById('c-klow-tipo').value;
  const mgUnit=parseFloat(document.getElementById('c-klow-mg-unit').value);
  const mlUnit=parseFloat(document.getElementById('c-klow-ml-unit').value);
  const qty   =parseInt(document.getElementById('c-klow-qty').value);
  const freq  =document.getElementById('c-klow-freq').value;
  const val   =document.getElementById('c-klow-val').value;
  const obs   =document.getElementById('c-klow-obs').value;
  if(!mgUnit||!mlUnit||!qty){toast('⚠️ Preencha mg/unidade, ml/unidade e quantidade','#f59e0b');return;}
  const totalMl=+(mlUnit*qty).toFixed(4);
  const totalMg=+(mgUnit*qty).toFixed(4);
  const conc   =+(mgUnit/mlUnit).toFixed(4);
  if(editingStock.klow){
    const s=klowStocks.find(x=>x.id===editingStock.klow);
    if(s){Object.assign(s,{tipo,mgUnit,mlUnit,qty,conc,totalMl,totalMg,freq,val,obs});
      if(s.usedMl>totalMl)s.usedMl=totalMl;if(s.usedMg>totalMg)s.usedMg=totalMg;}
    editingStock.klow=null;
    document.getElementById('btn-klow-stock').textContent='➕ Adicionar Estoque Klow';
    toast('✅ Estoque atualizado!');
  } else {
    klowStocks.push({id:uid(),tipo,mgUnit,mlUnit,qty,conc,totalMl,totalMg,usedMl:0,usedMg:0,freq,val,obs,date:today()});
    toast('✅ Estoque Klow adicionado!');
  }
  save();
  ['c-klow-mg-unit','c-klow-ml-unit','c-klow-qty','c-klow-obs','c-klow-val'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('c-klow-calc').style.display='none';
  renderKlowStocks();fillRegSelects();
}
function editKlowStock(id){
  const s=klowStocks.find(x=>x.id===id);if(!s)return;
  editingStock.klow=id;
  document.getElementById('c-klow-tipo').value=s.tipo;
  document.getElementById('c-klow-mg-unit').value=s.mgUnit;
  document.getElementById('c-klow-ml-unit').value=s.mlUnit;
  document.getElementById('c-klow-qty').value=s.qty;
  document.getElementById('c-klow-freq').value=s.freq;
  document.getElementById('c-klow-val').value=s.val||'';
  document.getElementById('c-klow-obs').value=s.obs||'';
  updKlowCalc();
  document.getElementById('btn-klow-stock').textContent='💾 Salvar Alterações';
  document.getElementById('c-klow-tipo').scrollIntoView({behavior:'smooth',block:'center'});
  toast('✏️ Editando estoque');
}
function delKlowStock(id){if(!confirm('Remover este estoque?'))return;klowStocks=klowStocks.filter(s=>s.id!==id);save();renderKlowStocks();fillRegSelects();toast('🗑 Removido');}
function renderKlowStocks(){
  const el=document.getElementById('klowStockList');if(!el)return;
  el.innerHTML=!klowStocks.length?'<div class="empty-st"><div class="ic">💉</div>Nenhum estoque</div>':klowStocks.map(s=>{
    const rem=+(s.totalMl-s.usedMl).toFixed(4),remMg=+(s.totalMg-s.usedMg).toFixed(4);
    const pct=Math.max(0,Math.min(100,Math.round(rem/s.totalMl*100)));
    const col=pct>40?'var(--green)':pct>15?'var(--amber)':'var(--red)';
    const freqLbl={daily:'Diário',alternado:'Dias alternados',weekly:'Semanal'};
    return`<div class="stock-card"><div class="stock-hd"><div><div style="font-size:12px;font-weight:600">💚 ${s.tipo} — ${s.mgUnit}mg/${s.mlUnit}ml × ${s.qty}un</div><div style="font-size:10px;color:var(--t3)">${s.obs||''} ${s.val?'· Val: '+fmtD(s.val):''} · ${freqLbl[s.freq]||s.freq}</div></div><div style="display:flex;gap:5px"><button class="edit-btn" onclick="editKlowStock('${s.id}')">✏️</button><button class="del-btn" onclick="delKlowStock('${s.id}')">✕</button></div></div><div style="display:flex;gap:12px;font-size:11px;color:var(--t2)"><span>Total: <b style="color:var(--green)">${s.totalMl}ml/${s.totalMg}mg</b></span><span>Usado: <b>${s.usedMl.toFixed(2)}ml</b></span></div><div class="stock-bar"><div class="stock-fill" style="background:${col};width:${pct}%"></div></div><div class="stock-row"><b style="color:${col}">${rem.toFixed(2)}ml / ${remMg.toFixed(2)}mg restantes</b><span>${pct}%</span></div></div>`;
  }).join('');
}
function getKlowS(){return klowStocks.find(s=>s.id===document.getElementById('r-klow-stock').value);}
function onKlowStock(){
  const s=getKlowS();const info=document.getElementById('r-klow-info');
  if(!s){info.style.display='none';document.getElementById('r-klow-hint').textContent='';return;}
  info.style.display='block';
  const rem=+(s.totalMl-s.usedMl).toFixed(4),remMg=+(s.totalMg-s.usedMg).toFixed(4);
  const pct=Math.max(0,Math.min(100,Math.round(rem/s.totalMl*100)));
  document.getElementById('r-klow-avail-ml').textContent=rem.toFixed(2)+' ml disp.';
  document.getElementById('r-klow-avail-mg').textContent=remMg.toFixed(2)+' mg disp.';
  document.getElementById('r-klow-sbar').style.width=pct+'%';
  const freqLbl={daily:'Diário',alternado:'Dias alternados',weekly:'Semanal'};
  document.getElementById('r-klow-hint').textContent=`Concentração: ${s.conc.toFixed(1)}mg/ml · Frequência: ${freqLbl[s.freq]||s.freq} · 1 UI = ${(s.conc*0.01).toFixed(3)}mg`;
}
function calcKlowUI(){
  const s=getKlowS();const dose=parseFloat(document.getElementById('r-klow-dose').value);
  if(!s||!dose){document.getElementById('r-klow-ui').value='';return;}
  document.getElementById('r-klow-ui').value=Math.round(dose/s.conc*100);
}
function calcKlowFromUI(){
  const s=getKlowS();const ui=parseFloat(document.getElementById('r-klow-ui').value);
  if(!s||!ui){document.getElementById('r-klow-dose').value='';return;}
  document.getElementById('r-klow-dose').value=(ui*0.01*s.conc).toFixed(3);
}
function saveKlowDose(){
  const s=getKlowS();const dose=parseFloat(document.getElementById('r-klow-dose').value);const ui=parseFloat(document.getElementById('r-klow-ui').value);
  if(!dose){toast('⚠️ Informe a dose!','#f59e0b');return;}
  const isEditing=editingDoseId?doses.find(x=>x.id===editingDoseId&&x.tipo==='klow'):null;
  const oldStock=isEditing&&isEditing.stockId?klowStocks.find(x=>x.id===isEditing.stockId):null;
  const freedMl=(oldStock&&s&&oldStock.id===s.id)?(isEditing.ml||0):0;
  if(s){
    const ml=dose/s.conc;
    const availableMl=(s.totalMl-s.usedMl)+freedMl;
    if(ml>availableMl+0.001){toast('⚠️ Dose excede estoque!','#f87171');return;}
  }
  if(isEditing)reverseDoseStock(isEditing);
  if(s){const ml=dose/s.conc;s.usedMl=+(s.usedMl+ml).toFixed(4);s.usedMg=+(s.usedMg+dose).toFixed(4);}
  const novo={tipo:'klow',nome:'Klow',dose,ui:ui||null,ml:s?+(dose/s.conc).toFixed(4):null,stockId:s?s.id:null,date:document.getElementById('r-klow-date').value||nowLocal(),local:document.getElementById('r-klow-local').value,obs:document.getElementById('r-klow-obs').value};
  if(isEditing){
    novo.id=isEditing.id;
    const idx=doses.findIndex(x=>x.id===isEditing.id);
    doses[idx]=novo;
    editingDoseId=null;hideEditDoseBanner();
    const btn=document.querySelector('button[onclick="saveKlowDose()"]');if(btn)btn.textContent='💚 Registrar Klow';
    toast('✅ Registro atualizado!');
  } else {
    doses.unshift({id:uid(),...novo});
    toast('✅ Klow registrado!');
  }
  save();document.getElementById('r-klow-dose').value='';document.getElementById('r-klow-ui').value='';document.getElementById('r-klow-obs').value='';
  onKlowStock();renderHome();renderHistory();
}

// ═══════════════════════════════════════════════════
// SUPL / MED DOSES
// ═══════════════════════════════════════════════════
function onSuplCat(){const s=suplCat.find(x=>x.id===document.getElementById('r-supl-cat').value);if(s){document.getElementById('r-supl-dose').value=s.dose;document.getElementById('r-supl-unit').value=s.unit;}}
function saveSuplDose(){
  const cat=suplCat.find(x=>x.id===document.getElementById('r-supl-cat').value);
  if(!cat){toast('⚠️ Selecione o suplemento','#f59e0b');return;}
  const isEditing=editingDoseId?doses.find(x=>x.id===editingDoseId&&x.tipo==='supl'):null;
  const novo={tipo:'supl',nome:cat.nome,dose:parseFloat(document.getElementById('r-supl-dose').value)||cat.dose,unit:document.getElementById('r-supl-unit').value,date:document.getElementById('r-supl-date').value||nowLocal()};
  if(isEditing){
    novo.id=isEditing.id;
    const idx=doses.findIndex(x=>x.id===isEditing.id);
    doses[idx]=novo;
    editingDoseId=null;hideEditDoseBanner();
    const btn=document.querySelector('button[onclick="saveSuplDose()"]');if(btn)btn.textContent='🌿 Registrar Suplemento';
    toast('✅ Registro atualizado!');
  } else {
    doses.unshift({id:uid(),...novo});
    toast('✅ '+cat.nome+' registrado!');
  }
  save();renderHome();renderHistory();
}
function onMedCat(){const s=medCat.find(x=>x.id===document.getElementById('r-med-cat').value);if(s){document.getElementById('r-med-dose').value=s.dose;document.getElementById('r-med-unit').value=s.unit;}}
function saveMedDose(){
  const cat=medCat.find(x=>x.id===document.getElementById('r-med-cat').value);
  if(!cat){toast('⚠️ Selecione o medicamento','#f59e0b');return;}
  const isEditing=editingDoseId?doses.find(x=>x.id===editingDoseId&&x.tipo==='med'):null;
  const novo={tipo:'med',nome:cat.nome,dose:parseFloat(document.getElementById('r-med-dose').value)||cat.dose,unit:document.getElementById('r-med-unit').value,date:document.getElementById('r-med-date').value||nowLocal()};
  if(isEditing){
    novo.id=isEditing.id;
    const idx=doses.findIndex(x=>x.id===isEditing.id);
    doses[idx]=novo;
    editingDoseId=null;hideEditDoseBanner();
    const btn=document.querySelector('button[onclick="saveMedDose()"]');if(btn)btn.textContent='💊 Registrar Medicamento';
    toast('✅ Registro atualizado!');
  } else {
    doses.unshift({id:uid(),...novo});
    toast('✅ '+cat.nome+' registrado!');
  }
  save();renderHome();renderHistory();
}
