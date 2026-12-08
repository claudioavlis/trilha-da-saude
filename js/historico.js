// ═══════════════════════════════════════════════════
// HISTORY
// ═══════════════════════════════════════════════════
// Reverte o consumo de estoque de uma dose (usado ao excluir ou ao editar antes de recalcular)
function reverseDoseStock(d){
  if(!d)return;
  if(d.tipo==='klow'){const s=klowStocks.find(x=>x.id===d.stockId);if(s&&d.ml){s.usedMl=Math.max(0,+(s.usedMl-d.ml).toFixed(4));s.usedMg=Math.max(0,+(s.usedMg-d.dose).toFixed(4));}}
  if(d.tipo==='tirz'||d.tipo==='test'){
    const arr=d.tipo==='tirz'?tirzStocks:testStocks;const s=arr.find(x=>x.id===d.stockId);
    if(s&&d.ml){s.usedMl=Math.max(0,+(s.usedMl-d.ml).toFixed(4));s.usedMg=Math.max(0,+(s.usedMg-d.dose).toFixed(4));}
  }
  if(d.tipo==='custom'){const s=customStocks.find(x=>x.id===d.stockId);if(s&&d.ml){s.usedMl=Math.max(0,+(s.usedMl-d.ml).toFixed(4));s.usedMg=Math.max(0,+(s.usedMg-d.dose).toFixed(4));}}
}
function deleteDose(id,skipConfirm){
  const d=doses.find(x=>x.id===id);if(!d)return;
  if(!skipConfirm&&!confirm('Apagar o registro "'+d.nome+'" de '+fmtDT(d.date)+'?'+(d.stockId?'\n\nA quantidade volta para o estoque.':'')))return;
  if(editingDoseId===id){editingDoseId=null;hideEditDoseBanner();}
  reverseDoseStock(d);
  doses=doses.filter(x=>x.id!==id);save();renderHistory();renderHome();toast('🗑 Removido');
}
function clearAllDoses(){if(confirm('Apagar TODOS os registros de doses?\n(Estoques e cadastros são mantidos)')){doses=[];save();renderHistory();renderHome();toast('🗑 Doses apagadas');}}

// ═══════════════════════════════════════════════════
// EDITAR REGISTROS DO HISTÓRICO
// ═══════════════════════════════════════════════════
function showEditDoseBanner(text){
  const b=document.getElementById('editDoseBanner');
  const t=document.getElementById('editDoseBannerText');
  if(t)t.textContent=text;
  if(b)b.style.display='flex';
}
function hideEditDoseBanner(){
  const b=document.getElementById('editDoseBanner');
  if(b)b.style.display='none';
}
function cancelEditDose(){
  editingDoseId=null;
  hideEditDoseBanner();
  // Restaura os textos padrão dos botões de registrar
  const btns={
    'tab-register':null // placeholder, botões resetados individualmente abaixo
  };
  const resetBtn=(sel,txt)=>{const el=document.querySelector(sel);if(el)el.textContent=txt;};
  resetBtn('button[onclick="saveTirzDose()"]','💉 Registrar Aplicação');
  resetBtn('button[onclick="saveTestDose()"]','🧪 Registrar Testosterona');
  resetBtn('button[onclick="saveKlowDose()"]','💚 Registrar Klow');
  resetBtn('button[onclick="saveMedidaIndep()"]','⚖️ Registrar Medidas');
  resetBtn('button[onclick="saveSuplDose()"]','🌿 Registrar Suplemento');
  resetBtn('button[onclick="saveMedDose()"]','💊 Registrar Medicamento');
  // Botões dinâmicos dos hormônios personalizados
  customHormones.forEach(h=>{
    const btn=document.querySelector('button[onclick="saveCustomDose(\''+h.id+'\')"]');
    if(btn)btn.textContent='💉 Registrar '+h.nome;
  });
  toast('Edição cancelada');
}

