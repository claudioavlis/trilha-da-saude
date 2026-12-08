// ═══════════════════════════════════════════════════
// NUVEM — Firebase Authentication + Cloud Firestore
//
// Estrutura no Firestore (só o dono da conta lê/escreve, ver firestore.rules):
//   users/{uid}/kv/{chave}      → { v: <JSON em texto>, n: <nº de partes>, t, dev }
//   users/{uid}/kv/{chave}~{i}  → { v: <continuação> }   (só se o JSON for grande)
//
// Cada chave (doses, treinos, exames…) é um documento. Ao salvar, só as chaves
// que mudaram são enviadas. O Firestore guarda tudo em cache no aparelho, então
// o app funciona offline e sincroniza sozinho quando a conexão volta.
// ═══════════════════════════════════════════════════
import {
  initializeApp, getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendPasswordResetEmail, signOut, updateProfile, connectAuthEmulator, GoogleAuthProvider, signInWithPopup,
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache,
  doc, collection, onSnapshot, writeBatch, serverTimestamp, connectFirestoreEmulator
} from './vendor/firebase-13.4.0.js';

const CHUNK = 300000;          // caracteres por documento (bem abaixo do limite de 1 MiB)
const PUSH_DELAY = 700;        // ms de espera para agrupar vários salvamentos
const cfg = window.FIREBASE_CONFIG || {};
const configured = !!(cfg.apiKey && cfg.projectId && !String(cfg.apiKey).startsWith('COLE_'));
const params = new URLSearchParams(location.search);
const useEmulator = params.has('emu') && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

const devId = localStorage.getItem('tds_device') || (() => {
  const v = 'd' + Math.random().toString(36).slice(2, 10); localStorage.setItem('tds_device', v); return v;
})();

let app, auth, db, unsubKv = null, uid = null;
let lastSynced = {};           // chave → texto JSON que sabemos estar na nuvem
let partsCount = {};           // chave → nº de partes na nuvem
let pushTimer = null, pushing = false, pushAgain = false;
let firstSnapshotDone = false;

const Cloud = {
  configured: configured || useEmulator,
  active: false,               // true quando há usuário logado e a sincronização começou
  status: 'off',               // off | syncing | synced | offline | error
  user: null,
  schedulePush() {
    if (!Cloud.active) return;
    setStatus('syncing');
    clearTimeout(pushTimer);
    pushTimer = setTimeout(pushNow, PUSH_DELAY);
  },
  flush: () => { clearTimeout(pushTimer); return pushNow(); },
  async signIn(email, pass) { return signInWithEmailAndPassword(auth, email, pass); },
  async signUp(name, email, pass) {
    const cred = await createUserWithEmailAndPassword(auth, email, pass);
    if (name) { await updateProfile(cred.user, { displayName: name }); }
    if (window.onCloudUser) window.onCloudUser(userInfo(cred.user));
    return cred;
  },
  async signInGoogle() { return signInWithPopup(auth, new GoogleAuthProvider()); },
  async resetPassword(email) { return sendPasswordResetEmail(auth, email); },
  async updateName(name) { if (auth && auth.currentUser) await updateProfile(auth.currentUser, { displayName: name }); },
  async signOut() {
    try { await Cloud.flush(); } catch (e) { }
    stopSync();
    if (auth) await signOut(auth);
  },
};
window.Cloud = Cloud;

function setStatus(s) {
  if (s === 'synced' && !navigator.onLine) s = 'offline';
  Cloud.status = s;
  if (window.onCloudStatus) window.onCloudStatus(s);
}
window.addEventListener('online', () => { if (Cloud.active) setStatus(pushing || pushTimer ? 'syncing' : 'synced'); });
window.addEventListener('offline', () => { if (Cloud.active) setStatus('offline'); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && Cloud.active) Cloud.flush(); });

function userInfo(u) {
  if (!u) return null;
  return { uid: u.uid, email: u.email || '', name: u.displayName || (u.email ? u.email.split('@')[0] : 'Você') };
}

