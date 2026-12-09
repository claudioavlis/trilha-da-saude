// ═══════════════════════════════════════════════════
// IMPORTAR DO RELÓGIO — Zepp (Amazfit) e Google Fit (Takeout)
// Tudo é lido direto no navegador; o arquivo não é enviado para lugar nenhum.
//
// • Zepp: Perfil → Configurações → Exportar dados. Chega um .zip com senha
//   (AES) contendo CSVs; usamos SLEEP, SPORT e BODY.
// • Google Fit: takeout.google.com → produto "Fit". Usamos a pasta
//   "Todas as sessões" (sono e atividades).
// Cada item importado guarda um id ("zp_…" / "gf_…") com o horário de início,
// para não duplicar ao importar de novo nem ao importar das duas fontes.
// ═══════════════════════════════════════════════════
let fitImport=null;      // {sleep:[], acts:[], body:[], src:''}
let fitPendingFiles=null;

// ── AES (só cifragem de bloco; usado no modo CTR do zip com senha) ──
const AES_SBOX=(()=>{const s=new Uint8Array(256);let p=1,q=1;
  do{p=p^((p<<1)&0xff)^(p&0x80?0x1b:0);q^=q<<1;q^=q<<2;q^=q<<4;q&=0xff;if(q&0x80)q^=0x09;
    const x=q^((q<<1|q>>7)&0xff)^((q<<2|q>>6)&0xff)^((q<<3|q>>5)&0xff)^((q<<4|q>>4)&0xff);s[p]=(x^0x63)&0xff;}while(p!==1);
  s[0]=0x63;return s;})();
function aesExpandKey(key){
  const nk=key.length/4,nr=nk+6,w=new Uint8Array(16*(nr+1));w.set(key);
  let rcon=1;
  for(let i=nk;i<4*(nr+1);i++){
    let t=w.slice(4*(i-1),4*i);
    if(i%nk===0){t=[AES_SBOX[t[1]]^rcon,AES_SBOX[t[2]],AES_SBOX[t[3]],AES_SBOX[t[0]]];rcon=(rcon<<1)^(rcon&0x80?0x11b:0);}
    else if(nk>6&&i%nk===4)t=t.map(b=>AES_SBOX[b]);
    for(let j=0;j<4;j++)w[4*i+j]=w[4*(i-nk)+j]^t[j];
  }
  return {w,nr};
}
function aesEncryptBlock(k,inp,out){
  const s=new Uint8Array(16),{w,nr}=k;
  for(let i=0;i<16;i++)s[i]=inp[i]^w[i];
  const xt=b=>((b<<1)^(b&0x80?0x1b:0))&0xff;
  for(let r=1;r<=nr;r++){
    for(let i=0;i<16;i++)s[i]=AES_SBOX[s[i]];
    let t=s[1];s[1]=s[5];s[5]=s[9];s[9]=s[13];s[13]=t;
    t=s[2];s[2]=s[10];s[10]=t;t=s[6];s[6]=s[14];s[14]=t;
    t=s[3];s[3]=s[15];s[15]=s[11];s[11]=s[7];s[7]=t;
    if(r<nr)for(let c=0;c<16;c+=4){
      const a0=s[c],a1=s[c+1],a2=s[c+2],a3=s[c+3],all=a0^a1^a2^a3;
      s[c]^=all^xt(a0^a1);s[c+1]^=all^xt(a1^a2);s[c+2]^=all^xt(a2^a3);s[c+3]^=all^xt(a3^a0);
    }
    for(let i=0;i<16;i++)s[i]^=w[16*r+i];
  }
  out.set(s);
}
async function winzipAesDecrypt(buf,strength,password){
  const saltLen=[0,8,12,16][strength],keyLen=[0,16,24,32][strength];
  const salt=buf.subarray(0,saltLen),pwv=buf.subarray(saltLen,saltLen+2);
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:1000,hash:'SHA-1'},base,(keyLen*2+2)*8));
  if(bits[keyLen*2]!==pwv[0]||bits[keyLen*2+1]!==pwv[1])throw new Error('SENHA');
  const k=aesExpandKey(bits.subarray(0,keyLen));
  const data=buf.subarray(saltLen+2,buf.length-10),out=new Uint8Array(data.length);
  const ctr=new Uint8Array(16),ks=new Uint8Array(16);
  for(let off=0,n=1;off<data.length;off+=16,n++){
    let v=n;for(let i=0;i<8;i++){ctr[i]=v&0xff;v=Math.floor(v/256);}
    aesEncryptBlock(k,ctr,ks);
    const end=Math.min(16,data.length-off);
    for(let i=0;i<end;i++)out[off+i]=data[off+i]^ks[i];
  }
  return out;
}