function editDose(id){
  const d=doses.find(x=>x.id===id);
  if(!d)return;
  editingDoseId=id;
  goTab('register',null);
  expandRegSection(d.tipo==='custom'?'custom:'+d.hormoneId:d.tipo);

  const setV=(elId,val)=>{const el=document.getElementById(elId);if(el)el.value=val!=null?val:'';};

  if(d.tipo==='tirz'){
    setV('r-tirz-stock',d.stockId);onTirzStock();
    setV('r-tirz-dose',d.dose);setV('r-tirz-ui',d.ui);
    setV('r-tirz-date',d.date);setV('r-tirz-local',d.local);setV('r-tirz-obs',d.obs);
    setV('r-tirz-peso',d.peso);setV('r-tirz-cintura',d.cintura);setV('r-tirz-altura',d.altura);
    if(typeof calcTirzIMC==='function')calcTirzIMC();
    const btn=document.querySelector('button[onclick="saveTirzDose()"]');if(btn)btn.textContent='💾 Salvar Alterações';
    showEditDoseBanner('· Tirzepetida de '+fmtDT(d.date));
    setTimeout(()=>document.getElementById('r-tirz-stock')?.scrollIntoView({behavior:'smooth',block:'center'}),120);
  } else if(d.tipo==='test'){
    setV('r-test-stock',d.stockId);onTestStock();
    setV('r-test-dose',d.dose);calcTestML();
    setV('r-test-date',d.date);setV('r-test-local',d.local);setV('r-test-obs',d.obs);
    const btn=document.querySelector('button[onclick="saveTestDose()"]');if(btn)btn.textContent='💾 Salvar Alterações';
    showEditDoseBanner('· Testosterona de '+fmtDT(d.date));
    setTimeout(()=>document.getElementById('r-test-stock')?.scrollIntoView({behavior:'smooth',block:'center'}),120);
  } else if(d.tipo==='klow'){
    setV('r-klow-stock',d.stockId);onKlowStock();
    setV('r-klow-dose',d.dose);setV('r-klow-ui',d.ui);
    setV('r-klow-date',d.date);setV('r-klow-local',d.local);setV('r-klow-obs',d.obs);
    const btn=document.querySelector('button[onclick="saveKlowDose()"]');if(btn)btn.textContent='💾 Salvar Alterações';
    showEditDoseBanner('· Klow de '+fmtDT(d.date));
    setTimeout(()=>document.getElementById('r-klow-stock')?.scrollIntoView({behavior:'smooth',block:'center'}),120);
  } else if(d.tipo==='custom'){
    const hid=d.hormoneId;
    renderCustomRegisterCards();
    setTimeout(()=>{
      setV('rc-'+hid+'-stock',d.stockId);onCustomStock(hid);
      setV('rc-'+hid+'-dose',d.dose);calcCustomML(hid);
      setV('rc-'+hid+'-date',d.date);setV('rc-'+hid+'-local',d.local);setV('rc-'+hid+'-obs',d.obs);
      const btn=document.querySelector('button[onclick="saveCustomDose(\''+hid+'\')"]');if(btn)btn.textContent='💾 Salvar Alterações';
      document.getElementById('rc-'+hid+'-stock')?.scrollIntoView({behavior:'smooth',block:'center'});
    },120);
    showEditDoseBanner('· '+d.nome+' de '+fmtDT(d.date));
  } else if(d.tipo==='medida'){
    setV('r-medida-peso',d.peso);setV('r-medida-cintura',d.cintura);setV('r-medida-altura',d.altura);setV('r-medida-imc',d.imc);
    setV('r-medida-date',d.date);
    const btn=document.querySelector('button[onclick="saveMedidaIndep()"]');if(btn)btn.textContent='💾 Salvar Alterações';
    showEditDoseBanner('· Medidas Corporais de '+fmtDT(d.date));
    setTimeout(()=>document.getElementById('r-medida-peso')?.scrollIntoView({behavior:'smooth',block:'center'}),120);
  } else if(d.tipo==='supl'){
    const cat=suplCat.find(c=>c.nome===d.nome);
    if(cat)setV('r-supl-cat',cat.id);
    setV('r-supl-dose',d.dose);setV('r-supl-unit',d.unit);
    setV('r-supl-date',d.date);
    const btn=document.querySelector('button[onclick="saveSuplDose()"]');if(btn)btn.textContent='💾 Salvar Alterações';
    showEditDoseBanner('· '+d.nome+' de '+fmtDT(d.date));
    setTimeout(()=>document.getElementById('r-supl-cat')?.scrollIntoView({behavior:'smooth',block:'center'}),120);
  } else if(d.tipo==='med'){
    const cat=medCat.find(c=>c.nome===d.nome);
    if(cat)setV('r-med-cat',cat.id);
    setV('r-med-dose',d.dose);setV('r-med-unit',d.unit);
    setV('r-med-date',d.date);
    const btn=document.querySelector('button[onclick="saveMedDose()"]');if(btn)btn.textContent='💾 Salvar Alterações';
    showEditDoseBanner('· '+d.nome+' de '+fmtDT(d.date));
    setTimeout(()=>document.getElementById('r-med-cat')?.scrollIntoView({behavior:'smooth',block:'center'}),120);
  } else {
    editingDoseId=null;
    toast('⚠️ Este tipo de registro ainda não pode ser editado','#f59e0b');
  }
}