// ── Envio ──────────────────────────────────────────
async function pushNow() {
  pushTimer = null;
  if (!Cloud.active || !uid) return;
  if (pushing) { pushAgain = true; return; }
  pushing = true;
  try {
    const snap = window.snapshotState();
    const changed = Object.keys(snap).filter(k => JSON.stringify(snap[k]) !== lastSynced[k]);
    if (changed.length) {
      const batch = writeBatch(db);
      let ops = 0;
      for (const k of changed) {
        const txt = JSON.stringify(snap[k]);
        const parts = [];
        for (let i = 0; i < txt.length; i += CHUNK) parts.push(txt.slice(i, i + CHUNK));
        if (!parts.length) parts.push('');
        batch.set(doc(db, 'users', uid, 'kv', k), { v: parts[0], n: parts.length, t: serverTimestamp(), dev: devId });
        for (let i = 1; i < parts.length; i++) batch.set(doc(db, 'users', uid, 'kv', k + '~' + i), { v: parts[i] });
        for (let i = parts.length; i < (partsCount[k] || 1); i++) batch.delete(doc(db, 'users', uid, 'kv', k + '~' + i));
        ops += parts.length + 1;
        lastSynced[k] = txt; partsCount[k] = parts.length;
      }
      // Com cache persistente o commit é gravado no aparelho na hora e enviado
      // quando houver conexão; a promessa só resolve após o servidor confirmar.
      const p = batch.commit();
      if (navigator.onLine) await p; else p.catch(e => console.warn('sync', e));
    }
    setStatus('synced');
  } catch (e) {
    console.error('Erro ao sincronizar', e);
    lastSynced = {};          // força reenviar tudo na próxima vez
    setStatus('error');
  } finally {
    pushing = false;
    if (pushAgain) { pushAgain = false; Cloud.schedulePush(); }
  }
}

// ── Recebimento ────────────────────────────────────
function readKv(snapshot) {
  const docs = {};
  snapshot.forEach(d => { docs[d.id] = d.data(); });
  const out = {};
  Object.keys(docs).filter(id => !id.includes('~')).forEach(k => {
    const main = docs[k], n = main.n || 1;
    let txt = main.v || '';
    for (let i = 1; i < n; i++) {
      const part = docs[k + '~' + i];
      if (!part) return;               // parte ainda não chegou: ignora por enquanto
      txt += part.v || '';
    }
    out[k] = { txt, n };
  });
  return out;
}

function startSync(user) {
  stopSync();
  uid = user.uid;
  lastSynced = {}; partsCount = {}; firstSnapshotDone = false;
  setStatus('syncing');
  unsubKv = onSnapshot(collection(db, 'users', uid, 'kv'), { includeMetadataChanges: true }, async (snapshot) => {
    // Na primeira carga, espera a resposta do servidor (se estiver online) para
    // não confundir "cache vazio" com "nuvem vazia".
    const remote = readKv(snapshot);
    if (!firstSnapshotDone && snapshot.metadata.fromCache) {
      if (navigator.onLine) return;
      if (!Object.keys(remote).length) {
        if (localStorage.getItem('tds_owner_uid') === uid) {
          // Offline, sem cache do Firestore, mas os dados locais são desta conta:
          // usa-os e considera que estão iguais à nuvem até o servidor responder.
          firstSnapshotDone = true;
          const snap = window.snapshotState();
          Object.keys(snap).forEach(k => lastSynced[k] = JSON.stringify(snap[k]));
          Cloud.active = true;
          setStatus('offline');
        } else setStatus('offline');   // espera conectar para decidir
        return;
      }
    }
    if (!firstSnapshotDone) {
      firstSnapshotDone = true;
      await firstSync(remote);
      return;
    }
    if (snapshot.metadata.hasPendingWrites) return;   // é o nosso próprio envio voltando
    const incoming = {};
    Object.entries(remote).forEach(([k, r]) => {
      partsCount[k] = r.n;
      const local = JSON.stringify(window.snapshotState()[k]);
      if (r.txt !== local && r.txt !== lastSynced[k]) {
        try { incoming[k] = JSON.parse(r.txt); } catch (e) { }
      }
      lastSynced[k] = r.txt;
    });
    if (Object.keys(incoming).length && window.onCloudData) window.onCloudData(incoming, false);
    setStatus(pushTimer || pushing ? 'syncing' : 'synced');
  }, (err) => {
    console.error('Firestore', err);
    setStatus('error');
    if (window.onCloudError) window.onCloudError(err);
  });
}

