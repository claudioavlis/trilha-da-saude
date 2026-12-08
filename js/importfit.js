// ═══════════════════════════════════════════════════
// IMPORTAR DO GOOGLE FIT (Google Takeout)
// Lê o .zip exportado em takeout.google.com (produto "Fit") direto no navegador,
// sem enviar o arquivo para lugar nenhum. Usa só a pasta "Todas as sessões"
// (sono e atividades). Também aceita os .json dessa pasta já extraídos.
// Cada sessão importada guarda um id ("gf_<início>") para não duplicar ao
// importar de novo.
// ═══════════════════════════════════════════════════
let fitImport=null;   // {sleep:[], acts:[]} lido do arquivo

// ── Leitor de ZIP mínimo (DecompressionStream) ────
async function zipReadEntries(file,want){
  const size=file.size;
  const tailLen=Math.min(size,65557+20);
  const tail=new DataView(await file.slice(size-tailLen).arrayBuffer());
  let eocd=-1;
  for(let i=tailLen-22;i>=0;i--){if(tail.getUint32(i,true)===0x06054b50){eocd=i;break;}}
  if(eocd<0)throw new Error('zip inválido');
  let count=tail.getUint16(eocd+10,true),cdSize=tail.getUint32(eocd+12,true),cdOff=tail.getUint32(eocd+16,true);
  if(count===0xFFFF||cdOff===0xFFFFFFFF||cdSize===0xFFFFFFFF){
    // ZIP64: o localizador fica 20 bytes antes do EOCD
    const loc=eocd-20;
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
    const method=cd.getUint16(p+10,true);
    let comp=cd.getUint32(p+20,true),unc=cd.getUint32(p+24,true);
    const nl=cd.getUint16(p+28,true),xl=cd.getUint16(p+30,true),cl=cd.getUint16(p+32,true);
    let off=cd.getUint32(p+42,true);
    const name=dec.decode(new Uint8Array(cd.buffer,cd.byteOffset+p+46,nl));
    if(unc===0xFFFFFFFF||comp===0xFFFFFFFF||off===0xFFFFFFFF){
      let q=p+46+nl;const end=q+xl;
      while(q+4<=end){
        const id=cd.getUint16(q,true),len=cd.getUint16(q+2,true);
        if(id===1){let r=q+4;
          if(unc===0xFFFFFFFF){unc=Number(cd.getBigUint64(r,true));r+=8;}
          if(comp===0xFFFFFFFF){comp=Number(cd.getBigUint64(r,true));r+=8;}
          if(off===0xFFFFFFFF){off=Number(cd.getBigUint64(r,true));}
        }
        q+=4+len;
      }
    }
    if(want(name))entries.push({name,method,comp,off});
    p+=46+nl+xl+cl;
  }
  const out=[];
  for(const e of entries){
    const lh=new DataView(await file.slice(e.off,e.off+30).arrayBuffer());
    if(lh.getUint32(0,true)!==0x04034b50)continue;
    const start=e.off+30+lh.getUint16(26,true)+lh.getUint16(28,true);
    const blob=file.slice(start,start+e.comp);
    let text;
    if(e.method===0)text=await blob.text();
    else if(e.method===8)text=await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    else continue;
    out.push({name:e.name,text});
  }
  return out;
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

// ── Interface ─────────────────────────────────────
async function importFitFiles(event){
  const files=[...event.target.files];event.target.value='';
  if(!files.length)return;
  if(!('DecompressionStream' in window)&&files.some(f=>/\.zip$/i.test(f.name))){
    toast('⚠️ Este navegador não abre .zip. Extraia o arquivo e escolha os .json da pasta "Todas as sessões".','#f59e0b');return;
  }
  openSheet('<div class="sh-hd"><div class="sh-title">⌚ Importar do Google Fit</div></div><div class="v-loading" style="display:flex"><div class="spinner"></div>Lendo o arquivo…</div>');
  const sleep=[],acts=[];let read=0,bad=0;
  const isSession=n=>/\.json$/i.test(n)&&/(Todas as sess|All sessions|Sessions)/i.test(n)&&!/\/\./.test(n);
  try{
    for(const f of files){
      let items;
      if(/\.zip$/i.test(f.name))items=await zipReadEntries(f,isSession);
      else if(/\.json$/i.test(f.name))items=[{name:f.name,text:await f.text()}];
      else continue;
      for(const it of items){
        read++;
        try{const r=fitParseSession(JSON.parse(it.text),it.name.split('/').pop());if(!r){bad++;continue;}(r.kind==='sleep'?sleep:acts).push(r.rec);}
        catch(e){bad++;}
      }
    }
  }catch(e){console.error(e);closeSheet(true);toast('⚠️ Não consegui ler o arquivo: '+e.message,'#f87171');return;}
  if(!sleep.length&&!acts.length){
    closeSheet(true);
    toast(read?'⚠️ Nenhuma sessão de sono ou atividade reconhecida':'⚠️ Não achei a pasta "Todas as sessões" neste arquivo','#f59e0b');return;
  }
  fitImport={sleep,acts};
  const first=[...sleep,...acts].map(r=>r.date).sort()[0];
  const yearAgo=localISO(new Date(Date.now()-365*864e5));
  openSheet(`<div class="sh-hd"><div><div class="sh-title">⌚ Importar do Google Fit</div><div class="sh-sub">${read} sessões lidas desde ${fmtD(first)}</div></div><button class="sh-x" onclick="closeSheet(true)" aria-label="Fechar">✕</button></div>
    <div class="frow">
      <div class="fg"><label>Importar a partir de</label><input type="date" id="fit-from" value="${first<yearAgo?yearAgo:first}" min="${first}" onchange="renderFitPreview()"></div>
      <div class="fg"><label>Ignorar atividades com menos de (min)</label><input type="number" inputmode="numeric" id="fit-min" value="10" min="0" step="1" oninput="renderFitPreview()"></div>
    </div>
    <label class="fit-chk"><input type="checkbox" id="fit-sleep" checked onchange="renderFitPreview()"> 😴 Sono</label>
    <label class="fit-chk"><input type="checkbox" id="fit-acts" checked onchange="renderFitPreview()"> 🏃 Atividades físicas</label>
    <div class="info-box tone" style="--c:var(--blue);margin-top:12px" id="fit-prev"></div>
    <button class="btn btn-t" id="fit-go" onclick="confirmFitImport()">Importar</button>
    <div class="muted small center" style="margin-top:10px">Pode importar de novo depois: o que já foi importado não se repete.</div>`,{locked:true});
  renderFitPreview();
}

function fitSelection(){
  const from=document.getElementById('fit-from').value||'0000';
  const minMin=parseInt(document.getElementById('fit-min').value)||0;
  const wantSleep=document.getElementById('fit-sleep').checked,wantActs=document.getElementById('fit-acts').checked;
  const haveIds=new Set();
  sleepLog.forEach(s=>{if(s.id&&String(s.id).startsWith('gf_'))haveIds.add(s.id);});
  gymLog.forEach(g=>(g.treinos||[]).forEach(t=>(t.ext||[]).forEach(i=>haveIds.add(i))));
  const manualSleepDays=new Set(sleepLog.filter(s=>s.src!=='gfit').map(s=>s.date));
  const manualAct=new Set();
  gymLog.forEach(g=>(g.treinos||[]).forEach(t=>{if(!t.ext)manualAct.add(g.date+'|'+t.tipo);}));
  const st={sleep:[],acts:[],dup:0,manual:0,short:0};
  if(wantSleep)fitImport.sleep.forEach(r=>{
    if(r.date<from)return;
    if(haveIds.has(r.id)){st.dup++;return;}
    if(manualSleepDays.has(r.date)){st.manual++;return;}
    st.sleep.push(r);
  });
  if(wantActs)fitImport.acts.forEach(r=>{
    if(r.date<from)return;
    if(r.min<minMin){st.short++;return;}
    if(haveIds.has(r.id)){st.dup++;return;}
    if(manualAct.has(r.date+'|'+r.tipo)){st.manual++;return;}
    st.acts.push(r);
  });
  return st;
}
function renderFitPreview(){
  const s=fitSelection();
  const byTipo={};s.acts.forEach(a=>{byTipo[a.label]=(byTipo[a.label]||0)+1;});
  const lines=[`<b>${s.sleep.length}</b> noites de sono`,`<b>${s.acts.length}</b> atividades`+(s.acts.length?' ('+Object.entries(byTipo).sort((a,b)=>b[1]-a[1]).map(([k,v])=>v+' '+k.toLowerCase()).join(', ')+')':'')];
  const skip=[];
  if(s.dup)skip.push(s.dup+' já importadas');
  if(s.manual)skip.push(s.manual+' em dias que você já registrou à mão');
  if(s.short)skip.push(s.short+' atividades curtas');
  document.getElementById('fit-prev').innerHTML='Serão importadas:<br>'+lines.join('<br>')+(skip.length?'<div class="muted small" style="margin-top:6px">Ignoradas: '+skip.join(' · ')+'</div>':'');
  const b=document.getElementById('fit-go');const n=s.sleep.length+s.acts.length;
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
  sleepLog.sort((a,b)=>String(b.date+b.start).localeCompare(String(a.date+a.start)));
  gymLog.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  save();
  fitImport=null;
  closeSheet(true);
  renderAll(true);
  toast('✅ Importados: '+s.sleep.length+' sonos e '+s.acts.length+' atividades');
}
