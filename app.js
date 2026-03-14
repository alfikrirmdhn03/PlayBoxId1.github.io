function qs(x){ return document.querySelector(x); }
function qsa(x){ return Array.from(document.querySelectorAll(x)); }
let PS_ID = window.PS_ID || null;
let ticking = null;
let currentSession = null;
function setMode(m){
  const overlay = qs("#overlay");
  const idle = qs("#idle");
  const choose = qs("#choose");
  const end = qs("#ended");
  const panel = qs("#panel");
  idle.style.display = "none";
  choose.style.display = "none";
  end.style.display = "none";
  overlay.classList.remove("show");
  panel.style.display = "none";
  if(m==="idle"){ overlay.classList.add("show"); idle.style.display="block"; }
  if(m==="choose"){ choose.style.display="block"; }
  if(m==="running"){ panel.style.display="flex"; }
  if(m==="warning"){ panel.style.display="flex"; qs("#warn").style.display="block"; qs("#warn").classList.add("blink"); }
  if(m==="ended"){ overlay.classList.add("show"); end.style.display="block"; }
}
function bindPlayer(){
  qs("#startBtn").addEventListener("click", ()=> setMode("choose"));
  qsa(".pkg").forEach(b=>{
    b.addEventListener("click", ()=>{
      const mins = parseInt(b.getAttribute("data-mins"),10);
      const price = parseInt(b.getAttribute("data-price"),10);
      TimerAPI.startSession(PS_ID, mins, price);
    });
  });
  qs("#addBtn").addEventListener("click", ()=> TimerAPI.addTime(PS_ID, 15));
  qs("#startAgain").addEventListener("click", ()=> { setMode("choose"); });
  const cBtn = qs("#customStart");
  if(cBtn){
    cBtn.addEventListener("click", ()=>{
      const mins = parseInt(qs("#customMins")?.value||"0",10);
      const pRaw = parseInt(qs("#customPrice")?.value||"0",10);
      if(!mins || mins<=0) return;
      const price = pRaw && pRaw>0 ? pRaw : Math.round((mins/60)*15000);
      TimerAPI.startSession(PS_ID, mins, price);
    });
  }
}
function startTick(){
  clearInterval(ticking);
  TimerAPI.watchSession(PS_ID, v=>{ currentSession = v||null; });
  ticking = setInterval(()=>{
    const v = currentSession;
    if(!v){ setMode("idle"); return; }
    if(v.status==="running"){
      const now = Date.now();
      const rem = Math.max(0, (v.duration||0) - (now - (v.start_time||now)));
      qs("#remain").textContent = TimerAPI.remainStr(rem);
      if(rem<=300000) setMode("warning"); else setMode("running");
      if(rem<=0){ setMode("ended"); clearInterval(ticking); }
    } else if(v.status==="ended"){ setMode("ended"); clearInterval(ticking); }
    else setMode("idle");
  }, 1000);
}
function init(){
  bindPlayer();
  setMode("idle");
  startTick();
}
document.addEventListener("DOMContentLoaded", init);