async function firstSync(remote) {
  const keys = Object.keys(remote);
  const owner = localStorage.getItem('tds_owner_uid');
  const remoteObj = {};
  keys.forEach(k => { partsCount[k] = remote[k].n; try { remoteObj[k] = JSON.parse(remote[k].txt); } catch (e) { } });

  if (!keys.length) {
    // Nuvem vazia: primeira vez desta conta. Envia o que houver neste aparelho
    // (dados antigos do app ou nada).
    if (owner && owner !== uid) window.clearLocalData();
    localStorage.setItem('tds_owner_uid', uid);
    window.loadAll();
    Cloud.active = true;
    if (window.onCloudData) window.onCloudData(null, true, window.hasMeaningfulLocalData() ? 'uploaded' : 'new');
    await pushNow();
    return;
  }

  let decision = 'cloud';
  if (owner !== uid && window.hasMeaningfulLocalData()) {
    // Aparelho com dados de antes da nuvem (ou de outra conta): pergunta.
    decision = window.askMergeDecision ? await window.askMergeDecision() : 'cloud';
  }
  localStorage.setItem('tds_owner_uid', uid);
  if (decision === 'local') {
    window.loadAll();
    Cloud.active = true;
    if (window.onCloudData) window.onCloudData(null, true, 'uploaded');
    await pushNow();
  } else {
    if (owner !== uid) window.clearLocalData();
    window.applyState(remoteObj);
    keys.forEach(k => lastSynced[k] = remote[k].txt);
    Cloud.active = true;
    if (window.onCloudData) window.onCloudData(remoteObj, true, 'downloaded');
    await pushNow();          // envia chaves novas que ainda não existiam na nuvem
  }
}

function stopSync() {
  if (unsubKv) { unsubKv(); unsubKv = null; }
  clearTimeout(pushTimer); pushTimer = null;
  Cloud.active = false; uid = null;
  setStatus('off');
}

// ── Inicialização ──────────────────────────────────
function boot() {
  if (!Cloud.configured) {
    if (window.onCloudReady) window.onCloudReady({ configured: false });
    return;
  }
  try {
    app = initializeApp(useEmulator && !configured ? { apiKey: 'demo-key', projectId: 'demo-trilha', authDomain: 'demo-trilha.firebaseapp.com', appId: 'demo' } : cfg);
    auth = getAuth(app);
    auth.languageCode = 'pt';
    let cache;
    try { cache = persistentLocalCache({ tabManager: persistentMultipleTabManager() }); }
    catch (e) { cache = memoryLocalCache(); }
    db = initializeFirestore(app, { localCache: cache });
    if (useEmulator) {
      connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(db, '127.0.0.1', 8080);
    }
  } catch (e) {
    console.error('Firebase init', e);
    if (window.onCloudReady) window.onCloudReady({ configured: false, error: e });
    return;
  }
  let first = true;
  onAuthStateChanged(auth, (user) => {
    Cloud.user = userInfo(user);
    if (first) { first = false; if (window.onCloudReady) window.onCloudReady({ configured: true }); }
    if (user) {
      if (window.onCloudUser) window.onCloudUser(Cloud.user);
      startSync(user);
    } else {
      stopSync();
      if (window.onCloudSignedOut) window.onCloudSignedOut();
    }
  });
}
boot();
