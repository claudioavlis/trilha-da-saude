// ═══════════════════════════════════════════════════
// LOGIN / CONTA (Firebase Authentication — ver js/cloud.js)
// ═══════════════════════════════════════════════════
let currentUser = null;      // {uid, name, email, login}
let appStarted = false;
let authMode = 'login';      // login | signup | reset

window.addEventListener('load',()=>{
  initAppIcon();
  applyTheme();
  buildGymSections();
  const td=document.getElementById('topDate');
  if(td)td.textContent=new Date().toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'short'});
  setAuthMode('login');
  // Se o módulo da nuvem não carregar (ex.: navegador muito antigo), libera o modo local
  setTimeout(()=>{if(!window.Cloud)onCloudReady({configured:false});},4000);
});

function showLoginView(view){
  // view: loading | form | local
  document.getElementById('loginScreen').dataset.view=view;
}
function hideLogin(){
  const ls=document.getElementById('loginScreen');
  ls.classList.add('hidden');
  setTimeout(()=>{if(ls.classList.contains('hidden'))ls.style.display='none';},400);
}
function showLogin(){
  const ls=document.getElementById('loginScreen');
  ls.style.display='flex';
  requestAnimationFrame(()=>ls.classList.remove('hidden'));
}

// ── Callbacks chamados por js/cloud.js ─────────────
window.onCloudReady=function(info){
  if(window._cloudReadyDone)return;window._cloudReadyDone=true;
  if(!info.configured){
    if(localStorage.getItem('tds_local_mode')==='1'){enterLocalMode();return;}
    showLoginView('local');
    return;
  }
  if(!window.Cloud.user)showLoginView('form');
};
window.onCloudUser=function(u){
  if(!u)return;
  startApp(u);
};
window.onCloudSignedOut=function(){
  if(localStorage.getItem('tds_local_mode')==='1')return;
  currentUser=null;appStarted=false;
  setUserChip(null);
  showLoginView('form');showLogin();
};
window.onCloudData=function(data,initial,how){
  if(initial){
    renderAll();
    if(how==='uploaded')toast('☁️ Dados deste aparelho enviados para a nuvem');
    else if(how==='downloaded')toast('☁️ Dados carregados da nuvem');
  }else if(data){
    if(Object.keys(data).length){applyState(data);renderAll(true);toast('🔄 Atualizado de outro aparelho','var(--blue)');}
  }
};
window.onCloudError=function(err){
  if(err&&err.code==='permission-denied')toast('⚠️ Sem permissão no banco — confira as regras do Firestore','#f87171');
};
window.onCloudStatus=function(s){
  const el=document.getElementById('syncDot');if(!el)return;
  el.dataset.s=s;
  el.title={off:'Sem nuvem',syncing:'Sincronizando…',synced:'Sincronizado com a nuvem',offline:'Offline — salvo no aparelho, sincroniza ao reconectar',error:'Erro ao sincronizar'}[s]||'';
  const lbl=document.getElementById('syncLabel');
  if(lbl)lbl.textContent={off:'Local',syncing:'Salvando…',synced:'Na nuvem',offline:'Offline',error:'Erro'}[s]||'';
};
window.askMergeDecision=function(){
  return new Promise(res=>{
    openSheet(`
      <div class="sh-hd"><div><div class="sh-title">Dados neste aparelho</div><div class="sh-sub">Encontramos registros salvos neste aparelho e também na sua conta na nuvem.</div></div></div>
      <div class="info-box">Escolha qual versão manter. A outra será substituída. Se tiver dúvida, exporte um backup antes.</div>
      <button class="btn btn-t" id="mg-cloud" style="margin-bottom:8px">☁️ Usar os dados da nuvem (recomendado)</button>
      <button class="btn btn-ghost" id="mg-local" style="margin-bottom:8px">📱 Enviar os dados deste aparelho para a nuvem</button>
      <button class="btn btn-ghost" id="mg-backup">⬇️ Exportar backup deste aparelho antes</button>
    `,{locked:true});
    document.getElementById('mg-cloud').onclick=()=>{closeSheet(true);res('cloud');};
    document.getElementById('mg-local').onclick=()=>{if(confirm('Substituir os dados da nuvem pelos deste aparelho?')){closeSheet(true);res('local');}};
    document.getElementById('mg-backup').onclick=()=>exportBackup(true);
  });
};

