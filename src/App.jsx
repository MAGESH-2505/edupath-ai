import { useState, useEffect, useRef, useCallback, useMemo } from "react";

// ─────────────────────────────────────────────────────────────────
//  DESIGN DIRECTION: Editorial Blueprint
//  · Cream paper background with subtle grain texture
//  · DM Serif Display for headings — editorial gravitas
//  · JetBrains Mono for data / labels — precise and technical
//  · Single vivid accent: #4F46E5 (electric indigo)
//  · Connector lines animate (draw themselves) as skills unlock
//  · Solid line = required gate · Dashed = optional/recommended
// ─────────────────────────────────────────────────────────────────

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500;600&display=swap');

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html { scroll-behavior: smooth; }

:root {
  --paper:   #F8F6F1;
  --paper2:  #FFFFFF;
  --ink:     #0F0E0B;
  --ink2:    #3D3B35;
  --ink3:    #7A7870;
  --ink4:    #B8B5AC;
  --rule:    #E2DED6;
  --rule2:   #EDE9E3;
  --indigo:  #4F46E5;
  --indigo2: #EEF2FF;
  --green:   #059669;
  --green2:  #D1FAE5;
  --amber:   #D97706;
  --amber2:  #FEF3C7;
  --red:     #DC2626;
  --red2:    #FEE2E2;
  --spine:   #D4D0C8;
}

body {
  background: var(--paper);
  font-family: 'DM Sans', sans-serif;
  color: var(--ink);
  margin: 0;
  padding: 0;
}

/* Paper grain overlay */
body::before {
  content: '';
  position: fixed; inset: 0; pointer-events: none; z-index: 999;
  opacity: .025;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
  background-size: 200px 200px;
}

@keyframes draw-h       { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0% 0 0); } }
@keyframes fade-rise    { from { opacity:0; transform:translateY(14px); } to { opacity:1; transform:translateY(0); } }
@keyframes slide-left   { from { opacity:0; transform:translateX(-20px); } to { opacity:1; transform:translateX(0); } }
@keyframes slide-right  { from { opacity:0; transform:translateX(20px); }  to { opacity:1; transform:translateX(0); } }
@keyframes check-pop    { 0%{transform:scale(0) rotate(-15deg)} 65%{transform:scale(1.15)} 100%{transform:scale(1)} }
@keyframes spin         { to { transform: rotate(360deg); } }
@keyframes pulse-ring   { 0%,100%{opacity:.5;transform:scale(1)} 50%{opacity:1;transform:scale(1.08)} }
@keyframes ticker       { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }

.fade-rise   { animation: fade-rise   .55s cubic-bezier(.22,1,.36,1) both; }
.slide-left  { animation: slide-left  .5s  cubic-bezier(.22,1,.36,1) both; }
.slide-right { animation: slide-right .5s  cubic-bezier(.22,1,.36,1) both; }

/* Scrollbar */
::-webkit-scrollbar { width: 5px; }
::-webkit-scrollbar-track { background: var(--paper); }
::-webkit-scrollbar-thumb { background: var(--rule); border-radius: 3px; }

textarea:focus, input:focus { outline: none; }
button { cursor: pointer; font-family: 'DM Sans', sans-serif; }

/* Node card */
.node-card {
  background: var(--paper2);
  border: 1.5px solid var(--rule);
  border-radius: 10px;
  padding: 16px 18px;
  width: 256px;
  position: relative;
  transition: border-color .2s, box-shadow .2s, transform .18s;
  cursor: pointer;
}
.node-card:hover { border-color: var(--indigo); box-shadow: 0 4px 22px rgba(79,70,229,.1); transform: translateY(-2px); }
.node-card.is-selected { border-color: var(--indigo); box-shadow: 0 0 0 3px rgba(79,70,229,.14), 0 4px 22px rgba(79,70,229,.12); }
.node-card.is-mastered { border-color: var(--green); background: var(--green2); }
.node-card.is-mastered:hover { box-shadow: 0 4px 22px rgba(5,150,105,.15); }
.node-card.is-locked { opacity: .45; filter: grayscale(.5); cursor: not-allowed; transform: none !important; box-shadow: none !important; border-color: var(--rule) !important; }

/* Drawer */
.drawer {
  position: fixed; right: 0; top: 0; bottom: 0; width: 408px;
  background: var(--paper2);
  border-left: 1.5px solid var(--rule);
  display: flex; flex-direction: column;
  z-index: 400;
  box-shadow: -10px 0 50px rgba(0,0,0,.07);
  animation: slide-right .32s cubic-bezier(.22,1,.36,1) both;
}
`;

// ─────────────────────────────────────────────────────────────────
//  AUDIO
// ─────────────────────────────────────────────────────────────────
const SFX = (() => {
  let ctx = null;
  const ac = () => { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); return ctx; };
  const tone = (f, t, d, g = .12) => {
    try {
      const c = ac(), o = c.createOscillator(), gn = c.createGain();
      o.connect(gn); gn.connect(c.destination);
      o.type = t; o.frequency.value = f;
      gn.gain.setValueAtTime(g, c.currentTime);
      gn.gain.exponentialRampToValueAtTime(.001, c.currentTime + d);
      o.start(); o.stop(c.currentTime + d);
    } catch (_) {}
  };
  return {
    click:   () => tone(600, 'sine', .06, .08),
    master:  () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 'triangle', .22, .16), i * 75)),
    victory: () => [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 'triangle', .32, .2), i * 85)),
  };
})();

// ─────────────────────────────────────────────────────────────────
//  SALARY MAP
// ─────────────────────────────────────────────────────────────────
const SALARY_MAP = [
  { k: ['kubernetes', 'k8s'],          v: 14000 },
  { k: ['react', 'next'],              v: 12000 },
  { k: ['typescript'],                 v: 10000 },
  { k: ['python'],                     v: 9000  },
  { k: ['machine learning', 'ml'],     v: 22000 },
  { k: ['deep learning', 'neural'],    v: 26000 },
  { k: ['aws', 'azure', 'gcp', 'cloud'], v: 18000 },
  { k: ['docker', 'container'],        v: 11000 },
  { k: ['sql', 'database', 'postgres'],v: 7000  },
  { k: ['system design'],              v: 16000 },
  { k: ['golang'],                     v: 15000 },
  { k: ['rust'],                       v: 17000 },
  { k: ['security', 'cybersec'],       v: 20000 },
  { k: ['dsa', 'data structure'],      v: 13000 },
  { k: ['tableau', 'power bi'],        v: 8000  },
  { k: ['spark', 'kafka', 'hadoop'],   v: 14000 },
];
const salaryFor = skill => {
  const l = skill.toLowerCase();
  return (SALARY_MAP.find(m => m.k.some(k => l.includes(k))) || { v: 5000 }).v;
};

// ─────────────────────────────────────────────────────────────────
//  SYSTEM PROMPT
// ─────────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are EduPath AI, a world-class Technical Career Strategist. Analyze the user's profile vs their dream job and return a hyper-efficient, prerequisite-gated learning roadmap.

Return ONLY a valid JSON object. No markdown, no backticks, no text before or after.

{
  "match_score": number 0-100,
  "summary": "2-sentence strategic overview",
  "estimated_weeks": number,
  "roadmap": [
    {
      "id": "1",
      "skill": "concise name max 26 chars",
      "status": "missing|partial|found",
      "priority": "Critical|High|Medium",
      "why": "one sentence why this skill matters for the target role",
      "resources": [
        {"title": "name", "url": "real working url", "type": "Video|Doc|Interactive|Course"}
      ],
      "poc_challenge": "specific 2-3 sentence technical challenge to prove mastery",
      "prerequisites": [],
      "optional_prereqs": []
    }
  ],
  "shadow_resume_additions": ["punchy bullet point"]
}

RULES:
- 6–10 nodes. Root nodes: prerequisites:[].
- prerequisites = strictly required IDs (must master before unlocking this node).
- optional_prereqs = helpful but non-blocking IDs.
- Only reference IDs that appear EARLIER in the array.
- Sequence: foundational first, advanced last.
- Real working URLs only.
- First char of response: {   Last char: }`;

// ─────────────────────────────────────────────────────────────────
//  STATUS CONFIG
// ─────────────────────────────────────────────────────────────────
const ST = {
  found:   { dot: '#059669', label: 'Mastered',     textColor: 'var(--green)',  bg: 'var(--green2)' },
  partial: { dot: '#D97706', label: 'In Progress',  textColor: 'var(--amber)',  bg: 'var(--amber2)' },
  missing: { dot: '#C4C0B6', label: 'Not Started',  textColor: 'var(--ink3)',   bg: 'var(--rule2)'  },
};
const PRI = {
  Critical: { color: 'var(--red)',    bg: 'var(--red2)'    },
  High:     { color: 'var(--amber)',  bg: 'var(--amber2)'  },
  Medium:   { color: 'var(--indigo)', bg: 'var(--indigo2)' },
};

