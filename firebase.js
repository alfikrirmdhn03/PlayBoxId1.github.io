let fbApp = null;
let fbDb = null;
let authReady = false;
let authError = false;
function initFirebase() {
  try {
    if (window.firebase && window.PBX_FIREBASE_CONFIG) {
      fbApp = firebase.initializeApp(window.PBX_FIREBASE_CONFIG);
      fbDb = firebase.database();
      try {
        firebase.auth().onAuthStateChanged(u => {
          if (!u) {
            firebase.auth().signInAnonymously().then(()=>{ authReady=true; hideLoading(); WQ.flush(); }).catch(()=>{ authError=true; showError("Auth gagal. Aktifkan Anonymous Sign-in atau login."); });
          } else { authReady = true; hideLoading(); WQ.flush(); }
        }, ()=>{ authError=true; showError("Auth gagal. Periksa pengaturan Authentication."); });
      } catch {}
    }
  } catch {}
}
const WQ = {
  key: "write_queue",
  load() { try { return JSON.parse(localStorage.getItem(this.key) || "[]"); } catch { return []; } },
  save(l) { try { localStorage.setItem(this.key, JSON.stringify(l || [])); } catch {} },
  add(op) { const q = this.load(); q.push(op); this.save(q); },
  flush() {
    if (!fbDb) return;
    const q = this.load(); const rest = [];
    q.forEach(op => {
      try {
        if (op.t==="set") fbDb.ref(op.p).set(op.v).catch(()=>{});
        else if (op.t==="push") fbDb.ref(op.p).push(op.v).catch(()=>{});
      } catch { rest.push(op); }
    });
    this.save(rest);
  }
};
function dbSet(path, value) {
  if (!fbDb) { WQ.add({ t:"set", p:path, v:value }); return; }
  try { fbDb.ref(path).set(value).catch(e=>{ showError("Gagal menulis database"); }); } catch { WQ.add({ t:"set", p:path, v:value }); }
}
function dbPush(path, value) {
  if (!fbDb) { WQ.add({ t:"push", p:path, v:value }); return; }
  try { fbDb.ref(path).push(value).catch(e=>{ showError("Gagal menulis database"); }); } catch { WQ.add({ t:"push", p:path, v:value }); }
}
function dbOn(path, cb) {
  if (!fbDb) return;
  try { fbDb.ref(path).on("value", s => cb(s.val()), ()=>{ showError("Akses database ditolak"); }); } catch {}
}
function dbGet(path, cb){
  if (!fbDb) { cb(null); return; }
  try { fbDb.ref(path).get().then(s=> cb(s.exists() ? s.val() : null)).catch(()=> cb(null)); } catch { cb(null); }
}
function blockExitKeys(e) {
  const k = e.key;
  if (k === "F11" || k === "F12") { e.preventDefault(); e.stopPropagation(); }
  if ((e.ctrlKey && k === "w") || (e.ctrlKey && e.shiftKey && k.toLowerCase() === "i")) { e.preventDefault(); e.stopPropagation(); }
}
function requestFS() {
  try { document.documentElement.requestFullscreen().catch(()=>{}); } catch {}
}
let reconnectTimer = null;
function onOnline() { clearTimeout(reconnectTimer); hideLoading(); WQ.flush(); }
function onOffline() { showLoading(); clearTimeout(reconnectTimer); reconnectTimer = setTimeout(()=> location.reload(), 30000); }
function showLoading() {
  let el = document.getElementById("loading");
  if (!el) {
    el = document.createElement("div");
    el.id = "loading";
    el.className = "overlay show";
    el.innerHTML = '<div style="color:#e6e6e6;font-size:22px">Loading...</div>';
    document.body.appendChild(el);
  } else el.classList.add("show");
}
function hideLoading() { const el = document.getElementById("loading"); if (el) el.classList.remove("show"); }
function showError(msg){
  let el = document.getElementById("loading");
  if (!el) {
    el = document.createElement("div");
    el.id = "loading";
    el.className = "overlay show";
    el.innerHTML = '<div style="color:#e6e6e6;font-size:22px"></div>';
    document.body.appendChild(el);
  } else el.classList.add("show");
  const c = el.querySelector("div");
  if (c) c.textContent = msg || "Terjadi kesalahan";
}
window.addEventListener("online", onOnline);
window.addEventListener("offline", onOffline);
document.addEventListener("keydown", blockExitKeys);
document.addEventListener("DOMContentLoaded", requestFS);
initFirebase();
WQ.flush();
window.DB = { set: dbSet, push: dbPush, on: dbOn, get: dbGet };