// ── Entrada no app ─────────────────────────────────
function setUserChip(u){
  const av=document.getElementById('topUserAvatar'),nm=document.getElementById('topUserName');
  if(!u){if(av)av.textContent='?';if(nm)nm.textContent='—';return;}
  const p=userProfiles[u.uid]||{};
  const name=p.nome||u.name||'Você';
  if(av)av.textContent=initialsOf(name);
  if(nm)nm.textContent=name.split(' ')[0];
}
function initialsOf(name){return String(name||'?').trim().split(/\s+/).slice(0,2).map(w=>(w[0]||'').toUpperCase()).join('')||'?';}

function startApp(u){
  currentUser={uid:u.uid,name:u.name,email:u.email||'',login:u.uid};
  // Migra o perfil do login antigo (local) para a conta nova
  if(!userProfiles[u.uid]){
    const legacy=Object.keys(userProfiles).find(k=>k!=='local'&&!userProfiles[k]._uid);
    if(legacy){userProfiles[u.uid]=Object.assign({},userProfiles[legacy],{_uid:true});}
  }
  setUserChip(currentUser);
  hideLogin();
  if(!appStarted){appStarted=true;renderAll();}
}
function enterLocalMode(){
  localStorage.setItem('tds_local_mode','1');
  const p=userProfiles.local||{};
  startApp({uid:'local',name:p.nome||'Você',email:''});
  if(window.onCloudStatus)window.onCloudStatus('off');
}

function renderAll(keepTab){
  if(!currentUser)return;
  setUserChip(currentUser);
  setDates();setGymDate();renderTestTipos();fillRegSelects();renderCats();renderStocks();renderKlowStocks();
  renderExames();renderMetas();renderCustomHormones();renderCustomRegisterCards();
  const act=document.querySelector('.tab.active');
  const nm=act?act.id.replace('tab-',''):'home';
  goTab(keepTab?nm:nm,null,true);
  if(nm!=='home'){renderHome();}
}

// ── Formulário de login ────────────────────────────
function setAuthMode(m){
  authMode=m;
  const box=document.getElementById('authBox');if(!box)return;
  box.dataset.mode=m;
  document.querySelectorAll('#authTabs button').forEach(b=>b.classList.toggle('on',b.dataset.m===m));
  const t={login:'Entrar',signup:'Criar conta',reset:'Enviar link de redefinição'}[m];
  document.getElementById('auth-submit').textContent=t;
  document.getElementById('auth-pass').autocomplete=m==='signup'?'new-password':'current-password';
  setAuthMsg('');
}
function setAuthMsg(msg,ok){
  const e=document.getElementById('login-error');if(!e)return;
  e.textContent=msg;e.classList.toggle('ok',!!ok);
}
const AUTH_ERRORS={
  'auth/invalid-email':'E-mail inválido.',
  'auth/missing-email':'Informe o e-mail.',
  'auth/user-not-found':'E-mail ou senha incorretos.',
  'auth/wrong-password':'E-mail ou senha incorretos.',
  'auth/invalid-credential':'E-mail ou senha incorretos.',
  'auth/invalid-login-credentials':'E-mail ou senha incorretos.',
  'auth/email-already-in-use':'Já existe uma conta com este e-mail. Use “Entrar”.',
  'auth/weak-password':'A senha precisa ter pelo menos 6 caracteres.',
  'auth/too-many-requests':'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
  'auth/network-request-failed':'Sem conexão com a internet.',
  'auth/operation-not-allowed':'Este tipo de login não está ativado no Firebase (veja o guia de configuração).',
  'auth/popup-closed-by-user':'Login com Google cancelado.',
  'auth/popup-blocked':'O navegador bloqueou a janela do Google. Permita pop-ups e tente de novo.',
  'auth/unauthorized-domain':'Este endereço não está autorizado no Firebase (Authentication → Settings → Authorized domains).',
};
function authErr(e){return AUTH_ERRORS[e&&e.code]||('Não foi possível concluir: '+((e&&e.code)||e));}