// ── Leitor de ZIP mínimo (DecompressionStream) ────
async function zipList(file){
  const size=file.size;
  const tailLen=Math.min(size,65557+20);
  const tail=new DataView(await file.slice(size-tailLen).arrayBuffer());
  let eocd=-1;
  for(let i=tailLen-22;i>=0;i--){if(tail.getUint32(i,true)===0x06054b50){eocd=i;break;}}
  if(eocd<0)throw new Error('zip inválido');
  let count=tail.getUint16(eocd+10,true),cdSize=tail.getUint32(eocd+12,true),cdOff=tail.getUint32(eocd+16,true);
  if(count===0xFFFF||cdOff===0xFFFFFFFF||cdSize===0xFFFFFFFF){
    const loc=eocd-20;   // ZIP64
    if(loc>=0&&tail.getUint32(loc,true)===0x07064b50){
      const z64off=Number(tail.getBigUint64(loc+8,true));
      const z=new DataView(await file.slice(z64off,z64off+56).arrayBuffer());
      count=Number(z.getBigUint64(32,true));cdSize=Number(z.getBigUint64(40,true));cdOff=Number(z.getBigUint64(48,true));
    }
  }
  const cd=new DataView(await file.slice(cdOff,cdOff+cdSize).arrayBuffer());
  const dec=new TextDecoder('utf-8');
  const entries=[];
  let p=0;
  for(let n=0;n<count&&p+46<=cd.byteLength;n++){
    if(cd.getUint32(p,true)!==0x02014b50)break;
    let method=cd.getUint16(p+10,true);
    let comp=cd.getUint32(p+20,true),unc=cd.getUint32(p+24,true);
    const nl=cd.getUint16(p+28,true),xl=cd.getUint16(p+30,true),cl=cd.getUint16(p+32,true);
    let off=cd.getUint32(p+42,true),aes=0;
    const name=dec.decode(new Uint8Array(cd.buffer,cd.byteOffset+p+46,nl));
    let q=p+46+nl;const end=q+xl;
    while(q+4<=end){
      const id=cd.getUint16(q,true),len=cd.getUint16(q+2,true);
      if(id===1){let r=q+4;
        if(unc===0xFFFFFFFF){unc=Number(cd.getBigUint64(r,true));r+=8;}
        if(comp===0xFFFFFFFF){comp=Number(cd.getBigUint64(r,true));r+=8;}
        if(off===0xFFFFFFFF){off=Number(cd.getBigUint64(r,true));}
      }
      if(id===0x9901&&method===99){aes=cd.getUint8(q+4+4);method=cd.getUint16(q+4+5,true);}
      q+=4+len;
    }
    if(!name.endsWith('/'))entries.push({name,method,comp,off,aes});
    p+=46+nl+xl+cl;
  }
  return entries;
}
async function zipReadEntry(file,e,password){
  const lh=new DataView(await file.slice(e.off,e.off+30).arrayBuffer());
  if(lh.getUint32(0,true)!==0x04034b50)return null;
  const start=e.off+30+lh.getUint16(26,true)+lh.getUint16(28,true);
  let blob=file.slice(start,start+e.comp);
  if(e.aes){
    if(!password)throw new Error('SENHA');
    blob=new Blob([await winzipAesDecrypt(new Uint8Array(await blob.arrayBuffer()),e.aes,password)]);
  }
  if(e.method===0)return blob.text();
  if(e.method===8)return new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  return null;
}