function renderHistory(){
  const filter=document.getElementById('h-filter').value;
  const list=filter==='all'?[...doses].sort((a,b)=>new Date(b.date)-new Date(a.date)):doses.filter(d=>d.tipo===filter).sort((a,b)=>new Date(b.date)-new Date(a.date));
  const el=document.getElementById('histList');
  if(!list.length){el.innerHTML='<div class="empty-st"><div class="ic">📋</div>Nenhum registro</div>';return;}
  // Group by date
  const grouped={};
  list.forEach(d=>{
    const dk=d.date?d.date.split('T')[0]:'sem-data';
    if(!grouped[dk])grouped[dk]=[];
    grouped[dk].push(d);
  });
  const sortedDates=Object.keys(grouped).sort((a,b)=>b.localeCompare(a));
  el.innerHTML=sortedDates.map(dk=>{
    const dayDoses=grouped[dk];
    const dObj=new Date(dk+'T12:00:00');
    const dayLabel=dk==='sem-data'?'Sem data':dObj.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric'});
    const items=dayDoses.map(d=>{
      const info=dInfo(d);
      const medidas=(d.peso||d.cintura||d.imc)?
        `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
          ${d.peso?`<span class="hist-badge" style="background:rgba(0,212,170,0.1);color:var(--teal)">⚖️ ${d.peso}kg</span>`:''}
          ${d.cintura?`<span class="hist-badge" style="background:rgba(74,158,255,0.1);color:var(--blue)">📐 ${d.cintura}cm</span>`:''}
          ${d.altura?`<span class="hist-badge" style="background:rgba(167,139,250,0.1);color:var(--purple)">📏 ${d.altura}cm</span>`:''}
          ${d.imc?`<span class="hist-badge" style="background:rgba(245,158,11,0.1);color:var(--amber)">IMC ${d.imc} — ${imcInfo(d.imc).label}</span>`:''}
        </div>`:'';
      const labInfo=d.lab?`
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px">
          ${d.lab.date?`<span class="hist-badge" style="background:rgba(255,255,255,0.06);color:var(--t3)">🔬 ${fmtD(d.lab.date)}</span>`:''}
          ${d.lab.testoTotal?`<span class="hist-badge" style="background:rgba(74,158,255,0.1);color:var(--blue)">TT ${d.lab.testoTotal} ng/dL</span>`:''}
          ${d.lab.testoLivre?`<span class="hist-badge" style="background:rgba(74,158,255,0.1);color:var(--blue)">TL ${d.lab.testoLivre} pg/mL</span>`:''}
          ${d.lab.dht?`<span class="hist-badge" style="background:rgba(167,139,250,0.1);color:var(--purple)">DHT ${d.lab.dht} pg/mL</span>`:''}
          ${d.lab.estradiol?`<span class="hist-badge" style="background:rgba(167,139,250,0.15);color:var(--purple)">E2 ${d.lab.estradiol} pg/mL</span>`:''}
          ${d.lab.prolactina?`<span class="hist-badge" style="background:rgba(244,114,182,0.1);color:var(--pink)">PRL ${d.lab.prolactina} ng/mL</span>`:''}
          ${d.lab.colTotal?`<span class="hist-badge" style="background:rgba(245,158,11,0.1);color:var(--amber)">CT ${d.lab.colTotal}</span>`:''}
          ${d.lab.hdl?`<span class="hist-badge" style="background:rgba(52,211,153,0.1);color:var(--green)">HDL ${d.lab.hdl}</span>`:''}
          ${d.lab.ldl?`<span class="hist-badge" style="background:rgba(251,146,60,0.1);color:var(--orange)">LDL ${d.lab.ldl}</span>`:''}
          ${d.lab.trig?`<span class="hist-badge" style="background:rgba(248,113,113,0.1);color:var(--red)">TG ${d.lab.trig}</span>`:''}
        </div>`:'';
      const time=d.date&&d.date.includes('T')?new Date(d.date).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'';
      return`<div style="display:flex;align-items:flex-start;gap:9px;padding:9px 0;border-bottom:1px solid var(--b2)">
        <div style="width:28px;height:28px;border-radius:8px;background:${info.bg};display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0">${info.icon}</div>
        <div style="flex:1">
          <div style="display:flex;align-items:center;justify-content:space-between">
            <div style="font-size:12px;font-weight:700">${d.nome}</div>
            <div style="display:flex;align-items:center;gap:6px">
              ${time?`<span style="font-size:10px;color:var(--t3)">${time}</span>`:''}
              <button class="edit-btn" onclick="editDose('${d.id}')">✏️</button>
              <button class="del-btn" onclick="deleteDose('${d.id}')">✕</button>
            </div>
          </div>
          <div style="font-size:11px;color:var(--t2);margin-top:2px">
            ${d.dose?d.dose+' '+(d.unit||(d.tipo==='tirz'||d.tipo==='test'||d.tipo==='klow'?'mg':'')):''}
            ${d.ui?'· '+d.ui+' UI':''}
            ${d.ml?'· '+d.ml.toFixed(2)+'ml':''}
            ${d.local?'· 📍'+d.local:''}
            ${d.obs?'<br><span style="color:var(--t3)">📝 '+d.obs+'</span>':''}
          </div>
          ${medidas}${labInfo}
        </div>
      </div>`;
    }).join('');
    return`<div style="margin-bottom:12px">
      <div style="font-size:11px;font-weight:700;color:var(--teal);text-transform:capitalize;padding:6px 0;border-bottom:2px solid var(--b1);margin-bottom:2px;display:flex;align-items:center;justify-content:space-between">
        <span>📅 ${dayLabel}</span>
        <span style="font-size:10px;color:var(--t3);font-weight:400">${dayDoses.length} registro${dayDoses.length>1?'s':''}</span>
      </div>
      ${items}
    </div>`;
  }).join('');
  // After grouped render, return early (skip old rendering)
  return;
}
function renderGymHist(){
  const el=document.getElementById('gymHistList');if(!el)return;
  if(!gymLog.length){el.innerHTML='<div class="empty-st"><div class="ic">🏋️</div>Nenhum treino</div>';return;}
  el.innerHTML=gymLog.map(g=>`<div class="card" style="padding:9px 11px;margin-bottom:6px"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px"><div style="font-size:12px;font-weight:600">🏋️ ${fmtD(g.date)} — ${g.totalMin} min</div><button class="del-btn" onclick="delGym('${g.id}')">✕</button></div>${g.treinos.map(t=>`<div style="font-size:11px;color:var(--t2);padding-left:0">${t.icon} ${t.label}: ${t.modal} · ${t.min} min${t.goal?' <span style="color:'+(t.min>=t.goal?'var(--green)':'var(--amber)')+'">('+Math.round(t.min/t.goal*100)+'% da meta)</span>':''}${t.bpm?' · ❤️ '+t.bpm+'bpm':''}${t.km?' · 📏 '+t.km+'km':''}</div>`).join('')} ${g.peso?`<div style="font-size:10px;color:var(--t3);margin-top:2px">⚖️ ${g.peso} kg</div>`:''} ${g.obs?`<div style="font-size:10px;color:var(--t3)">📝 ${g.obs}</div>`:''}</div>`).join('');
}