async function submitAuth(){
  if(!window.Cloud||!window.Cloud.configured){setAuthMsg('A nuvem não está configurada.');return;}
  const email=document.getElementById('auth-email').value.trim();
  const pass=document.getElementById('auth-pass').value;
  const btn=document.getElementById('auth-submit');
  if(!email){setAuthMsg('Informe o e-mail.');return;}
  try{
    btn.disabled=true;btn.classList.add('loading');
    if(authMode==='reset'){
      await window.Cloud.resetPassword(email);
      setAuthMsg('Enviamos um link para '+email+'. Confira também o spam.',true);
      return;
    }
    if(!pass){setAuthMsg('Informe a senha.');return;}
    if(authMode==='signup'){
      const name=document.getElementById('auth-name').value.trim();
      const pass2=document.getElementById('auth-pass2').value;
      if(!name){setAuthMsg('Informe seu nome.');return;}
      if(pass.length<6){setAuthMsg('A senha precisa ter pelo menos 6 caracteres.');return;}
      if(pass!==pass2){setAuthMsg('As senhas não conferem.');return;}
      await window.Cloud.signUp(name,email,pass);
    }else{
      await window.Cloud.signIn(email,pass);
    }
    document.getElementById('auth-pass').value='';
    const p2=document.getElementById('auth-pass2');if(p2)p2.value='';
  }catch(e){
    console.warn(e);setAuthMsg(authErr(e));
  }finally{btn.disabled=false;btn.classList.remove('loading');}
}
async function loginGoogle(){
  try{await window.Cloud.signInGoogle();}catch(e){setAuthMsg(authErr(e));}
}

async function doLogout(){
  if(!confirm('Deseja sair da conta?'))return;
  closeProfile();closeSidebar();
  if(localStorage.getItem('tds_local_mode')==='1'){
    localStorage.removeItem('tds_local_mode');
    currentUser=null;appStarted=false;setUserChip(null);
    showLoginView(window.Cloud&&window.Cloud.configured?'form':'local');showLogin();return;
  }
  try{await window.Cloud.signOut();}catch(e){}
}

function togglePwd(){
  const inp=document.getElementById('auth-pass');
  const btn=document.getElementById('eyeBtn');
  if(inp.type==='password'){inp.type='text';btn.textContent='🙈';}
  else{inp.type='password';btn.textContent='👁';}
}

// ═══════════════════════════════════════════════════
// PERFIL
// ═══════════════════════════════════════════════════
function profileKey(){return currentUser?currentUser.uid:'local';}
function openProfile(){
  closeSidebar();
  if(!currentUser)return;
  const p=userProfiles[profileKey()]||{};
  const name=p.nome||currentUser.name||'';
  document.getElementById('prof-nome').value=name;
  document.getElementById('prof-nascimento').value=p.nascimento||'';
  document.getElementById('prof-sexo').value=p.sexo||'';
  document.getElementById('prof-sangue').value=p.sangue||'';
  document.getElementById('prof-estado').value=p.estado||'';
  document.getElementById('prof-altura').value=p.altura||'';
  document.getElementById('prof-avatar').textContent=initialsOf(name);
  document.getElementById('prof-name-display').textContent=name||'—';
  document.getElementById('prof-login-display').textContent=currentUser.uid==='local'?'Modo local — dados só neste aparelho':(currentUser.email||'');
  updateAgeDisplay(p.nascimento);
  document.getElementById('profileModal').classList.add('open');
}
function updateAgeDisplay(n){
  const el=document.getElementById('prof-age-display');
  if(n){const age=Math.floor((Date.now()-new Date(n+'T00:00:00').getTime())/(365.25*24*3600*1000));el.textContent=age+' anos';}
  else el.textContent='';
}
function closeProfile(){const m=document.getElementById('profileModal');if(m)m.classList.remove('open');}
function saveProfile(){
  if(!currentUser)return;
  const prev=userProfiles[profileKey()]||{};
  const p=Object.assign({},prev,{
    nome:document.getElementById('prof-nome').value.trim()||currentUser.name,
    nascimento:document.getElementById('prof-nascimento').value,
    sexo:document.getElementById('prof-sexo').value,
    sangue:document.getElementById('prof-sangue').value,
    estado:document.getElementById('prof-estado').value,
    altura:parseFloat(document.getElementById('prof-altura').value)||null,
  });
  userProfiles[profileKey()]=p;
  currentUser.name=p.nome;
  if(window.Cloud&&window.Cloud.active)window.Cloud.updateName(p.nome).catch(()=>{});
  setUserChip(currentUser);
  document.getElementById('prof-name-display').textContent=p.nome;
  updateAgeDisplay(p.nascimento);
  save();updateHero();
  toast('✅ Perfil salvo!');
  setTimeout(closeProfile,900);
}


