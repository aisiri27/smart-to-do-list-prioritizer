import { useState } from "react";

const WEIGHTS = { urgency: 0.4, importance: 0.35, effort: 0.25 };

function computeScore(task) {
  const effortScore = 6 - task.effort; // invert: less effort = higher priority
  return (
    task.urgency * WEIGHTS.urgency +
    task.importance * WEIGHTS.importance +
    effortScore * WEIGHTS.effort
  ).toFixed(2);
}

function getTrace(task) {
  const effortScore = 6 - task.effort;
  return [
    `Urgency (${task.urgency}/5) × 0.40 = ${(task.urgency * 0.4).toFixed(2)}`,
    `Importance (${task.importance}/5) × 0.35 = ${(task.importance * 0.35).toFixed(2)}`,
    `Effort inverse (${effortScore}/5) × 0.25 = ${(effortScore * 0.25).toFixed(2)}`,
    `Final Score = ${computeScore(task)}`,
  ];
}

function getBadge(score) {
  if (score >= 4) return { label: "🔴 Critical", color: "#ff4d4d" };
  if (score >= 3) return { label: "🟠 High", color: "#ff9900" };
  if (score >= 2) return { label: "🟡 Medium", color: "#f0c040" };
  return { label: "🟢 Low", color: "#4caf80" };
}

const defaultTasks = [
  { id: 1, title: "Submit assignment", subject: "Math", dueDate: "2026-03-13", urgency: 5, importance: 5, effort: 2, done: false },
  { id: 2, title: "Read chapter 4", subject: "History", dueDate: "2026-03-15", urgency: 3, importance: 4, effort: 3, done: false },
  { id: 3, title: "Practice problems", subject: "Physics", dueDate: "2026-03-14", urgency: 4, importance: 3, effort: 4, done: false },
];

const emptyForm = { title: "", subject: "", dueDate: "", urgency: 3, importance: 3, effort: 3 };