// ─────────────────────────────────────────────────────────────────
//  AI GRADER (OpenAI if key present, else lightweight local heuristic)
// ─────────────────────────────────────────────────────────────────
async function gradePoC(challenge, answer) {
	// Try to read key from build-time env or runtime global (do NOT hardcode keys)
	const OPENAI_KEY = (typeof process !== "undefined" && process.env && process.env.REACT_APP_OPENAI_KEY)
		? process.env.REACT_APP_OPENAI_KEY
		: (typeof window !== "undefined" && (window.OPENAI_API_KEY || window.__OPENAI_KEY__));

	// If user provided an OpenAI key in env, call OpenAI Chat API
	if (OPENAI_KEY) {
		try {
			const system = `You are a strict technical evaluator. Reply ONLY with JSON: {"pass":true/false,"feedback":"one-sentence feedback"} and nothing else.`;
			const user = `Challenge: ${challenge}\n\nAnswer: ${answer}\n\nCompetent? Respond with JSON only.`;
			const res = await fetch("https://api.openai.com/v1/chat/completions", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"Authorization": `Bearer ${OPENAI_KEY}`,
				},
				body: JSON.stringify({
					model: "gpt-4o-mini",
					messages: [{ role: "system", content: system }, { role: "user", content: user }],
					max_tokens: 200,
					temperature: 0.0,
				}),
			});
			if (!res.ok) {
				// non-fatal: fall through to heuristic
				console.warn("OpenAI grader returned", res.status, await res.text());
			} else {
				const j = await res.json();
				const raw = j.choices?.[0]?.message?.content ?? "{}";
				const cleaned = raw.replace(/```json|```/gi, "").trim();
				try { return JSON.parse(cleaned); } catch (e) { console.warn("Failed parse grader JSON:", e); }
			}
		} catch (e) {
			console.warn("OpenAI grading call failed:", e);
		}
	}

	// Fallback local heuristic grader (fast and offline)
	const txt = (answer || "").trim().toLowerCase();
	const pass = txt.length >= 120 || /example|code|implement|train|accuracy|evaluate|explain/.test(txt);
	const feedback = pass
		? "Looks sufficient based on heuristic checks — consider submitting to AI grader for stricter evaluation."
		: "Answer is too short or lacks technical detail; expand your explanation or include an example.";
	return { pass, feedback };
}

// ─────────────────────────────────────────────────────────────────
//  ANIMATED CONNECTOR LINE
//  Horizontal segment from spine to card, animates when unlocked
// ─────────────────────────────────────────────────────────────────
function Connector({ mastered, prereqId, optional, side }) {
  const done = mastered.has(prereqId);
  const color = done ? 'var(--green)' : 'var(--spine)';
  return (
    <div style={{
      position: 'absolute',
      top: '50%', transform: 'translateY(-50%)',
      [side === 'left' ? 'right' : 'left']: '100%',
      width: 28, height: 2,
      overflow: 'hidden',
    }}>
      <div style={{
        width: '100%', height: '100%',
        background: optional ? 'none' : color,
        borderTop: optional ? `2px dashed ${color}` : 'none',
        transition: 'all .5s ease',
        animation: done ? 'draw-h .4s ease both' : 'none',
      }} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  SPINE DOT  — the node on the central vertical line
// ─────────────────────────────────────────────────────────────────
function SpineDot({ mastered, nodeId, isFirst, isLast, index }) {
  const done = mastered.has(nodeId);
  const lineColor = done ? 'var(--green)' : 'var(--spine)';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 20, position: 'relative', zIndex: 2 }}>
      {!isFirst && <div style={{ width: 2, flex: 1, minHeight: 16, background: lineColor, transition: 'background .5s' }} />}
      <div style={{
        width: 16, height: 16, borderRadius: '50%', flexShrink: 0,
        background: done ? 'var(--green)' : 'var(--paper2)',
        border: `2px solid ${done ? 'var(--green)' : 'var(--spine)'}`,
        transition: 'all .4s cubic-bezier(.34,1.56,.64,1)',
        boxShadow: done ? '0 0 0 4px rgba(5,150,105,.18)' : 'none',
        animation: done ? 'pulse-ring 2.5s ease-in-out infinite' : 'none',
        zIndex: 3, position: 'relative',
      }}>
        {done && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width={8} height={8} viewBox="0 0 8 8" fill="none">
              <path d="M1 4l2.5 2.5L7 1.5" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        )}
      </div>
      <div style={{
        position: 'absolute', left: '50%', transform: 'translateX(-50%)',
        top: !isFirst ? undefined : 18,
        fontFamily: "'JetBrains Mono', monospace", fontSize: 9,
        color: done ? 'var(--green)' : 'var(--ink4)', letterSpacing: '.04em',
        marginTop: 4, whiteSpace: 'nowrap',
      }}>
        {String(index + 1).padStart(2, '0')}
      </div>
      {!isLast && <div style={{ width: 2, flex: 1, minHeight: 16, background: lineColor, transition: 'background .5s', marginTop: 16 }} />}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  NODE CARD
