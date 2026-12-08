// ═══════════════════════════════════════════════════
// TIRZEPETIDA STOCK — FIXED CALCULATION
// mg_total = mg_por_unidade × quantidade
// ml_total = ml_por_unidade × quantidade
// concentracao = mg_por_unidade / ml_por_unidade  (informativo)
// ═══════════════════════════════════════════════════
function updTirzCalc(){
  const mgUnit = parseFloat(document.getElementById('c-tirz-mg-unit').value)||0;
  const mlUnit = parseFloat(document.getElementById('c-tirz-ml-unit').value)||0;
  const qty    = parseFloat(document.getElementById('c-tirz-qty').value)||0;
  const box    = document.getElementById('c-tirz-calc');
  if(mgUnit&&mlUnit&&qty){
    box.style.display='block';
    document.getElementById('c-tirz-tot-ml').textContent=(mlUnit*qty).toFixed(2)+' ml';
    document.getElementById('c-tirz-tot-mg').textContent=(mgUnit*qty).toFixed(2)+' mg';
    // Concentração informativa
    document.getElementById('c-tirz-conc-display').textContent='Concentração: '+(mgUnit/mlUnit).toFixed(1)+' mg/ml';
  } else box.style.display='none';
}

function saveTirzStock(){
  const tipo  = document.getElementById('c-tirz-tipo').value;
  const mgUnit= parseFloat(document.getElementById('c-tirz-mg-unit').value);
  const mlUnit= parseFloat(document.getElementById('c-tirz-ml-unit').value);
  const qty   = parseInt(document.getElementById('c-tirz-qty').value);
  const val   = document.getElementById('c-tirz-val').value;
  const obs   = document.getElementById('c-tirz-obs').value;
  if(!mgUnit||!mlUnit||!qty){toast('⚠️ Preencha mg/unidade, ml/unidade e quantidade','#f59e0b');return;}
  const totalMl = +(mlUnit*qty).toFixed(4);
  const totalMg = +(mgUnit*qty).toFixed(4);           // CORRETO: mg/un × qty
  const conc    = +(mgUnit/mlUnit).toFixed(4);         // mg/ml (para cálculo de UI)
  if(editingStock.tirz){
    const s=tirzStocks.find(x=>x.id===editingStock.tirz);
    if(s){Object.assign(s,{tipo,mgUnit,mlUnit,qty,conc,totalMl,totalMg,val,obs});
      // Ajusta usado se exceder novo total
      if(s.usedMl>totalMl)s.usedMl=totalMl;if(s.usedMg>totalMg)s.usedMg=totalMg;}
    editingStock.tirz=null;
    document.getElementById('btn-tirz-stock').textContent='➕ Adicionar Estoque';
    toast('✅ Estoque atualizado!');
  } else {
    tirzStocks.push({id:uid(),tipo,mgUnit,mlUnit,qty,conc,totalMl,totalMg,usedMl:0,usedMg:0,val,obs,date:today()});
    toast('✅ Estoque Tirzepetida adicionado!');
  }
  save();
  ['c-tirz-mg-unit','c-tirz-ml-unit','c-tirz-qty','c-tirz-obs','c-tirz-val'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('c-tirz-calc').style.display='none';
  renderStocks();fillRegSelects();
}
function editTirzStock(id){
  const s=tirzStocks.find(x=>x.id===id);if(!s)return;
  editingStock.tirz=id;
  document.getElementById('c-tirz-tipo').value=s.tipo;
  document.getElementById('c-tirz-mg-unit').value=s.mgUnit;
  document.getElementById('c-tirz-ml-unit').value=s.mlUnit;
  document.getElementById('c-tirz-qty').value=s.qty;
  document.getElementById('c-tirz-val').value=s.val||'';
  document.getElementById('c-tirz-obs').value=s.obs||'';
  updTirzCalc();
  document.getElementById('btn-tirz-stock').textContent='💾 Salvar Alterações';
  document.getElementById('c-tirz-tipo').scrollIntoView({behavior:'smooth',block:'center'});
  toast('✏️ Editando estoque');
}
function delTirzStock(id){if(!confirm('Remover este estoque?'))return;tirzStocks=tirzStocks.filter(s=>s.id!==id);save();renderStocks();fillRegSelects();toast('🗑 Removido');}

// ═══════════════════════════════════════════════════
// TESTOSTERONA STOCK — FIXED CALCULATION
// mg_total = concentracao × vol_por_frasco × qtd_frascos
// ═══════════════════════════════════════════════════
function updTestCalc(){
  const conc = parseFloat(document.getElementById('c-test-conc').value)||0;
  const vol  = parseFloat(document.getElementById('c-test-vol').value)||0;
  const qty  = parseFloat(document.getElementById('c-test-qty').value)||0;
  const box  = document.getElementById('c-test-calc');
  if(conc&&vol&&qty){
    box.style.display='block';
    document.getElementById('c-test-tot-ml').textContent=(vol*qty).toFixed(2)+' ml';
    document.getElementById('c-test-tot-mg').textContent=(conc*vol*qty).toFixed(2)+' mg';
  } else box.style.display='none';
}

// ════════════════════════════════════════════
// TIPOS DE TESTOSTERONA — CRUD
// ════════════════════════════════════════════
function fillTestTiposDropdown(){
  const sel = document.getElementById('c-test-comp');
  if(!sel) return;
  const cur = sel.value;
  sel.innerHTML = testTipos.map(t=>`<option value="${t.nome}"${t.nome===cur?' selected':''}>${t.nome}${t.preset?' ★':''}</option>`).join('');
  if(!cur && testTipos.length) sel.value = testTipos[0].nome;
}

function renderTestTipos(){
  fillTestTiposDropdown();
  const el = document.getElementById('testTiposList');
  if(!el) return;
  if(!testTipos.length){el.innerHTML='<div class="empty-st"><div class="ic">💉</div>Nenhum tipo cadastrado</div>';return;}
  el.innerHTML = testTipos.map(t=>`
    <div class="tipo-item">
      <div class="tipo-item-name">${t.nome}</div>
      ${t.preset?'<span class="tipo-item-preset">pré-definido</span>':''}
      <div class="tipo-item-actions">
        <button class="edit-btn" onclick="editTestTipo('${t.id}')">✏️ Editar</button>
        ${!t.preset?`<button class="del-btn" onclick="delTestTipo('${t.id}')">🗑 Excluir</button>`:''}
      </div>
    </div>
  `).join('');
}

function saveTestTipo(){
  const nome = document.getElementById('c-testipo-nome').value.trim();
  if(!nome){toast('⚠️ Informe o nome do composto','#f59e0b');return;}
  if(testTipos.find(t=>t.nome.toLowerCase()===nome.toLowerCase())){toast('⚠️ Composto já existe','#f59e0b');return;}
  testTipos.push({id:uid(),nome,preset:false});
  save();
  document.getElementById('c-testipo-nome').value='';
  renderTestTipos();
  toast('✅ Composto adicionado!');
}

function editTestTipo(id){
  const t = testTipos.find(x=>x.id===id);
  if(!t) return;
  editingTestTipoId = id;
  const editDiv = document.getElementById('testTipoEdit');
  if(editDiv){
    editDiv.style.display='block';
    document.getElementById('c-testipo-edit-nome').value = t.nome;
    editDiv.scrollIntoView({behavior:'smooth',block:'center'});
  }
  toast('✏️ Editando: '+t.nome);
}

function confirmEditTestTipo(){
  if(!editingTestTipoId) return;
  const nome = document.getElementById('c-testipo-edit-nome').value.trim();
  if(!nome){toast('⚠️ Nome não pode ser vazio','#f59e0b');return;}
  const t = testTipos.find(x=>x.id===editingTestTipoId);
  if(t){
    // Atualizar referências nos estoques
    testStocks.forEach(s=>{ if(s.comp===t.nome) s.comp=nome; });
    doses.forEach(d=>{ if(d.comp===t.nome) d.comp=nome; });
    t.nome = nome;
  }
  editingTestTipoId = null;
  const editDiv = document.getElementById('testTipoEdit');
  if(editDiv) editDiv.style.display='none';
  save();
  renderTestTipos();
  toast('✅ Composto atualizado!');
}

function cancelEditTestTipo(){
  editingTestTipoId = null;
  const editDiv = document.getElementById('testTipoEdit');
  if(editDiv) editDiv.style.display='none';
}

function delTestTipo(id){
  const t = testTipos.find(x=>x.id===id);
  if(!t || t.preset){toast('⚠️ Pré-definidos não podem ser excluídos','#f59e0b');return;}
  if(!confirm(`Excluir o composto "${t.nome}"? Doses e estoques existentes não serão removidos.`)) return;
  testTipos = testTipos.filter(x=>x.id!==id);
  save();
  renderTestTipos();
  toast('🗑 Composto removido');
}

function saveTestStock(){
  const tipo = document.getElementById('c-test-tipo').value;
  const comp = document.getElementById('c-test-comp').value;
  const conc = parseFloat(document.getElementById('c-test-conc').value);
  const vol  = parseFloat(document.getElementById('c-test-vol').value);
  const qty  = parseInt(document.getElementById('c-test-qty').value);
  const val  = document.getElementById('c-test-val').value;
  if(!conc||!vol||!qty){toast('⚠️ Preencha concentração, volume e quantidade','#f59e0b');return;}
  const totalMl = +(vol*qty).toFixed(4);
  const totalMg = +(conc*vol*qty).toFixed(4);         // CORRETO: mg/ml × ml × frascos
  if(editingStock.test){
    const s=testStocks.find(x=>x.id===editingStock.test);
    if(s){Object.assign(s,{tipo,comp,conc,vol,qty,totalMl,totalMg,val});
      if(s.usedMl>totalMl)s.usedMl=totalMl;if(s.usedMg>totalMg)s.usedMg=totalMg;}
    editingStock.test=null;
    document.getElementById('btn-test-stock').textContent='➕ Adicionar Estoque';
    toast('✅ Estoque atualizado!');
  } else {
    testStocks.push({id:uid(),tipo,comp,conc,vol,qty,totalMl,totalMg,usedMl:0,usedMg:0,val,date:today()});
    toast('✅ Estoque Testosterona adicionado!');
  }
  save();
  ['c-test-conc','c-test-vol','c-test-qty','c-test-val'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('c-test-calc').style.display='none';
  renderStocks();fillRegSelects();
}
function editTestStock(id){
  const s=testStocks.find(x=>x.id===id);if(!s)return;
  editingStock.test=id;
  document.getElementById('c-test-tipo').value=s.tipo;
  document.getElementById('c-test-comp').value=s.comp;
  document.getElementById('c-test-conc').value=s.conc;
  document.getElementById('c-test-vol').value=s.vol;
  document.getElementById('c-test-qty').value=s.qty;
  document.getElementById('c-test-val').value=s.val||'';
  updTestCalc();
  document.getElementById('btn-test-stock').textContent='💾 Salvar Alterações';
  document.getElementById('c-test-tipo').scrollIntoView({behavior:'smooth',block:'center'});
  toast('✏️ Editando estoque');
}
function delTestStock(id){if(!confirm('Remover este estoque?'))return;testStocks=testStocks.filter(s=>s.id!==id);save();renderStocks();fillRegSelects();toast('🗑 Removido');}

function renderStocks(){renderKlowStocks();
  const mkBar=(s,col)=>{
    const rem=+(s.totalMl-s.usedMl).toFixed(4),remMg=+(s.totalMg-s.usedMg).toFixed(4);
    const pct=Math.max(0,Math.min(100,Math.round(rem/s.totalMl*100)));
    const c=pct>40?col:pct>15?'var(--amber)':'var(--red)';
    return{rem,remMg,pct,c};
  };

  const tl=document.getElementById('tirzStockList');
  tl.innerHTML=!tirzStocks.length?'<div class="empty-st"><div class="ic">💉</div>Nenhum estoque</div>':tirzStocks.map(s=>{
    const {rem,remMg,pct,c}=mkBar(s,'var(--teal)');
    const icon=s.tipo==='caneta'?'🖊️':'🧪';
    return`<div class="stock-card">
      <div class="stock-hd">
        <div>
          <div style="font-size:12px;font-weight:600">${icon} ${s.tipo.charAt(0).toUpperCase()+s.tipo.slice(1)} — ${s.mgUnit}mg / ${s.mlUnit}ml por unidade × ${s.qty}</div>
          <div style="font-size:10px;color:var(--t3)">${s.obs||''} ${s.val?'· Val: '+fmtD(s.val):''} · Conc: ${s.conc.toFixed(1)}mg/ml</div>
        </div>
        <div style="display:flex;gap:5px"><button class="edit-btn" onclick="editTirzStock('${s.id}')">✏️</button><button class="del-btn" onclick="delTirzStock('${s.id}')">✕</button></div>
      </div>
      <div style="display:flex;gap:12px;font-size:11px;color:var(--t2)">
        <span>Total: <b style="color:var(--teal)">${s.totalMl}ml / ${s.totalMg}mg</b></span>
        <span>Usado: <b>${s.usedMl.toFixed(2)}ml / ${s.usedMg.toFixed(2)}mg</b></span>
      </div>
      <div class="stock-bar"><div class="stock-fill" style="background:${c};width:${pct}%"></div></div>
      <div class="stock-row"><b style="color:${c}">${rem.toFixed(2)}ml / ${remMg.toFixed(2)}mg restantes</b><span>${pct}%</span></div>
    </div>`;
  }).join('');

  const testl=document.getElementById('testStockList');
  testl.innerHTML=!testStocks.length?'<div class="empty-st"><div class="ic">🧪</div>Nenhum estoque</div>':testStocks.map(s=>{
    const {rem,remMg,pct,c}=mkBar(s,'var(--blue)');
    return`<div class="stock-card">
      <div class="stock-hd">
        <div>
          <div style="font-size:12px;font-weight:600">🧪 ${s.comp} ${s.conc}mg/ml · ${s.tipo}</div>
          <div style="font-size:10px;color:var(--t3)">${s.qty} frasco(s) × ${s.vol}ml ${s.val?'· Val: '+fmtD(s.val):''}</div>
        </div>
        <div style="display:flex;gap:5px"><button class="edit-btn" onclick="editTestStock('${s.id}')">✏️</button><button class="del-btn" onclick="delTestStock('${s.id}')">✕</button></div>
      </div>
      <div style="display:flex;gap:12px;font-size:11px;color:var(--t2)">
        <span>Total: <b style="color:var(--blue)">${s.totalMl}ml / ${s.totalMg}mg</b></span>
        <span>Usado: <b>${s.usedMl.toFixed(2)}ml / ${s.usedMg.toFixed(2)}mg</b></span>
      </div>
      <div class="stock-bar"><div class="stock-fill" style="background:${c};width:${pct}%"></div></div>
      <div class="stock-row"><b style="color:${c}">${rem.toFixed(2)}ml / ${remMg.toFixed(2)}mg restantes</b><span>${pct}%</span></div>
    </div>`;
  }).join('');
}


// ═══════════════════════════════════════════════════
// HORMÔNIOS PERSONALIZADOS
// ═══════════════════════════════════════════════════
function saveCustomHormone(){
  const nome=document.getElementById('c-customh-nome').value.trim();
  const cor=document.getElementById('c-customh-cor').value;
  if(!nome){toast('⚠️ Informe o nome do hormônio','#f59e0b');return;}
  if(editingStock.customH){
    const h=customHormones.find(x=>x.id===editingStock.customH);
    if(h){h.nome=nome;h.cor=cor;}
    editingStock.customH=null;
    document.getElementById('btn-customh').textContent='➕ Criar Hormônio';
    toast('✅ Hormônio atualizado!');
  } else {
    if(customHormones.some(h=>h.nome.toLowerCase()===nome.toLowerCase())){toast('⚠️ Já existe um hormônio com esse nome','#f59e0b');return;}
    customHormones.push({id:uid(),nome,cor});
    toast('✅ Hormônio "'+nome+'" criado!');
  }
  save();
  document.getElementById('c-customh-nome').value='';
  renderCustomHormones();renderCustomRegisterCards();fillRegSelects();
}
function editCustomHormone(id){
  const h=customHormones.find(x=>x.id===id);if(!h)return;
  editingStock.customH=id;
  document.getElementById('c-customh-nome').value=h.nome;
  document.getElementById('c-customh-cor').value=h.cor||'#a78bfa';
  document.getElementById('btn-customh').textContent='💾 Salvar Hormônio';
  document.getElementById('c-customh-nome').scrollIntoView({behavior:'smooth',block:'center'});
}
function delCustomHormone(id){
  const h=customHormones.find(x=>x.id===id);if(!h)return;
  const nStocks=customStocks.filter(s=>s.hormoneId===id).length;
  if(!confirm('Remover "'+h.nome+'"'+(nStocks?' e seus '+nStocks+' estoque(s)':'')+'? Os registros no histórico serão mantidos.'))return;
  customHormones=customHormones.filter(x=>x.id!==id);
  customStocks=customStocks.filter(s=>s.hormoneId!==id);
  save();renderCustomHormones();renderCustomRegisterCards();fillRegSelects();toast('🗑 Removido');
}

// Renderiza a lista de hormônios + seus formulários de estoque na aba Cadastro
function renderCustomHormones(){
  const el=document.getElementById('customHormonesList');if(!el)return;
  if(!customHormones.length){el.innerHTML='<div class="empty-st"><div class="ic">💉</div>Nenhum hormônio personalizado</div>';return;}
  el.innerHTML=customHormones.map(h=>{
    const stocks=customStocks.filter(s=>s.hormoneId===h.id);
    const stockCards=!stocks.length?'<div style="font-size:11px;color:var(--t3);padding:6px 0">Nenhum estoque cadastrado</div>':stocks.map(s=>{
      const rem=+(s.totalMl-s.usedMl).toFixed(4),remMg=+(s.totalMg-s.usedMg).toFixed(4);
      const pct=Math.max(0,Math.min(100,Math.round(rem/s.totalMl*100)));
      const c=pct>40?h.cor:pct>15?'var(--amber)':'var(--red)';
      return`<div style="background:var(--card2);border:1px solid var(--b2);border-radius:var(--rs);padding:10px;margin-bottom:6px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
          <div><div style="font-size:12px;font-weight:600">${s.comp?s.comp+' ':''}${s.conc}mg/ml · ${s.tipo}</div>
          <div style="font-size:10px;color:var(--t3)">${s.qty} un × ${s.vol}ml ${s.val?'· Val: '+fmtD(s.val):''}</div></div>
          <div style="display:flex;gap:5px"><button class="edit-btn" onclick="editCustomStock('${s.id}')">✏️</button><button class="del-btn" onclick="delCustomStock('${s.id}')">✕</button></div>
        </div>
        <div style="display:flex;gap:12px;font-size:11px;color:var(--t2)"><span>Total: <b style="color:${h.cor}">${s.totalMl}ml/${s.totalMg}mg</b></span><span>Usado: <b>${s.usedMl.toFixed(2)}ml</b></span></div>
        <div class="stock-bar"><div class="stock-fill" style="background:${c};width:${pct}%"></div></div>
        <div class="stock-row"><b style="color:${c}">${rem.toFixed(2)}ml / ${remMg.toFixed(2)}mg restantes</b><span>${pct}%</span></div>
      </div>`;
    }).join('');
    return`<div class="card" style="border-left:3px solid ${h.cor}">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
        <div style="font-size:13px;font-weight:700;color:${h.cor}">💉 ${h.nome}</div>
        <div style="display:flex;gap:5px"><button class="edit-btn" onclick="editCustomHormone('${h.id}')">✏️ Nome</button><button class="del-btn" onclick="delCustomHormone('${h.id}')">✕</button></div>
      </div>
      <div style="font-size:10px;font-weight:700;color:var(--t3);text-transform:uppercase;letter-spacing:0.8px;margin-bottom:8px">Adicionar estoque</div>
      <div class="fg"><label>Tipo / Apresentação</label><input type="text" id="ch-${h.id}-tipo" placeholder="ex: frasco, ampola"></div>
      <div class="fg"><label>Composto / Éster (opcional)</label><input type="text" id="ch-${h.id}-comp" placeholder="ex: Decanoato"></div>
      <div class="frow">
        <div class="fg"><label>Concentração (mg/ml)</label><input type="number" id="ch-${h.id}-conc" placeholder="ex: 250" step="1" oninput="updCustomCalc('${h.id}')"></div>
        <div class="fg"><label>Volume por frasco (ml)</label><input type="number" id="ch-${h.id}-vol" placeholder="ex: 10" step="0.1" oninput="updCustomCalc('${h.id}')"></div>
      </div>
      <div class="fg"><label>Quantidade de frascos</label><input type="number" id="ch-${h.id}-qty" placeholder="ex: 1" min="1" step="1" oninput="updCustomCalc('${h.id}')"></div>
      <div id="ch-${h.id}-calc" class="info-box" style="display:none">
        <div style="display:flex;gap:16px;font-size:13px"><div>Total ml: <span id="ch-${h.id}-tot-ml" style="color:${h.cor};font-weight:700">—</span></div><div>Total mg: <span id="ch-${h.id}-tot-mg" style="color:${h.cor};font-weight:700">—</span></div></div>
      </div>
      <div class="fg"><label>Validade</label><input type="date" id="ch-${h.id}-val"></div>
      <button class="btn" id="btn-ch-${h.id}" style="background:${h.cor};color:#0a1628" onclick="saveCustomStock('${h.id}')">➕ Adicionar Estoque</button>
      <div style="margin-top:10px">${stockCards}</div>
    </div>`;
  }).join('');
}

function updCustomCalc(hid){
  const conc=parseFloat(document.getElementById('ch-'+hid+'-conc').value)||0;
  const vol=parseFloat(document.getElementById('ch-'+hid+'-vol').value)||0;
  const qty=parseFloat(document.getElementById('ch-'+hid+'-qty').value)||0;
  const box=document.getElementById('ch-'+hid+'-calc');
  if(conc&&vol&&qty){
    box.style.display='block';
    document.getElementById('ch-'+hid+'-tot-ml').textContent=(vol*qty).toFixed(2)+' ml';
    document.getElementById('ch-'+hid+'-tot-mg').textContent=(conc*vol*qty).toFixed(2)+' mg';
  } else box.style.display='none';
}

function saveCustomStock(hid){
  const tipo=document.getElementById('ch-'+hid+'-tipo').value||'frasco';
  const comp=document.getElementById('ch-'+hid+'-comp').value;
  const conc=parseFloat(document.getElementById('ch-'+hid+'-conc').value);
  const vol=parseFloat(document.getElementById('ch-'+hid+'-vol').value);
  const qty=parseInt(document.getElementById('ch-'+hid+'-qty').value);
  const val=document.getElementById('ch-'+hid+'-val').value;
  if(!conc||!vol||!qty){toast('⚠️ Preencha concentração, volume e quantidade','#f59e0b');return;}
  const totalMl=+(vol*qty).toFixed(4);
  const totalMg=+(conc*vol*qty).toFixed(4);
  if(editingStock.custom){
    const s=customStocks.find(x=>x.id===editingStock.custom);
    if(s){Object.assign(s,{tipo,comp,conc,vol,qty,totalMl,totalMg,val});
      if(s.usedMl>totalMl)s.usedMl=totalMl;if(s.usedMg>totalMg)s.usedMg=totalMg;}
    editingStock.custom=null;
    toast('✅ Estoque atualizado!');
  } else {
    customStocks.push({id:uid(),hormoneId:hid,tipo,comp,conc,vol,qty,totalMl,totalMg,usedMl:0,usedMg:0,val,date:today()});
    toast('✅ Estoque adicionado!');
  }
  save();renderCustomHormones();renderCustomRegisterCards();fillRegSelects();
}

function editCustomStock(id){
  const s=customStocks.find(x=>x.id===id);if(!s)return;
  editingStock.custom=id;
  const hid=s.hormoneId;
  renderCustomHormones(); // garante que os campos existem
  setTimeout(()=>{
    document.getElementById('ch-'+hid+'-tipo').value=s.tipo||'';
    document.getElementById('ch-'+hid+'-comp').value=s.comp||'';
    document.getElementById('ch-'+hid+'-conc').value=s.conc;
    document.getElementById('ch-'+hid+'-vol').value=s.vol;
    document.getElementById('ch-'+hid+'-qty').value=s.qty;
    document.getElementById('ch-'+hid+'-val').value=s.val||'';
    updCustomCalc(hid);
    const btn=document.getElementById('btn-ch-'+hid);if(btn)btn.textContent='💾 Salvar Alterações';
    document.getElementById('ch-'+hid+'-tipo').scrollIntoView({behavior:'smooth',block:'center'});
  },50);
  toast('✏️ Editando estoque');
}

function delCustomStock(id){
  if(!confirm('Remover este estoque?'))return;
  customStocks=customStocks.filter(s=>s.id!==id);
  save();renderCustomHormones();renderCustomRegisterCards();fillRegSelects();toast('🗑 Removido');
}

// ── Seções de REGISTRO para cada hormônio personalizado (aba Registrar) ──
function renderCustomRegisterCards(){
  const cont=document.getElementById('regSections');if(!cont)return;
  // guarda valores digitados para não perdê-los ao redesenhar
  const keep={};
  cont.querySelectorAll('.reg-sec[data-custom] input, .reg-sec[data-custom] select, .reg-sec[data-custom] textarea').forEach(i=>{if(i.id)keep[i.id]=i.value;});
  const existing=new Map([...cont.querySelectorAll('.reg-sec[data-custom]')].map(e=>[e.dataset.custom,e]));
  const opts='<option value="">Selecionar...</option><option>Glúteo esquerdo</option><option>Glúteo direito</option><option>Coxa esquerda</option><option>Coxa direita</option><option>Deltoide esquerdo</option><option>Deltoide direito</option><option>Abdômen esquerdo</option><option>Abdômen direito</option><option>Subcutâneo</option>';
  customHormones.forEach(h=>{
    let sec=existing.get(h.id);existing.delete(h.id);
    if(!sec){sec=document.createElement('section');sec.className='reg-sec card';sec.dataset.sec='custom:'+h.id;sec.dataset.custom=h.id;cont.appendChild(sec);}
    sec.innerHTML=`<div class="reg-body">
      <div class="fg"><label>Estoque</label><select id="rc-${h.id}-stock" onchange="onCustomStock('${h.id}')"><option value="">— Selecione o estoque —</option></select></div>
      <div id="rc-${h.id}-info" style="display:none" class="info-box">
        <div class="ib-l">Estoque disponível</div>
        <div class="ib-row"><span style="color:${h.cor}" id="rc-${h.id}-avail-ml">—</span><span style="color:${h.cor}" id="rc-${h.id}-avail-mg">—</span></div>
        <div class="stock-bar"><div class="stock-fill" id="rc-${h.id}-sbar" style="background:${h.cor}"></div></div>
      </div>
      <div class="frow">
        <div class="fg"><label>Dose (mg)</label><input type="number" inputmode="decimal" id="rc-${h.id}-dose" placeholder="ex: 100" step="1" oninput="calcCustomML('${h.id}')"></div>
        <div class="fg"><label>Volume ml (auto)</label><input type="number" id="rc-${h.id}-ml" placeholder="calculado" readonly class="ro"></div>
      </div>
      <div class="hint" id="rc-${h.id}-hint"></div>
      <div class="frow">
        <div class="fg"><label>Data e hora</label><input type="datetime-local" id="rc-${h.id}-date"></div>
        <div class="fg"><label>Local de aplicação</label><select id="rc-${h.id}-local">${opts}</select></div>
      </div>
      <div class="fg"><label>Observações</label><textarea id="rc-${h.id}-obs" placeholder="Reações, sensações..."></textarea></div>
      <button class="btn" style="background:${h.cor};color:#06121f" onclick="saveCustomDose('${h.id}')">💉 Registrar ${escH(h.nome)}</button>
    </div>`;
  });
  existing.forEach(e=>e.remove());
  Object.entries(keep).forEach(([id,v])=>{const el=document.getElementById(id);if(el)el.value=v;});
  fillRegSelects();
  if(typeof renderRegister==='function')renderRegister();
}

function getCustomS(hid){return customStocks.find(s=>s.id===document.getElementById('rc-'+hid+'-stock').value);}
function onCustomStock(hid){
  const s=getCustomS(hid);const info=document.getElementById('rc-'+hid+'-info');
  if(!s){info.style.display='none';document.getElementById('rc-'+hid+'-hint').textContent='';return;}
  info.style.display='block';
  const rem=+(s.totalMl-s.usedMl).toFixed(4),remMg=+(s.totalMg-s.usedMg).toFixed(4);
  const pct=Math.max(0,Math.min(100,Math.round(rem/s.totalMl*100)));
  document.getElementById('rc-'+hid+'-avail-ml').textContent=rem.toFixed(2)+' ml disp.';
  document.getElementById('rc-'+hid+'-avail-mg').textContent=remMg.toFixed(2)+' mg disp.';
  document.getElementById('rc-'+hid+'-sbar').style.width=pct+'%';
  document.getElementById('rc-'+hid+'-hint').textContent=`${s.comp?s.comp+' ':''}${s.conc}mg/ml — volume calculado automaticamente`;
}
function calcCustomML(hid){
  const s=getCustomS(hid);const dose=parseFloat(document.getElementById('rc-'+hid+'-dose').value);
  if(!s||!dose){document.getElementById('rc-'+hid+'-ml').value='';return;}
  document.getElementById('rc-'+hid+'-ml').value=(dose/s.conc).toFixed(3);
}
function saveCustomDose(hid){
  const h=customHormones.find(x=>x.id===hid);if(!h)return;
  const s=getCustomS(hid);const dose=parseFloat(document.getElementById('rc-'+hid+'-dose').value);
  if(!dose){toast('⚠️ Informe a dose!','#f59e0b');return;}
  const isEditing=editingDoseId?doses.find(x=>x.id===editingDoseId&&x.tipo==='custom'&&x.hormoneId===hid):null;
  const oldStock=isEditing&&isEditing.stockId?customStocks.find(x=>x.id===isEditing.stockId):null;
  const freedMl=(oldStock&&s&&oldStock.id===s.id)?(isEditing.ml||0):0;
  let ml=null;
  if(s){
    ml=dose/s.conc;
    const availableMl=(s.totalMl-s.usedMl)+freedMl;
    if(ml>availableMl+0.001){toast('⚠️ Dose excede estoque!','#f87171');return;}
  }
  if(isEditing)reverseDoseStock(isEditing);
  if(s){s.usedMl=+(s.usedMl+ml).toFixed(4);s.usedMg=+(s.usedMg+dose).toFixed(4);}
  const novo={tipo:'custom',hormoneId:hid,nome:h.nome+(s&&s.comp?' '+s.comp:''),dose,ml:ml?+ml.toFixed(4):null,stockId:s?s.id:null,cor:h.cor,date:document.getElementById('rc-'+hid+'-date').value||nowLocal(),local:document.getElementById('rc-'+hid+'-local').value,obs:document.getElementById('rc-'+hid+'-obs').value};
  if(isEditing){
    novo.id=isEditing.id;
    const idx=doses.findIndex(x=>x.id===isEditing.id);
    doses[idx]=novo;
    editingDoseId=null;hideEditDoseBanner();
    const btn=document.querySelector('button[onclick="saveCustomDose(\''+hid+'\')"]');if(btn)btn.textContent='💉 Registrar '+h.nome;
    toast('✅ Registro atualizado!');
  } else {
    doses.unshift({id:uid(),...novo});
    toast('✅ '+h.nome+' registrado!');
  }
  save();
  document.getElementById('rc-'+hid+'-dose').value='';document.getElementById('rc-'+hid+'-ml').value='';document.getElementById('rc-'+hid+'-obs').value='';
  onCustomStock(hid);renderHome();renderHistory();fillRegSelects();
}

// ═══════════════════════════════════════════════════
// CATALOGS
// ═══════════════════════════════════════════════════
const fLbl={daily:'1x/dia','2x':'2x/dia','3x':'3x/dia',weekly:'Semanal'};
function saveSuplCat(){
  const nome=document.getElementById('c-supl-nome').value.trim();
  if(!nome){toast('⚠️ Informe o nome','#f59e0b');return;}
  suplCat.push({id:uid(),nome,dose:parseFloat(document.getElementById('c-supl-dose').value)||0,unit:document.getElementById('c-supl-unit').value,freq:document.getElementById('c-supl-freq').value,time:document.getElementById('c-supl-time').value});
  save();document.getElementById('c-supl-nome').value='';document.getElementById('c-supl-dose').value='';
  renderCats();fillRegSelects();toast('✅ '+nome+' cadastrado!');
}
function delSuplCat(id){suplCat=suplCat.filter(s=>s.id!==id);save();renderCats();fillRegSelects();}
function saveMedCat(){
  const nome=document.getElementById('c-med-nome').value.trim();
  if(!nome){toast('⚠️ Informe o nome','#f59e0b');return;}
  medCat.push({id:uid(),nome,dose:parseFloat(document.getElementById('c-med-dose').value)||0,unit:document.getElementById('c-med-unit').value,freq:document.getElementById('c-med-freq').value,time:document.getElementById('c-med-time').value});
  save();document.getElementById('c-med-nome').value='';document.getElementById('c-med-dose').value='';
  renderCats();fillRegSelects();toast('✅ '+nome+' cadastrado!');
}
function delMedCat(id){medCat=medCat.filter(s=>s.id!==id);save();renderCats();fillRegSelects();}
function renderCats(){
  renderTestTipos();
  document.getElementById('suplCatList').innerHTML=!suplCat.length?'<div class="empty-st"><div class="ic">🌿</div>Nenhum suplemento</div>':suplCat.map(s=>`<div class="cat-item"><span style="font-size:17px">🌿</span><div style="flex:1"><div style="font-size:12px;font-weight:600">${s.nome}</div><div style="font-size:10px;color:var(--t3)">${s.dose} ${s.unit} · ${fLbl[s.freq]||s.freq} · ${s.time}</div></div><button class="del-btn" onclick="delSuplCat('${s.id}')">✕</button></div>`).join('');
  document.getElementById('medCatList').innerHTML=!medCat.length?'<div class="empty-st"><div class="ic">💊</div>Nenhum medicamento</div>':medCat.map(s=>`<div class="cat-item"><span style="font-size:17px">💊</span><div style="flex:1"><div style="font-size:12px;font-weight:600">${s.nome}</div><div style="font-size:10px;color:var(--t3)">${s.dose} ${s.unit} · ${fLbl[s.freq]||s.freq} · ${s.time}</div></div><button class="del-btn" onclick="delMedCat('${s.id}')">✕</button></div>`).join('');
}

// ═══════════════════════════════════════════════════
// FILL REGISTER SELECTS
// ═══════════════════════════════════════════════════
function fillRegSelects(){
  fillTestTiposDropdown();
  const ts=document.getElementById('r-tirz-stock');
  if(ts){const pv=ts.value;ts.innerHTML='<option value="">— Selecione o estoque —</option>'+tirzStocks.map(s=>{const rem=+(s.totalMl-s.usedMl).toFixed(2);return`<option value="${s.id}">${s.tipo==='caneta'?'🖊️':'🧪'} ${s.mgUnit}mg/${s.mlUnit}ml ×${s.qty}un — ${rem}ml disp. ${s.obs?'('+s.obs+')':''}</option>`;}).join('');ts.value=pv;}
  const tes=document.getElementById('r-test-stock');
  if(tes){const pv=tes.value;tes.innerHTML='<option value="">— Selecione o estoque —</option>'+testStocks.map(s=>{const rem=+(s.totalMl-s.usedMl).toFixed(2);return`<option value="${s.id}">${s.comp} ${s.conc}mg/ml·${s.tipo} — ${rem}ml disp.</option>`;}).join('');tes.value=pv;}
  const ks=document.getElementById('r-klow-stock');
  if(ks){const pv=ks.value;ks.innerHTML='<option value="">— Selecione o estoque —</option>'+klowStocks.map(s=>{const rem=+(s.totalMl-s.usedMl).toFixed(2);const freqLbl={daily:'Diário',alternado:'Alternado',weekly:'Semanal'};return`<option value="${s.id}">💚 ${s.mgUnit}mg/${s.mlUnit}ml ×${s.qty}un (${freqLbl[s.freq]||s.freq}) — ${rem}ml disp.</option>`;}).join('');ks.value=pv;}
  // Custom hormones stock selects
  customHormones.forEach(h=>{
    const sel=document.getElementById('rc-'+h.id+'-stock');
    if(sel){const pv=sel.value;const hs=customStocks.filter(s=>s.hormoneId===h.id);
      sel.innerHTML='<option value="">— Selecione o estoque —</option>'+hs.map(s=>{const rem=+(s.totalMl-s.usedMl).toFixed(2);return`<option value="${s.id}">${s.comp?s.comp+' ':''}${s.conc}mg/ml·${s.tipo} — ${rem}ml disp.</option>`;}).join('');
      sel.value=pv;}
  });
  const sc=document.getElementById('r-supl-cat');if(sc)sc.innerHTML='<option value="">— Selecione —</option>'+suplCat.map(s=>`<option value="${s.id}">${s.nome} (${s.dose} ${s.unit})</option>`).join('');
  const mc=document.getElementById('r-med-cat');if(mc)mc.innerHTML='<option value="">— Selecione —</option>'+medCat.map(s=>`<option value="${s.id}">${s.nome} (${s.dose} ${s.unit})</option>`).join('');
}


// ═══════════════════════════════════════════════════
// METAS CORPORAIS (Peso e Cintura)
// ═══════════════════════════════════════════════════
function saveMetaPeso(){
  const ini=document.getElementById('meta-peso-ini').value;
  const fim=document.getElementById('meta-peso-fim').value;
  const val=parseFloat(document.getElementById('meta-peso-val').value);
  if(!ini||!fim||!val){toast('⚠️ Preencha período e meta de peso','#f59e0b');return;}
  if(fim<ini){toast('⚠️ Data fim deve ser após início','#f59e0b');return;}
  metasPeso.push({id:uid(),ini,fim,val});
  save();
  document.getElementById('meta-peso-ini').value='';document.getElementById('meta-peso-fim').value='';document.getElementById('meta-peso-val').value='';
  renderMetas();renderHome();toast('✅ Meta de peso adicionada!');
}
function saveMetaCintura(){
  const ini=document.getElementById('meta-cintura-ini').value;
  const fim=document.getElementById('meta-cintura-fim').value;
  const val=parseFloat(document.getElementById('meta-cintura-val').value);
  if(!ini||!fim||!val){toast('⚠️ Preencha período e meta de cintura','#f59e0b');return;}
  if(fim<ini){toast('⚠️ Data fim deve ser após início','#f59e0b');return;}
  metasCintura.push({id:uid(),ini,fim,val});
  save();
  document.getElementById('meta-cintura-ini').value='';document.getElementById('meta-cintura-fim').value='';document.getElementById('meta-cintura-val').value='';
  renderMetas();renderHome();toast('✅ Meta de cintura adicionada!');
}
function delMetaPeso(id){if(!confirm('Remover esta meta?'))return;metasPeso=metasPeso.filter(m=>m.id!==id);save();renderMetas();renderHome();toast('🗑 Removida');}
function delMetaCintura(id){if(!confirm('Remover esta meta?'))return;metasCintura=metasCintura.filter(m=>m.id!==id);save();renderMetas();renderHome();toast('🗑 Removida');}

// Retorna a meta vigente para uma data (default: hoje). Se nenhuma vigente, retorna a mais recente.
function getMetaVigente(metas,dateStr){
  if(!metas.length)return null;
  const d=dateStr||today();
  // Meta vigente: d entre ini e fim
  const vigentes=metas.filter(m=>d>=m.ini&&d<=m.fim).sort((a,b)=>b.ini.localeCompare(a.ini));
  if(vigentes.length)return vigentes[0];
  // Senão, a mais recente cadastrada
  return [...metas].sort((a,b)=>b.fim.localeCompare(a.fim))[0];
}

function renderMetas(){
  const el=document.getElementById('metasList');if(!el)return;
  if(!metasPeso.length&&!metasCintura.length){el.innerHTML='<div class="empty-st"><div class="ic">🎯</div>Nenhuma meta cadastrada</div>';return;}
  const todayK=today();
  const pesoCards=metasPeso.sort((a,b)=>b.ini.localeCompare(a.ini)).map(m=>{
    const vigente=todayK>=m.ini&&todayK<=m.fim;
    return `<div class="cat-item"><span style="font-size:18px">⚖️</span><div style="flex:1"><div style="font-size:12px;font-weight:600">Meta: ${m.val} kg ${vigente?'<span style="font-size:9px;background:rgba(0,212,170,0.2);color:var(--teal);padding:1px 6px;border-radius:8px;margin-left:4px">VIGENTE</span>':''}</div><div style="font-size:10px;color:var(--t3)">${fmtD(m.ini)} até ${fmtD(m.fim)}</div></div><button class="del-btn" onclick="delMetaPeso('${m.id}')">✕</button></div>`;
  }).join('');
  const cinCards=metasCintura.sort((a,b)=>b.ini.localeCompare(a.ini)).map(m=>{
    const vigente=todayK>=m.ini&&todayK<=m.fim;
    return `<div class="cat-item"><span style="font-size:18px">📐</span><div style="flex:1"><div style="font-size:12px;font-weight:600">Meta: ${m.val} cm ${vigente?'<span style="font-size:9px;background:rgba(74,158,255,0.2);color:var(--blue);padding:1px 6px;border-radius:8px;margin-left:4px">VIGENTE</span>':''}</div><div style="font-size:10px;color:var(--t3)">${fmtD(m.ini)} até ${fmtD(m.fim)}</div></div><button class="del-btn" onclick="delMetaCintura('${m.id}')">✕</button></div>`;
  }).join('');
  el.innerHTML=pesoCards+cinCards;
}