// ── Interpretação das sessões ─────────────────────
const FIT_MAP=[
  [/sleep/,null],
  [/treadmill/,{tipo:'cardio',label:'Cardio',modal:'Esteira',icon:'🔥',color:'var(--pink)'}],
  [/elliptical/,{tipo:'cardio',label:'Cardio',modal:'Elíptico',icon:'🔥',color:'var(--pink)'}],
  [/rowing/,{tipo:'cardio',label:'Cardio',modal:'Remo',icon:'🔥',color:'var(--pink)'}],
  [/interval|hiit|crossfit|aerobic|circuit|jump/,{tipo:'cardio',label:'Cardio',modal:'Funcional / HIIT',icon:'🔥',color:'var(--pink)'}],
  [/walk|hiking/,{tipo:'caminhada',label:'Caminhada',modal:'Caminhada',icon:'🚶',color:'var(--green)'}],
  [/run|jogging/,{tipo:'corrida',label:'Corrida',modal:'Corrida',icon:'🏃',color:'var(--blue)'}],
  [/bik|cycl|spinning/,{tipo:'ciclismo',label:'Ciclismo',modal:'Ciclismo',icon:'🚴',color:'var(--orange)'}],
  [/swim|pool/,{tipo:'natacao',label:'Natação',modal:'Natação',icon:'🏊',color:'var(--teal)'}],
  [/strength|weight|training|musculac/,{tipo:'musculacao',label:'Musculação',modal:'Geral',icon:'💪',color:'var(--purple)'}],
  [/martial|arts|box|kick|judo|wrestl/,{tipo:'luta',label:'Luta',modal:'Artes marciais',icon:'🥊',color:'var(--red)'}],
];
function fitKind(act){
  const a=String(act||'').toLowerCase();
  for(const [re,v] of FIT_MAP)if(re.test(a))return v===null?'sleep':v;
  return {tipo:'outros',label:'Outros',modal:'Outra atividade',icon:'⚡',color:'var(--amber)'};
}
function fitTime(v){
  if(v==null)return NaN;
  if(typeof v==='number')return v;
  if(/^\d+$/.test(String(v)))return +v;
  return Date.parse(v);
}
function hm(d){return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');}
function fitParseSession(o,fname){
  let act=o.fitnessActivity||o.activityType||o.activity||'';
  if(!act&&fname){const m=fname.match(/_([A-Z_]+)\.json$/);if(m)act=m[1];}
  const st=fitTime(o.startTime!=null?o.startTime:o.startTimeMillis);
  let et=fitTime(o.endTime!=null?o.endTime:o.endTimeMillis);
  if(isNaN(et)&&o.duration&&!isNaN(st))et=st+parseFloat(o.duration)*1000;
  if(isNaN(st)||isNaN(et)||et<=st)return null;
  const agg={};
  (o.aggregate||[]).forEach(a=>{
    const v=a.floatValue!=null?+a.floatValue:a.intValue!=null?+a.intValue:a.value!=null?+a.value:null;
    if(a.metricName&&v!=null&&!isNaN(v))agg[a.metricName]=v;
  });
  const kind=fitKind(act);
  const id='gf_'+st;
  if(kind==='sleep'){
    // fases do sono, quando o relógio envia
    const stage={};
    (o.segment||[]).forEach(s=>{
      const a=String(s.fitnessActivity||'').toLowerCase();
      const ss=fitTime(s.startTime!=null?s.startTime:s.startTimeMillis),se=fitTime(s.endTime!=null?s.endTime:s.endTimeMillis);
      if(!a.startsWith('sleep')||isNaN(ss)||isNaN(se))return;
      const k=a.includes('deep')?'deep':a.includes('rem')?'rem':a.includes('light')?'light':a.includes('awake')||a.includes('out')?'awake':'sleep';
      stage[k]=(stage[k]||0)+(se-ss)/60000;
    });
    const totalH=(et-st)/3600000;
    const hours=Math.max(0,totalH-(stage.awake||0)/60);
    const sd=new Date(st),ed=new Date(et);
    const parts=[];
    if(stage.light)parts.push('leve '+Math.round(stage.light)+' min');
    if(stage.deep)parts.push('profundo '+Math.round(stage.deep)+' min');
    if(stage.rem)parts.push('REM '+Math.round(stage.rem)+' min');
    if(stage.awake)parts.push('acordado '+Math.round(stage.awake)+' min');
    return {kind:'sleep',rec:{id,date:localISO(ed),start:hm(sd),end:hm(ed),hours:+hours.toFixed(2),quality:0,
      obs:'Google Fit'+(parts.length?' · '+parts.join(', '):''),src:'gfit'}};
  }
  const min=Math.round((et-st)/60000);
  const km=agg['com.google.distance.delta']?+(agg['com.google.distance.delta']/1000).toFixed(2):null;
  const cal=agg['com.google.calories.expended']?Math.round(agg['com.google.calories.expended']):0;
  let bpm=null;
  Object.keys(agg).forEach(k=>{if(/heart_rate/.test(k)&&agg[k]>30&&agg[k]<230)bpm=Math.round(agg[k]);});
  return {kind:'act',rec:{id,date:localISO(new Date(st)),min,km,cal,bpm,...kind}};
}

// ── Zepp (CSV) ────────────────────────────────────
function csvParse(text){
  text=text.replace(/^﻿/,'');
  const rows=[];let row=[],cur='',q=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=c;}
    else if(c==='"')q=true;
    else if(c===','){row.push(cur);cur='';}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cur);rows.push(row);row=[];cur='';}
    else cur+=c;
  }
  if(cur||row.length){row.push(cur);rows.push(row);}
  const head=(rows.shift()||[]).map(h=>h.trim());
  return rows.filter(r=>r.length>1).map(r=>Object.fromEntries(head.map((h,i)=>[h,r[i]])));
}
function zeppTime(v){   // "2026-12-08 02:20:00+0000"
  if(!v)return NaN;
  return Date.parse(String(v).trim().replace(' ','T').replace(/([+-]\d{2})(\d{2})$/,'$1:$2'));
}
// Códigos de esporte do Zepp, conferidos com as mesmas sessões no Google Fit
const ZEPP_SPORT={
  1:{tipo:'corrida',label:'Corrida',modal:'Corrida',icon:'🏃',color:'var(--blue)'},
  6:{tipo:'caminhada',label:'Caminhada',modal:'Caminhada',icon:'🚶',color:'var(--green)'},
  7:{tipo:'corrida',label:'Corrida',modal:'Trilha',icon:'🏃',color:'var(--blue)'},
  8:{tipo:'corrida',label:'Corrida',modal:'Esteira',icon:'🏃',color:'var(--blue)'},
  9:{tipo:'ciclismo',label:'Ciclismo',modal:'Ciclismo',icon:'🚴',color:'var(--orange)'},
  10:{tipo:'ciclismo',label:'Ciclismo',modal:'Bicicleta ergométrica',icon:'🚴',color:'var(--orange)'},
  12:{tipo:'cardio',label:'Cardio',modal:'Elíptico',icon:'🔥',color:'var(--pink)'},
  14:{tipo:'natacao',label:'Natação',modal:'Piscina',icon:'🏊',color:'var(--teal)'},
  15:{tipo:'natacao',label:'Natação',modal:'Águas abertas',icon:'🏊',color:'var(--teal)'},
  16:{tipo:'outros',label:'Outros',modal:'Treino livre',icon:'⚡',color:'var(--amber)'},
  21:{tipo:'cardio',label:'Cardio',modal:'Pular corda',icon:'🔥',color:'var(--pink)'},
  23:{tipo:'cardio',label:'Cardio',modal:'Remo',icon:'🔥',color:'var(--pink)'},
  52:{tipo:'musculacao',label:'Musculação',modal:'Treino de força',icon:'💪',color:'var(--purple)'},
};
function zeppParse(name,text,out){
  const base=name.split('/').pop().toUpperCase();
  const rows=csvParse(text);
  if(/^SLEEP_\d/.test(base)){
    rows.forEach(r=>{
      const st=zeppTime(r.start),et=zeppTime(r.stop);
      const deep=+r.deepSleepTime||0,light=+r.shallowSleepTime||0,rem=+r.REMTime||0,wake=+r.wakeTime||0;
      if(isNaN(st)||isNaN(et)||et<=st||deep+light+rem<30)return;
      const sd=new Date(st),ed=new Date(et);
      const parts=[];
      if(light)parts.push('leve '+light+' min');if(deep)parts.push('profundo '+deep+' min');
      if(rem)parts.push('REM '+rem+' min');if(wake)parts.push('acordado '+wake+' min');
      out.sleep.push({id:'zp_'+st,date:localISO(ed),start:hm(sd),end:hm(ed),hours:+((deep+light+rem)/60).toFixed(2),quality:0,
        obs:'Zepp · '+parts.join(', '),src:'zepp'});
    });
  }else if(/^SPORT_\d/.test(base)){
    rows.forEach(r=>{
      const st=zeppTime(r.startTime),sec=+r['sportTime(s)']||0;
      if(isNaN(st)||sec<=0)return;
      const kind=ZEPP_SPORT[+r.type]||{tipo:'outros',label:'Outros',modal:'Outra atividade',icon:'⚡',color:'var(--amber)'};
      const dist=+r['distance(m)']||0;
      out.acts.push({id:'zp_'+st,date:localISO(new Date(st)),min:Math.round(sec/60),km:dist>0?+(dist/1000).toFixed(2):null,
        cal:Math.round(+r['calories(kcal)']||0),bpm:null,...kind});
    });
  }else if(/^BODY_\d/.test(base)){
    rows.forEach(r=>{
      const t=zeppTime(r.time),peso=parseFloat(r.weight);
      if(isNaN(t)||!(peso>20))return;
      const d=new Date(t),alt=parseFloat(r.height)||null,bmi=parseFloat(r.bmi);
      out.body.push({id:'zp_'+t,date:localISO(d)+'T'+hm(d),peso:+peso.toFixed(2),altura:alt,imc:isNaN(bmi)?null:+bmi.toFixed(1)});
    });
  }
}

