import { useState, useEffect } from "react";

// ─── Storage ──────────────────────────────────────────────────────────────────
const STORAGE_KEYS = { exercises: "bb5x5-exercises", sessions: "bb5x5-sessions" };
async function loadData(key) {
  try { const r = await window.storage.get(key); return r ? JSON.parse(r.value) : null; } catch { return null; }
}
async function saveData(key, value) {
  try { await window.storage.set(key, JSON.stringify(value)); } catch {}
}

const DEFAULT_EXERCISES = [
  { id: "squat",    name: "Squat",          lastWeight: 60, restSeconds: 90, defaultSets: 5, defaultReps: 5 },
  { id: "bench",    name: "Bench Press",    lastWeight: 50, restSeconds: 90, defaultSets: 5, defaultReps: 5 },
  { id: "row",      name: "Barbell Row",    lastWeight: 45, restSeconds: 90, defaultSets: 5, defaultReps: 5 },
  { id: "ohp",      name: "Overhead Press", lastWeight: 35, restSeconds: 90, defaultSets: 5, defaultReps: 5 },
  { id: "deadlift", name: "Deadlift",       lastWeight: 80, restSeconds: 90, defaultSets: 1, defaultReps: 5 },
];

const REST_PRESETS = [60, 90, 120, 180];

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icon = ({ name, size = 18 }) => {
  const icons = {
    plus:      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    check:     <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>,
    trash:     <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>,
    chevLeft:  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>,
    chevRight: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"/></svg>,
    chevUp:    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="18 15 12 9 6 15"/></svg>,
    chevDown:  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>,
    chart:     <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
    dumbbell:  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 5v14M18 5v14M2 8h4M18 8h4M2 16h4M18 16h4"/></svg>,
    history:   <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="12 8 12 12 14 14"/><path d="M3.05 11a9 9 0 1 0 .5-4H1"/><polyline points="1 3 1 7 5 7"/></svg>,
    skip:      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>,
    edit:      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
    list:      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>,
    x:         <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    warn:      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  };
  return icons[name] || null;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const formatDate = ts => new Date(ts).toLocaleDateString("en-GB", { weekday:"short", day:"numeric", month:"short", year:"numeric" });
const formatDateShort = ts => { const d=new Date(ts); return { day:d.getDate(), month:d.toLocaleString("default",{month:"short"}) }; };
const elapsedStr = start => {
  const total=Math.floor((Date.now()-start)/1000);
  const h=Math.floor(total/3600), m=Math.floor((total%3600)/60), s=total%60;
  if(h>0) return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
  return `${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
};
const fmtDuration = dur => dur || "00:00";
const fmtRest = s => { if(!s) return "1:30"; return s>=60?`${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`:`${s}s`; };
const migrate = e => ({ defaultSets:5, defaultReps:5, restSeconds:90, ...e });

// ─── Tiny stepper — used for sets & reps in edit panels ───────────────────────
const Stepper = ({ value, onChange, min=1, max=20, label }) => (
  <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
    <div style={{fontSize:10,color:"var(--text3)",textTransform:"uppercase",letterSpacing:.5,fontWeight:600}}>{label}</div>
    <div style={{display:"flex",alignItems:"center",background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:8,overflow:"hidden"}}>
      <button onClick={()=>onChange(Math.max(min,value-1))}
        style={{width:30,height:34,background:"none",border:"none",color:"var(--text2)",fontSize:18,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",transition:"color .15s"}}
        onMouseEnter={e=>e.target.style.color="var(--accent)"} onMouseLeave={e=>e.target.style.color="var(--text2)"}>
        −
      </button>
      <div style={{width:32,textAlign:"center",fontFamily:"Barlow Condensed,sans-serif",fontSize:20,fontWeight:800,color:"var(--text)"}}>
        {value}
      </div>
      <button onClick={()=>onChange(Math.min(max,value+1))}
        style={{width:30,height:34,background:"none",border:"none",color:"var(--text2)",fontSize:18,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",transition:"color .15s"}}
        onMouseEnter={e=>e.target.style.color="var(--accent)"} onMouseLeave={e=>e.target.style.color="var(--text2)"}>
        +
      </button>
    </div>
  </div>
);

// ─── Confirm Dialog ───────────────────────────────────────────────────────────
const ConfirmDialog = ({ title, message, confirmLabel, confirmDanger=true, onConfirm, onCancel }) => (
  <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.82)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:150,padding:"0 24px",animation:"fadeIn .2s ease"}}>
    <div style={{background:"var(--bg2)",border:"1px solid var(--border)",borderRadius:20,padding:"28px 24px",width:"100%",maxWidth:400,animation:"scaleIn .2s ease"}}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12}}>
        <span style={{color:confirmDanger?"var(--danger)":"var(--accent)"}}><Icon name="warn" size={22}/></span>
        <div style={{fontFamily:"Barlow Condensed,sans-serif",fontSize:20,fontWeight:800}}>{title}</div>
      </div>
      <div style={{fontSize:14,color:"var(--text2)",lineHeight:1.6,marginBottom:24}}>{message}</div>
      <div style={{display:"flex",gap:10}}>
        <button onClick={onCancel} style={{flex:1,background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:10,padding:"12px",fontFamily:"Barlow Condensed,sans-serif",fontSize:15,fontWeight:700,color:"var(--text2)",cursor:"pointer",textTransform:"uppercase",letterSpacing:1}}>Go Back</button>
        <button onClick={onConfirm} style={{flex:1,background:confirmDanger?"var(--danger)":"var(--accent)",border:"none",borderRadius:10,padding:"12px",fontFamily:"Barlow Condensed,sans-serif",fontSize:15,fontWeight:800,color:confirmDanger?"#fff":"#0a0a0f",cursor:"pointer",textTransform:"uppercase",letterSpacing:1}}>{confirmLabel}</button>
      </div>
    </div>
  </div>
);

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;600;700;800;900&family=Barlow:wght@300;400;500;600&display=swap');
  *, *::before, *::after { box-sizing:border-box; margin:0; padding:0; }
  :root {
    --bg:#0a0a0f; --bg2:#111118; --bg3:#1a1a24;
    --surface:#1e1e2a; --surface2:#252533; --border:#2a2a3a;
    --accent:#e8ff47; --text:#f0f0f8; --text2:#8888aa; --text3:#55556a;
    --success:#4ade80; --danger:#ff4757; --warning:#ff6b35;
    --r:10px; --r2:16px;
  }
  body { background:var(--bg); color:var(--text); font-family:'Barlow',sans-serif; }
  .app { max-width:480px; margin:0 auto; height:100vh; display:flex; flex-direction:column; overflow:hidden; }

  .sticky-bar { background:var(--bg2); border-bottom:1px solid var(--border); padding:10px 16px; display:flex; align-items:center; justify-content:space-between; flex-shrink:0; z-index:20; }
  .sticky-label { font-size:10px; color:var(--text3); font-weight:700; letter-spacing:1.5px; text-transform:uppercase; margin-bottom:1px; }
  .sticky-timer { font-family:'Barlow Condensed',sans-serif; font-size:30px; font-weight:900; color:var(--accent); letter-spacing:2px; line-height:1; }
  .sticky-meta { font-family:'Barlow Condensed',sans-serif; font-size:13px; color:var(--text2); text-align:right; line-height:1.4; }
  .sticky-meta strong { color:var(--text); font-weight:700; display:block; }

  .rest-overlay { position:fixed; inset:0; background:rgba(5,5,10,0.93); display:flex; flex-direction:column; align-items:center; justify-content:center; z-index:100; animation:fadeIn 0.2s ease; }
  .rest-label { font-family:'Barlow Condensed',sans-serif; font-size:13px; font-weight:700; letter-spacing:3px; text-transform:uppercase; color:var(--text2); margin-bottom:10px; }
  .rest-circle { position:relative; width:200px; height:200px; margin-bottom:12px; }
  .rest-num { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; }
  .rest-big { font-family:'Barlow Condensed',sans-serif; font-size:68px; font-weight:900; line-height:1; }
  .rest-unit { font-size:12px; color:var(--text2); font-weight:600; letter-spacing:1px; text-transform:uppercase; }
  .rest-adjust { display:flex; align-items:center; gap:16px; margin-bottom:16px; }
  .rest-adj-btn { width:52px; height:52px; border-radius:50%; background:var(--surface2); border:1px solid var(--border); color:var(--text2); font-family:'Barlow Condensed',sans-serif; font-size:13px; font-weight:700; cursor:pointer; transition:all 0.15s; display:flex; align-items:center; justify-content:center; }
  .rest-adj-btn:hover { color:var(--accent); border-color:var(--accent); background:var(--surface); }
  .rest-adj-label { font-size:11px; color:var(--text3); letter-spacing:1px; text-transform:uppercase; }
  .rest-msg { font-family:'Barlow Condensed',sans-serif; font-size:17px; color:var(--text2); margin-bottom:24px; letter-spacing:1px; min-height:24px; }
  .rest-skip { background:var(--surface2); border:1px solid var(--border); color:var(--text2); border-radius:100px; padding:12px 28px; font-family:'Barlow Condensed',sans-serif; font-size:15px; font-weight:700; letter-spacing:1px; text-transform:uppercase; cursor:pointer; transition:all 0.15s; display:flex; align-items:center; gap:8px; }
  .rest-skip:hover { color:var(--text); }
  .rest-go { background:var(--accent); border:none; color:#0a0a0f; border-radius:100px; padding:16px 40px; font-family:'Barlow Condensed',sans-serif; font-size:20px; font-weight:900; letter-spacing:1px; text-transform:uppercase; cursor:pointer; display:flex; align-items:center; gap:8px; animation:pulse 1s ease infinite; }
  @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.04)} }

  .header { padding:14px 20px 0; display:flex; align-items:center; justify-content:space-between; flex-shrink:0; }
  .logo { font-family:'Barlow Condensed',sans-serif; font-weight:900; font-size:26px; color:var(--text); }
  .logo span { color:var(--accent); }
  .nav { display:flex; gap:4px; padding:10px 16px; border-bottom:1px solid var(--border); flex-shrink:0; }
  .nav-btn { flex:1; background:none; border:1px solid transparent; color:var(--text2); padding:7px 4px; border-radius:var(--r); font-family:'Barlow Condensed',sans-serif; font-size:12px; font-weight:700; letter-spacing:1px; text-transform:uppercase; cursor:pointer; transition:all 0.2s; display:flex; align-items:center; justify-content:center; gap:4px; }
  .nav-btn:hover { color:var(--text); }
  .nav-btn.active { background:var(--surface); color:var(--accent); border-color:var(--border); }
  .content { flex:1; overflow-y:auto; padding:16px 20px 40px; }

  .btn-primary { width:100%; background:var(--accent); color:#0a0a0f; border:none; border-radius:var(--r); padding:13px; font-family:'Barlow Condensed',sans-serif; font-size:17px; font-weight:800; letter-spacing:1px; text-transform:uppercase; cursor:pointer; transition:all 0.15s; display:flex; align-items:center; justify-content:center; gap:8px; }
  .btn-primary:hover { background:#d4eb30; transform:translateY(-1px); }
  .btn-secondary { background:var(--surface2); color:var(--text); border:1px solid var(--border); border-radius:var(--r); padding:10px 16px; font-family:'Barlow Condensed',sans-serif; font-size:14px; font-weight:700; letter-spacing:.5px; text-transform:uppercase; cursor:pointer; transition:all 0.15s; display:flex; align-items:center; justify-content:center; gap:6px; }
  .btn-secondary:hover { background:var(--surface); }
  .btn-danger { background:rgba(255,71,87,.1); color:var(--danger); border:1px solid rgba(255,71,87,.2); border-radius:var(--r); padding:7px 11px; font-size:13px; cursor:pointer; transition:all 0.15s; display:flex; align-items:center; justify-content:center; gap:5px; }
  .btn-danger:hover { background:rgba(255,71,87,.25); }
  .btn-cancel-workout { background:rgba(255,71,87,0.1); color:var(--danger); border:1px solid rgba(255,71,87,0.3); border-radius:var(--r); padding:9px 14px; font-family:'Barlow Condensed',sans-serif; font-size:14px; font-weight:700; letter-spacing:.5px; text-transform:uppercase; cursor:pointer; transition:all 0.15s; display:flex; align-items:center; gap:6px; }
  .btn-cancel-workout:hover { background:rgba(255,71,87,.22); }

  .hero { background:linear-gradient(135deg,var(--surface) 0%,var(--bg3) 100%); border:1px solid var(--border); border-radius:var(--r2); padding:22px; margin-bottom:14px; position:relative; overflow:hidden; }
  .hero::before { content:''; position:absolute; top:-40px; right:-40px; width:150px; height:150px; background:radial-gradient(circle,rgba(232,255,71,0.07) 0%,transparent 70%); pointer-events:none; }
  .hero-label { font-family:'Barlow Condensed',sans-serif; font-size:11px; font-weight:700; letter-spacing:2px; text-transform:uppercase; color:var(--accent); margin-bottom:4px; }
  .hero-title { font-family:'Barlow Condensed',sans-serif; font-size:34px; font-weight:900; line-height:1; margin-bottom:4px; }
  .hero-sub { font-size:13px; color:var(--text2); margin-bottom:16px; }
  .stats-row { display:grid; grid-template-columns:1fr 1fr 1fr; gap:10px; margin-bottom:14px; }
  .stat-card { background:var(--surface); border:1px solid var(--border); border-radius:var(--r); padding:13px 10px; text-align:center; }
  .stat-val { font-family:'Barlow Condensed',sans-serif; font-size:26px; font-weight:800; line-height:1; }
  .stat-label { font-size:10px; color:var(--text2); margin-top:3px; text-transform:uppercase; letter-spacing:.5px; }
  .section-title { font-family:'Barlow Condensed',sans-serif; font-size:11px; font-weight:700; letter-spacing:2px; text-transform:uppercase; color:var(--text2); margin-bottom:10px; }
  .session-card { background:var(--surface); border:1px solid var(--border); border-radius:var(--r); padding:11px 14px; margin-bottom:8px; display:flex; align-items:center; gap:12px; }
  .session-date-box { background:var(--bg3); border-radius:8px; padding:5px 9px; text-align:center; min-width:44px; }
  .session-date-day { font-family:'Barlow Condensed',sans-serif; font-size:22px; font-weight:800; line-height:1; }
  .session-date-mon { font-size:10px; color:var(--text2); text-transform:uppercase; letter-spacing:1px; }
  .session-info { flex:1; }
  .session-exercises { font-family:'Barlow Condensed',sans-serif; font-size:14px; font-weight:600; margin-bottom:2px; }
  .session-meta { font-size:12px; color:var(--text2); }

  /* ── SETUP picker ── */
  .ex-pick-list { display:flex; flex-direction:column; gap:8px; margin-bottom:14px; }
  .ex-pick-item { background:var(--surface); border:1px solid var(--border); border-radius:var(--r); overflow:hidden; transition:border-color 0.15s; }
  .ex-pick-item.selected { border-color:var(--accent); background:rgba(232,255,71,0.03); }
  .ex-pick-main { padding:12px 10px 12px 14px; display:flex; align-items:center; gap:8px; }
  .ex-pick-check { width:22px; height:22px; border-radius:50%; border:2px solid var(--border); display:flex; align-items:center; justify-content:center; transition:all 0.15s; flex-shrink:0; cursor:pointer; }
  .ex-pick-item.selected .ex-pick-check { background:var(--accent); border-color:var(--accent); color:#0a0a0f; }
  .ex-pick-name { flex:1; font-weight:600; font-size:14px; cursor:pointer; }
  .ex-pick-right { text-align:right; cursor:pointer; min-width:80px; }
  .ex-pick-weight { font-family:'Barlow Condensed',sans-serif; font-size:16px; font-weight:700; color:var(--accent); line-height:1; }
  .ex-pick-unit { font-size:10px; color:var(--text2); }
  .ex-pick-toggle { background:none; border:none; color:var(--text3); cursor:pointer; padding:4px 6px; display:flex; align-items:center; transition:color 0.15s; flex-shrink:0; }
  .ex-pick-toggle:hover { color:var(--accent); }
  .ex-pick-reorder { display:flex; flex-direction:column; gap:1px; flex-shrink:0; }
  .reorder-btn { background:none; border:none; color:var(--text3); cursor:pointer; padding:2px 5px; line-height:1; transition:color 0.15s; display:flex; align-items:center; }
  .reorder-btn:hover { color:var(--accent); }
  .reorder-btn:disabled { opacity:0.2; cursor:default; }

  /* ── Edit panel ── */
  .edit-panel { border-top:1px solid var(--border); padding:14px; background:var(--bg3); display:flex; flex-direction:column; gap:14px; }
  .edit-row { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
  .edit-label { font-size:11px; color:var(--text2); font-weight:600; letter-spacing:.5px; text-transform:uppercase; width:82px; flex-shrink:0; }
  .raw-input { background:var(--surface2); border:1px solid var(--border); border-radius:8px; padding:8px 10px; color:var(--text); font-family:'Barlow Condensed',sans-serif; font-size:18px; font-weight:700; outline:none; transition:border-color 0.15s; width:78px; text-align:center; }
  .raw-input:focus { border-color:var(--accent); }
  .raw-input.err { border-color:var(--danger); }
  .edit-unit-label { font-size:12px; color:var(--text3); }
  .rest-presets { display:flex; gap:6px; flex-wrap:wrap; }
  .rest-preset-btn { background:var(--surface2); border:1px solid var(--border); border-radius:6px; padding:5px 11px; font-family:'Barlow Condensed',sans-serif; font-size:13px; font-weight:700; color:var(--text2); cursor:pointer; transition:all 0.15s; }
  .rest-preset-btn:hover { color:var(--text); border-color:var(--text3); }
  .rest-preset-btn.on { background:rgba(232,255,71,0.1); border-color:var(--accent); color:var(--accent); }
  .edit-panel-footer { display:flex; justify-content:flex-end; padding-top:2px; }

  /* sets × reps row — compact inline steppers */
  .setsreps-row { display:flex; align-items:center; gap:12px; }
  .setsreps-divider { font-family:'Barlow Condensed',sans-serif; font-size:18px; color:var(--text3); font-weight:700; padding-top:14px; }

  .input { background:var(--bg3); border:1px solid var(--border); border-radius:8px; padding:10px 12px; color:var(--text); font-family:'Barlow',sans-serif; font-size:14px; outline:none; transition:border-color 0.15s; width:100%; }
  .input:focus { border-color:var(--accent); }
  .input::placeholder { color:var(--text3); }

  /* ── Active workout ── */
  .exercise-block { background:var(--surface); border:1px solid var(--border); border-radius:var(--r2); padding:16px; margin-bottom:12px; }
  .ex-block-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:4px; }
  .ex-block-name { font-family:'Barlow Condensed',sans-serif; font-size:22px; font-weight:800; }
  .ex-block-meta { font-family:'Barlow Condensed',sans-serif; font-size:13px; color:var(--text2); margin-bottom:12px; }
  .ex-block-meta span { color:var(--accent); font-weight:700; }
  .badge { display:inline-flex; align-items:center; gap:4px; background:rgba(74,222,128,.1); color:var(--success); border-radius:4px; padding:2px 8px; font-size:11px; font-weight:700; letter-spacing:.5px; text-transform:uppercase; }
  .weight-control { display:flex; align-items:center; gap:8px; background:var(--bg3); border-radius:var(--r); padding:8px 10px; margin-bottom:12px; }
  .weight-side { display:flex; flex-direction:column; align-items:center; gap:2px; flex-shrink:0; }
  .weight-btn { width:38px; height:38px; background:var(--surface2); border:1px solid var(--border); border-radius:8px; color:var(--text); font-size:22px; font-weight:300; cursor:pointer; display:flex; align-items:center; justify-content:center; transition:all 0.1s; }
  .weight-btn:hover { background:var(--surface); color:var(--accent); border-color:var(--accent); }
  .step-label { font-size:9px; color:var(--text3); letter-spacing:.5px; text-transform:uppercase; }
  .weight-center { flex:1; display:flex; flex-direction:column; align-items:center; }
  .weight-big-input { background:transparent; border:none; border-bottom:2px solid var(--border); color:var(--text); font-family:'Barlow Condensed',sans-serif; font-size:42px; font-weight:900; text-align:center; outline:none; width:120px; transition:border-color 0.15s; }
  .weight-big-input:focus { border-bottom-color:var(--accent); }
  .weight-big-input.err { border-bottom-color:var(--danger); }
  .weight-kg-label { font-family:'Barlow Condensed',sans-serif; font-size:13px; color:var(--text2); margin-top:2px; letter-spacing:1px; }
  .field-err { font-size:11px; color:var(--danger); text-align:center; margin-top:3px; }

  /* Dynamic sets grid — adapts column count */
  .sets-grid { display:grid; gap:8px; }
  .set-btn { aspect-ratio:1; border-radius:10px; border:2px solid var(--border); background:var(--bg3); color:var(--text2); font-family:'Barlow Condensed',sans-serif; cursor:pointer; transition:all 0.15s; display:flex; align-items:center; justify-content:center; flex-direction:column; gap:2px; padding:0; min-height:52px; }
  .set-btn:hover { border-color:var(--accent); color:var(--accent); }
  .set-btn.done { background:rgba(74,222,128,.1); border-color:var(--success); color:var(--success); }
  .set-btn.failed { background:rgba(255,71,87,.1); border-color:var(--danger); color:var(--danger); }
  .set-btn.rep-err { border-color:var(--warning) !important; background:rgba(255,107,53,.1) !important; }
  .set-label { font-size:9px; color:var(--text3); letter-spacing:.5px; text-transform:uppercase; }
  .rep-input { width:100%; background:transparent; border:none; color:inherit; font-family:'Barlow Condensed',sans-serif; font-size:18px; font-weight:700; text-align:center; outline:none; padding:0; }

  /* ── Logs ── */
  .log-tabs { display:flex; margin-bottom:16px; background:var(--surface); border:1px solid var(--border); border-radius:var(--r); overflow:hidden; }
  .log-tab { flex:1; background:none; border:none; color:var(--text2); padding:10px; font-family:'Barlow Condensed',sans-serif; font-size:13px; font-weight:700; letter-spacing:1px; text-transform:uppercase; cursor:pointer; transition:all 0.2s; }
  .log-tab.active { background:var(--accent); color:#0a0a0f; }
  .history-session { background:var(--surface); border:1px solid var(--border); border-radius:var(--r2); margin-bottom:10px; overflow:hidden; }
  .history-session-header { padding:12px 14px; display:flex; align-items:center; gap:8px; }
  .history-session-header-info { flex:1; cursor:pointer; }
  .history-date { font-family:'Barlow Condensed',sans-serif; font-size:14px; font-weight:700; }
  .history-ex-tags { display:flex; flex-wrap:wrap; gap:4px; margin-top:4px; }
  .history-tag { background:var(--bg3); border-radius:4px; padding:2px 7px; font-size:11px; color:var(--text2); }
  .history-chevron { color:var(--text3); cursor:pointer; flex-shrink:0; }
  .history-delete-btn { background:none; border:none; color:var(--text3); cursor:pointer; padding:4px 6px; display:flex; align-items:center; transition:color 0.15s; }
  .history-delete-btn:hover { color:var(--danger); }
  .history-detail { padding:0 14px 12px; border-top:1px solid var(--border); }
  .history-ex-row { padding:9px 0; border-bottom:1px solid var(--border); }
  .history-ex-row:last-child { border-bottom:none; }
  .history-ex-name { font-family:'Barlow Condensed',sans-serif; font-size:14px; font-weight:700; margin-bottom:5px; }
  .history-sets { display:flex; gap:5px; flex-wrap:wrap; }
  .history-set-pill { background:var(--bg3); border-radius:5px; padding:3px 8px; font-size:12px; color:var(--text2); }
  .history-set-pill.done { background:rgba(74,222,128,.1); color:var(--success); }
  .history-set-pill.failed { background:rgba(255,71,87,.08); color:var(--danger); }
  .btn-clear-history { width:100%; background:rgba(255,71,87,.08); color:var(--danger); border:1px solid rgba(255,71,87,.2); border-radius:var(--r); padding:12px; font-family:'Barlow Condensed',sans-serif; font-size:14px; font-weight:700; letter-spacing:.5px; text-transform:uppercase; cursor:pointer; transition:all 0.15s; display:flex; align-items:center; justify-content:center; gap:8px; margin-top:14px; }
  .btn-clear-history:hover { background:rgba(255,71,87,.18); }
  .progress-tabs { display:flex; gap:6px; margin-bottom:12px; flex-wrap:wrap; }
  .progress-tab { background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:5px 12px; font-family:'Barlow Condensed',sans-serif; font-size:12px; font-weight:700; color:var(--text2); cursor:pointer; transition:all 0.15s; }
  .progress-tab.active { background:var(--accent); color:#0a0a0f; border-color:var(--accent); }
  .chart-container { background:var(--surface); border:1px solid var(--border); border-radius:var(--r2); padding:16px; margin-bottom:12px; }
  .chart-title { font-family:'Barlow Condensed',sans-serif; font-size:20px; font-weight:800; margin-bottom:2px; }
  .chart-sub { font-size:12px; color:var(--text2); margin-bottom:12px; }

  /* ── Manage ── */
  .manage-ex-list { display:flex; flex-direction:column; gap:10px; }
  .manage-ex-card { background:var(--surface); border:1px solid var(--border); border-radius:var(--r2); overflow:hidden; }
  .manage-ex-header { padding:14px 16px; display:flex; align-items:center; gap:8px; }
  .manage-ex-name { flex:1; font-family:'Barlow Condensed',sans-serif; font-size:18px; font-weight:800; }
  .manage-ex-meta { text-align:right; }
  .manage-ex-weight { font-family:'Barlow Condensed',sans-serif; font-size:18px; font-weight:800; color:var(--accent); line-height:1; }
  .manage-ex-sub { font-size:11px; color:var(--text2); }

  .divider { height:1px; background:var(--border); margin:14px 0; }
  .empty-state { text-align:center; padding:40px 20px; color:var(--text2); }
  .empty-icon { font-size:38px; margin-bottom:10px; opacity:.5; }
  .empty-title { font-family:'Barlow Condensed',sans-serif; font-size:20px; font-weight:700; margin-bottom:5px; }
  .empty-sub { font-size:13px; }
  .page-title { font-family:'Barlow Condensed',sans-serif; font-size:24px; font-weight:900; margin-bottom:14px; }

  .toast { position:fixed; bottom:28px; left:50%; transform:translateX(-50%); background:var(--success); color:#0a0a0f; padding:9px 20px; border-radius:100px; font-family:'Barlow Condensed',sans-serif; font-size:15px; font-weight:700; z-index:200; animation:toastIn .2s ease; white-space:nowrap; }
  .toast.warn { background:var(--danger); color:#fff; }
  @keyframes toastIn { from{opacity:0;transform:translateX(-50%) translateY(10px)} to{opacity:1;transform:translateX(-50%) translateY(0)} }
  @keyframes fadeIn { from{opacity:0} to{opacity:1} }
  @keyframes scaleIn { from{transform:scale(0.92);opacity:0} to{transform:scale(1);opacity:1} }
  .modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,.72); display:flex; align-items:flex-end; justify-content:center; z-index:50; animation:fadeIn .2s ease; }
  .modal { background:var(--bg2); border:1px solid var(--border); border-radius:20px 20px 0 0; padding:22px 20px 38px; width:100%; max-width:480px; animation:slideUp .25s ease; }
  @keyframes slideUp { from{transform:translateY(40px);opacity:0} to{transform:translateY(0);opacity:1} }
  .modal-title { font-family:'Barlow Condensed',sans-serif; font-size:22px; font-weight:800; margin-bottom:14px; }
`;

// ─── Line Chart ───────────────────────────────────────────────────────────────
const LineChart = ({ data }) => {
  if (data.length < 2) return <div style={{height:130,display:"flex",alignItems:"center",justifyContent:"center",color:"var(--text3)",fontSize:13}}>Not enough data yet — keep lifting!</div>;
  const W=400,H=120,P={t:8,r:8,b:26,l:36};
  const xs=data.map(d=>d.x),ys=data.map(d=>d.y);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys)*.92,maxY=Math.max(...ys)*1.08;
  const px=x=>P.l+((x-minX)/(maxX-minX||1))*(W-P.l-P.r);
  const py=y=>P.t+(1-(y-minY)/(maxY-minY||1))*(H-P.t-P.b);
  const pts=data.map(d=>`${px(d.x)},${py(d.y)}`).join(" ");
  const area=`M${px(xs[0])},${py(ys[0])} `+data.map(d=>`L${px(d.x)},${py(d.y)}`).join(" ")+` L${px(xs[xs.length-1])},${H-P.b} L${px(xs[0])},${H-P.b} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{width:"100%",height:130}}>
      {[minY,(minY+maxY)/2,maxY].map(v=>Math.round(v)).map(v=>(
        <g key={v}><line x1={P.l} y1={py(v)} x2={W-P.r} y2={py(v)} stroke="#2a2a3a" strokeWidth="1"/><text x={P.l-4} y={py(v)+4} textAnchor="end" fill="#55556a" fontSize="9" fontFamily="Barlow,sans-serif">{v}</text></g>
      ))}
      <path d={area} fill="#e8ff47" fillOpacity="0.07"/>
      <polyline points={pts} fill="none" stroke="#e8ff47" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>
      {data.map((d,i)=><circle key={i} cx={px(d.x)} cy={py(d.y)} r="4" fill="#e8ff47"/>)}
      {data.filter((_,i)=>i===0||i===data.length-1||(i%Math.ceil(data.length/4)===0)).map((d,i)=>{
        const dd=new Date(d.x);
        return <text key={i} x={px(d.x)} y={H-4} textAnchor="middle" fill="#55556a" fontSize="8" fontFamily="Barlow,sans-serif">{dd.getDate()}/{dd.getMonth()+1}</text>;
      })}
    </svg>
  );
};

// ─── Rest Timer ───────────────────────────────────────────────────────────────
const RestTimer = ({ initialSeconds, onDone }) => {
  const [rem, setRem] = useState(initialSeconds);
  const [total, setTotal] = useState(initialSeconds);
  const R=85, C=2*Math.PI*R;
  const color=rem<=15?"#ff4757":rem<=30?"#ff6b35":"#e8ff47";
  const dashOffset=C*(1-Math.max(rem,0)/total);
  const mins=Math.floor(rem/60), secs=rem%60;
  useEffect(()=>{
    if(rem<=0){onDone();return;}
    const id=setTimeout(()=>setRem(r=>r-1),1000);
    return ()=>clearTimeout(id);
  },[rem]);
  const adjust=d=>{ const nr=Math.max(15,rem+d),nt=Math.max(15,total+d); setRem(nr); setTotal(nt); };
  const msg=rem>60?"Take it easy 💪":rem>30?"Almost there...":rem>0?"Get ready! ⚡":"";
  return (
    <div className="rest-overlay">
      <div className="rest-label">Rest Timer</div>
      <div className="rest-circle">
        <svg width="200" height="200" viewBox="0 0 200 200">
          <circle cx="100" cy="100" r={R} fill="none" stroke="#1e1e2a" strokeWidth="14"/>
          <circle cx="100" cy="100" r={R} fill="none" stroke={color} strokeWidth="14"
            strokeDasharray={C} strokeDashoffset={dashOffset} strokeLinecap="round"
            style={{transition:"stroke-dashoffset 1s linear,stroke 0.5s",transform:"rotate(-90deg)",transformOrigin:"center"}}/>
        </svg>
        <div className="rest-num">
          <div className="rest-big" style={{color}}>{mins>0?`${mins}:${String(secs).padStart(2,"0")}`:secs}</div>
          <div className="rest-unit">{mins>0?"min":"sec"}</div>
        </div>
      </div>
      <div className="rest-adjust">
        <button className="rest-adj-btn" onClick={()=>adjust(-15)}>−15s</button>
        <div className="rest-adj-label">adjust</div>
        <button className="rest-adj-btn" onClick={()=>adjust(+15)}>+15s</button>
      </div>
      <div className="rest-msg">{msg}</div>
      {rem>0 ? <button className="rest-skip" onClick={onDone}><Icon name="skip" size={14}/> Skip Rest</button>
              : <button className="rest-go" onClick={onDone}><Icon name="check" size={18}/> Let's Go!</button>}
    </div>
  );
};

// ─── EditPanel ────────────────────────────────────────────────────────────────
const EditPanel = ({ ex, onUpdate, onDelete, showDelete=true }) => {
  const [kgRaw,   setKgRaw]   = useState(String(ex.lastWeight));
  const [kgErr,   setKgErr]   = useState(false);
  const [restRaw, setRestRaw] = useState(String(ex.restSeconds??90));
  const [restErr, setRestErr] = useState(false);

  useEffect(()=>{ setKgRaw(String(ex.lastWeight)); },[ex.lastWeight]);
  useEffect(()=>{ setRestRaw(String(ex.restSeconds??90)); },[ex.restSeconds]);

  const handleKgChange=v=>{ setKgRaw(v); setKgErr(false); const n=parseFloat(v); if(!isNaN(n)&&n>0) onUpdate("lastWeight",n); };
  const handleKgBlur=()=>{ const n=parseFloat(kgRaw); if(!kgRaw||isNaN(n)||n<=0) setKgErr(true); else { setKgErr(false); onUpdate("lastWeight",n); } };
  const handleRestChange=v=>{ setRestRaw(v); setRestErr(false); const n=parseInt(v); if(!isNaN(n)&&n>=15) onUpdate("restSeconds",n); };
  const handleRestBlur=()=>{ const n=parseInt(restRaw); if(!restRaw||isNaN(n)||n<15) setRestErr(true); else { setRestErr(false); onUpdate("restSeconds",n); } };
  const applyPreset=s=>{ setRestRaw(String(s)); setRestErr(false); onUpdate("restSeconds",s); };

  return (
    <div className="edit-panel">
      {/* Default weight */}
      <div className="edit-row">
        <div className="edit-label">Default kg</div>
        <input className={`raw-input ${kgErr?"err":""}`} inputMode="decimal"
          value={kgRaw} onChange={e=>handleKgChange(e.target.value)}
          onFocus={e=>e.target.select()} onBlur={handleKgBlur} placeholder="e.g. 60"/>
        <span className="edit-unit-label">kg</span>
        {kgErr&&<span style={{fontSize:11,color:"var(--danger)"}}>Enter a valid weight</span>}
      </div>

      {/* Sets × Reps — compact steppers side by side */}
      <div className="edit-row">
        <div className="edit-label">Sets × Reps</div>
        <div className="setsreps-row">
          <Stepper label="Sets" value={ex.defaultSets??5} min={1} max={10} onChange={v=>onUpdate("defaultSets",v)}/>
          <div className="setsreps-divider">×</div>
          <Stepper label="Reps" value={ex.defaultReps??5} min={1} max={30} onChange={v=>onUpdate("defaultReps",v)}/>
        </div>
      </div>

      {/* Rest time */}
      <div className="edit-row" style={{alignItems:"flex-start"}}>
        <div className="edit-label" style={{paddingTop:4}}>Rest time</div>
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          <div className="rest-presets">
            {REST_PRESETS.map(s=>(
              <button key={s} className={`rest-preset-btn ${(ex.restSeconds??90)===s?"on":""}`} onClick={()=>applyPreset(s)}>{fmtRest(s)}</button>
            ))}
          </div>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <input className={`raw-input ${restErr?"err":""}`} inputMode="numeric"
              value={restRaw} onChange={e=>handleRestChange(e.target.value)}
              onFocus={e=>e.target.select()} onBlur={handleRestBlur} placeholder="90" style={{width:72}}/>
            <span className="edit-unit-label">sec (custom)</span>
            {restErr&&<span style={{fontSize:11,color:"var(--danger)"}}>Min 15 sec</span>}
          </div>
        </div>
      </div>

      {showDelete&&(
        <div className="edit-panel-footer">
          <button className="btn-danger" onClick={onDelete}><Icon name="trash" size={13}/> Delete Exercise</button>
        </div>
      )}
    </div>
  );
};

// ─── grid columns helper ──────────────────────────────────────────────────────
// For large set counts, we wrap into rows of 5 max
const gridCols = n => Math.min(n, 5);

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab]                     = useState("home");
  const [exercises, setExercises]         = useState([]);
  const [sessions, setSessions]           = useState([]);
  const [loaded, setLoaded]               = useState(false);
  const [workoutPhase, setWorkoutPhase]   = useState("idle");
  const [selectedExIds, setSelectedExIds] = useState([]);
  const [activeWorkout, setActiveWorkout] = useState(null);
  const [timer, setTimer]                 = useState("00:00");
  const [restConfig, setRestConfig]       = useState(null);
  const [toast, setToast]                 = useState(null);
  const [toastWarn, setToastWarn]         = useState(false);
  const [expandedSession, setExpandedSession] = useState(null);
  const [progressEx, setProgressEx]       = useState(null);
  const [logSubTab, setLogSubTab]         = useState("history");
  const [expandedPickId, setExpandedPickId]     = useState(null);
  const [expandedManageId, setExpandedManageId] = useState(null);
  const [showAddEx, setShowAddEx]         = useState(false);
  const [newExName, setNewExName]         = useState("");
  const [newExWeight, setNewExWeight]     = useState("");
  const [confirm, setConfirm]             = useState(null);

  // Raw workout inputs
  const [weightRaw, setWeightRaw] = useState({});
  const [weightErr, setWeightErr] = useState({});
  const [repRaw,    setRepRaw]    = useState({});
  const [repErr,    setRepErr]    = useState({});

  useEffect(()=>{
    (async()=>{
      const ex   = await loadData(STORAGE_KEYS.exercises);
      const sess = await loadData(STORAGE_KEYS.sessions);
      setExercises((ex||DEFAULT_EXERCISES).map(migrate));
      setSessions(sess||[]);
      setLoaded(true);
    })();
  },[]);

  useEffect(()=>{ if(loaded) saveData(STORAGE_KEYS.exercises, exercises); },[exercises,loaded]);
  useEffect(()=>{ if(loaded) saveData(STORAGE_KEYS.sessions,  sessions);  },[sessions, loaded]);

  useEffect(()=>{
    if(workoutPhase!=="active") return;
    const id=setInterval(()=>setTimer(elapsedStr(activeWorkout.startTime)),1000);
    return ()=>clearInterval(id);
  },[workoutPhase,activeWorkout]);

  useEffect(()=>{ if(exercises.length>0&&!progressEx) setProgressEx(exercises[0].id); },[exercises]);

  const showToast=(msg,warn=false)=>{ setToast(msg); setToastWarn(warn); setTimeout(()=>setToast(null),2500); };
  const askConfirm=cfg=>setConfirm(cfg);
  const closeConfirm=()=>setConfirm(null);

  // ── Exercise helpers ───────────────────────────────────────────────────────
  const updateExField=(id,field,val)=>setExercises(p=>p.map(e=>e.id===id?{...e,[field]:val}:e));
  const deleteExercise=id=>{ setExercises(p=>p.filter(e=>e.id!==id)); setSelectedExIds(p=>p.filter(x=>x!==id)); setExpandedPickId(null); setExpandedManageId(null); };
  const moveEx=(id,dir)=>{
    setExercises(p=>{ const i=p.findIndex(e=>e.id===id),n=i+dir; if(n<0||n>=p.length) return p; const a=[...p]; [a[i],a[n]]=[a[n],a[i]]; return a; });
  };
  const addExercise=()=>{
    if(!newExName.trim()) return;
    const ex=migrate({id:Date.now().toString(),name:newExName.trim(),lastWeight:parseFloat(newExWeight)||20});
    setExercises(p=>[...p,ex]); setNewExName(""); setNewExWeight(""); setShowAddEx(false);
    showToast(`${ex.name} added`);
  };

  // ── Setup ──────────────────────────────────────────────────────────────────
  const startSetup=()=>{ setSelectedExIds(exercises.map(e=>e.id)); setExpandedPickId(null); setWorkoutPhase("setup"); setTab("workout"); };
  const toggleEx=id=>setSelectedExIds(p=>p.includes(id)?p.filter(x=>x!==id):[...p,id]);

  const beginWorkout=()=>{
    if(selectedExIds.length===0) return showToast("Please select at least one exercise",true);
    const wExs=selectedExIds.map(id=>exercises.find(e=>e.id===id)).filter(Boolean).map(e=>({
      id:e.id, name:e.name, weight:e.lastWeight,
      restSeconds:e.restSeconds||90,
      targetSets:e.defaultSets||5,
      targetReps:e.defaultReps||5,
      sets:Array(e.defaultSets||5).fill(null).map(()=>({reps:e.defaultReps||5,done:false,failed:false}))
    }));
    setActiveWorkout({startTime:Date.now(),exercises:wExs});
    const wr={},rr={};
    wExs.forEach((ex,ei)=>{
      wr[ei]=String(ex.weight);
      ex.sets.forEach((_,si)=>{ rr[`${ei}-${si}`]=String(ex.targetReps); });
    });
    setWeightRaw(wr); setRepRaw(rr); setWeightErr({}); setRepErr({});
    setWorkoutPhase("active");
  };

  // ── Weight input ───────────────────────────────────────────────────────────
  const handleWeightChange=(ei,v)=>{
    setWeightRaw(p=>({...p,[ei]:v})); setWeightErr(p=>({...p,[ei]:false}));
    const n=parseFloat(v); if(!isNaN(n)&&n>0) setActiveWorkout(p=>{ const exs=[...p.exercises]; exs[ei]={...exs[ei],weight:n}; return {...p,exercises:exs}; });
  };
  const handleWeightBlur=ei=>{ const n=parseFloat(weightRaw[ei]); setWeightErr(p=>({...p,[ei]:!weightRaw[ei]||isNaN(n)||n<=0})); };
  const stepWeight=(ei,d)=>{
    const cur=activeWorkout.exercises[ei].weight||0;
    const nw=Math.max(0.5,Math.round((cur+d)*10)/10);
    setActiveWorkout(p=>{ const exs=[...p.exercises]; exs[ei]={...exs[ei],weight:nw}; return {...p,exercises:exs}; });
    setWeightRaw(p=>({...p,[ei]:String(nw)})); setWeightErr(p=>({...p,[ei]:false}));
  };

  // ── Rep input ──────────────────────────────────────────────────────────────
  const handleRepChange=(ei,si,v)=>{
    const key=`${ei}-${si}`; setRepRaw(p=>({...p,[key]:v})); setRepErr(p=>({...p,[key]:false}));
    const n=parseInt(v); if(!isNaN(n)&&n>0) setActiveWorkout(p=>{ const exs=[...p.exercises]; const sets=[...exs[ei].sets]; sets[si]={...sets[si],reps:n}; exs[ei]={...exs[ei],sets}; return {...p,exercises:exs}; });
  };
  const handleRepBlur=(ei,si)=>{ const key=`${ei}-${si}`; const n=parseInt(repRaw[key]); setRepErr(p=>({...p,[key]:!repRaw[key]||isNaN(n)||n<1})); };

  // ── Toggle set ─────────────────────────────────────────────────────────────
  const toggleSet=(ei,si)=>{
    const wn=parseFloat(weightRaw[ei]);
    if(!weightRaw[ei]||isNaN(wn)||wn<=0){ setWeightErr(p=>({...p,[ei]:true})); return showToast("Please enter a valid weight before logging sets",true); }
    const key=`${ei}-${si}`; const rn=parseInt(repRaw[key]);
    if(!repRaw[key]||isNaN(rn)||rn<1){ setRepErr(p=>({...p,[key]:true})); return showToast("Minimum 1 rep per set — please enter a valid rep count",true); }
    setActiveWorkout(p=>{
      const exs=[...p.exercises]; const sets=[...exs[ei].sets]; const s={...sets[si]};
      const wasEmpty=!s.done&&!s.failed;
      if(wasEmpty){s.done=true;s.failed=false;} else if(s.done){s.done=false;s.failed=true;} else{s.done=false;s.failed=false;}
      sets[si]=s; exs[ei]={...exs[ei],sets};
      if(s.done) setTimeout(()=>setRestConfig({seconds:exs[ei].restSeconds||90}),0);
      return {...p,exercises:exs};
    });
  };

  // ── Finish ─────────────────────────────────────────────────────────────────
  const requestFinish=()=>askConfirm({title:"Finish Session?",message:"Ready to save this workout session?",confirmLabel:"Yes, Save It",danger:false,onConfirm:doFinish});
  const doFinish=()=>{
    closeConfirm();
    let hasErr=false; const nwe={},nre={};
    activeWorkout.exercises.forEach((ex,ei)=>{
      const wn=parseFloat(weightRaw[ei]); if(!weightRaw[ei]||isNaN(wn)||wn<=0){nwe[ei]=true;hasErr=true;}
      ex.sets.forEach((_,si)=>{ const key=`${ei}-${si}`; const rn=parseInt(repRaw[key]); if(!repRaw[key]||isNaN(rn)||rn<1){nre[key]=true;hasErr=true;} });
    });
    if(hasErr){ setWeightErr(nwe); setRepErr(nre); return showToast("Please fix all errors before finishing",true); }
    const session={id:Date.now(),timestamp:Date.now(),duration:timer,
      exercises:activeWorkout.exercises.map(ex=>({id:ex.id,name:ex.name,weight:ex.weight,targetSets:ex.targetSets,targetReps:ex.targetReps,sets:ex.sets}))};
    setSessions(p=>[session,...p]);
    // Progressive overload: only advance if all sets hit target reps or more
    setExercises(p=>p.map(e=>{
      const wex=activeWorkout.exercises.find(x=>x.id===e.id);
      if(!wex) return e;
      const allHitTarget=wex.sets.every(s=>s.done&&s.reps>=wex.targetReps);
      return {...e, lastWeight:allHitTarget?wex.weight+2.5:wex.weight};
    }));
    showToast("Session saved! 💪");
    setTimeout(()=>{ setWorkoutPhase("idle"); setTab("home"); },1500);
  };

  // ── Cancel ─────────────────────────────────────────────────────────────────
  const requestCancel=()=>askConfirm({title:"Cancel Session?",message:"Are you sure? Your progress will not be saved.",confirmLabel:"Yes, Cancel",danger:true,onConfirm:doCancel});
  const doCancel=()=>{ closeConfirm(); setWorkoutPhase("idle"); setActiveWorkout(null); setTab("home"); showToast("Session cancelled"); };

  // ── History ────────────────────────────────────────────────────────────────
  const deleteSession=id=>askConfirm({title:"Delete Session?",message:"This session will be permanently removed from your history.",confirmLabel:"Delete",danger:true,onConfirm:()=>{ setSessions(p=>p.filter(s=>s.id!==id)); closeConfirm(); showToast("Session deleted"); }});
  const clearAllHistory=()=>askConfirm({title:"Clear All History?",message:"This will permanently delete ALL session history. This cannot be undone.",confirmLabel:"Delete Everything",danger:true,onConfirm:()=>{ setSessions([]); closeConfirm(); showToast("All history cleared"); }});

  // ── Progress ───────────────────────────────────────────────────────────────
  const getProgressData=exId=>sessions.filter(s=>s.exercises.find(e=>e.id===exId)).map(s=>{const ex=s.exercises.find(e=>e.id===exId);return{x:s.timestamp,y:ex.weight};}).sort((a,b)=>a.x-b.x);
  const getMaxWeight=exId=>{ const pts=getProgressData(exId); return pts.length?Math.max(...pts.map(p=>p.y)):"--"; };

  if(!loaded) return <div style={{height:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#0a0a0f",fontFamily:"Barlow Condensed,sans-serif",fontSize:20,fontWeight:700,color:"#8888aa"}}>LOADING...</div>;

  return (
    <>
      <style>{styles}</style>
      <div className="app">

        {/* HEADER */}
        <div className="header">
          <div className="logo">IRON<span>LOG</span></div>
          <div style={{fontSize:11,color:"var(--text3)",fontWeight:600,letterSpacing:1}}>BARBELL TRACKER</div>
        </div>

        {/* STICKY WORKOUT BAR */}
        {workoutPhase==="active"&&(
          <div className="sticky-bar">
            <div>
              <div className="sticky-label">Session in progress</div>
              <div className="sticky-timer">{timer}</div>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:8}}>
              <div className="sticky-meta">
                <strong>{activeWorkout?.exercises.reduce((a,ex)=>a+ex.sets.filter(s=>s.done).length,0)} sets done</strong>
                {activeWorkout?.exercises.length} exercises
              </div>
              <button className="btn-cancel-workout" onClick={requestCancel}><Icon name="x" size={14}/> Cancel</button>
              <button className="btn-primary" style={{width:"auto",padding:"9px 14px",fontSize:14}} onClick={requestFinish}><Icon name="check" size={15}/> Finish</button>
            </div>
          </div>
        )}

        {/* NAV */}
        {workoutPhase==="idle"&&(
          <div className="nav">
            {[{id:"home",label:"Home",icon:"dumbbell"},{id:"workout",label:"Workout",icon:"plus"},{id:"logs",label:"Logs",icon:"history"},{id:"manage",label:"Manage",icon:"list"}]
              .map(n=>(
                <button key={n.id} className={`nav-btn ${tab===n.id?"active":""}`} onClick={()=>{ setTab(n.id); if(n.id==="workout") startSetup(); }}>
                  <Icon name={n.icon} size={13}/>{n.label}
                </button>
              ))}
          </div>
        )}

        {/* CONTENT */}
        <div className="content">

          {/* HOME */}
          {tab==="home"&&workoutPhase==="idle"&&(<>
            <div className="hero">
              <div className="hero-label">Ready to lift?</div>
              <div className="hero-title">LET'S<br/>GET STRONG</div>
              <div className="hero-sub">Progressive overload, every session.</div>
              <button className="btn-primary" onClick={startSetup}><Icon name="plus" size={18}/> Start Workout</button>
            </div>
            <div className="stats-row">
              <div className="stat-card"><div className="stat-val">{sessions.length}</div><div className="stat-label">Sessions</div></div>
              <div className="stat-card"><div className="stat-val">{exercises.length}</div><div className="stat-label">Exercises</div></div>
              <div className="stat-card"><div className="stat-val">{sessions.length>0?Math.max(...sessions.flatMap(s=>s.exercises.map(e=>e.weight)))+"kg":"--"}</div><div className="stat-label">Top Weight</div></div>
            </div>
            {sessions.length>0?(<>
              <div className="section-title">Recent Sessions</div>
              {sessions.slice(0,5).map(s=>{
                const{day,month}=formatDateShort(s.timestamp);
                return(<div key={s.id} className="session-card">
                  <div className="session-date-box"><div className="session-date-day">{day}</div><div className="session-date-mon">{month}</div></div>
                  <div className="session-info">
                    <div className="session-exercises">{s.exercises.map(e=>e.name).join(", ")}</div>
                    <div className="session-meta">{fmtDuration(s.duration)} · {s.exercises.length} exercises</div>
                  </div>
                </div>);
              })}
            </>):(
              <div className="empty-state"><div className="empty-icon">🏋️</div><div className="empty-title">No sessions yet</div><div className="empty-sub">Start your first workout to begin tracking</div></div>
            )}
          </>)}

          {/* SETUP */}
          {tab==="workout"&&workoutPhase==="setup"&&(<>
            <div style={{marginBottom:14}}>
              <div className="page-title">TODAY'S SESSION</div>
              <div style={{fontSize:13,color:"var(--text2)"}}>Tap to select · ✏️ to edit · ↕ to reorder</div>
            </div>
            <div className="ex-pick-list">
              {exercises.map((ex,idx)=>{
                const isSel=selectedExIds.includes(ex.id), isExp=expandedPickId===ex.id;
                return(
                  <div key={ex.id} className={`ex-pick-item ${isSel?"selected":""}`}>
                    <div className="ex-pick-main">
                      <div className="ex-pick-check" onClick={()=>toggleEx(ex.id)}>{isSel&&<Icon name="check" size={13}/>}</div>
                      <div className="ex-pick-name" onClick={()=>toggleEx(ex.id)}>{ex.name}</div>
                      <div className="ex-pick-right" onClick={()=>toggleEx(ex.id)}>
                        <div className="ex-pick-weight">{ex.lastWeight}kg</div>
                        {/* Show sets×reps inline — clean at a glance */}
                        <div className="ex-pick-unit">{ex.defaultSets??5}×{ex.defaultReps??5} · {fmtRest(ex.restSeconds)}</div>
                      </div>
                      <button className="ex-pick-toggle" onClick={()=>setExpandedPickId(isExp?null:ex.id)}><Icon name={isExp?"chevUp":"edit"} size={15}/></button>
                      <div className="ex-pick-reorder">
                        <button className="reorder-btn" disabled={idx===0} onClick={()=>moveEx(ex.id,-1)}><Icon name="chevUp" size={14}/></button>
                        <button className="reorder-btn" disabled={idx===exercises.length-1} onClick={()=>moveEx(ex.id,+1)}><Icon name="chevDown" size={14}/></button>
                      </div>
                    </div>
                    {isExp&&<EditPanel ex={ex} onUpdate={(f,v)=>updateExField(ex.id,f,v)} onDelete={()=>deleteExercise(ex.id)}/>}
                  </div>
                );
              })}
            </div>
            <button className="btn-secondary" style={{width:"100%",marginBottom:12}} onClick={()=>setShowAddEx(true)}><Icon name="plus" size={14}/> Add Custom Exercise</button>
            <button className="btn-primary" onClick={beginWorkout} style={{opacity:selectedExIds.length===0?.5:1}}>Begin Workout ({selectedExIds.length} exercises)</button>
            <button className="btn-secondary" style={{width:"100%",marginTop:10}} onClick={()=>{setWorkoutPhase("idle");setTab("home");}}>Cancel</button>
          </>)}

          {/* ACTIVE WORKOUT */}
          {workoutPhase==="active"&&activeWorkout&&(<>
            {activeWorkout.exercises.map((ex,ei)=>{
              const doneSets=ex.sets.filter(s=>s.done).length;
              const cols=gridCols(ex.targetSets);
              return(
                <div key={ex.id} className="exercise-block">
                  <div className="ex-block-header">
                    <div className="ex-block-name">{ex.name}</div>
                    {doneSets===ex.targetSets&&<span className="badge"><Icon name="check" size={10}/> Done</span>}
                  </div>
                  {/* Target shown cleanly below name */}
                  <div className="ex-block-meta">
                    {doneSets}/{ex.targetSets} sets · target <span>{ex.targetReps} reps</span> · <span>{ex.weight}kg</span>
                  </div>
                  <div className="weight-control">
                    <div className="weight-side"><button className="weight-btn" onClick={()=>stepWeight(ei,-1)}>−</button><div className="step-label">1 kg</div></div>
                    <div className="weight-center">
                      <input className={`weight-big-input ${weightErr[ei]?"err":""}`} inputMode="decimal"
                        value={weightRaw[ei]??""} onChange={e=>handleWeightChange(ei,e.target.value)}
                        onFocus={e=>e.target.select()} onBlur={()=>handleWeightBlur(ei)} placeholder="0"/>
                      <div className="weight-kg-label">KG</div>
                      {weightErr[ei]&&<div className="field-err">Please enter a valid weight</div>}
                    </div>
                    <div className="weight-side"><button className="weight-btn" onClick={()=>stepWeight(ei,+1)}>+</button><div className="step-label">1 kg</div></div>
                  </div>
                  {/* Dynamic sets grid */}
                  <div className="sets-grid" style={{gridTemplateColumns:`repeat(${cols},1fr)`}}>
                    {ex.sets.map((s,si)=>{
                      const key=`${ei}-${si}`, hasErr=repErr[key];
                      return(
                        <button key={si} className={`set-btn ${hasErr?"rep-err":s.done?"done":s.failed?"failed":""}`} onClick={()=>toggleSet(ei,si)}>
                          <input className="rep-input" inputMode="numeric"
                            value={repRaw[key]??""} onChange={e=>{e.stopPropagation();handleRepChange(ei,si,e.target.value);}}
                            onFocus={e=>{e.stopPropagation();e.target.select();}} onBlur={()=>handleRepBlur(ei,si)}
                            onClick={e=>e.stopPropagation()}
                            style={{color:hasErr?"var(--warning)":s.done?"var(--success)":s.failed?"var(--danger)":"var(--text)"}}/>
                          <span className="set-label">S{si+1}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            <div style={{height:20}}/>
          </>)}

          {/* LOGS */}
          {tab==="logs"&&workoutPhase==="idle"&&(<>
            <div className="page-title">LOGS</div>
            <div className="log-tabs">
              <button className={`log-tab ${logSubTab==="history"?"active":""}`} onClick={()=>setLogSubTab("history")}>Session History</button>
              <button className={`log-tab ${logSubTab==="progress"?"active":""}`} onClick={()=>setLogSubTab("progress")}>Progress Charts</button>
            </div>
            {logSubTab==="history"&&(<>
              {sessions.length===0?(
                <div className="empty-state"><div className="empty-icon">📋</div><div className="empty-title">No sessions logged</div><div className="empty-sub">Complete a workout to see history here</div></div>
              ):(<>
                {sessions.map(s=>(
                  <div key={s.id} className="history-session">
                    <div className="history-session-header">
                      <div className="history-session-header-info" onClick={()=>setExpandedSession(expandedSession===s.id?null:s.id)}>
                        <div className="history-date">{formatDate(s.timestamp)} · {fmtDuration(s.duration)}</div>
                        <div className="history-ex-tags">{s.exercises.map(e=><span key={e.id} className="history-tag">{e.name}</span>)}</div>
                      </div>
                      <button className="history-delete-btn" onClick={()=>deleteSession(s.id)}><Icon name="trash" size={15}/></button>
                      <div className="history-chevron" onClick={()=>setExpandedSession(expandedSession===s.id?null:s.id)}><Icon name={expandedSession===s.id?"chevLeft":"chevRight"} size={16}/></div>
                    </div>
                    {expandedSession===s.id&&(
                      <div className="history-detail">
                        {s.exercises.map(ex=>(
                          <div key={ex.id} className="history-ex-row">
                            {/* Show target if available */}
                            <div className="history-ex-name">
                              {ex.name} — {ex.weight}kg
                              {ex.targetSets&&<span style={{color:"var(--text3)",fontWeight:400,fontSize:12}}> ({ex.targetSets}×{ex.targetReps})</span>}
                            </div>
                            <div className="history-sets">
                              {ex.sets.map((st,i)=><span key={i} className={`history-set-pill ${st.done?"done":st.failed?"failed":""}`}>S{i+1}: {st.reps}r</span>)}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                <button className="btn-clear-history" onClick={clearAllHistory}><Icon name="trash" size={15}/> Clear All History</button>
              </>)}
            </>)}
            {logSubTab==="progress"&&(<>
              <div className="progress-tabs">
                {exercises.map(ex=><button key={ex.id} className={`progress-tab ${progressEx===ex.id?"active":""}`} onClick={()=>setProgressEx(ex.id)}>{ex.name}</button>)}
              </div>
              {progressEx&&(()=>{
                const ex=exercises.find(e=>e.id===progressEx), data=getProgressData(progressEx);
                return(
                  <div className="chart-container">
                    <div className="chart-title">{ex?.name}</div>
                    <div className="chart-sub">{data.length} sessions · Max: {getMaxWeight(progressEx)}kg · Current: {ex?.lastWeight}kg · {ex?.defaultSets??5}×{ex?.defaultReps??5}</div>
                    <LineChart data={data}/>
                  </div>
                );
              })()}
            </>)}
          </>)}

          {/* MANAGE */}
          {tab==="manage"&&workoutPhase==="idle"&&(<>
            <div className="page-title">MANAGE EXERCISES</div>
            <div className="manage-ex-list">
              {exercises.map((ex,idx)=>{
                const isExp=expandedManageId===ex.id;
                return(
                  <div key={ex.id} className="manage-ex-card">
                    <div className="manage-ex-header">
                      <div className="manage-ex-name">{ex.name}</div>
                      <div className="manage-ex-meta">
                        <div className="manage-ex-weight">{ex.lastWeight}kg</div>
                        {/* sets×reps + rest on one tidy line */}
                        <div className="manage-ex-sub">{ex.defaultSets??5}×{ex.defaultReps??5} · {fmtRest(ex.restSeconds)}</div>
                      </div>
                      <button className="ex-pick-toggle" style={{marginLeft:4}} onClick={()=>setExpandedManageId(isExp?null:ex.id)}><Icon name={isExp?"chevUp":"edit"} size={16}/></button>
                      <div style={{display:"flex",flexDirection:"column",gap:2}}>
                        <button className="reorder-btn" disabled={idx===0} onClick={()=>moveEx(ex.id,-1)}><Icon name="chevUp" size={15}/></button>
                        <button className="reorder-btn" disabled={idx===exercises.length-1} onClick={()=>moveEx(ex.id,+1)}><Icon name="chevDown" size={15}/></button>
                      </div>
                    </div>
                    {isExp&&<EditPanel ex={ex} onUpdate={(f,v)=>updateExField(ex.id,f,v)} onDelete={()=>deleteExercise(ex.id)}/>}
                  </div>
                );
              })}
            </div>
            <button className="btn-secondary" style={{width:"100%",marginTop:14}} onClick={()=>setShowAddEx(true)}><Icon name="plus" size={14}/> Add New Exercise</button>
          </>)}

        </div>

        {/* ADD EXERCISE MODAL */}
        {showAddEx&&(
          <div className="modal-overlay" onClick={()=>setShowAddEx(false)}>
            <div className="modal" onClick={e=>e.stopPropagation()}>
              <div className="modal-title">Add Exercise</div>
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                <input className="input" placeholder="Exercise name (e.g. Romanian Deadlift)" value={newExName} onChange={e=>setNewExName(e.target.value)}/>
                <input className="input" placeholder="Starting weight (kg)" inputMode="decimal" value={newExWeight} onChange={e=>setNewExWeight(e.target.value)}/>
                <div style={{fontSize:12,color:"var(--text3)",paddingLeft:2}}>Sets × reps can be configured in Manage after adding.</div>
                <button className="btn-primary" onClick={addExercise} style={{marginTop:4}}><Icon name="plus" size={16}/> Add to Library</button>
                <button className="btn-secondary" onClick={()=>setShowAddEx(false)}>Cancel</button>
              </div>
            </div>
          </div>
        )}

        {/* REST TIMER */}
        {restConfig&&<RestTimer initialSeconds={restConfig.seconds} onDone={()=>setRestConfig(null)}/>}

        {/* CONFIRM */}
        {confirm&&<ConfirmDialog title={confirm.title} message={confirm.message} confirmLabel={confirm.confirmLabel} confirmDanger={confirm.danger} onConfirm={confirm.onConfirm} onCancel={closeConfirm}/>}

        {/* TOAST */}
        {toast&&<div className={`toast ${toastWarn?"warn":""}`}>{toast}</div>}
      </div>
    </>
  );
}