// ═══════════════════════════════════════════════════
// APP ICON — generate SVG heart-pulse icon
// ═══════════════════════════════════════════════════
function buildIcon(size){
  // Draw on canvas: dark background + teal medical cross + pulse line
  const c=document.createElement('canvas');c.width=size;c.height=size;
  const ctx=c.getContext('2d');
  const r=size*0.12; // corner radius

  // Background gradient
  const grad=ctx.createLinearGradient(0,0,size,size);
  grad.addColorStop(0,'#0d1f3c');grad.addColorStop(1,'#0a1628');
  ctx.fillStyle=grad;
  ctx.beginPath();ctx.moveTo(r,0);ctx.lineTo(size-r,0);
  ctx.quadraticCurveTo(size,0,size,r);ctx.lineTo(size,size-r);
  ctx.quadraticCurveTo(size,size,size-r,size);ctx.lineTo(r,size);
  ctx.quadraticCurveTo(0,size,0,size-r);ctx.lineTo(0,r);
  ctx.quadraticCurveTo(0,0,r,0);ctx.closePath();ctx.fill();

  const cx=size/2, cy=size/2, s=size;

  // Teal glow circle
  const glow=ctx.createRadialGradient(cx,cy,s*0.1,cx,cy,s*0.42);
  glow.addColorStop(0,'rgba(0,212,170,0.18)');glow.addColorStop(1,'rgba(0,212,170,0)');
  ctx.fillStyle=glow;ctx.beginPath();ctx.arc(cx,cy,s*0.42,0,Math.PI*2);ctx.fill();

  // Heart shape
  const hs=s*0.28;
  ctx.save();ctx.translate(cx,cy-s*0.02);
  ctx.scale(hs,hs);
  ctx.beginPath();
  ctx.moveTo(0,-0.3);
  ctx.bezierCurveTo(0,-0.9,-1,-0.9,-1,-0.3);
  ctx.bezierCurveTo(-1,0.1,-0.5,0.5,0,0.9);
  ctx.bezierCurveTo(0.5,0.5,1,0.1,1,-0.3);
  ctx.bezierCurveTo(1,-0.9,0,-0.9,0,-0.3);
  ctx.fillStyle='rgba(0,212,170,0.25)';ctx.fill();
  ctx.strokeStyle='#00d4aa';ctx.lineWidth=0.12;ctx.stroke();
  ctx.restore();

  // Pulse / ECG line inside heart area
  ctx.save();ctx.beginPath();
  const y0=cy+s*0.02;
  const pts=[
    [cx-s*0.22,y0],[cx-s*0.1,y0],[cx-s*0.05,y0-s*0.16],
    [cx,y0+s*0.12],[cx+s*0.06,y0-s*0.08],[cx+s*0.12,y0],
    [cx+s*0.22,y0]
  ];
  ctx.moveTo(pts[0][0],pts[0][1]);
  for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);
  ctx.strokeStyle='#ffffff';ctx.lineWidth=size*0.04;
  ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();
  ctx.restore();

  return c.toDataURL('image/png');
}

function initAppIcon(){
  const dataUrl=buildIcon(192);
  // Set login logo
  const ll=document.getElementById('loginLogo');
  if(ll){const img=document.createElement('img');img.src=dataUrl;img.style.cssText='width:72px;height:72px;border-radius:18px;margin-bottom:0';ll.style.fontSize='';ll.appendChild(img);}
  // Set topbar icon
  const ti=document.getElementById('topIcon');
  if(ti){const img=document.createElement('img');img.src=dataUrl;img.style.cssText='width:26px;height:26px;border-radius:7px';ti.appendChild(img);}
  const si=document.getElementById('sbIcon');
  if(si&&!si.firstChild){const img=document.createElement('img');img.src=dataUrl;img.style.cssText='width:26px;height:26px;border-radius:7px;vertical-align:middle;margin-right:8px';si.appendChild(img);}
  // Set apple touch icon
  const ai=document.getElementById('appIcon');
  if(ai)ai.href=dataUrl;
  // Inject manifest dynamically with generated icon
  // injectManifest desativado: usamos manifest.json real para PWABuilder/Play Store
}