// ── Interface ─────────────────────────────────────
function fitSheetLoading(msg){
  openSheet(`<div class="sh-hd"><div class="sh-title">⌚ Importar do relógio</div></div><div class="v-loading" style="display:flex;gap:10px;align-items:center;padding:20px 0"><div class="spinner"></div>${msg}</div>`,{locked:true});
}
async function importFitFiles(event){
  const files=[...event.target.files];event.target.value='';
  if(!files.length)return;
  if(!('DecompressionStream' in window)&&files.some(f=>/\.zip$/i.test(f.name))){
    toast('⚠️ Este navegador não abre .zip. Extraia o arquivo e escolha os arquivos de dentro dele.','#f59e0b');return;
  }
  fitPendingFiles=files;
  await fitReadFiles(null);
}
function fitAskPassword(wrong){
  openSheet(`<div class="sh-hd"><div><div class="sh-title">🔒 Arquivo com senha</div><div class="sh-sub">O Zepp envia a senha junto com o link de download.</div></div><button class="sh-x" onclick="closeSheet(true)" aria-label="Fechar">✕</button></div>
    <form onsubmit="event.preventDefault();fitReadFiles(document.getElementById('fit-pass').value)">
      <div class="fg"><label for="fit-pass">Senha do arquivo</label><input type="text" id="fit-pass" autocomplete="off" autocapitalize="none" spellcheck="false"></div>
      ${wrong?'<div class="login-error" style="display:block">Senha incorreta. Confira e tente de novo.</div>':''}
      <button class="btn btn-t" type="submit">Abrir</button>
    </form>`,{locked:true});
  setTimeout(()=>{const i=document.getElementById('fit-pass');if(i)i.focus();},150);
}
async function fitReadFiles(password){
  const files=fitPendingFiles||[];
  fitSheetLoading('Lendo o arquivo…');
  const out={sleep:[],acts:[],body:[],srcs:new Set()};let read=0;
  const isSession=n=>/\.json$/i.test(n)&&/(Todas as sess|All sessions|Sessions)/i.test(n);
  const isZepp=n=>/(^|\/)(SLEEP|SPORT|BODY)_\d+\.csv$/i.test(n);
  const handle=(name,text)=>{
    read++;
    if(/\.csv$/i.test(name)){out.srcs.add('Zepp');zeppParse(name,text,out);return;}
    try{const r=fitParseSession(JSON.parse(text),name.split('/').pop());if(r){out.srcs.add('Google Fit');(r.kind==='sleep'?out.sleep:out.acts).push(r.rec);}}catch(e){}
  };
  try{
    for(const f of files){
      if(/\.zip$/i.test(f.name)){
        const list=(await zipList(f)).filter(e=>isSession(e.name)||isZepp(e.name));
        for(const e of list){const t=await zipReadEntry(f,e,password);if(t!=null)handle(e.name,t);}
      }else if(/\.(csv|json)$/i.test(f.name))handle(f.name,await f.text());
    }
  }catch(e){
    if(e.message==='SENHA'){fitAskPassword(!!password);return;}
    console.error(e);closeSheet(true);toast('⚠️ Não consegui ler o arquivo: '+e.message,'#f87171');return;
  }
  fitPendingFiles=null;
  if(!out.sleep.length&&!out.acts.length&&!out.body.length){
    closeSheet(true);
    toast(read?'⚠️ Nenhum sono, treino ou pesagem reconhecido':'⚠️ Não encontrei dados do Zepp nem do Google Fit neste arquivo','#f59e0b');return;
  }
  fitImport=out;
  const all=[...out.sleep,...out.acts,...out.body].map(r=>r.date.slice(0,10)).sort();
  const first=all[0];
  const yearAgo=localISO(new Date(Date.now()-365*864e5));
  openSheet(`<div class="sh-hd"><div><div class="sh-title">⌚ Importar do relógio</div><div class="sh-sub">${[...out.srcs].join(' + ')} · dados de ${fmtD(first)} a ${fmtD(all[all.length-1])}</div></div><button class="sh-x" onclick="closeSheet(true)" aria-label="Fechar">✕</button></div>
    <div class="frow">
      <div class="fg"><label>Importar a partir de</label><input type="date" id="fit-from" value="${first<yearAgo?yearAgo:first}" min="${first}" onchange="renderFitPreview()"></div>
      <div class="fg"><label>Ignorar treinos com menos de (min)</label><input type="number" inputmode="numeric" id="fit-min" value="10" min="0" step="1" oninput="renderFitPreview()"></div>
    </div>
    <label class="fit-chk"${out.sleep.length?'':' style="display:none"'}><input type="checkbox" id="fit-sleep" ${out.sleep.length?'checked':''} onchange="renderFitPreview()"> 😴 Sono</label>
    <label class="fit-chk"${out.acts.length?'':' style="display:none"'}><input type="checkbox" id="fit-acts" ${out.acts.length?'checked':''} onchange="renderFitPreview()"> 🏃 Atividades físicas</label>
    <label class="fit-chk"${out.body.length?'':' style="display:none"'}><input type="checkbox" id="fit-body" ${out.body.length?'checked':''} onchange="renderFitPreview()"> ⚖️ Pesagens (peso e IMC)</label>
    <div class="info-box tone" style="--c:var(--blue);margin-top:12px" id="fit-prev"></div>
    <button class="btn btn-t" id="fit-go" onclick="confirmFitImport()">Importar</button>
    <div class="muted small center" style="margin-top:10px">Pode importar de novo depois: o que já foi importado não se repete.</div>`,{locked:true});
  renderFitPreview();
}