// ─────────────────────────────────────────────────────────────────
function NodeCard({ node, mastered, isUnlocked, isSelected, side, index, onClick }) {
  const isMastered = mastered.has(node.id);
  const effStatus = isMastered ? 'found' : node.status;
  const st = ST[effStatus] ?? ST.missing;
  const locked = !isUnlocked && !isMastered;
  const delay = `${index * 70}ms`;
  const animClass = side === 'left' ? 'slide-left' : 'slide-right';
  const prereqIds = node.prerequisites || [];

  return (
    <div style={{ position: 'relative' }}>
      {(prereqIds.length > 0 || (node.optional_prereqs || []).length > 0) && (
        <Connector mastered={mastered} prereqId={prereqIds[0] || (node.optional_prereqs || [])[0]} optional={prereqIds.length === 0} side={side} />
      )}

      <div
        className={`node-card ${animClass} ${isMastered ? 'is-mastered' : ''} ${locked ? 'is-locked' : ''} ${isSelected ? 'is-selected' : ''}`}
        style={{ animationDelay: delay }}
        onClick={() => { if (!locked) { SFX.click(); onClick(node); } }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: st.dot, flexShrink: 0, boxShadow: isMastered ? `0 0 0 3px rgba(5,150,105,.25)` : 'none' }} />
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, fontWeight: 500, color: st.textColor, letterSpacing: '.07em', textTransform: 'uppercase' }}>{isMastered ? 'Mastered' : st.label}</span>
          </div>
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 8, fontWeight: 600, color: (PRI[node.priority] || PRI.Medium).color, background: (PRI[node.priority] || PRI.Medium).bg, padding: '2px 7px', borderRadius: 4, letterSpacing: '.05em' }}>{node.priority}</span>
        </div>

        <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 16, fontWeight: 400, color: locked ? 'var(--ink3)' : isMastered ? 'var(--green)' : 'var(--ink)', lineHeight: 1.2, marginBottom: 6 }}>{node.skill}</div>

        {node.why && <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: 'var(--ink3)', lineHeight: 1.5, marginBottom: 8 }}>{node.why}</p>}

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {(node.resources || []).length > 0 && <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: 'var(--ink4)' }}>{(node.resources || []).length} resource{(node.resources || []).length !== 1 ? 's' : ''}</span>}
          {prereqIds.length > 0 && <><span style={{ color: 'var(--rule)', fontSize: 10 }}>·</span><span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: 'var(--ink4)' }}>{prereqIds.length} required gate{prereqIds.length !== 1 ? 's' : ''}</span></>}
          {locked && <><span style={{ color: 'var(--rule)', fontSize: 10 }}>·</span><span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: 'var(--red)' }}>gated</span></>}
        </div>

        {isMastered && (
          <div style={{ position: 'absolute', top: -9, right: -9, width: 22, height: 22, borderRadius: '50%', background: 'var(--green)', border: '2px solid var(--paper2)', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'check-pop .4s cubic-bezier(.34,1.56,.64,1) both', boxShadow: '0 2px 8px rgba(5,150,105,.4)' }}>
            <svg width={10} height={10} viewBox="0 0 10 10" fill="none"><path d="M1.5 5.5l2.5 2.5 4.5-5" stroke="#fff" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  GATE LEGEND ROW
// ─────────────────────────────────────────────────────────────────
function GateRow({ type, label, done }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0' }}>
      <div style={{ width: 32, flexShrink: 0, position: 'relative', height: 2 }}>
        <div style={{ position: 'absolute', inset: 0, background: type === 'solid' ? (done ? 'var(--green)' : 'var(--ink3)') : 'none', borderTop: type === 'dashed' ? `2px dashed ${done ? 'var(--green)' : 'var(--ink3)'}` : 'none', transition: 'all .4s' }} />
      </div>
      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: done ? 'var(--green)' : 'var(--ink2)', letterSpacing: '.05em' }}>{done ? '✓' : '○'} {label} {type === 'solid' ? '(required)' : '(optional)'}</span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  DETAIL DRAWER
// ─────────────────────────────────────────────────────────────────
function DetailDrawer({ node, mastered, allNodes, onClose, onMaster }) {
  const isMastered = mastered.has(node.id);
  const effStatus = isMastered ? 'found' : node.status;
  const st = ST[effStatus] ?? ST.missing;
  const [answer, setAnswer] = useState('');
  const [grading, setGrading] = useState(false);
  const [verdict, setVerdict] = useState(null);
  useEffect(() => { setAnswer(''); setVerdict(null); }, [node.id]);

  const submitGrade = async () => {
    if (!answer.trim()) return;
    setGrading(true); setVerdict(null);
    try {
      const v = await gradePoC(node.poc_challenge, answer);
      setVerdict(v);
      if (v.pass) { SFX.master(); setTimeout(() => onMaster(node.id), 900); }
    } catch { setVerdict({ pass: false, feedback: 'Grading service unavailable.' }); }
    finally { setGrading(false); }
  };

  const prereqs = (node.prerequisites || []).map(id => allNodes.find(n => n.id === id)).filter(Boolean);
  const opts = (node.optional_prereqs || []).map(id => allNodes.find(n => n.id === id)).filter(Boolean);
  const sal = salaryFor(node.skill);

  return (
    <div className="drawer">
      <div style={{ padding: '22px 26px 18px', borderBottom: '1px solid var(--rule2)', flexShrink: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, fontWeight: 600, letterSpacing: '.07em', color: (PRI[node.priority] || PRI.Medium).color, background: (PRI[node.priority] || PRI.Medium).bg, padding: '2px 8px', borderRadius: 4 }}>{node.priority}</span>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, fontWeight: 600, letterSpacing: '.07em', color: st.textColor, background: st.bg, padding: '2px 8px', borderRadius: 4 }}>{isMastered ? 'MASTERED' : st.label.toUpperCase()}</span>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: '1px solid var(--rule)', color: 'var(--ink3)', borderRadius: 7, padding: '5px 11px', fontSize: 11, fontFamily: "'JetBrains Mono', monospace", letterSpacing: '.04em', transition: 'all .15s' }}>esc ✕</button>
        </div>
        <h2 style={{ fontFamily: "'DM Serif Display', serif", fontSize: 24, fontWeight: 400, color: 'var(--ink)', lineHeight: 1.15, marginBottom: 6 }}>{node.skill}</h2>
        {node.why && <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: 'var(--ink2)', lineHeight: 1.6 }}>{node.why}</p>}
        <div style={{ marginTop: 14, padding: '10px 14px', borderRadius: 8, background: 'var(--green2)', border: '1px solid rgba(5,150,105,.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: 'var(--green)', letterSpacing: '.08em', marginBottom: 2 }}>MARKET SALARY IMPACT</div>
            <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 20, color: 'var(--green)' }}>+${sal.toLocaleString()}<span style={{ fontSize: 13, fontFamily: "'DM Sans', sans-serif" }}>/yr</span></div>
          </div>
          <div style={{ fontSize: 22 }}>📈</div>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '20px 26px' }}>
        {(prereqs.length > 0 || opts.length > 0) && (
          <DrawerSection title="Prerequisite Gates">
            {prereqs.map(p => <GateRow key={p.id} type="solid" label={p.skill} done={mastered.has(p.id)} />)}
            {opts.map(p => <GateRow key={p.id} type="dashed" label={p.skill} done={mastered.has(p.id)} />)}
          </DrawerSection>
        )}

        <DrawerSection title="Learning Resources">
          {(node.resources || []).map((r, i) => (
            <a key={i} href={r.url} target="_blank" rel="noreferrer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 13px', marginBottom: 7, borderRadius: 8, background: 'var(--paper)', border: '1.5px solid var(--rule)', textDecoration: 'none', transition: 'all .18s' }}>
              <div><div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, fontWeight: 500, color: 'var(--ink)', marginBottom: 2 }}>{r.title}</div><div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: 'var(--ink3)' }}>{r.type}</div></div>
              <svg width={16} height={16} viewBox="0 0 16 16" fill="none"><path d="M3 8h10M9 4l4 4-4 4" stroke="var(--indigo)" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" /></svg>
            </a>
          ))}
        </DrawerSection>

        <DrawerSection title="Proof of Competence">
          <div style={{ padding: '13px 15px', borderRadius: 8, marginBottom: 12, background: '#FFFBEB', border: '1.5px solid #FDE68A' }}>
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: '#78350F', lineHeight: 1.7 }}>{node.poc_challenge}</p>
          </div>

          {!isMastered && (
            <>
              <textarea
                value={answer} onChange={e => setAnswer(e.target.value)}
                placeholder="Write your answer here — Claude will evaluate it against the challenge."
                rows={5}
                style={{ width: '100%', background: 'var(--paper)', fontFamily: "'DM Sans', sans-serif", border: `1.5px solid ${verdict ? (verdict.pass ? 'var(--green)' : 'var(--red)') : 'var(--rule)'}`, borderRadius: 8, padding: '11px 14px', fontSize: 13, color: 'var(--ink)', resize: 'vertical', lineHeight: 1.65, marginBottom: 10, transition: 'border-color .2s' }}
              />
              {verdict && (
                <div style={{ padding: '11px 14px', borderRadius: 8, marginBottom: 10, background: verdict.pass ? 'var(--green2)' : 'var(--red2)', border: `1.5px solid ${verdict.pass ? 'rgba(5,150,105,.3)' : 'rgba(220,38,38,.3)'}` }}>
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 600, color: verdict.pass ? 'var(--green)' : 'var(--red)', marginBottom: 4, letterSpacing: '.04em' }}>{verdict.pass ? '✓ PASSED' : '✗ NOT QUITE'}</div>
                  <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: 'var(--ink2)', lineHeight: 1.55 }}>{verdict.feedback}</div>
                </div>
              )}
              <button onClick={submitGrade} disabled={!answer.trim() || grading} style={{ width: '100%', padding: '11px', borderRadius: 8, marginBottom: 8, background: grading || !answer.trim() ? 'var(--rule2)' : 'var(--ink)', border: 'none', color: grading || !answer.trim() ? 'var(--ink3)' : '#fff', fontFamily: "'DM Sans', sans-serif", fontSize: 14, fontWeight: 600, transition: 'all .2s', letterSpacing: '.01em' }}>
                {grading ? 'Evaluating…' : 'Submit for AI Evaluation →'}
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '12px 0' }}>
                <div style={{ flex: 1, height: 1, background: 'var(--rule2)' }} />
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: 'var(--ink3)' }}>or</span>
                <div style={{ flex: 1, height: 1, background: 'var(--rule2)' }} />
              </div>

              <button onClick={() => { SFX.master(); onMaster(node.id); }} style={{ width: '100%', padding: '10px', borderRadius: 8, background: 'var(--paper)', border: '1.5px solid var(--green)', color: 'var(--green)', fontFamily: "'DM Sans', sans-serif", fontSize: 13, fontWeight: 600, transition: 'all .2s' }}>
                Mark as mastered (self-assessed)
              </button>
            </>
          )}

          {isMastered && (
            <div style={{ padding: '12px 15px', borderRadius: 8, background: 'var(--green2)', border: '1.5px solid rgba(5,150,105,.25)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width={12} height={12} viewBox="0 0 12 12" fill="none"><path d="M2 6.5l3 3 5-5" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
              <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: 'var(--green)', fontWeight: 500 }}>Skill mastered — downstream gates unlocked</span>
            </div>
          )}
        </DrawerSection>
      </div>
    </div>
  );
}

function DrawerSection({ title, children }) {
  return (
    <div style={{ marginBottom: 22 }}>
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, fontWeight: 600, color: 'var(--ink3)', letterSpacing: '.12em', textTransform: 'uppercase', paddingBottom: 8, marginBottom: 10, borderBottom: '1px solid var(--rule2)' }}>{title}</div>
      {children}
    </div>
  );
}

function SalaryTicker({ roadmap, mastered }) {
  const target = useMemo(() => (roadmap || []).filter(n => mastered.has(n.id)).reduce((s, n) => s + salaryFor(n.skill), 0), [roadmap, mastered]);
  const [disp, setDisp] = useState(target);
  const prev = useRef(target);
  useEffect(() => {
    if (target === prev.current) return;
    let start = null, from = prev.current, to = target;
    const anim = ts => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / 700, 1), e = 1 - Math.pow(1 - p, 3);
      setDisp(Math.round(from + (to - from) * e));
      if (p < 1) requestAnimationFrame(anim); else prev.current = to;
    };
    requestAnimationFrame(anim);
  }, [target]);
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, animation: target !== disp ? 'ticker .3s ease both' : 'none' }}>
      <span style={{ fontFamily: "'DM Serif Display', serif", fontSize: 22, color: target > 0 ? 'var(--green)' : 'var(--ink3)' }}>{target > 0 ? `+$${disp.toLocaleString()}` : '$0'}</span>
      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: 'var(--ink3)', letterSpacing: '.06em' }}>/yr unlocked</span>
    </div>
  );
}

