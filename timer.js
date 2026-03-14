function fmt(t){ return String(t).padStart(2,"0"); }
function remainStr(ms){
  const h = Math.floor(ms/3600000);
  const m = Math.floor((ms%3600000)/60000);
  const s = Math.floor((ms%60000)/1000);
  return `${fmt(h)}:${fmt(m)}:${fmt(s)}`;
}
function startSession(ps, minutes, price){
  const start = Date.now();
  const duration = minutes*60000;
  DB.set(`/ps_sessions/${ps}`, { status:"running", start_time:start, duration });
  DB.push(`/transactions`, { ps_id: ps, start_time:start, end_time:null, duration_seconds: duration/1000, price_per_hour: 15000, total_price: price });
}
function addTime(ps, minutes){
  DB.get(`/ps_sessions/${ps}/duration`, v => {
    const cur = parseInt(v||0,10) || 0;
    DB.set(`/ps_sessions/${ps}/duration`, cur + minutes*60000);
  });
}
function stopSession(ps){
  DB.get(`/ps_sessions/${ps}`, v => {
    const now = Date.now();
    const start = v?.start_time||now;
    const dur = v?.duration||0;
    DB.set(`/ps_sessions/${ps}/status`, "ended");
    DB.push(`/transactions`, { ps_id: ps, start_time:start, end_time: now, duration_seconds: Math.max(dur, now-start)/1000, price_per_hour: 15000, total_price: null });
  });
}
function watchSession(ps, onUpdate){
  DB.on(`/ps_sessions/${ps}`, v => onUpdate(v||null));
}
window.TimerAPI = { startSession, addTime, stopSession, watchSession, remainStr };
