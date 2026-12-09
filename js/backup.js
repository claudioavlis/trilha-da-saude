// ═══════════════════════════════════════════════════
// BACKUP — EXPORTAR / IMPORTAR (arquivo .json)
// Continua útil mesmo com a nuvem: é uma cópia que fica com você.
// ═══════════════════════════════════════════════════
// nome antigo no arquivo → chave atual
const BACKUP_MAP={doses:'tds_doses',tirzStocks:'tds_tirz',testStocks:'tds_test',klowStocks:'tds_klow',suplCat:'tds_supl',medCat:'tds_med',
  waterEntries:'tds_water_entries',waterGoal:'tds_wgoal',agCfg:'tds_ag',gymLog:'tds_gym',userProfiles:'tds_profiles',exames:'tds_exames',
  metasPeso:'tds_metas_peso',metasCintura:'tds_metas_cintura',chartOrder:'tds_chart_order',chartDefs:'tds_chart_defs',customHormones:'tds_customhorm',
  customStocks:'tds_customstock',sleepLog:'tds_sleep',testTipos:'tds_test_tipos',regLayout:'tds_reg_layout',chartSecs:'tds_chart_secs'};

function exportBackup(fromLocalStorage){
  const st=fromLocalStorage===true?Object.fromEntries(STATE_KEYS.map(k=>[k,DB.get(k,null)])):snapshotState();
  const data={version:3,exportDate:new Date().toISOString(),appName:'Trilha da Saúde'};
  Object.entries(BACKUP_MAP).forEach(([name,key])=>data[name]=st[key]);
  data.waterLog=fromLocalStorage===true?DB.get('tds_water',{}):waterLog;   // compatível com versões antigas
  const json=JSON.stringify(data,null,2);
  const blob=new Blob([json],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  const dateStr=new Date().toLocaleDateString('pt-BR').replace(/\//g,'-');
  a.href=url;a.download='trilha-saude-backup-'+dateStr+'.json';
  document.body.appendChild(a);a.click();document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  localStorage.setItem('tds_last_backup',new Date().toISOString());
  renderBackupInfo();
  toast('✅ Backup exportado!');
}

function importBackup(event){
  const file=event.target.files[0];if(!file)return;
  const reader=new FileReader();
  reader.onload=e=>{
    try{
      const data=JSON.parse(e.target.result);
      if(!data.doses&&!data.gymLog){toast('⚠️ Arquivo inválido!','#f87171');return;}
      const when=data.exportDate?new Date(data.exportDate).toLocaleString('pt-BR'):'data desconhecida';
      const cloud=window.Cloud&&window.Cloud.active?'\n\nOs dados da nuvem também serão substituídos.':'';
      if(!confirm('Importar backup de '+when+'?\n\nIsto SUBSTITUIRÁ todos os dados atuais.'+cloud))return;
      const obj={};
      Object.entries(BACKUP_MAP).forEach(([name,key])=>{if(data[name]!==undefined&&data[name]!==null)obj[key]=data[name];});
      if(!obj.tds_water_entries&&data.waterLog){
        obj.tds_water_entries=Object.entries(data.waterLog).filter(([k,v])=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&+v>0).map(([k,v])=>({id:'wm_'+k,date:k+'T12:00',ml:+v}));
      }
      if(Array.isArray(obj.tds_chart_defs)&&!obj.tds_chart_defs.length)delete obj.tds_chart_defs;
      if(!obj.tds_chart_defs&&data.chartOrder){chartDefs=null;obj.tds_chart_defs=null;}
      if(Array.isArray(obj.tds_test_tipos)){
        const presets=testTipos.filter(t=>t.preset);
        obj.tds_test_tipos=[...presets,...obj.tds_test_tipos.filter(t=>!t.preset&&!presets.find(p=>p.nome===t.nome))];
      }
      applyState(obj);
      save();
      renderAll();
      toast('✅ Backup importado!');
    }catch(err){console.error(err);toast('⚠️ Erro ao importar: arquivo corrompido','#f87171');}
  };
  reader.readAsText(file);
  event.target.value='';
}

function renderBackupInfo(){
  const bi=document.getElementById('backup-info');if(!bi)return;
  const lb=localStorage.getItem('tds_last_backup');
  bi.textContent=lb?'Último backup exportado neste aparelho: '+new Date(lb).toLocaleString('pt-BR'):'Nenhum backup exportado neste aparelho ainda';
  const cs=document.getElementById('cloud-info');
  if(cs){
    if(currentUser&&currentUser.uid!=='local')cs.innerHTML=`Conectado como <b>${escH(currentUser.email||currentUser.name)}</b>. Seus dados são salvos automaticamente na nuvem (Firebase) e funcionam offline.`;
    else cs.innerHTML='Modo local: os dados ficam só neste aparelho. Entre com uma conta para salvar na nuvem.';
  }
}