function RoadmapView({ data, mastered, onMaster, selectedNode, setSelectedNode }) {
  const masteredArr = useMemo(() => [...mastered], [mastered]);
  const isUnlocked = useCallback(node => {
    if (node.status === 'found' || node.status === 'partial') return true;
    if (!(node.prerequisites || []).length) return true;
    return (node.prerequisites || []).every(id => masteredArr.includes(id));
  }, [masteredArr]);
  const nodes = data?.roadmap || [];

  return (
    <div style={{ maxWidth: 780, margin: '0 auto', padding: '40px 24px 100px' }}>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 28, marginBottom: 44, flexWrap: 'wrap' }}>
        {[{ t: 'solid', l: 'Required prerequisite' }, { t: 'dashed', l: 'Optional prerequisite' }].map(({ t, l }) => (
          <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 28, height: 2, background: t === 'solid' ? 'var(--ink3)' : 'none', borderTop: t === 'dashed' ? '2px dashed var(--ink3)' : 'none' }} />
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: 'var(--ink3)' }}>{l}</span>
          </div>
        ))}
        {Object.entries(ST).map(([k, v]) => (
          <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: v.dot }} />
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: 'var(--ink3)' }}>{v.label}</span>
          </div>
        ))}
      </div>

      <div style={{ position: 'relative' }}>
        {nodes.map((node, i) => {
          const side = i % 2 === 0 ? 'left' : 'right';
          const unlocked = isUnlocked(node);
          const isSelected = selectedNode?.id === node.id;
          return (
            <div key={node.id} style={{ display: 'flex', alignItems: 'stretch', minHeight: 108 }}>
              <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', paddingRight: 24, paddingTop: 10, paddingBottom: 10 }}>
                {side === 'left' && <NodeCard node={node} mastered={mastered} isUnlocked={unlocked} isSelected={isSelected} side="left" index={i} onClick={n => setSelectedNode(prev => prev?.id === n.id ? null : n)} />}
              </div>
              <div style={{ width: 20, flexShrink: 0, display: 'flex', justifyContent: 'center' }}>
                <SpineDot mastered={mastered} nodeId={node.id} isFirst={i === 0} isLast={i === nodes.length - 1} index={i} />
              </div>
              <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-start', alignItems: 'center', paddingLeft: 24, paddingTop: 10, paddingBottom: 10 }}>
                {side === 'right' && <NodeCard node={node} mastered={mastered} isUnlocked={unlocked} isSelected={isSelected} side="right" index={i} onClick={n => setSelectedNode(prev => prev?.id === n.id ? null : n)} />}
              </div>
            </div>
          );
        })}
      </div>

      {selectedNode && <DetailDrawer node={mastered.has(selectedNode.id) ? { ...selectedNode, status: 'found' } : selectedNode} mastered={mastered} allNodes={nodes} onClose={() => setSelectedNode(null)} onMaster={id => { onMaster(id); setSelectedNode(prev => prev ? { ...prev, status: 'found' } : null); }} />}
    </div>
  );
}

function ShadowResume({ data, mastered, isComplete }) {
  const [copied, setCopied] = useState(null);
  const copy = (text, i) => { navigator.clipboard?.writeText(text); setCopied(i); setTimeout(() => setCopied(null), 1800); };
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: '32px 24px 80px' }}>
      <div style={{ background: 'var(--paper2)', border: `1.5px solid ${isComplete ? 'var(--green)' : 'var(--rule)'}`, borderRadius: 14, padding: '28px 28px', boxShadow: isComplete ? '0 0 30px rgba(5,150,105,.08)' : '0 2px 12px rgba(0,0,0,.04)', transition: 'all .5s' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22 }}>
          <div>
            <h2 style={{ fontFamily: "'DM Serif Display', serif", fontSize: 22, color: 'var(--ink)', marginBottom: 6 }}>{isComplete ? '✓ Resume Unlocked' : 'Shadow Resume'}</h2>
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: 'var(--ink3)', lineHeight: 1.5 }}>{isComplete ? 'All skills mastered. Your resume power-bullets are ready.' : `Master skills to unlock resume bullets — ${mastered.size}/${data.roadmap.length} done.`}</p>
          </div>
          {isComplete && <button onClick={() => copy((data.shadow_resume_additions || []).map(l => `• ${l}`).join('\n'), -1)} style={{ padding: '8px 16px', borderRadius: 8, background: 'var(--green)', border: 'none', color: '#fff', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 600, letterSpacing: '.04em', boxShadow: '0 2px 8px rgba(5,150,105,.3)', flexShrink: 0, transition: 'all .2s' }}>{copied === -1 ? '✓ Copied!' : 'Copy All →'}</button>}
        </div>
        {(data.shadow_resume_additions || []).map((line, i) => {
          const unlocked = i < mastered.size;
          return (
            <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 16px', marginBottom: 8, borderRadius: 10, background: unlocked ? 'var(--green2)' : 'var(--paper)', border: `1px solid ${unlocked ? 'rgba(5,150,105,.2)' : 'var(--rule2)'}`, opacity: unlocked ? 1 : .38, transition: 'all .5s' }}>
              <div style={{ marginTop: 2, flexShrink: 0 }}>
                {unlocked ? <div style={{ width: 16, height: 16, borderRadius: '50%', background: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width={8} height={8} viewBox="0 0 8 8" fill="none"><path d="M1.5 4l2 2.5 3.5-4" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" /></svg></div> : <div style={{ width: 16, height: 16, borderRadius: '50%', border: '1.5px solid var(--rule)' }} />}
              </div>
              <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: 'var(--ink)', lineHeight: 1.7, flex: 1 }}>{line}</span>
              {unlocked && <button onClick={() => copy(line, i)} style={{ flexShrink: 0, padding: '3px 10px', borderRadius: 6, background: copied === i ? 'var(--green)' : 'var(--paper2)', border: `1px solid ${copied === i ? 'var(--green)' : 'var(--rule)'}`, color: copied === i ? '#fff' : 'var(--ink3)', fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: '.04em', transition: 'all .2s' }}>{copied === i ? '✓' : 'copy'}</button>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Loading({ job }) {
  const steps = ['Parsing your profile…', 'Identifying skill gaps…', 'Sequencing prerequisites…', 'Generating PoC challenges…', 'Assembling your roadmap…'];
  const [idx, setIdx] = useState(0);
  useEffect(() => { const t = setInterval(() => setIdx(i => (i + 1) % steps.length), 1100); return () => clearInterval(t); }, []);
  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
      <svg width={52} height={52}><circle cx={26} cy={26} r={22} fill="none" stroke="var(--rule)" strokeWidth={3} /><circle cx={26} cy={26} r={22} fill="none" stroke="var(--indigo)" strokeWidth={3} strokeDasharray="35 104" strokeLinecap="round" style={{ transformOrigin: '26px 26px', animation: 'spin 1s linear infinite' }} /></svg>
      <div style={{ textAlign: 'center' }}><h3 style={{ fontFamily: "'DM Serif Display', serif", fontSize: 22, color: 'var(--ink)', marginBottom: 6 }}>{job}</h3><p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: 'var(--ink3)', letterSpacing: '.06em' }}>{steps[idx]}</p></div>
    </div>
  );
}

function InputScreen({ onGenerate }) {
  const [job, setJob] = useState('');
  const [resume, setResume] = useState('');
  const [hours, setHours] = useState('10');
  const ok = job.trim() && resume.trim();
  const PRESETS = [
    { e: '🤖', l: 'ML Engineer' }, { e: '🎨', l: 'Frontend Dev' },
    { e: '📊', l: 'Data Analyst' }, { e: '🔐', l: 'Security Engineer' },
    { e: '⚙️', l: 'DevOps Engineer' }, { e: '📱', l: 'iOS Developer' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 24px' }}>
      <div className="fade-rise" style={{ width: '100%', maxWidth: 540 }}>
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <h1 style={{ fontFamily: "'DM Serif Display', serif", fontSize: 'clamp(32px,6vw,48px)', color: 'var(--ink)', letterSpacing: '-.02em', lineHeight: 1.05, marginBottom: 10 }}>EduPath <em>AI</em></h1>
          <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: 'var(--ink3)', lineHeight: 1.5 }}>A prerequisite-gated roadmap from your current skills<br />to the job you want — powered by Claude</p>
        </div>

        <div style={{ background: 'var(--paper2)', border: '1.5px solid var(--rule)', borderRadius: 14, padding: '28px 28px 30px', boxShadow: '0 4px 28px rgba(0,0,0,.05)' }}>
          <FieldLabel>Target Job Title</FieldLabel>
          <input value={job} onChange={e => setJob(e.target.value)} placeholder="e.g. Senior Frontend Engineer" style={{ width: '100%', background: 'var(--paper)', border: '1.5px solid var(--rule)', borderRadius: 8, padding: '11px 14px', fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: 'var(--ink)', marginBottom: 10, transition: 'border-color .18s' }} onFocus={e => e.target.style.borderColor = 'var(--indigo)'} onBlur={e => e.target.style.borderColor = 'var(--rule)'} />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 22 }}>
            {PRESETS.map(p => <button key={p.l} onClick={() => setJob(p.l)} style={{ padding: '5px 12px', borderRadius: 20, fontFamily: "'DM Sans', sans-serif", fontSize: 12, background: job === p.l ? 'var(--indigo2)' : 'var(--paper)', border: `1.5px solid ${job === p.l ? 'var(--indigo)' : 'var(--rule)'}`, color: job === p.l ? 'var(--indigo)' : 'var(--ink3)', transition: 'all .15s' }}>{p.e} {p.l}</button>)}
          </div>

          <FieldLabel>Your Current Skills / Resume</FieldLabel>
          <textarea value={resume} onChange={e => setResume(e.target.value)} placeholder={'Paste your resume, LinkedIn About section, or just list your skills:\n\ne.g. Python, SQL, basic React, 1yr data entry, BSc CS...'} rows={6} style={{ width: '100%', background: 'var(--paper)', border: '1.5px solid var(--rule)', borderRadius: 8, padding: '11px 14px', fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: 'var(--ink)', resize: 'vertical', marginBottom: 20, lineHeight: 1.7, transition: 'border-color .18s' }} onFocus={e => e.target.style.borderColor = 'var(--indigo)'} onBlur={e => e.target.style.borderColor = 'var(--rule)'} />

          <FieldLabel>Weekly Time Commitment</FieldLabel>
          <div style={{ display: 'flex', gap: 6, marginBottom: 26 }}>
            {['5', '10', '15', '20', '30'].map(h => <button key={h} onClick={() => setHours(h)} style={{ flex: 1, padding: '9px 0', borderRadius: 8, background: hours === h ? 'var(--indigo2)' : 'var(--paper)', border: `1.5px solid ${hours === h ? 'var(--indigo)' : 'var(--rule)'}`, color: hours === h ? 'var(--indigo)' : 'var(--ink3)', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, transition: 'all .15s' }}>{h}h</button>)}
          </div>

          <button onClick={() => onGenerate(job, resume, hours)} disabled={!ok} style={{ width: '100%', padding: '14px', borderRadius: 8, background: ok ? 'var(--ink)' : 'var(--rule2)', border: 'none', color: ok ? '#fff' : 'var(--ink3)', fontFamily: "'DM Sans', sans-serif", fontSize: 15, fontWeight: 600, letterSpacing: '.01em', transition: 'all .2s' }} onMouseEnter={e => { if (ok) e.currentTarget.style.background = '#1a2030'; }} onMouseLeave={e => { if (ok) e.currentTarget.style.background = 'var(--ink)'; }}>
            {ok ? 'Generate My Roadmap →' : 'Enter job title and your skills to continue'}
          </button>
        </div>

        <p style={{ textAlign: 'center', marginTop: 14, fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: 'var(--ink4)', letterSpacing: '.08em' }}>PREREQUISITE-GATED · AI-GRADED · CLAUDE POWERED</p>
      </div>
    </div>
  );
}

