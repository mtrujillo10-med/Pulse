import { useState, useEffect } from "react";

// ─── DATA ────────────────────────────────────────────────────────────────────

const SUBJECTS_BY_SEMESTER = {
  current: {
    label: "Semestre Actual (hasta julio 2025)",
    subjects: ["Ginecología & Obstetricia", "Urología", "Dermatología", "USMLE Step 1"],
  },
  next: {
    label: "Próximo Semestre (agosto+)",
    subjects: ["Pediatría", "Otorrinolaringología", "Oftalmología", "USMLE Step 1"],
  },
};

const DEFAULT_HABITS = [
  { id: 1, category: "estudio", label: "Estudio medicina (bloque 1)", duration: 60, icon: "🧬", color: "#4ECDC4" },
  { id: 2, category: "estudio", label: "Estudio medicina (bloque 2)", duration: 60, icon: "🧬", color: "#4ECDC4" },
  { id: 3, category: "estudio", label: "Estudio medicina (bloque 3)", duration: 60, icon: "🧬", color: "#4ECDC4" },
  { id: 4, category: "usmle",   label: "USMLE Step 1 – Practice Qs", duration: 45, icon: "🇺🇸", color: "#FF6B6B" },
  { id: 5, category: "deporte", label: "Gimnasio / Ejercicio",        duration: 60, icon: "🏋️", color: "#FFD93D" },
  { id: 6, category: "bienestar", label: "Sin celular (zona estudio)", duration: 120, icon: "📵", color: "#C77DFF" },
  { id: 7, category: "bienestar", label: "Tiempo personal / Descanso", duration: 30, icon: "🌿", color: "#06D6A0" },
  { id: 8, category: "rutina",  label: "Sueño suficiente",            duration: 0,  icon: "🌙", color: "#A8DADC" },
];

const CATEGORIES = {
  estudio:   { label: "Estudio",    color: "#4ECDC4" },
  usmle:     { label: "USMLE",      color: "#FF6B6B" },
  deporte:   { label: "Deporte",    color: "#FFD93D" },
  bienestar: { label: "Bienestar",  color: "#C77DFF" },
  rutina:    { label: "Rutina",     color: "#A8DADC" },
};

const DAY_NAMES_ES = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function getToday() {
  return new Date().toISOString().split("T")[0];
}

function getWeekDays() {
  const today = new Date();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(d.toISOString().split("T")[0]);
  }
  return days;
}

function useLocalStorage(key, initialValue) {
  const [state, setState] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }, [key, state]);

  return [state, setState];
}

// ─── CONFETTI ─────────────────────────────────────────────────────────────────

