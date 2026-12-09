// ═══════════════════════════════════════════════════
// ARMAZENAMENTO
// Os dados vivem em variáveis globais, ficam em cache no localStorage
// (funciona offline) e são sincronizados com o Firestore (js/cloud.js).
// ═══════════════════════════════════════════════════
const DB={
  get:(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d;}catch{return d}},
  set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){console.warn('localStorage',k,e);}}
};

const TEST_TIPOS_PRESET = ['Enantato','Propionato','Cipionato','Undecanoato','Decanoato','Durateston','Sustanon 250'];
const DEFAULT_SUPL=[
  {id:'s1',nome:'Ômega 3',dose:1000,unit:'mg',freq:'daily',time:'13:00'},
  {id:'s2',nome:'Zinco',dose:30,unit:'mg',freq:'daily',time:'21:00'},
  {id:'s3',nome:'Vitamina D3',dose:5000,unit:'UI',freq:'daily',time:'08:00'},
];

let doses,tirzStocks,customHormones,customStocks,testStocks,suplCat,medCat,waterEntries,waterLog,waterGoal,agCfg,
    gymLog,klowStocks,exames,metasPeso,metasCintura,chartOrder,sleepLog,userProfiles,testTipos,chartDefs,regLayout,chartSecs;
let editingStock = {tirz:null,test:null,klow:null,custom:null,customH:null};
let editingExameId = null;
let editingDoseId = null;
let editingTestTipoId = null;

// Registro de tudo o que é salvo/sincronizado: [chave, leitor, escritor, padrão]
const STATE=[
  ['tds_doses',          ()=>doses,          v=>doses=v,          ()=>[]],
  ['tds_tirz',           ()=>tirzStocks,     v=>tirzStocks=v,     ()=>[]],
  ['tds_test',           ()=>testStocks,     v=>testStocks=v,     ()=>[]],
  ['tds_klow',           ()=>klowStocks,     v=>klowStocks=v,     ()=>[]],
  ['tds_customhorm',     ()=>customHormones, v=>customHormones=v, ()=>[]],
  ['tds_customstock',    ()=>customStocks,   v=>customStocks=v,   ()=>[]],
  ['tds_supl',           ()=>suplCat,        v=>suplCat=v,        ()=>JSON.parse(JSON.stringify(DEFAULT_SUPL))],
  ['tds_med',            ()=>medCat,         v=>medCat=v,         ()=>[]],
  ['tds_water_entries',  ()=>waterEntries,   v=>waterEntries=v,   ()=>null],
  ['tds_wgoal',          ()=>waterGoal,      v=>waterGoal=v,      ()=>3000],
  ['tds_ag',             ()=>agCfg,          v=>agCfg=v,          ()=>({tirzInt:7,testInt:7,tirzNext:'',testNext:'',tirzDose:'',testDose:''})],
  ['tds_gym',            ()=>gymLog,         v=>gymLog=v,         ()=>[]],
  ['tds_exames',         ()=>exames,         v=>exames=v,         ()=>[]],
  ['tds_metas_peso',     ()=>metasPeso,      v=>metasPeso=v,      ()=>[]],
  ['tds_metas_cintura',  ()=>metasCintura,   v=>metasCintura=v,   ()=>[]],
  ['tds_chart_order',    ()=>chartOrder,     v=>chartOrder=v,     ()=>[]],
  ['tds_chart_defs',     ()=>chartDefs,      v=>chartDefs=v,      ()=>null],
  ['tds_sleep',          ()=>sleepLog,       v=>sleepLog=v,       ()=>[]],
  ['tds_profiles',       ()=>userProfiles,   v=>userProfiles=v,   ()=>({})],
  ['tds_test_tipos',     ()=>testTipos,      v=>testTipos=v,      ()=>TEST_TIPOS_PRESET.map((n,i)=>({id:'preset_'+i,nome:n,preset:true}))],
  ['tds_reg_layout',     ()=>regLayout,      v=>regLayout=v,      ()=>({order:[],hidden:[]})],
  ['tds_chart_secs',     ()=>chartSecs,      v=>chartSecs=v,      ()=>({order:[],collapsed:[]})],
];
const STATE_KEYS=STATE.map(s=>s[0]);

// Ajustes após carregar (migrações e garantias)
function normalizeState(){
  TEST_TIPOS_PRESET.forEach((n,i)=>{
    if(!testTipos.find(t=>t.id==='preset_'+i))testTipos.unshift({id:'preset_'+i,nome:n,preset:true});
  });
  if(!regLayout||typeof regLayout!=='object')regLayout={order:[],hidden:[]};
  if(!Array.isArray(regLayout.order))regLayout.order=[];
  if(!Array.isArray(regLayout.hidden))regLayout.hidden=[];
  if(!chartSecs||typeof chartSecs!=='object')chartSecs={order:[],collapsed:[]};
  if(!Array.isArray(chartSecs.order))chartSecs.order=[];
  if(!Array.isArray(chartSecs.collapsed))chartSecs.collapsed=[];
  // Água: o formato antigo guardava só o total por dia ({'2026-01-01':1500}).
  // Agora cada ingestão é um registro com data/hora própria.
  if(!Array.isArray(waterEntries)){
    const legacy=DB.get('tds_water',{})||{};
    waterEntries=Object.entries(legacy).filter(([k,v])=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&+v>0)
      .map(([k,v])=>({id:'wm_'+k,date:k+'T12:00',ml:+v}));
  }
  rebuildWaterLog();
  if(typeof initChartDefs==='function')initChartDefs();
}
function rebuildWaterLog(){
  waterLog={};
  (waterEntries||[]).forEach(e=>{const k=String(e.date).slice(0,10);if(+e.ml>0)waterLog[k]=(waterLog[k]||0)+(+e.ml);});
}