const fitMinuteKey=id=>{const m=String(id).match(/^(?:gf|zp)_(\d+)/);return m?Math.round(+m[1]/60000):null;};
function fitSelection(){
  const from=document.getElementById('fit-from').value||'0000';
  const minMin=parseInt(document.getElementById('fit-min').value)||0;
  const want=id=>{const el=document.getElementById(id);return el&&el.checked;};
  // o que já foi importado antes (de qualquer fonte), pelo minuto de início
  const haveAct=new Set(),haveSleepDay=new Set(),manualSleepDay=new Set(),manualAct=new Set(),haveBody=new Set();
  const near=(set,k)=>k!=null&&(set.has(k)||set.has(k-1)||set.has(k+1)||set.has(k-2)||set.has(k+2));
  sleepLog.forEach(s=>{if(s.src)haveSleepDay.add(s.date);else manualSleepDay.add(s.date);});
  gymLog.forEach(g=>(g.treinos||[]).forEach(t=>{if(t.ext)t.ext.forEach(i=>{const k=fitMinuteKey(i);if(k!=null)haveAct.add(k);});else manualAct.add(g.date+'|'+t.tipo);}));
  doses.forEach(d=>{if(d.tipo==='medida'&&d.date)haveBody.add(String(d.date).slice(0,16));});
  const st={sleep:[],acts:[],body:[],dup:0,manual:0,short:0};
  const seen=new Set();
  if(want('fit-sleep'))fitImport.sleep.forEach(r=>{
    if(r.date<from)return;
    if(haveSleepDay.has(r.date)||seen.has('s'+r.date)){st.dup++;return;}
    if(manualSleepDay.has(r.date)){st.manual++;return;}
    seen.add('s'+r.date);st.sleep.push(r);
  });
  const actKeys=new Set();
  if(want('fit-acts'))fitImport.acts.forEach(r=>{
    if(r.date<from)return;
    if(r.min<minMin){st.short++;return;}
    const k=fitMinuteKey(r.id);
    if(near(haveAct,k)||near(actKeys,k)){st.dup++;return;}
    if(manualAct.has(r.date+'|'+r.tipo)){st.manual++;return;}
    actKeys.add(k);st.acts.push(r);
  });
  if(want('fit-body'))fitImport.body.forEach(r=>{
    if(r.date.slice(0,10)<from)return;
    if(haveBody.has(r.date)){st.dup++;return;}
    haveBody.add(r.date);st.body.push(r);
  });
  return st;
}
function renderFitPreview(){
  const s=fitSelection();
  const byTipo={};s.acts.forEach(a=>{const k=a.modal&&a.modal!==a.label?a.modal:a.label;byTipo[k]=(byTipo[k]||0)+1;});
  const lines=[];
  if(document.getElementById('fit-sleep').checked)lines.push(`<b>${s.sleep.length}</b> noites de sono`);
  if(document.getElementById('fit-acts').checked)lines.push(`<b>${s.acts.length}</b> treinos`+(s.acts.length?' ('+Object.entries(byTipo).sort((a,b)=>b[1]-a[1]).map(([k,v])=>v+' '+k.toLowerCase()).join(', ')+')':''));
  if(document.getElementById('fit-body').checked)lines.push(`<b>${s.body.length}</b> pesagens`);
  const skip=[];
  if(s.dup)skip.push(s.dup+' já importados');
  if(s.manual)skip.push(s.manual+' em dias que você já registrou à mão');
  if(s.short)skip.push(s.short+' treinos curtos');
  document.getElementById('fit-prev').innerHTML='Serão importados:<br>'+(lines.join('<br>')||'—')+(skip.length?'<div class="muted small" style="margin-top:6px">Ignorados: '+skip.join(' · ')+'</div>':'');
  const b=document.getElementById('fit-go');const n=s.sleep.length+s.acts.length+s.body.length;
  b.disabled=!n;b.textContent=n?'Importar '+n+' registros':'Nada novo para importar';
}
function confirmFitImport(){
  const s=fitSelection();
  s.sleep.forEach(r=>sleepLog.push(r));
  s.acts.forEach(r=>{
    let g=gymLog.find(x=>x.date===r.date);
    if(!g){g={id:uid(),date:r.date,treinos:[],totalMin:0,peso:null,obs:''};gymLog.push(g);}
    let t=g.treinos.find(x=>x.ext&&x.tipo===r.tipo&&x.modal===r.modal);
    if(!t){t={tipo:r.tipo,label:r.label,modal:r.modal,min:0,bpm:null,km:null,goal:null,cal:0,icon:r.icon,color:r.color,ext:[]};g.treinos.push(t);}
    t.min+=r.min;t.cal=(t.cal||0)+r.cal;
    if(r.km)t.km=+(((t.km||0)+r.km).toFixed(2));
    if(r.bpm)t.bpm=r.bpm;
    t.ext.push(r.id);
    g.totalMin=g.treinos.reduce((a,x)=>a+(+x.min||0),0);
  });
  s.body.forEach(r=>doses.push({id:r.id,tipo:'medida',nome:'Medidas Corporais',date:r.date,peso:r.peso,cintura:null,altura:r.altura,imc:r.imc,src:'zepp'}));
  sleepLog.sort((a,b)=>String(b.date+b.start).localeCompare(String(a.date+a.start)));
  gymLog.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  save();
  fitImport=null;
  closeSheet(true);
  renderAll(true);
  const parts=[];
  if(s.sleep.length)parts.push(s.sleep.length+' sonos');
  if(s.acts.length)parts.push(s.acts.length+' treinos');
  if(s.body.length)parts.push(s.body.length+' pesagens');
  toast('✅ Importados: '+parts.join(', '));
}