function ConfettiOverlay() {
  const pieces = Array.from({ length: 30 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 1.5,
    color: ["#4ECDC4", "#FF6B6B", "#FFD93D", "#06D6A0", "#C77DFF"][i % 5],
    size: 6 + Math.random() * 8,
  }));
  return (
    <div style={S.confettiOverlay}>
      <div style={S.confettiMsg}>🎉 ¡3 horas de estudio logradas!</div>
      {pieces.map((p) => (
        <div key={p.id} style={{
          position: "absolute", left: `${p.left}%`, top: "-10px",
          width: p.size, height: p.size, background: p.color,
          borderRadius: Math.random() > 0.5 ? "50%" : "2px",
          animation: `fall 2s ${p.delay}s linear forwards`,
        }} />
      ))}
      <style>{`@keyframes fall { to { transform: translateY(100vh) rotate(360deg); opacity: 0; } }`}</style>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────

export default function App() {
  const [view, setView] = useState("today");
  const [habits, setHabits]         = useLocalStorage("mh_habits", DEFAULT_HABITS);
  const [completed, setCompleted]   = useLocalStorage("mh_completed", {});
  const [notesByDate, setNotesByDate] = useLocalStorage("mh_notes", {});
  const [selectedDate, setSelectedDate] = useState(getToday());
  const [semesterView, setSemesterView] = useState("current");
  const [noteInput, setNoteInput]   = useState("");
  const [showAddHabit, setShowAddHabit] = useState(false);
  const [newHabit, setNewHabit]     = useState({ label: "", category: "estudio", duration: 30, icon: "⭐" });
  const [confetti, setConfetti]     = useState(false);
  const [streak, setStreak]         = useState(0);

  const today    = getToday();
  const weekDays = getWeekDays();

  // Load note for selected date
  useEffect(() => {
    setNoteInput(notesByDate[selectedDate] || "");
  }, [selectedDate, notesByDate]);

  // Calculate streak
  useEffect(() => {
    let s = 0;
    const d = new Date();
    while (true) {
      const key = d.toISOString().split("T")[0];
      const dayCompleted = completed[key] || [];
      const studyDone = habits.filter((h) => h.category === "estudio").every((h) => dayCompleted.includes(h.id));
      if (studyDone && dayCompleted.length > 0) { s++; d.setDate(d.getDate() - 1); }
      else break;
    }
    setStreak(s);
  }, [completed, habits]);

  const toggleHabit = (habitId) => {
    setCompleted((prev) => {
      const dayList = prev[selectedDate] || [];
      const wasDone = dayList.includes(habitId);
      const newList = wasDone ? dayList.filter((id) => id !== habitId) : [...dayList, habitId];
      const studyHabits = habits.filter((h) => h.category === "estudio");
      if (!wasDone && studyHabits.every((h) => newList.includes(h.id))) {
        setConfetti(true);
        setTimeout(() => setConfetti(false), 2500);
      }
      return { ...prev, [selectedDate]: newList };
    });
  };

  const getDayCompletion = (date) => {
    const dayList = completed[date] || [];
    return habits.length ? Math.round((dayList.length / habits.length) * 100) : 0;
  };

  const getStudyMinutes = (date) => {
    const dayList = completed[date] || [];
    return habits.filter((h) => h.category === "estudio" && dayList.includes(h.id)).reduce((s, h) => s + h.duration, 0);
  };

  const isDone = (habitId) => (completed[selectedDate] || []).includes(habitId);

  const addHabit = () => {
    if (!newHabit.label.trim()) return;
    setHabits((prev) => [...prev, { ...newHabit, id: Date.now(), color: CATEGORIES[newHabit.category]?.color || "#888" }]);
    setNewHabit({ label: "", category: "estudio", duration: 30, icon: "⭐" });
    setShowAddHabit(false);
  };

  const deleteHabit = (id) => setHabits((prev) => prev.filter((h) => h.id !== id));

  const saveNote = () => {
    if (!noteInput.trim()) return;
    setNotesByDate((prev) => ({ ...prev, [selectedDate]: noteInput }));
    alert("✅ Nota guardada");
  };

  const studyMin   = getStudyMinutes(selectedDate);
  const studyGoal  = 180;
  const studyPct   = Math.min((studyMin / studyGoal) * 100, 100);

  // ── RENDER ───────────────────────────────────────────────────────────────

  return (
    <div style={S.root}>
      {confetti && <ConfettiOverlay />}

      {/* ── HEADER ── */}
      <div style={S.header}>
        <div style={S.headerTop}>
          <div>
            <div style={S.appTitle}>MediHábitos</div>
            <div style={S.appSubtitle}>Las Condes, Chile 🇨🇱 · Medicina</div>
          </div>
          <div style={S.streakBadge}>
            🔥 <span style={S.streakNum}>{streak}</span>
            <span style={S.streakLabel}> días</span>
          </div>
        </div>
        <div style={S.studyGoalCard}>
          <div style={S.studyGoalRow}>
            <span style={S.studyGoalLabel}>🧬 Meta de estudio hoy</span>
            <span style={S.studyGoalValue}>{studyMin} / {studyGoal} min</span>
          </div>
          <div style={S.progressBar}>
            <div style={{ ...S.progressFill, width: `${studyPct}%`, background: studyPct >= 100 ? "linear-gradient(90deg,#06D6A0,#4ECDC4)" : "linear-gradient(90deg,#4ECDC4,#2563EB)" }} />
          </div>
          {studyPct >= 100 && <div style={S.goalReached}>✅ ¡Meta de 3 horas alcanzada!</div>}
        </div>
      </div>

      {/* ── NAV ── */}
      <div style={S.nav}>
        {[{ key: "today", label: "Hoy", icon: "📋" }, { key: "week", label: "Semana", icon: "📅" }, { key: "semester", label: "Ramos", icon: "🎓" }].map((tab) => (
          <button key={tab.key} style={{ ...S.navBtn, ...(view === tab.key ? S.navBtnActive : {}) }} onClick={() => setView(tab.key)}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* ── TODAY ── */}
      {view === "today" && (
        <div style={S.content}>
          <div style={S.dateLabel}>
            {new Date(selectedDate + "T12:00:00").toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long" })}
          </div>

          {Object.entries(CATEGORIES).map(([catKey, cat]) => {
            const catHabits = habits.filter((h) => h.category === catKey);
            if (!catHabits.length) return null;
            return (
              <div key={catKey} style={S.categorySection}>
                <div style={{ ...S.categoryLabel, color: cat.color }}>{cat.label}</div>
                {catHabits.map((habit) => {
                  const done = isDone(habit.id);
                  return (
                    <div key={habit.id} style={{ ...S.habitCard, borderLeftColor: habit.color, opacity: done ? 0.7 : 1 }}>
                      <div style={S.habitLeft}>
                        <span style={S.habitIcon}>{habit.icon}</span>
                        <div>
                          <div style={{ ...S.habitLabel, textDecoration: done ? "line-through" : "none" }}>{habit.label}</div>
                          {habit.duration > 0 && <div style={S.habitDuration}>{habit.duration} min</div>}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                        <button style={{ ...S.checkBtn, background: done ? habit.color : "transparent", borderColor: habit.color }} onClick={() => toggleHabit(habit.id)}>
                          {done ? "✓" : ""}
                        </button>
                        <button style={S.deleteBtn} onClick={() => deleteHabit(habit.id)}>✕</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}

          <div style={S.notesSection}>
            <div style={S.categoryLabel}>📝 Notas del día</div>
            <textarea style={S.noteInput} placeholder="¿Qué aprendiste hoy? ¿Cómo te fue?" value={noteInput} onChange={(e) => setNoteInput(e.target.value)} rows={3} />
            <button style={S.saveNoteBtn} onClick={saveNote}>Guardar nota</button>
          </div>

          <button style={S.addHabitBtn} onClick={() => setShowAddHabit(!showAddHabit)}>
            {showAddHabit ? "✕ Cancelar" : "+ Agregar hábito"}
          </button>

          {showAddHabit && (
            <div style={S.addHabitForm}>
              <input style={S.formInput} placeholder="Nombre del hábito" value={newHabit.label} onChange={(e) => setNewHabit({ ...newHabit, label: e.target.value })} />
              <input style={S.formInput} placeholder="Emoji (ej: 📚)" value={newHabit.icon} onChange={(e) => setNewHabit({ ...newHabit, icon: e.target.value })} />
              <div style={S.formRow}>
                <select style={S.formSelect} value={newHabit.category} onChange={(e) => setNewHabit({ ...newHabit, category: e.target.value })}>
                  {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                <input style={{ ...S.formInput, width: "80px", marginBottom: 0 }} type="number" placeholder="Min" value={newHabit.duration} onChange={(e) => setNewHabit({ ...newHabit, duration: Number(e.target.value) })} />
              </div>
              <button style={S.saveNoteBtn} onClick={addHabit}>Agregar</button>
            </div>
          )}
        </div>
      )}

      {/* ── WEEK ── */}
      {view === "week" && (
        <div style={S.content}>
          <div style={S.weekGrid}>
            {weekDays.map((date) => {
              const d   = new Date(date + "T12:00:00");
              const pct = getDayCompletion(date);
              const sm  = getStudyMinutes(date);
              return (
                <button key={date} style={{ ...S.dayCard, ...(date === selectedDate ? S.dayCardSelected : {}), ...(date === today ? S.dayCardToday : {}) }}
                  onClick={() => { setSelectedDate(date); setView("today"); }}>
                  <div style={S.dayName}>{DAY_NAMES_ES[d.getDay()]}</div>
                  <div style={S.dayNum}>{d.getDate()}</div>
                  <div style={S.dayCircleWrap}>
                    <svg width="40" height="40">
                      <circle cx="20" cy="20" r="16" fill="none" stroke="#1e2a3a" strokeWidth="4" />
                      <circle cx="20" cy="20" r="16" fill="none"
                        stroke={pct >= 100 ? "#06D6A0" : pct > 50 ? "#4ECDC4" : "#2563EB"}
                        strokeWidth="4"
                        strokeDasharray={`${(pct / 100) * 100.5} 100.5`}
                        strokeLinecap="round"
                        transform="rotate(-90 20 20)" />
                    </svg>
                    <div style={S.dayPct}>{pct}%</div>
                  </div>
                  <div style={S.dayStudy}>{sm}′</div>
                </button>
              );
            })}
          </div>

          <div style={S.weekStats}>
            {[
              { num: weekDays.filter((d) => getStudyMinutes(d) >= 180).length, label: "Días con 3h+ estudio" },
              { num: `${Math.round(weekDays.reduce((s, d) => s + getStudyMinutes(d), 0) / 60)}h`, label: "Total estudio semana" },
              { num: weekDays.filter((d) => (completed[d] || []).includes(5)).length, label: "Días de gym" },
            ].map((s, i) => (
              <div key={i} style={S.statCard}>
                <div style={S.statNum}>{s.num}</div>
                <div style={S.statLabel}>{s.label}</div>
              </div>
            ))}
          </div>

          <div style={S.matrixSection}>
            <div style={S.categoryLabel}>Matriz semanal</div>
            {habits.map((habit) => (
              <div key={habit.id} style={S.matrixRow}>
                <div style={S.matrixLabel}>{habit.icon} {habit.label.slice(0, 16)}</div>
                <div style={{ display: "flex", gap: "4px" }}>
                  {weekDays.map((date) => (
                    <div key={date} style={{ ...S.matrixDot, background: (completed[date] || []).includes(habit.id) ? habit.color : "#1e2a3a" }} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── SEMESTER ── */}
      {view === "semester" && (
        <div style={S.content}>
          <div style={S.semesterToggle}>
            {Object.entries(SUBJECTS_BY_SEMESTER).map(([key]) => (
              <button key={key} style={{ ...S.semBtn, ...(semesterView === key ? S.semBtnActive : {}) }} onClick={() => setSemesterView(key)}>
                {key === "current" ? "📌 Actual" : "🚀 Próximo"}
              </button>
            ))}
          </div>

          <div style={S.semesterCard}>
            <div style={S.semesterTitle}>{SUBJECTS_BY_SEMESTER[semesterView].label}</div>
            {SUBJECTS_BY_SEMESTER[semesterView].subjects.map((subj, i) => (
              <div key={i} style={S.subjRow}>
                <div style={S.subjDot} />
                <div style={S.subjLabel}>{subj}</div>
              </div>
            ))}
          </div>

          <div style={S.usmleCard}>
            <div style={S.usmleTitle}>🇺🇸 USMLE Step 1</div>
            <div style={S.usmleText}>Meta: convalidación 2028 · EE.UU.</div>
            <div style={S.usmleProgressLabel}>
              Días con práctica esta semana: <strong>{weekDays.filter((d) => (completed[d] || []).includes(4)).length}/7</strong>
            </div>
            <div style={S.progressBar}>
              <div style={{ ...S.progressFill, width: `${(weekDays.filter((d) => (completed[d] || []).includes(4)).length / 7) * 100}%`, background: "linear-gradient(90deg,#FF6B6B,#FF9A3C)" }} />
            </div>
          </div>

          <div style={S.tipsCard}>
            <div style={S.tipsTitle}>💡 Consejos para tu rutina</div>
            {[
              "Bloquea Instagram/TikTok entre las 8AM–2PM",
              "Estudia en bloques Pomodoro de 50+10 min",
              "Usa AnkiDroid para USMLE 15 min/día",
              "Duerme mínimo 7 horas para consolidar memoria",
              "Gym: 3–4 veces a la semana, 1 hora",
            ].map((tip, i) => (
              <div key={i} style={S.tipRow}>
                <span style={S.tipDot}>→</span>
                <span style={S.tipText}>{tip}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────

const S = {
  root: { fontFamily: "'DM Sans','Segoe UI',sans-serif", background: "#0a1628", color: "#e8f4f8", minHeight: "100vh", maxWidth: "430px", margin: "0 auto", paddingBottom: "40px" },
  header: { background: "linear-gradient(135deg,#0f2342,#0a1628)", padding: "20px 16px 14px", borderBottom: "1px solid #1e2a3a" },
  headerTop: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "14px" },
  appTitle: { fontSize: "22px", fontWeight: "800", letterSpacing: "-0.5px", color: "#4ECDC4" },
  appSubtitle: { fontSize: "11px", color: "#7a9bb5", marginTop: "2px" },
  streakBadge: { background: "linear-gradient(135deg,#FF6B6B,#FF9A3C)", borderRadius: "12px", padding: "6px 12px", display: "flex", alignItems: "center", fontSize: "14px" },
  streakNum: { fontWeight: "800", fontSize: "18px" },
  streakLabel: { fontSize: "10px", opacity: 0.9 },
  studyGoalCard: { background: "#111e30", borderRadius: "12px", padding: "12px 14px" },
  studyGoalRow: { display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "13px" },
  studyGoalLabel: { color: "#7a9bb5" },
  studyGoalValue: { fontWeight: "700", color: "#4ECDC4" },
  progressBar: { background: "#1e2a3a", borderRadius: "6px", height: "8px", overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: "6px", transition: "width 0.5s ease" },
  goalReached: { marginTop: "6px", fontSize: "12px", color: "#06D6A0", fontWeight: "600" },
  nav: { display: "flex", background: "#0f1e30", borderBottom: "1px solid #1e2a3a" },
  navBtn: { flex: 1, padding: "12px 4px", border: "none", background: "transparent", color: "#4a6a82", fontSize: "12px", fontWeight: "600", cursor: "pointer", borderBottom: "3px solid transparent", transition: "all 0.2s" },
  navBtnActive: { color: "#4ECDC4", borderBottomColor: "#4ECDC4", background: "#0a1628" },
  content: { padding: "16px" },
  dateLabel: { fontSize: "13px", color: "#7a9bb5", marginBottom: "14px", textTransform: "capitalize" },
  categorySection: { marginBottom: "16px" },
  categoryLabel: { fontSize: "11px", fontWeight: "700", letterSpacing: "1px", textTransform: "uppercase", marginBottom: "8px", color: "#7a9bb5" },
  habitCard: { background: "#111e30", borderRadius: "12px", padding: "12px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", borderLeft: "3px solid #4ECDC4", transition: "opacity 0.2s" },
  habitLeft: { display: "flex", alignItems: "center", gap: "10px" },
  habitIcon: { fontSize: "20px" },
  habitLabel: { fontSize: "14px", fontWeight: "600", color: "#e8f4f8" },
  habitDuration: { fontSize: "11px", color: "#7a9bb5", marginTop: "2px" },
  checkBtn: { width: "30px", height: "30px", borderRadius: "50%", border: "2px solid", cursor: "pointer", fontSize: "16px", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "700", color: "#0a1628", transition: "all 0.15s" },
  deleteBtn: { background: "transparent", border: "none", color: "#3a4f66", cursor: "pointer", fontSize: "12px", padding: "4px" },
  notesSection: { marginTop: "16px", marginBottom: "8px" },
  noteInput: { width: "100%", background: "#111e30", border: "1px solid #1e2a3a", borderRadius: "10px", color: "#e8f4f8", padding: "10px 12px", fontSize: "13px", resize: "none", fontFamily: "inherit", boxSizing: "border-box" },
  saveNoteBtn: { marginTop: "8px", background: "#4ECDC4", color: "#0a1628", border: "none", borderRadius: "8px", padding: "8px 18px", fontWeight: "700", fontSize: "13px", cursor: "pointer" },
  addHabitBtn: { width: "100%", marginTop: "12px", background: "transparent", border: "1px dashed #2563EB", borderRadius: "10px", color: "#4ECDC4", padding: "10px", fontSize: "13px", cursor: "pointer", fontWeight: "600" },
  addHabitForm: { background: "#111e30", borderRadius: "12px", padding: "14px", marginTop: "10px" },
  formInput: { width: "100%", background: "#1e2a3a", border: "1px solid #2a3f56", borderRadius: "8px", color: "#e8f4f8", padding: "8px 10px", fontSize: "13px", marginBottom: "8px", fontFamily: "inherit", boxSizing: "border-box" },
  formRow: { display: "flex", gap: "8px", marginBottom: "8px" },
  formSelect: { flex: 1, background: "#1e2a3a", border: "1px solid #2a3f56", borderRadius: "8px", color: "#e8f4f8", padding: "8px 10px", fontSize: "13px", fontFamily: "inherit" },
  weekGrid: { display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: "6px", marginBottom: "16px" },
  dayCard: { background: "#111e30", border: "1px solid #1e2a3a", borderRadius: "10px", padding: "6px 2px", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", transition: "all 0.15s" },
  dayCardSelected: { borderColor: "#4ECDC4", background: "#0f2342" },
  dayCardToday: { borderColor: "#2563EB" },
  dayName: { fontSize: "9px", color: "#7a9bb5", fontWeight: "700" },
  dayNum: { fontSize: "13px", fontWeight: "800", color: "#e8f4f8" },
  dayCircleWrap: { position: "relative", width: "40px", height: "40px" },
  dayPct: { position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", fontSize: "8px", fontWeight: "700", color: "#4ECDC4" },
  dayStudy: { fontSize: "9px", color: "#7a9bb5" },
  weekStats: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "8px", marginBottom: "16px" },
  statCard: { background: "#111e30", borderRadius: "10px", padding: "12px 8px", textAlign: "center" },
  statNum: { fontSize: "22px", fontWeight: "800", color: "#4ECDC4" },
  statLabel: { fontSize: "10px", color: "#7a9bb5", marginTop: "2px" },
  matrixSection: { marginTop: "8px" },
  matrixRow: { display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" },
  matrixLabel: { width: "120px", fontSize: "11px", color: "#7a9bb5", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flexShrink: 0 },
  matrixDot: { width: "24px", height: "24px", borderRadius: "6px", transition: "background 0.2s" },
  semesterToggle: { display: "flex", gap: "8px", marginBottom: "16px" },
  semBtn: { flex: 1, background: "#111e30", border: "1px solid #1e2a3a", borderRadius: "10px", color: "#7a9bb5", padding: "10px", fontWeight: "700", fontSize: "12px", cursor: "pointer" },
  semBtnActive: { borderColor: "#4ECDC4", color: "#4ECDC4", background: "#0f2342" },
  semesterCard: { background: "#111e30", borderRadius: "14px", padding: "16px", marginBottom: "14px" },
  semesterTitle: { fontSize: "12px", color: "#7a9bb5", marginBottom: "12px", fontWeight: "700" },
  subjRow: { display: "flex", alignItems: "center", gap: "10px", padding: "8px 0", borderBottom: "1px solid #1e2a3a" },
  subjDot: { width: "8px", height: "8px", borderRadius: "50%", background: "#4ECDC4", flexShrink: 0 },
  subjLabel: { fontSize: "14px", fontWeight: "600" },
  usmleCard: { background: "linear-gradient(135deg,#1a0f2e,#0f1e30)", border: "1px solid #FF6B6B44", borderRadius: "14px", padding: "16px", marginBottom: "14px" },
  usmleTitle: { fontSize: "16px", fontWeight: "800", marginBottom: "4px" },
  usmleText: { fontSize: "12px", color: "#7a9bb5", marginBottom: "12px" },
  usmleProgressLabel: { fontSize: "12px", color: "#7a9bb5", marginBottom: "6px" },
  tipsCard: { background: "#111e30", borderRadius: "14px", padding: "16px" },
  tipsTitle: { fontSize: "13px", fontWeight: "700", marginBottom: "10px", color: "#FFD93D" },
  tipRow: { display: "flex", gap: "8px", marginBottom: "8px", alignItems: "flex-start" },
  tipDot: { color: "#4ECDC4", fontWeight: "700", flexShrink: 0, marginTop: "1px" },
  tipText: { fontSize: "13px", color: "#a8c0d0", lineHeight: "1.4" },
  confettiOverlay: { position: "fixed", inset: 0, zIndex: 999, pointerEvents: "none", display: "flex", alignItems: "flex-start", justifyContent: "center", paddingTop: "80px", overflow: "hidden" },
  confettiMsg: { background: "#06D6A0", color: "#0a1628", fontWeight: "800", fontSize: "16px", padding: "12px 22px", borderRadius: "30px", zIndex: 1000, boxShadow: "0 4px 20px #06D6A040" },
};