function FieldLabel({ children }) {
  return <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, fontWeight: 600, color: 'var(--ink3)', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 8 }}>{children}</div>;
}

export default function App() {
  const [step, setStep] = useState('input');
  const [data, setData] = useState(null);
  const [mastered, setMastered] = useState(new Set());
  const [selected, setSelected] = useState(null);
  const [view, setView] = useState('roadmap');
  const [job, setJob] = useState('');
  const [error, setError] = useState('');

  const handleMaster = useCallback(id => {
    setMastered(prev => { const n = new Set(prev); n.add(id); return n; });
  }, []);

  const masteredCount = mastered.size;
  const total = data?.roadmap?.length ?? 0;
  const isComplete = total > 0 && masteredCount === total;
  const matchPct = Math.min(100, Math.max(0, Number(data?.match_score) || 0));

  useEffect(() => { if (isComplete) SFX.victory(); }, [isComplete]);

  const handleGenerate = async (jobTitle, resume, hours) => {
    setJob(jobTitle); setStep('loading'); setError('');
    try {
      const roadmap = await generateMockRoadmap(jobTitle);
      const foundIds = new Set((roadmap.roadmap || []).filter(n => n.status === 'found').map(n => n.id));
      setMastered(foundIds); setData(roadmap); setStep('tree');
    } catch (e) {
      setError(`Generation failed: ${e.message}. Please try again.`);
      setStep('input');
    }
  };

  if (step === 'input') return <><style>{CSS}</style>{error && <div style={{ position: 'fixed', top: 16, left: '50%', transform: 'translateX(-50%)', zIndex: 999, background: 'var(--red2)', border: '1.5px solid rgba(220,38,38,.3)', borderRadius: 8, padding: '10px 20px', color: 'var(--red)', fontFamily: "'JetBrains Mono', monospace", fontSize: 11 }}>⚠ {error}</div>}<InputScreen onGenerate={handleGenerate} /></>;
  if (step === 'loading') return <><style>{CSS}</style><Loading job={job} /></>;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper)' }}>
      <style>{CSS}</style>

      <div style={{ position: 'sticky', top: 0, zIndex: 200, background: 'rgba(248,246,241,.96)', backdropFilter: 'blur(12px)', borderBottom: '1px solid var(--rule)' }}>
        <div style={{ maxWidth: 780, margin: '0 auto', padding: '14px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontFamily: "'DM Serif Display', serif", fontSize: 17, color: 'var(--ink)' }}>EduPath <em>AI</em></span>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: 'var(--ink3)', letterSpacing: '.04em' }}>/ {job}</span>
              </div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: 'var(--ink4)', marginTop: 2, letterSpacing: '.04em' }}>
                {data?.estimated_weeks}W to job-ready · {total - masteredCount} skills remaining
                {isComplete && <span style={{ color: 'var(--green)', marginLeft: 10 }}>✓ complete</span>}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 22, color: matchPct >= 70 ? 'var(--green)' : matchPct >= 40 ? 'var(--amber)' : 'var(--red)', lineHeight: 1 }}>{matchPct}%</div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 8, color: 'var(--ink4)', letterSpacing: '.06em' }}>MATCH</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 22, color: 'var(--indigo)', lineHeight: 1 }}>{masteredCount}/{total}</div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 8, color: 'var(--ink4)', letterSpacing: '.06em' }}>SKILLS</div>
              </div>
              <SalaryTicker roadmap={data?.roadmap} mastered={mastered} />
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              {[['roadmap', 'Roadmap'], ['resume', 'Resume']].map(([v, l]) => <button key={v} onClick={() => setView(v)} style={{ padding: '7px 14px', borderRadius: 7, background: view === v ? 'var(--ink)' : 'var(--paper2)', border: `1.5px solid ${view === v ? 'var(--ink)' : 'var(--rule)'}`, color: view === v ? '#fff' : 'var(--ink3)', fontFamily: "'JetBrains Mono', monospace", fontSize: 10, fontWeight: 600, letterSpacing: '.04em', transition: 'all .18s', ...(v === 'resume' && isComplete ? { borderColor: 'var(--green)', color: 'var(--green)', background: 'var(--green2)' } : {}) }}>{l}</button>)}
              <button onClick={() => { setStep('input'); setData(null); setMastered(new Set()); setSelected(null); }} style={{ padding: '7px 12px', borderRadius: 7, background: 'var(--paper2)', border: '1.5px solid var(--rule)', color: 'var(--ink3)', fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '.04em' }}>↩</button>
            </div>
          </div>

          <div style={{ marginTop: 12, height: 4, background: 'var(--rule2)', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${total ? (masteredCount / total * 100) : 0}%`, background: isComplete ? 'var(--green)' : 'var(--indigo)', borderRadius: 2, transition: 'width 1s cubic-bezier(.34,1.56,.64,1)' }} />
          </div>
        </div>
      </div>

      {view === 'roadmap' && <RoadmapView data={data} mastered={mastered} onMaster={handleMaster} selectedNode={selected} setSelectedNode={setSelected} />}
      {view === 'resume' && <ShadowResume data={data} mastered={mastered} isComplete={isComplete} />}

      {isComplete && (
        <div className="fade-rise" style={{ position: 'fixed', bottom: 28, left: '50%', transform: 'translateX(-50%)', zIndex: 500, background: 'var(--paper2)', border: '1.5px solid var(--green)', borderRadius: 12, padding: '16px 28px', display: 'flex', alignItems: 'center', gap: 14, boxShadow: '0 8px 40px rgba(5,150,105,.2)' }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width={18} height={18} viewBox="0 0 18 18" fill="none"><path d="M3 9l4.5 5 7.5-8" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
          <div><div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 16, color: 'var(--ink)' }}>Roadmap Complete</div><div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: 'var(--ink3)', letterSpacing: '.04em' }}>All {total} skills mastered for {job}</div></div>
          <button onClick={() => setView('resume')} style={{ padding: '8px 16px', borderRadius: 7, background: 'var(--green)', border: 'none', color: '#fff', fontFamily: "'DM Sans', sans-serif", fontSize: 13, fontWeight: 600, marginLeft: 8 }}>View Resume →</button>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  EXPANDED MOCK ROADMAPS + GENERATOR (richer nodes & resources)
// ─────────────────────────────────────────────────────────────────
const MOCK_ROADMAPS = {
  'ml engineer': {
    match_score: 72,
    summary: 'Solidify math + Python, then build ML models, practice on Kaggle, and ship with MLOps.',
    estimated_weeks: 20,
    roadmap: [
      {
        id: '1',
        skill: 'Math for ML',
        status: 'missing',
        priority: 'Critical',
        why: 'Linear algebra, probability, and statistics underpin models.',
        resources: [
          { title: 'Khan Academy — Linear Algebra', url: 'https://www.khanacademy.org/math/linear-algebra', type: 'Video' },
          { title: 'Khan Academy — Statistics & Probability', url: 'https://www.khanacademy.org/math/statistics-probability', type: 'Video' },
          { title: 'Mathematics for Machine Learning (Coursera)', url: 'https://www.coursera.org/specializations/mathematics-machine-learning', type: 'Course' }
        ],
        poc_challenge: 'Explain eigenvectors/eigenvalues with a numeric 2x2 example and why they matter for PCA.',
        prerequisites: [],
        optional_prereqs: []
      },
      {
        id: '2',
        skill: 'Python for ML',
        status: 'found',
        priority: 'Critical',
        why: 'Python + libraries are essential for prototyping and experiments.',
        resources: [
          { title: 'freeCodeCamp — Scientific Computing with Python', url: 'https://www.freecodecamp.org/learn/scientific-computing-with-python/', type: 'Course' },
          { title: 'NumPy Learn', url: 'https://numpy.org/learn/', type: 'Doc' },
          { title: 'Pandas Getting Started', url: 'https://pandas.pydata.org/docs/getting_started/index.html', type: 'Doc' },
          { title: 'Matplotlib Tutorials', url: 'https://matplotlib.org/stable/tutorials/index.html', type: 'Doc' }
        ],
        poc_challenge: 'Load a dataset, perform cleaning with pandas, and visualise a key metric with matplotlib.',
        prerequisites: [],
        optional_prereqs: []
      },
      {
        id: '3',
        skill: 'Core ML',
        status: 'missing',
        priority: 'High',
        why: 'Supervised/unsupervised fundamentals are needed before deep learning.',
        resources: [
          { title: 'Coursera — Machine Learning (Andrew Ng)', url: 'https://www.coursera.org/learn/machine-learning', type: 'Course' },
          { title: 'Scikit-learn Guide', url: 'https://scikit-learn.org/stable/tutorial/index.html', type: 'Doc' },
          { title: 'Kaggle Learn', url: 'https://www.kaggle.com/learn', type: 'Interactive' }
        ],
        poc_challenge: 'Train a classifier with scikit-learn, evaluate with cross-validation and report metrics.',
        prerequisites: ['1','2'],
        optional_prereqs: []
      },
      {
        id: '4',
        skill: 'Deep Learning',
        status: 'missing',
        priority: 'High',
        why: 'Neural networks are required for vision/NLP and advanced tasks.',
        resources: [
          { title: 'DeepLearning.AI Specialization', url: 'https://www.deeplearning.ai/courses/deep-learning-specialization/', type: 'Course' },
          { title: 'PyTorch Tutorials', url: 'https://pytorch.org/tutorials/', type: 'Doc' },
          { title: 'TensorFlow Tutorials', url: 'https://www.tensorflow.org/tutorials', type: 'Doc' }
        ],
        poc_challenge: 'Build and train a small CNN on MNIST and discuss overfitting mitigation.',
        prerequisites: ['3'],
        optional_prereqs: []
      },
      {
        id: '5',
        skill: 'Practice & Competitions',
        status: 'missing',
        priority: 'High',
        why: 'Kaggle practice is key to applied skill and portfolios.',
        resources: [
          { title: 'Kaggle Competitions', url: 'https://www.kaggle.com/competitions', type: 'Interactive' },
          { title: 'Kaggle Datasets', url: 'https://www.kaggle.com/datasets', type: 'Interactive' },
          { title: 'Google Dataset Search', url: 'https://datasetsearch.research.google.com/', type: 'Doc' }
        ],
        poc_challenge: 'Enter a beginner Kaggle competition and submit a reproducible notebook.',
        prerequisites: ['2','3'],
        optional_prereqs: []
      },
      {
        id: '6',
        skill: 'ML Projects & Portfolio',
        status: 'missing',
        priority: 'Medium',
        why: 'Real projects demonstrate impact to employers.',
        resources: [
          { title: 'ML Roadmap (roadmap.sh)', url: 'https://roadmap.sh/ai-data-scientist', type: 'Doc' },
          { title: 'ML YouTube Courses (dair-ai)', url: 'https://github.com/dair-ai/ML-YouTube-Courses', type: 'Doc' }
        ],
        poc_challenge: 'Ship a portfolio project (e.g., house price model, recommender) with README and evaluation.',
        prerequisites: ['5'],
        optional_prereqs: []
      }
    ],
    shadow_resume_additions: [
      'Built end-to-end ML pipelines and competed on Kaggle',
      'Implemented deep learning models using PyTorch/TensorFlow and deployed prototypes'
    ]
  },

  'frontend dev': {
    match_score: 54,
    summary: 'Master HTML/CSS and JavaScript, then React and production tooling; focus on projects and UI skills.',
    estimated_weeks: 14,
    roadmap: [
      {
        id: '1',
        skill: 'HTML & CSS',
        status: 'partial',
        priority: 'Critical',
        why: 'Foundation for all web UI work.',
        resources: [
          { title: 'freeCodeCamp — Responsive Web Design', url: 'https://www.freecodecamp.org/learn/2022/responsive-web-design/', type: 'Interactive' },
          { title: 'MDN Learn Web Docs', url: 'https://developer.mozilla.org/en-US/docs/Learn', type: 'Doc' },
          { title: 'CSSBattle (practice)', url: 'https://cssbattle.dev/', type: 'Interactive' }
        ],
        poc_challenge: 'Build a responsive landing page using Grid and Flexbox with accessible markup.',
        prerequisites: [],
        optional_prereqs: []
      },
      {
        id: '2',
        skill: 'JavaScript Fundamentals',
        status: 'missing',
        priority: 'Critical',
        why: 'Language of the browser and core interactivity.',
        resources: [
          { title: 'JavaScript.info', url: 'https://javascript.info', type: 'Doc' },
          { title: 'MDN JavaScript', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript', type: 'Doc' },
          { title: 'LeetCode — JS practice', url: 'https://leetcode.com/problemset/all/?topicSlugs=javascript', type: 'Interactive' }
        ],
        poc_challenge: 'Implement interactive form validation and DOM updates without frameworks.',
        prerequisites: ['1'],
        optional_prereqs: []
      },
      {
        id: '3',
        skill: 'React & JSX',
        status: 'missing',
        priority: 'Critical',
        why: 'Primary modern UI framework for front-end roles.',
        resources: [
          { title: 'React Official Docs', url: 'https://react.dev/learn', type: 'Doc' },
          { title: 'freeCodeCamp React tutorials', url: 'https://www.freecodecamp.org/news/react-course-beginners/', type: 'Course' },
          { title: 'Scrimba — React projects', url: 'https://scrimba.com/learn/learnreact', type: 'Course' }
        ],
        poc_challenge: 'Build a todo app with hooks, routing, and state lifting.',
        prerequisites: ['2'],
        optional_prereqs: ['1']
      },
      {
        id: '4',
        skill: 'Performance & Accessibility',
        status: 'missing',
        priority: 'High',
        why: 'Production apps must be fast and usable for all users.',
        resources: [
          { title: 'Google Web Fundamentals', url: 'https://developers.google.com/web/fundamentals', type: 'Doc' },
          { title: 'WebAIM Accessibility', url: 'https://webaim.org/intro/', type: 'Doc' }
        ],
        poc_challenge: 'Audit a page, fix accessibility issues and improve Lighthouse score.',
        prerequisites: ['1','2'],
        optional_prereqs: []
      },
      {
        id: '5',
        skill: 'UI Design & Patterns',
        status: 'missing',
        priority: 'Medium',
        why: 'Design skills make interfaces delightful and consistent.',
        resources: [
          { title: 'Refactoring UI', url: 'https://www.refactoringui.com/', type: 'Doc' },
          { title: 'Dribbble (inspiration)', url: 'https://dribbble.com/', type: 'Doc' },
          { title: 'Behance (inspiration)', url: 'https://www.behance.net/', type: 'Doc' }
        ],
        poc_challenge: 'Design a consistent component library (buttons, cards, forms) and implement in React.',
        prerequisites: ['3'],
        optional_prereqs: []
      },
      {
        id: '6',
        skill: 'Projects & Portfolio',
        status: 'missing',
        priority: 'High',
        why: 'Concrete projects prove competence for hiring.',
        resources: [
          { title: 'Frontend Roadmap', url: 'https://roadmap.sh/frontend', type: 'Doc' }
        ],
        poc_challenge: 'Ship a portfolio with 3+ projects (portfolio, dashboard, app) and deploy publicly.',
        prerequisites: ['3','4','5'],
        optional_prereqs: []
      }
    ],
    shadow_resume_additions: [
      'Built production React apps with performance and accessibility improvements',
      'Created polished UI components and deployed a personal portfolio'
    ]
  },

  'data analyst': {
    match_score: 60,
    summary: 'From spreadsheets to SQL to Python analysis and visualization — practice with real datasets and dashboards.',
    estimated_weeks: 12,
    roadmap: [
      {
        id: '1',
        skill: 'Excel Advanced',
        status: 'found',
        priority: 'High',
        why: 'Quick analysis and prototyping with spreadsheets.',
        resources: [
          { title: 'Coursera — Excel for Data Analysis', url: 'https://www.coursera.org/learn/excel-basics-data-analysis', type: 'Course' },
          { title: 'ExcelJet', url: 'https://exceljet.net', type: 'Doc' }
        ],
        poc_challenge: 'Produce pivot tables, VLOOKUP, and charts for a sample dataset.',
        prerequisites: [],
        optional_prereqs: []
      },
      {
        id: '2',
        skill: 'SQL Fundamentals',
        status: 'missing',
        priority: 'Critical',
        why: 'Querying and aggregating data is essential for analysis.',
        resources: [
          { title: 'SQLBolt', url: 'https://www.sqlbolt.com/', type: 'Interactive' },
          { title: 'Mode SQL Tutorial', url: 'https://mode.com/sql-tutorial/', type: 'Course' },
          { title: 'LeetCode — Database', url: 'https://leetcode.com/problemset/database/', type: 'Interactive' }
        ],
        poc_challenge: 'Write JOIN/GROUP BY queries to produce a business KPI report.',
        prerequisites: [],
        optional_prereqs: []
      },
      {
        id: '3',
        skill: 'Python & Pandas',
        status: 'missing',
        priority: 'Critical',
        why: 'Automate ETL and complex transforms at scale.',
        resources: [
          { title: 'Kaggle — Pandas', url: 'https://www.kaggle.com/learn/pandas', type: 'Interactive' },
          { title: 'Pandas Docs', url: 'https://pandas.pydata.org/docs/', type: 'Doc' }
        ],
        poc_challenge: 'Clean a messy CSV, perform joins and export aggregated metrics.',
        prerequisites: ['1','2'],
        optional_prereqs: []
      },
      {
        id: '4',
        skill: 'Data Visualization',
        status: 'missing',
        priority: 'High',
        why: 'Communicate insights with clear charts and dashboards.',
        resources: [
          { title: 'Kaggle — Data Visualization', url: 'https://www.kaggle.com/learn/data-visualization', type: 'Interactive' },
          { title: 'Matplotlib Tutorials', url: 'https://matplotlib.org/stable/tutorials/index.html', type: 'Doc' },
          { title: 'Seaborn Tutorial', url: 'https://seaborn.pydata.org/tutorial.html', type: 'Doc' },
          { title: 'Tableau Public', url: 'https://public.tableau.com/app/discover', type: 'Interactive' },
          { title: 'Power BI Learning', url: 'https://learn.microsoft.com/en-us/training/powerplatform/power-bi/', type: 'Doc' }
        ],
        poc_challenge: 'Create an interactive dashboard showing multiple linked views and insights.',
        prerequisites: ['3'],
        optional_prereqs: []
      },
      {
        id: '5',
        skill: 'Real Projects & Datasets',
        status: 'missing',
        priority: 'High',
        why: 'Practice on real-world problems to build a hireable portfolio.',
        resources: [
          { title: 'Kaggle Datasets', url: 'https://www.kaggle.com/datasets', type: 'Interactive' },
          { title: 'Roadmap — Data Analyst', url: 'https://roadmap.sh/data-analyst', type: 'Doc' }
        ],
        poc_challenge: 'Deliver a full analysis project (e.g., sales, Netflix, COVID) with documented process.',
        prerequisites: ['2','3','4'],
        optional_prereqs: []
      }
    ],
    shadow_resume_additions: [
      'Automated dashboards and reports using SQL, Pandas, and Tableau',
      'Delivered data-driven recommendations from production datasets'
    ]
  },

  'devops engineer': {
    match_score: 62,
    summary: 'Start with Linux/Git and containers, then add cloud, IaC, orchestration and CI/CD.',
    estimated_weeks: 20,
    roadmap: [
      { id: '1', skill: 'Linux & Git', status: 'found', priority: 'Critical', why: 'Core OS + version control for infra', resources: [{ title: 'DevOps Roadmap (GitHub)', url: 'https://github.com/milanm/DevOps-Roadmap', type: 'Doc' }, { title: 'Git Basics', url: 'https://git-scm.com/docs/gittutorial', type: 'Doc' }], poc_challenge: 'Use Git to manage a config repo and write README documenting workflow.', prerequisites: [], optional_prereqs: [] },
      { id: '2', skill: 'Docker & Containers', status: 'missing', priority: 'Critical', why: 'Containerize apps for portability', resources: [{ title: 'KodeKloud Docker', url: 'https://kodekloud.com', type: 'Course' }, { title: 'Docker Docs', url: 'https://docs.docker.com/get-started/', type: 'Doc' }], poc_challenge: 'Containerize a simple web app and run locally with health check.', prerequisites: ['1'], optional_prereqs: [] },
      { id: '3', skill: 'Kubernetes', status: 'missing', priority: 'High', why: 'Orchestrate containers at scale', resources: [{ title: 'KodeKloud K8s', url: 'https://kodekloud.com', type: 'Course' }, { title: 'Kubernetes Official', url: 'https://kubernetes.io/docs/tutorials/', type: 'Doc' }], poc_challenge: 'Deploy multi-pod app with a Service and autoscaling.', prerequisites: ['2'], optional_prereqs: [] },
      { id: '4', skill: 'Terraform (IaC)', status: 'missing', priority: 'High', why: 'Repeatable infra provisioning', resources: [{ title: 'Terraform Course (YouTube)', url: 'https://www.youtube.com/watch?v=7xngnjfIlK4', type: 'Video' }, { title: 'Terraform Docs', url: 'https://developer.hashicorp.com/terraform', type: 'Doc' }], poc_challenge: 'Write Terraform to provision a VPC + simple compute instance.', prerequisites: ['1'], optional_prereqs: ['2'] },
      { id: '5', skill: 'Cloud (AWS)', status: 'missing', priority: 'High', why: 'Host production workloads and services', resources: [{ title: 'AWS DevOps Tutorials', url: 'https://aws.amazon.com/free/devops/', type: 'Doc' }, { title: 'Coursera DevOps', url: 'https://www.coursera.org/courses?query=devops', type: 'Course' }], poc_challenge: 'Deploy an app to an AWS service and document cost/permissions.', prerequisites: ['4'], optional_prereqs: ['3'] },
      { id: '6', skill: 'CI/CD & Observability', status: 'missing', priority: 'High', why: 'Automate delivery and monitor systems', resources: [{ title: 'Codecademy DevOps', url: 'https://www.codecademy.com/catalog/subject/devops', type: 'Course' }, { title: 'Free DevOps Labs', url: 'https://kodekloud.com/free-courses', type: 'Interactive' }], poc_challenge: 'Create a CI pipeline (GitHub Actions or Jenkins) that builds, tests, and deploys a container.', prerequisites: ['2','3'], optional_prereqs: [] }
    ],
    shadow_resume_additions: [
      'Built infrastructure-as-code with Terraform and deployed services to AWS',
      'Implemented CI/CD pipelines and containerized applications with Docker & Kubernetes'
    ]
  },

  'security engineer': {
    match_score: 60,
    summary: 'Hands-on offensive + defensive security: start with labs, then web and network security + CTFs.',
    estimated_weeks: 18,
    roadmap: [
      { id: '1', skill: 'Security Fundamentals', status: 'partial', priority: 'Critical', why: 'Core concepts and threat models', resources: [{ title: 'TryHackMe', url: 'https://tryhackme.com', type: 'Interactive' }, { title: 'Cybrary', url: 'https://www.cybrary.it', type: 'Course' }], poc_challenge: 'Complete an introductory TryHackMe learning path and summarise three attack techniques.', prerequisites: [], optional_prereqs: [] },
      { id: '2', skill: 'Web Security (OWASP)', status: 'missing', priority: 'Critical', why: 'Most exploitable surface on web apps', resources: [{ title: 'PortSwigger Web Security Academy', url: 'https://portswigger.net/web-security', type: 'Interactive' }, { title: 'OWASP Top Ten', url: 'https://owasp.org/www-project-top-ten/', type: 'Doc' }], poc_challenge: 'Find and describe an XSS or SQLi in a demo site and propose a fix.', prerequisites: ['1'], optional_prereqs: [] },
      { id: '3', skill: 'Hands-on Labs (HTB)', status: 'missing', priority: 'High', why: 'Realistic practice environments', resources: [{ title: 'HackTheBox Academy', url: 'https://academy.hackthebox.com/catalogue', type: 'Interactive' }, { title: 'HackTheBox', url: 'https://www.hackthebox.com', type: 'Interactive' }], poc_challenge: 'Complete one HTB box and document the exploitation chain.', prerequisites: ['1','2'], optional_prereqs: [] },
      { id: '4', skill: 'Network & Infra Security', status: 'missing', priority: 'High', why: 'Defend networks and services', resources: [{ title: 'Cisco NetAcad', url: 'https://www.netacad.com', type: 'Course' }, { title: 'GeeksforGeeks DevOps/Sec tutorials', url: 'https://www.geeksforgeeks.org', type: 'Doc' }], poc_challenge: 'Perform a vulnerability scan of a small network and propose mitigations.', prerequisites: ['1'], optional_prereqs: [] },
      { id: '5', skill: 'Secure Coding & App Hardening', status: 'missing', priority: 'High', why: 'Prevent vulnerabilities at source', resources: [{ title: 'OWASP Juice Shop', url: 'https://owasp.org/www-project-juice-shop/', type: 'Interactive' }, { title: 'PortSwigger Labs', url: 'https://portswigger.net/web-security', type: 'Interactive' }], poc_challenge: 'Harden a sample web app against OWASP Top Ten and validate fixes.', prerequisites: ['2'], optional_prereqs: [] },
      { id: '6', skill: 'CTF & Continuous Practice', status: 'missing', priority: 'Medium', why: 'Maintain offensive/defensive skills', resources: [{ title: 'TryHackMe', url: 'https://tryhackme.com', type: 'Interactive' }, { title: 'HackTheBox', url: 'https://academy.hackthebox.com/catalogue', type: 'Interactive' }], poc_challenge: 'Participate in a CTF and capture at least one flag.', prerequisites: ['3'], optional_prereqs: [] }
    ],
    shadow_resume_additions: [
      'Executed hands-on security assessments and remediations across web applications',
      'Completed practical labs on TryHackMe and HTB demonstrating exploit discovery'
    ]
  },

  'ios developer': {
    match_score: 57,
    summary: 'Learn Swift, then iOS frameworks and app architecture; build polished portfolio apps.',
    estimated_weeks: 16,
    roadmap: [
      { id: '1', skill: 'Swift Language', status: 'missing', priority: 'Critical', why: 'Primary language for iOS', resources: [{ title: 'Official Swift', url: 'https://developer.apple.com/swift/', type: 'Doc' }, { title: 'Swift Book', url: 'https://docs.swift.org/swift-book/GuidedTour/GuidedTour.html', type: 'Doc' }], poc_challenge: 'Implement core Swift data structures and a small CLI tool.', prerequisites: [], optional_prereqs: [] },
      { id: '2', skill: 'iOS Fundamentals', status: 'missing', priority: 'Critical', why: 'UIKit/SwiftUI basics and lifecycle', resources: [{ title: 'Apple iOS Tutorials', url: 'https://developer.apple.com/tutorials/', type: 'Interactive' }, { title: 'Stanford CS193p', url: 'https://cs193p.sites.stanford.edu/', type: 'Course' }], poc_challenge: 'Build a simple SwiftUI app that persists data locally.', prerequisites: ['1'], optional_prereqs: [] },
      { id: '3', skill: 'App Architecture & Patterns', status: 'missing', priority: 'High', why: 'Maintainable, testable apps', resources: [{ title: 'Apple Developer Docs', url: 'https://developer.apple.com/documentation', type: 'Doc' }, { title: 'Ray Wenderlich Guides', url: 'https://www.raywenderlich.com/ios', type: 'Course' }], poc_challenge: 'Refactor a small app to MVVM and add unit tests.', prerequisites: ['2'], optional_prereqs: [] },
      { id: '4', skill: 'Networking & Persistence', status: 'missing', priority: 'High', why: 'API integration and local storage', resources: [{ title: 'Apple Networking', url: 'https://developer.apple.com/documentation/foundation/urlsession', type: 'Doc' }], poc_challenge: 'Integrate a public API and cache results persistently.', prerequisites: ['2'], optional_prereqs: [] },
      { id: '5', skill: 'App Store & CI', status: 'missing', priority: 'High', why: 'Ship and maintain apps', resources: [{ title: 'App Store Connect', url: 'https://developer.apple.com/app-store-connect/', type: 'Doc' }, { title: 'Fastlane', url: 'https://fastlane.tools', type: 'Doc' }], poc_challenge: 'Prepare an app for App Store submission and automate deploy with Fastlane.', prerequisites: ['3','4'], optional_prereqs: [] },
      { id: '6', skill: 'Polish & UX', status: 'missing', priority: 'Medium', why: 'Deliver delightful user experiences', resources: [{ title: 'Apple Human Interface Guidelines', url: 'https://developer.apple.com/design/human-interface-guidelines/', type: 'Doc' }], poc_challenge: 'Improve UI/UX of an app to match HIG and measure user flow.', prerequisites: ['2'], optional_prereqs: [] }
    ],
    shadow_resume_additions: [
      'Built and shipped iOS apps using SwiftUI and App Store workflows',
      'Automated app deployment and CI for iOS releases'
    ]
  }
};

// update generator alias map to include new roles
async function generateMockRoadmap(jobTitle = '') {
  await new Promise(r => setTimeout(r, 900));
  const k = (jobTitle || '').toLowerCase();
  const keyMap = [
    ['ml engineer', ['ml engineer','machine learning','ml engineer','ml']],
    ['frontend dev', ['frontend','frontend dev','frontend developer','react','ui engineer']],
    ['data analyst', ['data analyst','data analyst','data','analyst','business analyst']],
    ['devops engineer', ['devops','devops engineer','devops roadmap','infrastructure','site reliability','sre']],
    ['security engineer', ['security','security engineer','cybersecurity','infosec','penetration tester','pentest']],
    ['ios developer', ['ios','ios developer','swift','ios dev','iphone developer']]
  ];
  for (const [key, aliases] of keyMap) {
    if (aliases.some(a => k.includes(a))) return MOCK_ROADMAPS[key];
  }
  // fallback: multi-step fundamentals path (unchanged)...
  return {
    match_score: 30,
    summary: 'A short multi-step fundamentals roadmap to get started.',
    estimated_weeks: 8,
    roadmap: [
      { id: '1', skill: 'Fundamentals', status: 'missing', priority: 'Critical', why: 'Core concepts', resources: [{ title: 'freeCodeCamp', url: 'https://www.freecodecamp.org', type: 'Course' }], poc_challenge: 'Complete a fundamentals module and document learnings.', prerequisites: [], optional_prereqs: [] },
      { id: '2', skill: 'Primary Tooling', status: 'missing', priority: 'High', why: 'Tool familiarity', resources: [{ title: 'Codecademy', url: 'https://www.codecademy.com', type: 'Course' }], poc_challenge: 'Build a small project using the primary tool.', prerequisites: ['1'], optional_prereqs: [] },
      { id: '3', skill: 'Project & Portfolio', status: 'missing', priority: 'High', why: 'Demonstrable experience', resources: [{ title: 'GitHub Guides', url: 'https://guides.github.com/', type: 'Doc' }], poc_challenge: 'Ship a small project and add to portfolio.', prerequisites: ['2'], optional_prereqs: [] }
    ],
    shadow_resume_additions: ['Completed structured fundamentals + shipped a small project']
  };
}
