import './index.css'
import { useState, useEffect, useRef } from "react";

// ─── Storage ──────────────────────────────────────────────────────────────────
const STORAGE_KEYS = { exercises: "bb5x5-exercises", sessions: "bb5x5-sessions" };
async function loadData(key) {
  try { const r = await window.storage.get(key); return r ? JSON.parse(r.value) : null; }
  catch { return null; }
}
async function saveData(key, value) {
  try { await window.storage.set(key, JSON.stringify(value)); } catch {}
}

const DEFAULT_EXERCISES = [
  { id: "squat", name: "Squat", lastWeight: 60 },
  { id: "bench", name: "Bench Press", lastWeight: 50 },
  { id: "row", name: "Barbell Row", lastWeight: 45 },
  { id: "ohp", name: "Overhead Press", lastWeight: 35 },
  { id: "deadlift", name: "Deadlift", lastWeight: 80 },
];

const REST_SECONDS = 90;

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icon = ({ name, size = 18 }) => {
  const icons = {
    plus:      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    check:     <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>,
    trash:     <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>,
    chevLeft:  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>,
    chevRight: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"/></svg>,
    chart:     <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
    dumbbell:  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 5v14M18 5v14M2 8h4M18 8h4M2 16h4M18 16h4"/></svg>,
    history:   <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="12 8 12 12 14 14"/><path d="M3.05 11a9 9 0 1 0 .5-4H1"/><polyline points="1 3 1 7 5 7"/></svg>,
    skip:      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>,
  };
  return icons[name] || null;
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;600;700;800;900&family=Barlow:wght@300;400;500;600&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg: #0a0a0f; --bg2: #111118; --bg3: #1a1a24;
    --surface: #1e1e2a; --surface2: #252533; --border: #2a2a3a;
    --accent: #e8ff47; --text: #f0f0f8; --text2: #8888aa; --text3: #55556a;
    --success: #4ade80; --danger: #ff4757; --r: 10px; --r2: 16px;
  }
  body { background: var(--bg); color: var(--text); font-family: 'Barlow', sans-serif; }

  .app { max-width: 480px; margin: 0 auto; height: 100vh; display: flex; flex-direction: column; overflow: hidden; }

  /* ── STICKY BAR ── */
  .sticky-bar {
    background: var(--bg2); border-bottom: 1px solid var(--border);
    padding: 10px 16px; display: flex; align-items: center; justify-content: space-between;
    flex-shrink: 0; z-index: 20;
  }
  .sticky-label { font-size: 10px; color: var(--text3); font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; margin-bottom: 1px; }
  .sticky-timer { font-family: 'Barlow Condensed', sans-serif; font-size: 34px; font-weight: 900; color: var(--accent); letter-spacing: 3px; line-height: 1; }
  .sticky-meta { font-family: 'Barlow Condensed', sans-serif; font-size: 13px; color: var(--text2); text-align: right; line-height: 1.4; }
  .sticky-meta strong { color: var(--text); font-weight: 700; display: block; }

  /* ── REST OVERLAY ── */
  .rest-overlay {
    position: fixed; inset: 0; background: rgba(5,5,10,0.92);
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    z-index: 100; animation: fadeIn 0.2s ease;
  }
  .rest-label { font-family: 'Barlow Condensed', sans-serif; font-size: 13px; font-weight: 700; letter-spacing: 3px; text-transform: uppercase; color: var(--text2); margin-bottom: 10px; }
  .rest-circle { position: relative; width: 200px; height: 200px; margin-bottom: 20px; }
  .rest-circle svg { position: absolute; top: 0; left: 0; transform: rotate(-90deg); }
  .rest-num { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
  .rest-seconds { font-family: 'Barlow Condensed', sans-serif; font-size: 74px; font-weight: 900; line-height: 1; }
  .rest-unit { font-size: 12px; color: var(--text2); font-weight: 600; letter-spacing: 1px; text-transform: uppercase; }
  .rest-msg { font-family: 'Barlow Condensed', sans-serif; font-size: 17px; color: var(--text2); margin-bottom: 30px; letter-spacing: 1px; min-height: 24px; }
  .rest-skip {
    background: var(--surface2); border: 1px solid var(--border); color: var(--text2);
    border-radius: 100px; padding: 12px 28px;
    font-family: 'Barlow Condensed', sans-serif; font-size: 15px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;
    cursor: pointer; transition: all 0.15s; display: flex; align-items: center; gap: 8px;
  }
  .rest-skip:hover { color: var(--text); border-color: var(--text3); }
  .rest-go {
    background: var(--accent); border: none; color: #0a0a0f;
    border-radius: 100px; padding: 16px 40px;
    font-family: 'Barlow Condensed', sans-serif; font-size: 20px; font-weight: 900; letter-spacing: 1px; text-transform: uppercase;
    cursor: pointer; display: flex; align-items: center; gap: 8px;
    animation: pulse 1s ease infinite;
  }
  @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.04)} }

  /* ── HEADER / NAV ── */
  .header { padding: 14px 20px 0; display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; }
  .logo { font-family: 'Barlow Condensed', sans-serif; font-weight: 900; font-size: 26px; color: var(--text); }
  .logo span { color: var(--accent); }
  .nav { display: flex; gap: 4px; padding: 10px 16px; border-bottom: 1px solid var(--border); flex-shrink: 0; }
  .nav-btn {
    flex: 1; background: none; border: 1px solid transparent; color: var(--text2);
    padding: 7px 4px; border-radius: var(--r);
    font-family: 'Barlow Condensed', sans-serif; font-size: 12px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;
    cursor: pointer; transition: all 0.2s; display: flex; align-items: center; justify-content: center; gap: 4px;
  }
  .nav-btn:hover { color: var(--text); }
  .nav-btn.active { background: var(--surface); color: var(--accent); border-color: var(--border); }

  .content { flex: 1; overflow-y: auto; padding: 16px 20px 40px; }

  /* ── HOME ── */
  .hero {
    background: linear-gradient(135deg, var(--surface) 0%, var(--bg3) 100%);
    border: 1px solid var(--border); border-radius: var(--r2); padding: 22px; margin-bottom: 14px; position: relative; overflow: hidden;
  }
  .hero::before { content:''; position:absolute; top:-40px; right:-40px; width:150px; height:150px; background:radial-gradient(circle,rgba(232,255,71,0.07) 0%,transparent 70%); pointer-events:none; }
  .hero-label { font-family:'Barlow Condensed',sans-serif; font-size:11px; font-weight:700; letter-spacing:2px; text-transform:uppercase; color:var(--accent); margin-bottom:4px; }
  .hero-title { font-family:'Barlow Condensed',sans-serif; font-size:34px; font-weight:900; line-height:1; margin-bottom:4px; }
  .hero-sub { font-size:13px; color:var(--text2); margin-bottom:16px; }

  .btn-primary {
    width:100%; background:var(--accent); color:#0a0a0f; border:none; border-radius:var(--r); padding:13px;
    font-family:'Barlow Condensed',sans-serif; font-size:17px; font-weight:800; letter-spacing:1px; text-transform:uppercase;
    cursor:pointer; transition:all 0.15s; display:flex; align-items:center; justify-content:center; gap:8px;
  }
  .btn-primary:hover { background:#d4eb30; transform:translateY(-1px); }

  .btn-secondary {
    background:var(--surface2); color:var(--text); border:1px solid var(--border); border-radius:var(--r); padding:10px 16px;
    font-family:'Barlow Condensed',sans-serif; font-size:14px; font-weight:700; letter-spacing:.5px; text-transform:uppercase;
    cursor:pointer; transition:all 0.15s; display:flex; align-items:center; justify-content:center; gap:6px;
  }
  .btn-secondary:hover { background:var(--surface); }

  .btn-danger {
    background:rgba(255,71,87,.1); color:var(--danger); border:1px solid rgba(255,71,87,.2);
    border-radius:var(--r); padding:7px 11px; font-size:13px; cursor:pointer; transition:all 0.15s;
    display:flex; align-items:center; justify-content:center; gap:5px;
  }
  .btn-danger:hover { background:rgba(255,71,87,.2); }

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

  /* ── EXERCISE PICKER ── */
  .ex-pick-list { display:flex; flex-direction:column; gap:8px; margin-bottom:14px; }
  .ex-pick-item { background:var(--surface); border:1px solid var(--border); border-radius:var(--r); padding:12px 14px; display:flex; align-items:center; gap:12px; cursor:pointer; transition:all 0.15s; }
  .ex-pick-item:hover { border-color:var(--text3); }
  .ex-pick-item.selected { border-color:var(--accent); background:rgba(232,255,71,0.04); }
  .ex-pick-check { width:22px; height:22px; border-radius:50%; border:2px solid var(--border); display:flex; align-items:center; justify-content:center; transition:all 0.15s; flex-shrink:0; }
  .ex-pick-item.selected .ex-pick-check { background:var(--accent); border-color:var(--accent); color:#0a0a0f; }
  .ex-pick-name { flex:1; font-weight:600; }
  .ex-pick-weight { font-family:'Barlow Condensed',sans-serif; font-size:17px; font-weight:700; color:var(--accent); }
  .ex-pick-unit { font-size:11px; color:var(--text2); }

  .input { background:var(--bg3); border:1px solid var(--border); border-radius:8px; padding:10px 12px; color:var(--text); font-family:'Barlow',sans-serif; font-size:14px; outline:none; transition:border-color 0.15s; width:100%; }
  .input:focus { border-color:var(--accent); }
  .input::placeholder { color:var(--text3); }

  /* ── EXERCISE BLOCK ── */
  .exercise-block { background:var(--surface); border:1px solid var(--border); border-radius:var(--r2); padding:16px; margin-bottom:12px; }
  .ex-block-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; }
  .ex-block-name { font-family:'Barlow Condensed',sans-serif; font-size:22px; font-weight:800; }
  .ex-block-meta { font-family:'Barlow Condensed',sans-serif; font-size:13px; color:var(--text2); }
  .ex-block-meta span { color:var(--accent); font-weight:700; }

  /* Weight control */
  .weight-control { display:flex; align-items:center; gap:8px; background:var(--bg3); border-radius:var(--r); padding:8px 10px; margin-bottom:12px; }
  .weight-side { display:flex; flex-direction:column; align-items:center; gap:2px; }
  .weight-btn { width:38px; height:38px; background:var(--surface2); border:1px solid var(--border); border-radius:8px; color:var(--text); font-size:22px; font-weight:300; cursor:pointer; display:flex; align-items:center; justify-content:center; transition:all 0.1s; }
  .weight-btn:hover { background:var(--surface); color:var(--accent); border-color:var(--accent); }
  .step-label { font-size:9px; color:var(--text3); letter-spacing:.5px; text-transform:uppercase; }
  .weight-center { flex:1; display:flex; flex-direction:column; align-items:center; }
  .weight-input {
    background:transparent; border:none; border-bottom:2px solid var(--border); color:var(--text);
    font-family:'Barlow Condensed',sans-serif; font-size:42px; font-weight:900;
    text-align:center; outline:none; width:110px; transition:border-color 0.15s;
    -moz-appearance:textfield;
  }
  .weight-input:focus { border-bottom-color:var(--accent); }
  .weight-input::-webkit-outer-spin-button, .weight-input::-webkit-inner-spin-button { -webkit-appearance:none; }
  .weight-kg { font-family:'Barlow Condensed',sans-serif; font-size:13px; color:var(--text2); margin-top:2px; letter-spacing:1px; }

  /* Sets */
  .sets-grid { display:grid; grid-template-columns:repeat(5,1fr); gap:8px; }
  .set-btn {
    aspect-ratio:1; border-radius:10px; border:2px solid var(--border); background:var(--bg3);
    color:var(--text2); font-family:'Barlow Condensed',sans-serif; font-size:16px; font-weight:700;
    cursor:pointer; transition:all 0.15s; display:flex; align-items:center; justify-content:center; flex-direction:column; gap:2px;
  }
  .set-btn:hover { border-color:var(--accent); color:var(--accent); }
  .set-btn.done { background:rgba(74,222,128,.1); border-color:var(--success); color:var(--success); }
  .set-btn.failed { background:rgba(255,71,87,.1); border-color:var(--danger); color:var(--danger); }
  .set-label { font-size:9px; color:var(--text3); letter-spacing:.5px; text-transform:uppercase; }
  .rep-input {
    width:100%; background:transparent; border:none; color:inherit;
    font-family:'Barlow Condensed',sans-serif; font-size:20px; font-weight:700;
    text-align:center; outline:none; padding:0; -moz-appearance:textfield;
  }
  .rep-input::-webkit-outer-spin-button, .rep-input::-webkit-inner-spin-button { -webkit-appearance:none; }

  .badge { display:inline-flex; align-items:center; gap:4px; background:rgba(74,222,128,.1); color:var(--success); border-radius:4px; padding:2px 8px; font-size:11px; font-weight:700; letter-spacing:.5px; text-transform:uppercase; }

  /* ── HISTORY ── */
  .history-session { background:var(--surface); border:1px solid var(--border); border-radius:var(--r2); margin-bottom:10px; overflow:hidden; }
  .history-session-header { padding:12px 14px; display:flex; align-items:center; justify-content:space-between; cursor:pointer; transition:background 0.15s; }
  .history-session-header:hover { background:var(--surface2); }
  .history-date { font-family:'Barlow Condensed',sans-serif; font-size:14px; font-weight:700; }
  .history-ex-tags { display:flex; flex-wrap:wrap; gap:4px; margin-top:4px; }
  .history-tag { background:var(--bg3); border-radius:4px; padding:2px 7px; font-size:11px; color:var(--text2); }
  .history-detail { padding:0 14px 12px; border-top:1px solid var(--border); }
  .history-ex-row { padding:9px 0; border-bottom:1px solid var(--border); }
  .history-ex-row:last-child { border-bottom:none; }
  .history-ex-name { font-family:'Barlow Condensed',sans-serif; font-size:14px; font-weight:700; margin-bottom:5px; }
  .history-sets { display:flex; gap:5px; flex-wrap:wrap; }
  .history-set-pill { background:var(--bg3); border-radius:5px; padding:3px 8px; font-size:12px; color:var(--text2); }
  .history-set-pill.done { background:rgba(74,222,128,.1); color:var(--success); }
  .history-set-pill.failed { background:rgba(255,71,87,.08); color:var(--danger); }

  /* ── PROGRESS ── */
  .progress-tabs { display:flex; gap:6px; margin-bottom:12px; flex-wrap:wrap; }
  .progress-tab { background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:5px 12px; font-family:'Barlow Condensed',sans-serif; font-size:12px; font-weight:700; letter-spacing:.5px; color:var(--text2); cursor:pointer; transition:all 0.15s; }
  .progress-tab.active { background:var(--accent); color:#0a0a0f; border-color:var(--accent); }
  .chart-container { background:var(--surface); border:1px solid var(--border); border-radius:var(--r2); padding:16px; margin-bottom:12px; }
  .chart-title { font-family:'Barlow Condensed',sans-serif; font-size:20px; font-weight:800; margin-bottom:2px; }
  .chart-sub { font-size:12px; color:var(--text2); margin-bottom:12px; }
  .manage-list { display:flex; flex-direction:column; gap:8px; }
  .manage-item { background:var(--surface); border:1px solid var(--border); border-radius:var(--r); padding:11px 14px; display:flex; align-items:center; gap:10px; }
  .manage-name { flex:1; font-weight:600; }
  .manage-weight { font-family:'Barlow Condensed',sans-serif; font-size:17px; font-weight:700; color:var(--accent); }
  .divider { height:1px; background:var(--border); margin:14px 0; }

  .empty-state { text-align:center; padding:40px 20px; color:var(--text2); }
  .empty-icon { font-size:38px; margin-bottom:10px; opacity:.5; }
  .empty-title { font-family:'Barlow Condensed',sans-serif; font-size:20px; font-weight:700; margin-bottom:5px; }
  .empty-sub { font-size:13px; }

  .toast { position:fixed; bottom:28px; left:50%; transform:translateX(-50%); background:var(--success); color:#0a0a0f; padding:9px 18px; border-radius:100px; font-family:'Barlow Condensed',sans-serif; font-size:15px; font-weight:700; z-index:200; animation:toastIn .2s ease; white-space:nowrap; }
  @keyframes toastIn { from{opacity:0;transform:translateX(-50%) translateY(10px)} to{opacity:1;transform:translateX(-50%) translateY(0)} }
  @keyframes fadeIn { from{opacity:0} to{opacity:1} }

  .modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,.7); display:flex; align-items:flex-end; justify-content:center; z-index:50; animation:fadeIn .2s ease; }
  .modal { background:var(--bg2); border:1px solid var(--border); border-radius:20px 20px 0 0; padding:22px 20px 38px; width:100%; max-width:480px; animation:slideUp .25s ease; }
  @keyframes slideUp { from{transform:translateY(40px);opacity:0} to{transform:translateY(0);opacity:1} }
  .modal-title { font-family:'Barlow Condensed',sans-serif; font-size:22px; font-weight:800; margin-bottom:14px; }
`;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const formatDate = ts => new Date(ts).toLocaleDateString("en-GB", { weekday:"short", day:"numeric", month:"short", year:"numeric" });
const formatDateShort = ts => { const d=new Date(ts); return { day:d.getDate(), month:d.toLocaleString("default",{month:"short"}) }; };
const elapsedStr = start => { const s=Math.floor((Date.now()-start)/1000); return `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`; };

// ─── Line Chart ───────────────────────────────────────────────────────────────
const LineChart = ({ data }) => {
  if (data.length < 2) return <div style={{height:130,display:"flex",alignItems:"center",justifyContent:"center",color:"var(--text3)",fontSize:13}}>Not enough data yet</div>;
  const W=400,H=120,P={t:8,r:8,b:26,l:36};
  const xs=data.map(d=>d.x), ys=data.map(d=>d.y);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys)*.92,maxY=Math.max(...ys)*1.08;
  const px=x=>P.l+((x-minX)/(maxX-minX||1))*(W-P.l-P.r);
  const py=y=>P.t+(1-(y-minY)/(maxY-minY||1))*(H-P.t-P.b);
  const pts=data.map(d=>`${px(d.x)},${py(d.y)}`).join(" ");
  const area=`M${px(xs[0])},${py(ys[0])} `+data.map(d=>`L${px(d.x)},${py(d.y)}`).join(" ")+` L${px(xs[xs.length-1])},${H-P.b} L${px(xs[0])},${H-P.b} Z`;
  const ticks=[minY,(minY+maxY)/2,maxY].map(v=>Math.round(v));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{width:"100%",height:130}}>
      {ticks.map(v=>(
        <g key={v}>
          <line x1={P.l} y1={py(v)} x2={W-P.r} y2={py(v)} stroke="#2a2a3a" strokeWidth="1"/>
          <text x={P.l-4} y={py(v)+4} textAnchor="end" fill="#55556a" fontSize="9" fontFamily="Barlow,sans-serif">{v}</text>
        </g>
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
const RestTimer = ({ onDone }) => {
  const [rem, setRem] = useState(REST_SECONDS);
  const R=85, C=2*Math.PI*R;
  const color = rem<=15?"#ff4757":rem<=30?"#ff6b35":"#e8ff47";
  const dashOffset = C*(1-rem/REST_SECONDS);
  const mins=Math.floor(rem/60), secs=rem%60;

  useEffect(()=>{
    if(rem<=0){onDone();return;}
    const id=setTimeout(()=>setRem(r=>r-1),1000);
    return ()=>clearTimeout(id);
  },[rem]);

  const msg = rem>60?"Take it easy 💪":rem>30?"Almost there...":rem>0?"Get ready! ⚡":"";

  return (
    <div className="rest-overlay">
      <div className="rest-label">Rest Timer</div>
      <div className="rest-circle">
        <svg width="200" height="200" viewBox="0 0 200 200">
          <circle cx="100" cy="100" r={R} fill="none" stroke="#1e1e2a" strokeWidth="14"/>
          <circle cx="100" cy="100" r={R} fill="none" stroke={color} strokeWidth="14"
            strokeDasharray={C} strokeDashoffset={dashOffset} strokeLinecap="round"
            style={{transition:"stroke-dashoffset 1s linear, stroke 0.5s",transform:"rotate(-90deg)",transformOrigin:"center"}}
          />
        </svg>
        <div className="rest-num">
          <div className="rest-seconds" style={{color}}>
            {mins>0?`${mins}:${String(secs).padStart(2,"0")}`:secs}
          </div>
          <div className="rest-unit">{mins>0?"min":"sec"}</div>
        </div>
      </div>
      <div className="rest-msg">{msg}</div>
      {rem>0 ? (
        <button className="rest-skip" onClick={onDone}><Icon name="skip" size={14}/> Skip Rest</button>
      ) : (
        <button className="rest-go" onClick={onDone}><Icon name="check" size={18}/> Let's Go!</button>
      )}
    </div>
  );
};

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("home");
  const [exercises, setExercises] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [workoutPhase, setWorkoutPhase] = useState("idle"); // idle | setup | active
  const [selectedExIds, setSelectedExIds] = useState([]);
  const [activeWorkout, setActiveWorkout] = useState(null);
  const [timer, setTimer] = useState("00:00");
  const [showRest, setShowRest] = useState(false);
  const [toast, setToast] = useState(null);
  const [expandedSession, setExpandedSession] = useState(null);
  const [progressEx, setProgressEx] = useState(null);
  const [newExName, setNewExName] = useState("");
  const [newExWeight, setNewExWeight] = useState("");
  const [showAddEx, setShowAddEx] = useState(false);

  useEffect(()=>{
    (async()=>{
      const ex=await loadData(STORAGE_KEYS.exercises);
      const sess=await loadData(STORAGE_KEYS.sessions);
      setExercises(ex||DEFAULT_EXERCISES);
      setSessions(sess||[]);
      setLoaded(true);
    })();
  },[]);

  useEffect(()=>{if(loaded)saveData(STORAGE_KEYS.exercises,exercises);},[exercises,loaded]);
  useEffect(()=>{if(loaded)saveData(STORAGE_KEYS.sessions,sessions);},[sessions,loaded]);

  useEffect(()=>{
    if(workoutPhase!=="active")return;
    const id=setInterval(()=>setTimer(elapsedStr(activeWorkout.startTime)),1000);
    return ()=>clearInterval(id);
  },[workoutPhase,activeWorkout]);

  useEffect(()=>{ if(exercises.length>0&&!progressEx)setProgressEx(exercises[0].id); },[exercises]);

  const showToast=msg=>{setToast(msg);setTimeout(()=>setToast(null),2000);};

  const startSetup=()=>{setSelectedExIds(exercises.map(e=>e.id));setWorkoutPhase("setup");setTab("workout");};
  const toggleEx=id=>setSelectedExIds(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);

  const beginWorkout=()=>{
    if(selectedExIds.length===0)return showToast("Select at least one exercise");
    const wExs=selectedExIds.map(id=>exercises.find(e=>e.id===id)).filter(Boolean)
      .map(e=>({id:e.id,name:e.name,weight:e.lastWeight,sets:Array(5).fill(null).map(()=>({reps:5,done:false,failed:false}))}));
    setActiveWorkout({startTime:Date.now(),exercises:wExs});
    setWorkoutPhase("active");
  };

  const updateWeight=(exIdx,delta)=>{
    setActiveWorkout(prev=>{
      const exs=[...prev.exercises];
      exs[exIdx]={...exs[exIdx],weight:Math.max(0,Math.round((exs[exIdx].weight+delta)*10)/10)};
      return {...prev,exercises:exs};
    });
  };

  const setWeightDirect=(exIdx,val)=>{
    const num=parseFloat(val);
    if(isNaN(num)||num<0)return;
    setActiveWorkout(prev=>{
      const exs=[...prev.exercises];
      exs[exIdx]={...exs[exIdx],weight:num};
      return {...prev,exercises:exs};
    });
  };

  const toggleSet=(exIdx,setIdx)=>{
    setActiveWorkout(prev=>{
      const exs=[...prev.exercises];
      const sets=[...exs[exIdx].sets];
      const s={...sets[setIdx]};
      const wasEmpty=!s.done&&!s.failed;
      if(wasEmpty){s.done=true;s.failed=false;}
      else if(s.done){s.done=false;s.failed=true;}
      else{s.done=false;s.failed=false;}
      sets[setIdx]=s;
      exs[exIdx]={...exs[exIdx],sets};
      // Trigger rest timer when completing a set
      if(s.done) setTimeout(()=>setShowRest(true),0);
      return {...prev,exercises:exs};
    });
  };

  const updateReps=(exIdx,setIdx,val)=>{
    setActiveWorkout(prev=>{
      const exs=[...prev.exercises];
      const sets=[...exs[exIdx].sets];
      sets[setIdx]={...sets[setIdx],reps:parseInt(val)||0};
      exs[exIdx]={...exs[exIdx],sets};
      return {...prev,exercises:exs};
    });
  };

  const finishWorkout=()=>{
    const session={id:Date.now(),timestamp:Date.now(),duration:timer,
      exercises:activeWorkout.exercises.map(ex=>({id:ex.id,name:ex.name,weight:ex.weight,sets:ex.sets}))};
    setSessions(prev=>[session,...prev]);
    setExercises(prev=>prev.map(e=>{
      const wex=activeWorkout.exercises.find(x=>x.id===e.id);
      if(!wex)return e;
      return {...e,lastWeight:wex.sets.every(s=>s.done)?wex.weight+2.5:wex.weight};
    }));
    showToast("Session saved! 💪");
    setTimeout(()=>{setWorkoutPhase("idle");setTab("home");},1500);
  };

  const addExercise=()=>{
    if(!newExName.trim())return;
    const ex={id:Date.now().toString(),name:newExName.trim(),lastWeight:parseFloat(newExWeight)||20};
    setExercises(prev=>[...prev,ex]);
    setNewExName("");setNewExWeight("");setShowAddEx(false);
    showToast(`${ex.name} added`);
  };

  const deleteExercise=id=>setExercises(prev=>prev.filter(e=>e.id!==id));

  const getProgressData=exId=>sessions
    .filter(s=>s.exercises.find(e=>e.id===exId))
    .map(s=>{const ex=s.exercises.find(e=>e.id===exId);return{x:s.timestamp,y:ex.weight};})
    .sort((a,b)=>a.x-b.x);

  const getMaxWeight=exId=>{const pts=getProgressData(exId);return pts.length?Math.max(...pts.map(p=>p.y)):"--";};

  if(!loaded) return(
    <div style={{height:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#0a0a0f",fontFamily:"Barlow Condensed,sans-serif",fontSize:20,fontWeight:700,color:"#8888aa"}}>
      LOADING...
    </div>
  );

  return (
    <>
      <style>{styles}</style>
      <div className="app">

        {/* HEADER */}
        <div className="header">
          <div className="logo">IRON<span>LOG</span></div>
          <div style={{fontSize:11,color:"var(--text3)",fontWeight:600,letterSpacing:1}}>5×5 TRACKER</div>
        </div>

        {/* STICKY WORKOUT TIMER BAR */}
        {workoutPhase==="active" && (
          <div className="sticky-bar">
            <div>
              <div className="sticky-label">Session in progress</div>
              <div className="sticky-timer">{timer}</div>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <div className="sticky-meta">
                <strong>{activeWorkout?.exercises.reduce((a,ex)=>a+ex.sets.filter(s=>s.done).length,0)} sets done</strong>
                {activeWorkout?.exercises.length} exercises
              </div>
              <button className="btn-primary" style={{width:"auto",padding:"9px 16px",fontSize:14}} onClick={finishWorkout}>
                <Icon name="check" size={15}/> Finish
              </button>
            </div>
          </div>
        )}

        {/* NAV */}
        {workoutPhase==="idle" && (
          <div className="nav">
            {[{id:"home",label:"Home",icon:"dumbbell"},{id:"workout",label:"Workout",icon:"plus"},{id:"history",label:"History",icon:"history"},{id:"progress",label:"Progress",icon:"chart"}]
              .map(n=>(
                <button key={n.id} className={`nav-btn ${tab===n.id?"active":""}`}
                  onClick={()=>{setTab(n.id);if(n.id==="workout")setWorkoutPhase("setup");}}>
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
              <div className="stat-card">
                <div className="stat-val">{sessions.length>0?Math.max(...sessions.flatMap(s=>s.exercises.map(e=>e.weight)))+"kg":"--"}</div>
                <div className="stat-label">Top Weight</div>
              </div>
            </div>
            {sessions.length>0?(<>
              <div className="section-title">Recent Sessions</div>
              {sessions.slice(0,5).map(s=>{
                const{day,month}=formatDateShort(s.timestamp);
                return(<div key={s.id} className="session-card">
                  <div className="session-date-box"><div className="session-date-day">{day}</div><div className="session-date-mon">{month}</div></div>
                  <div className="session-info">
                    <div className="session-exercises">{s.exercises.map(e=>e.name).join(", ")}</div>
                    <div className="session-meta">{s.duration} · {s.exercises.length} exercises</div>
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
              <div style={{fontFamily:"Barlow Condensed",fontSize:24,fontWeight:900,marginBottom:2}}>TODAY'S SESSION</div>
              <div style={{fontSize:13,color:"var(--text2)"}}>Choose what to train today</div>
            </div>
            <div className="ex-pick-list">
              {exercises.map(ex=>(
                <div key={ex.id} className={`ex-pick-item ${selectedExIds.includes(ex.id)?"selected":""}`} onClick={()=>toggleEx(ex.id)}>
                  <div className="ex-pick-check">{selectedExIds.includes(ex.id)&&<Icon name="check" size={13}/>}</div>
                  <div className="ex-pick-name">{ex.name}</div>
                  <div><div className="ex-pick-weight">{ex.lastWeight}</div><div className="ex-pick-unit">kg suggested</div></div>
                </div>
              ))}
            </div>
            <button className="btn-secondary" style={{width:"100%",marginBottom:12}} onClick={()=>setShowAddEx(true)}><Icon name="plus" size={14}/> Add Custom Exercise</button>
            <button className="btn-primary" onClick={beginWorkout} style={{opacity:selectedExIds.length===0?.5:1}}>Begin Workout ({selectedExIds.length} exercises)</button>
            <button className="btn-secondary" style={{width:"100%",marginTop:10}} onClick={()=>{setWorkoutPhase("idle");setTab("home");}}>Cancel</button>
          </>)}

          {/* ACTIVE WORKOUT */}
          {workoutPhase==="active"&&activeWorkout&&(<>
            {activeWorkout.exercises.map((ex,exIdx)=>{
              const doneSets=ex.sets.filter(s=>s.done).length;
              return(
                <div key={ex.id} className="exercise-block">
                  <div className="ex-block-header">
                    <div>
                      <div className="ex-block-name">{ex.name}</div>
                      <div className="ex-block-meta">{doneSets}/5 sets · <span>{ex.weight}kg</span></div>
                    </div>
                    {doneSets===5&&<span className="badge"><Icon name="check" size={10}/> Done</span>}
                  </div>

                  {/* Weight control */}
                  <div className="weight-control">
                    <div className="weight-side">
                      <button className="weight-btn" onClick={()=>updateWeight(exIdx,-1)}>−</button>
                      <div className="step-label">1 kg</div>
                    </div>
                    <div className="weight-center">
                      <input className="weight-input" type="number" value={ex.weight} step="0.5" min="0"
                        onChange={e=>setWeightDirect(exIdx,e.target.value)}/>
                      <div className="weight-kg">KG</div>
                    </div>
                    <div className="weight-side">
                      <button className="weight-btn" onClick={()=>updateWeight(exIdx,+1)}>+</button>
                      <div className="step-label">1 kg</div>
                    </div>
                  </div>

                  {/* Sets */}
                  <div className="sets-grid">
                    {ex.sets.map((s,sIdx)=>(
                      <button key={sIdx} className={`set-btn ${s.done?"done":s.failed?"failed":""}`} onClick={()=>toggleSet(exIdx,sIdx)}>
                        <input className="rep-input" type="number" value={s.reps}
                          onChange={e=>{e.stopPropagation();updateReps(exIdx,sIdx,e.target.value);}}
                          onClick={e=>e.stopPropagation()}
                          style={{color:s.done?"var(--success)":s.failed?"var(--danger)":"var(--text)"}}
                        />
                        <span className="set-label">SET {sIdx+1}</span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
            <div style={{height:20}}/>
          </>)}

          {/* HISTORY */}
          {tab==="history"&&workoutPhase==="idle"&&(<>
            <div style={{fontFamily:"Barlow Condensed",fontSize:24,fontWeight:900,marginBottom:12}}>SESSION HISTORY</div>
            {sessions.length===0?(
              <div className="empty-state"><div className="empty-icon">📋</div><div className="empty-title">No sessions logged</div><div className="empty-sub">Complete a workout to see history</div></div>
            ):sessions.map(s=>(
              <div key={s.id} className="history-session">
                <div className="history-session-header" onClick={()=>setExpandedSession(expandedSession===s.id?null:s.id)}>
                  <div>
                    <div className="history-date">{formatDate(s.timestamp)} · {s.duration}</div>
                    <div className="history-ex-tags">{s.exercises.map(e=><span key={e.id} className="history-tag">{e.name}</span>)}</div>
                  </div>
                  <Icon name={expandedSession===s.id?"chevLeft":"chevRight"} size={16}/>
                </div>
                {expandedSession===s.id&&(
                  <div className="history-detail">
                    {s.exercises.map(ex=>(
                      <div key={ex.id} className="history-ex-row">
                        <div className="history-ex-name">{ex.name} — {ex.weight}kg</div>
                        <div className="history-sets">
                          {ex.sets.map((st,i)=><span key={i} className={`history-set-pill ${st.done?"done":st.failed?"failed":""}`}>S{i+1}: {st.reps}r</span>)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </>)}

          {/* PROGRESS */}
          {tab==="progress"&&workoutPhase==="idle"&&(<>
            <div style={{fontFamily:"Barlow Condensed",fontSize:24,fontWeight:900,marginBottom:12}}>PROGRESS</div>
            <div className="progress-tabs">
              {exercises.map(ex=><button key={ex.id} className={`progress-tab ${progressEx===ex.id?"active":""}`} onClick={()=>setProgressEx(ex.id)}>{ex.name}</button>)}
            </div>
            {progressEx&&(()=>{
              const ex=exercises.find(e=>e.id===progressEx);
              const data=getProgressData(progressEx);
              return(
                <div className="chart-container">
                  <div className="chart-title">{ex?.name}</div>
                  <div className="chart-sub">{data.length} sessions · Max: {getMaxWeight(progressEx)}kg · Current: {ex?.lastWeight}kg</div>
                  <LineChart data={data}/>
                </div>
              );
            })()}
            <div className="divider"/>
            <div className="section-title">Manage Exercises</div>
            <div className="manage-list">
              {exercises.map(ex=>(
                <div key={ex.id} className="manage-item">
                  <div className="manage-name">{ex.name}</div>
                  <div className="manage-weight">{ex.lastWeight}kg</div>
                  <button className="btn-danger" style={{padding:"6px 10px"}} onClick={()=>deleteExercise(ex.id)}><Icon name="trash" size={14}/></button>
                </div>
              ))}
            </div>
            <button className="btn-secondary" style={{width:"100%",marginTop:12}} onClick={()=>setShowAddEx(true)}><Icon name="plus" size={14}/> Add Exercise</button>
          </>)}

        </div>

        {/* ADD EXERCISE MODAL */}
        {showAddEx&&(
          <div className="modal-overlay" onClick={()=>setShowAddEx(false)}>
            <div className="modal" onClick={e=>e.stopPropagation()}>
              <div className="modal-title">Add Exercise</div>
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                <input className="input" placeholder="Exercise name" value={newExName} onChange={e=>setNewExName(e.target.value)}/>
                <input className="input" placeholder="Starting weight (kg)" type="number" value={newExWeight} onChange={e=>setNewExWeight(e.target.value)}/>
                <button className="btn-primary" onClick={addExercise} style={{marginTop:4}}><Icon name="plus" size={16}/> Add to Library</button>
                <button className="btn-secondary" onClick={()=>setShowAddEx(false)}>Cancel</button>
              </div>
            </div>
          </div>
        )}

        {/* REST TIMER */}
        {showRest&&<RestTimer onDone={()=>setShowRest(false)}/>}

        {/* TOAST */}
        {toast&&<div className="toast">{toast}</div>}
      </div>
    </>
  );
}