// Lê tudo do localStorage para as variáveis
function loadAll(){
  STATE.forEach(([k,,set,def])=>set(DB.get(k,def())));
  normalizeState();
}
// Aplica um conjunto de valores vindo da nuvem: {chave: valor}
function applyState(obj){
  STATE.forEach(([k,,set,def])=>{if(Object.prototype.hasOwnProperty.call(obj,k)){const v=obj[k];set(v==null?def():v);}});
  normalizeState();
  STATE.forEach(([k,get])=>DB.set(k,get()));
}
// Foto atual dos dados (para enviar à nuvem / exportar)
function snapshotState(){const o={};STATE.forEach(([k,get])=>o[k]=get());return o;}
// Há dados de verdade neste aparelho?
function hasMeaningfulLocalData(){
  return ['tds_doses','tds_gym','tds_exames','tds_sleep','tds_water_entries','tds_tirz','tds_test','tds_klow']
    .some(k=>{const v=DB.get(k,null);return Array.isArray(v)?v.length>0:false;})||Object.keys(DB.get('tds_water',{})||{}).length>0;
}
function clearLocalData(){STATE_KEYS.forEach(k=>localStorage.removeItem(k));localStorage.removeItem('tds_water');}

function save(){
  rebuildWaterLog();
  STATE.forEach(([k,get])=>DB.set(k,get()));
  if(window.Cloud&&window.Cloud.active)window.Cloud.schedulePush();
  if(typeof onDataChanged==='function')onDataChanged();
}

loadAll();

// ═══════════════════════════════════════════════════
// UTILS
// ═══════════════════════════════════════════════════
function localISO(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function today(){return localISO(new Date());}
function nowLocal(){const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16);}
function todayDate(){return new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});}
function fmtDT(iso){if(!iso)return'—';const d=new Date(iso);return d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'2-digit'})+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});}
function fmtD(iso){if(!iso)return'—';const d=new Date(iso+'T12:00:00');return d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'2-digit'});}
function uid(){return'id'+Date.now()+Math.random().toString(36).slice(2);}
function toast(msg,col){const t=document.getElementById('toast');t.textContent=msg;t.style.background=col||'var(--teal)';t.style.color='#0a1628';t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2800);}

function getWeekStart(){const d=new Date();d.setHours(0,0,0,0);const day=d.getDay();const diff=d.getDate()-day+(day===0?-6:1);d.setDate(diff);return d;}
function getWeekStartStr(){const d=getWeekStart();return d.toISOString().split('T')[0];}
function getWeekEndStr(){const d=getWeekStart();d.setDate(d.getDate()+6);return d.toISOString().split('T')[0];}

// ═══════════════════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════════════════
// Preenche datas com "agora", sem sobrescrever o que o usuário escolheu
function autoFill(el,val){if(!el)return;if(!el.value||el.value===el.dataset.auto){el.value=val;el.dataset.auto=val;}}
function setDates(){
  const n=nowLocal();
  ['r-tirz-date','r-test-date','r-klow-date','r-supl-date','r-med-date','r-medida-date'].forEach(id=>autoFill(document.getElementById(id),n));
  customHormones.forEach(h=>autoFill(document.getElementById('rc-'+h.id+'-date'),n));
  if(typeof editingWaterId==='undefined'||!editingWaterId){
    autoFill(document.getElementById('r-water-day'),today());
    autoFill(document.getElementById('r-water-time'),n.slice(11,16));
  }
  autoFill(document.getElementById('r-sleep-date'),today());
}
function setGymDate(){const e=document.getElementById('gym-date');if(e&&!e.value)e.value=today();}

// ═══════════════════════════════════════════════════
// THEME TOGGLE
// ═══════════════════════════════════════════════════
function toggleTheme(){
  document.body.classList.toggle('light');
  const isLight=document.body.classList.contains('light');
  const btn=document.getElementById('themeBtn');
  if(btn)btn.textContent=isLight?'🌙':'☀️';
  localStorage.setItem('tds_theme',isLight?'light':'dark');
  const tc=document.querySelector('meta[name="theme-color"]');if(tc)tc.content=isLight?'#111e30':'#08121f';
  applyChartTheme();
  const act=document.querySelector('.tab.active');const nm=act?act.id.replace('tab-',''):'home';
  if(nm==='home'){renderBodyCharts();renderHomeExamCharts();}
  if(nm==='charts')renderCharts();
}
function applyTheme(){
  const saved=localStorage.getItem('tds_theme');
  if(saved==='light'){document.body.classList.add('light');const btn=document.getElementById('themeBtn');if(btn)btn.textContent='🌙';}
  applyChartTheme();
}