export default function App() {
  const [tasks, setTasks] = useState(defaultTasks);
  const [form, setForm] = useState(emptyForm);
  const [expandedId, setExpandedId] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAdvice, setAiAdvice] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [darkMode, setDarkMode] = useState(true);

  const sorted = [...tasks]
    .map(t => ({ ...t, score: parseFloat(computeScore(t)) }))
    .sort((a, b) => b.score - a.score);

  const done = sorted.filter(t => t.done);
  const pending = sorted.filter(t => !t.done);

  const addTask = () => {
    if (!form.title.trim()) return;
    setTasks(prev => [...prev, { ...form, id: Date.now(), done: false }]);
    setForm(emptyForm);
    setShowForm(false);
  };

  const toggleDone = id => setTasks(prev => prev.map(t => t.id === id ? { ...t, done: !t.done } : t));
  const deleteTask = id => setTasks(prev => prev.filter(t => t.id !== id));

  const askAI = async () => {
    setAiLoading(true);
    setAiAdvice("");
    const taskList = pending.map((t, i) =>
      `${i + 1}. "${t.title}" (Subject: ${t.subject}, Due: ${t.dueDate}, Score: ${t.score})`
    ).join("\n");

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{
            role: "user",
            content: `You are a smart student productivity coach. Here are a college student's pending tasks ranked by weighted priority score (urgency × 0.4 + importance × 0.35 + effort_inverse × 0.25):\n\n${taskList}\n\nGive a brief, motivating, practical study plan for today in 3-4 sentences. Be direct and actionable.`
          }]
        })
      });
      const data = await res.json();
      setAiAdvice(data.content?.[0]?.text || "Couldn't get advice.");
    } catch {
      setAiAdvice("Error connecting to AI. Please try again.");
    }
    setAiLoading(false);
  };

  const bg = darkMode ? "#0f1117" : "#f5f7fa";
  const card = darkMode ? "#1a1d27" : "#ffffff";
  const text = darkMode ? "#e8eaf0" : "#1a1d27";
  const sub = darkMode ? "#888" : "#666";
  const border = darkMode ? "#2a2d3a" : "#e0e0e0";
  const accent = "#6c63ff";

  const SliderField = ({ label, field, val }) => (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: sub, marginBottom: 4 }}>
        <span>{label}</span><span style={{ color: accent, fontWeight: 700 }}>{val}/5</span>
      </div>
      <input type="range" min={1} max={5} value={val}
        onChange={e => setForm(f => ({ ...f, [field]: parseInt(e.target.value) }))}
        style={{ width: "100%", accentColor: accent }} />
    </div>
  );

  const TaskCard = ({ task, rank }) => {
    const badge = getBadge(task.score);
    const open = expandedId === task.id;
    return (
      <div style={{
        background: card, border: `1px solid ${border}`, borderRadius: 12,
        padding: "14px 16px", marginBottom: 10,
        opacity: task.done ? 0.55 : 1,
        transition: "all 0.2s"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{
            minWidth: 28, height: 28, borderRadius: "50%", background: accent + "22",
            color: accent, fontWeight: 800, fontSize: 13,
            display: "flex", alignItems: "center", justifyContent: "center"
          }}>{rank}</span>
          <input type="checkbox" checked={task.done} onChange={() => toggleDone(task.id)}
            style={{ accentColor: accent, width: 16, height: 16, cursor: "pointer" }} />
          <div style={{ flex: 1 }}>
            <div style={{
              fontWeight: 600, fontSize: 15, color: text,
              textDecoration: task.done ? "line-through" : "none"
            }}>{task.title}</div>
            <div style={{ fontSize: 12, color: sub, marginTop: 2 }}>
              {task.subject} · Due {task.dueDate}
            </div>
          </div>
          <span style={{
            fontSize: 11, fontWeight: 700, padding: "3px 9px",
            borderRadius: 20, background: badge.color + "22", color: badge.color
          }}>{badge.label}</span>
          <span style={{
            fontSize: 18, fontWeight: 800, color: accent, minWidth: 36, textAlign: "right"
          }}>{task.score}</span>
          <button onClick={() => setExpandedId(open ? null : task.id)}
            style={{ background: "none", border: "none", color: sub, cursor: "pointer", fontSize: 18, padding: "0 4px" }}>
            {open ? "▲" : "▼"}
          </button>
          <button onClick={() => deleteTask(task.id)}
            style={{ background: "none", border: "none", color: "#ff4d4d", cursor: "pointer", fontSize: 16, padding: "0 4px" }}>
            ✕
          </button>
        </div>
        {open && (
          <div style={{
            marginTop: 12, padding: 12, background: darkMode ? "#12141e" : "#f0f0f8",
            borderRadius: 8, fontSize: 13
          }}>
            <div style={{ color: accent, fontWeight: 700, marginBottom: 6 }}>📊 Explanation Trace</div>
            {getTrace(task).map((line, i) => (
              <div key={i} style={{
                color: i === 3 ? text : sub,
                fontWeight: i === 3 ? 700 : 400,
                marginBottom: 3,
                fontFamily: "monospace"
              }}>→ {line}</div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ minHeight: "100vh", background: bg, color: text, fontFamily: "'Segoe UI', sans-serif", padding: "20px 16px" }}>
      <div style={{ maxWidth: 620, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: accent }}>⚡ Smart Prioritizer</h1>
            <p style={{ margin: "4px 0 0", color: sub, fontSize: 13 }}>Weighted scoring engine for students</p>
          </div>
          <button onClick={() => setDarkMode(d => !d)}
            style={{ background: card, border: `1px solid ${border}`, borderRadius: 20, padding: "6px 14px", color: text, cursor: "pointer", fontSize: 13 }}>
            {darkMode ? "☀️ Light" : "🌙 Dark"}
          </button>
        </div>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 20 }}>
          {[
            { label: "Total Tasks", val: tasks.length },
            { label: "Pending", val: pending.length },
            { label: "Completed", val: done.length },
          ].map(s => (
            <div key={s.label} style={{ background: card, border: `1px solid ${border}`, borderRadius: 12, padding: "12px 16px", textAlign: "center" }}>
              <div style={{ fontSize: 26, fontWeight: 800, color: accent }}>{s.val}</div>
              <div style={{ fontSize: 12, color: sub }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Progress bar */}
        <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 12, padding: "12px 16px", marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: sub, marginBottom: 6 }}>
            <span>Progress</span><span>{tasks.length ? Math.round((done.length / tasks.length) * 100) : 0}%</span>
          </div>
          <div style={{ height: 8, background: border, borderRadius: 8 }}>
            <div style={{
              height: 8, borderRadius: 8, background: `linear-gradient(90deg, ${accent}, #a78bfa)`,
              width: `${tasks.length ? (done.length / tasks.length) * 100 : 0}%`,
              transition: "width 0.4s"
            }} />
          </div>
        </div>

        {/* AI Advice */}
        <div style={{ background: card, border: `1px solid ${accent}44`, borderRadius: 12, padding: 16, marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: aiAdvice ? 10 : 0 }}>
            <span style={{ fontWeight: 700, color: accent, fontSize: 14 }}>🤖 AI Study Coach</span>
            <button onClick={askAI} disabled={aiLoading || pending.length === 0}
              style={{
                background: accent, color: "#fff", border: "none", borderRadius: 20,
                padding: "7px 16px", cursor: "pointer", fontWeight: 700, fontSize: 13,
                opacity: aiLoading || pending.length === 0 ? 0.6 : 1
              }}>
              {aiLoading ? "Thinking..." : "What should I focus on?"}
            </button>
          </div>
          {aiAdvice && <p style={{ margin: 0, color: text, fontSize: 14, lineHeight: 1.6 }}>{aiAdvice}</p>}
        </div>

        {/* Add Task */}
        <button onClick={() => setShowForm(f => !f)}
          style={{
            width: "100%", padding: "12px", borderRadius: 12, border: `2px dashed ${accent}`,
            background: "transparent", color: accent, fontWeight: 700, fontSize: 15,
            cursor: "pointer", marginBottom: 16
          }}>
          {showForm ? "✕ Cancel" : "+ Add New Task"}
        </button>

        {showForm && (
          <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 12, padding: 18, marginBottom: 20 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
              {[["Task Title", "title", "text"], ["Subject", "subject", "text"], ["Due Date", "dueDate", "date"]].map(([label, field, type]) => (
                <div key={field} style={{ gridColumn: field === "title" ? "1 / -1" : "auto" }}>
                  <label style={{ fontSize: 12, color: sub, display: "block", marginBottom: 4 }}>{label}</label>
                  <input type={type} value={form[field]}
                    onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))}
                    style={{
                      width: "100%", padding: "8px 12px", borderRadius: 8,
                      border: `1px solid ${border}`, background: darkMode ? "#12141e" : "#f8f8ff",
                      color: text, fontSize: 14, boxSizing: "border-box"
                    }} />
                </div>
              ))}
            </div>
            <SliderField label="Urgency (1=low, 5=very urgent)" field="urgency" val={form.urgency} />
            <SliderField label="Importance (1=low, 5=critical)" field="importance" val={form.importance} />
            <SliderField label="Effort required (1=easy, 5=hard)" field="effort" val={form.effort} />
            <button onClick={addTask}
              style={{
                width: "100%", padding: 12, borderRadius: 10, border: "none",
                background: `linear-gradient(90deg, ${accent}, #a78bfa)`,
                color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer", marginTop: 4
              }}>
              ✅ Add & Score Task
            </button>
          </div>
        )}

        {/* Task List */}
        {pending.length > 0 && (
          <>
            <div style={{ fontSize: 13, color: sub, fontWeight: 700, marginBottom: 8, letterSpacing: 1 }}>PENDING — RANKED BY PRIORITY</div>
            {pending.map((t, i) => <TaskCard key={t.id} task={t} rank={i + 1} />)}
          </>
        )}

        {done.length > 0 && (
          <>
            <div style={{ fontSize: 13, color: sub, fontWeight: 700, margin: "20px 0 8px", letterSpacing: 1 }}>COMPLETED</div>
            {done.map((t, i) => <TaskCard key={t.id} task={t} rank={"✓"} />)}
          </>
        )}

        {tasks.length === 0 && (
          <div style={{ textAlign: "center", color: sub, padding: 40 }}>
            No tasks yet. Add one above!
          </div>
        )}

        {/* Legend */}
        <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 12, padding: 14, marginTop: 20 }}>
          <div style={{ fontSize: 12, color: sub, fontWeight: 700, marginBottom: 8 }}>SCORING ENGINE</div>
          <div style={{ fontSize: 12, color: sub, fontFamily: "monospace", lineHeight: 1.8 }}>
            Score = Urgency×0.40 + Importance×0.35 + (6−Effort)×0.25<br />
            🔴 Critical ≥ 4.0 &nbsp;|&nbsp; 🟠 High ≥ 3.0 &nbsp;|&nbsp; 🟡 Medium ≥ 2.0 &nbsp;|&nbsp; 🟢 Low &lt; 2.0
          </div>
        </div>
      </div>
    </div>
  );
}
