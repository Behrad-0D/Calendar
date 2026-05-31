import { useState, useEffect } from "react";

const STORAGE_KEY = "calendar-events";
const LEGACY_STORAGE_KEY = "grindcal-events";

const CATEGORIES = {
  coding:   { label: "Programming", emoji: "💻", color: "#1d7afc", bg: "#1d7afc18", light: "#e8f1ff" },
  studying: { label: "Studying",    emoji: "📚", color: "#f59e0b", bg: "#f59e0b18", light: "#fff8e8" },
  gaming:   { label: "Break",       emoji: "🎮", color: "#8b5cf6", bg: "#8b5cf618", light: "#f3eeff" },
  shower:   { label: "Shower",      emoji: "🚿", color: "#06b6d4", bg: "#06b6d418", light: "#e6fafd" },
  family:   { label: "Family",      emoji: "👨‍👩‍👧", color: "#ec4899", bg: "#ec489918", light: "#fdf2f8" },
};

const ROW_H = 56;
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function getWeekDates(date) {
  const d = new Date(date);
  const start = new Date(d);
  start.setDate(d.getDate() - d.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const nd = new Date(start);
    nd.setDate(start.getDate() + i);
    return nd;
  });
}

function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

const defaultEvents = [
  { id: 1, title: "React Practice",  category: "coding",   date: new Date().toDateString(), startHour: 10, duration: 2 },
  { id: 2, title: "Algorithms",      category: "studying", date: new Date().toDateString(), startHour: 14, duration: 1 },
  { id: 3, title: "Quick Bug Fix",   category: "coding",   date: new Date().toDateString(), startHour: 16, duration: 0.5 },
  { id: 4, title: "Gaming Session",  category: "gaming",   date: new Date().toDateString(), startHour: 20, duration: 2 },
];

function loadSavedEvents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return defaultEvents;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return defaultEvents;
    return parsed;
  } catch {
    return defaultEvents;
  }
}

function saveEventsToDisk(events) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  } catch (err) {
    console.error("Could not save events:", err);
  }
}

export default function App() {
  const [today]       = useState(new Date());
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [events,      setEvents]      = useState(loadSavedEvents);
  const [modal,       setModal]       = useState(null);
  const [form,        setForm]        = useState({ title: "", category: "coding", startHour: 9, duration: 1 });
  const [view,        setView]        = useState("week");
  const [selectedDay, setSelectedDay] = useState(new Date());
  const [saveHint,    setSaveHint]    = useState(false);

  useEffect(() => {
    saveEventsToDisk(events);
    setSaveHint(true);
    const t = setTimeout(() => setSaveHint(false), 1500);
    return () => clearTimeout(t);
  }, [events]);

  const weekDates = getWeekDates(currentWeek);

  function openAddModal(date, hour) {
    setForm({ title: "", category: "coding", startHour: hour, duration: 1 });
    setModal({ mode: "add", date: date.toDateString(), hour });
  }

  function openEditModal(ev) {
    setForm({ title: ev.title, category: ev.category, startHour: ev.startHour, duration: ev.duration });
    setModal({ mode: "edit", eventId: ev.id, date: ev.date });
  }

  function saveEvent() {
    if (!form.title.trim()) return;
    if (modal.mode === "add") {
      setEvents(prev => [...prev, {
        id: Date.now(),
        title: form.title,
        category: form.category,
        date: modal.date,
        startHour: Number(form.startHour),
        duration: Number(form.duration),
      }]);
    } else {
      setEvents(prev => prev.map(e => e.id === modal.eventId
        ? { ...e, title: form.title, category: form.category, startHour: Number(form.startHour), duration: Number(form.duration) }
        : e));
    }
    setModal(null);
  }

  function deleteEvent(id) {
    setEvents(prev => prev.filter(e => e.id !== id));
    setModal(null);
  }

  function prevWeek() { const d = new Date(currentWeek); d.setDate(d.getDate() - 7); setCurrentWeek(d); }
  function nextWeek() { const d = new Date(currentWeek); d.setDate(d.getDate() + 7); setCurrentWeek(d); }

  const displayDates = view === "week" ? weekDates : [selectedDay];
  const totalH = 24 * ROW_H;

  const totalByCategory = Object.fromEntries(
    Object.keys(CATEGORIES).map(cat => [
      cat,
      events.filter(e => e.category === cat).reduce((s, e) => s + Number(e.duration), 0)
    ])
  );

  const hourLabel = h => h === 0 ? "12 AM" : h < 12 ? `${h} AM` : h === 12 ? "12 PM" : `${h - 12} PM`;

  function handleColumnClick(e, date) {
    const rect = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const hour = Math.floor(y / ROW_H);
    openAddModal(date, Math.max(0, Math.min(23, hour)));
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f5f7fa", fontFamily: "'DM Sans', sans-serif", color: "#1a1a2e", display: "flex", flexDirection: "column" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Serif+Display&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 5px; background: #eee; }
        ::-webkit-scrollbar-thumb { background: #ccc; border-radius: 3px; }
        .time-col:hover { background: #e8f0fe33 !important; cursor: pointer; }
        .event-pill { cursor: pointer; transition: box-shadow 0.15s, transform 0.1s; }
        .event-pill:hover { box-shadow: 0 4px 14px #0002; transform: translateY(-1px); z-index: 10; }
        .btn-ghost:hover { background: #e8eaf0 !important; }
        .view-btn:hover { opacity: 0.85; }
        .cat-chip:hover { opacity: 0.8; }
        .overlay { animation: fIn 0.15s ease; }
        @keyframes fIn { from { opacity:0 } to { opacity:1 } }
        .modal { animation: sUp 0.18s ease; }
        @keyframes sUp { from { transform:translateY(10px);opacity:0 } to { transform:translateY(0);opacity:1 } }
        input, select { outline: none; font-family: 'DM Sans', sans-serif; }
        input:focus, select:focus { border-color: #1d7afc !important; box-shadow: 0 0 0 3px #1d7afc22 !important; }
        .add-fab:hover { background: #1561d4 !important; box-shadow: 0 6px 20px #1d7afc55 !important; }
      `}</style>

      <div style={{ background: "#fff", borderBottom: "1px solid #e8eaed", padding: "16px 28px", display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap", boxShadow: "0 1px 4px #0000000a" }}>
        <div>
          <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 24, color: "#1a1a2e", lineHeight: 1 }}>Calendar</div>
          <div style={{ fontSize: 11, color: "#9aa0b0", marginTop: 3, letterSpacing: 0.5 }}>
            Your personal schedule
            {saveHint && <span style={{ color: "#22c55e", marginLeft: 8 }}>· Saved</span>}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, marginLeft: "auto", flexWrap: "wrap" }}>
          {Object.entries(CATEGORIES).map(([key, cat]) => (
            <div key={key} style={{ background: cat.light, border: `1.5px solid ${cat.color}33`, borderRadius: 20, padding: "5px 14px", display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
              <span style={{ fontSize: 14 }}>{cat.emoji}</span>
              <span style={{ fontWeight: 700, color: cat.color }}>{totalByCategory[key]}h</span>
              <span style={{ color: "#6b7280" }}>{cat.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ background: "#fff", borderBottom: "1px solid #e8eaed", padding: "10px 28px", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <button className="btn-ghost" onClick={prevWeek} style={ghostBtn}>‹</button>
        <button className="btn-ghost" onClick={() => setCurrentWeek(new Date())} style={{ ...ghostBtn, fontSize: 11, padding: "6px 14px", fontWeight: 600, letterSpacing: 0.5 }}>Today</button>
        <button className="btn-ghost" onClick={nextWeek} style={ghostBtn}>›</button>
        <span style={{ fontSize: 13, color: "#6b7280", fontWeight: 500, marginLeft: 4 }}>
          {MONTHS[weekDates[0].getMonth()]} {weekDates[0].getDate()} – {MONTHS[weekDates[6].getMonth()]} {weekDates[6].getDate()}, {weekDates[6].getFullYear()}
        </span>
        <div style={{ marginLeft: "auto", display: "flex", gap: 4, background: "#f0f2f5", borderRadius: 8, padding: 3 }}>
          {["week", "day"].map(v => (
            <button key={v} className="view-btn" onClick={() => setView(v)} style={{
              background: view === v ? "#fff" : "transparent", border: "none", borderRadius: 6,
              color: view === v ? "#1a1a2e" : "#9aa0b0", padding: "5px 16px", fontSize: 12, fontWeight: 600,
              cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
              boxShadow: view === v ? "0 1px 4px #0000001a" : "none", transition: "all 0.15s",
            }}>{v.charAt(0).toUpperCase() + v.slice(1)}</button>
          ))}
        </div>
        <button className="add-fab" onClick={() => openAddModal(view === "day" ? selectedDay : today, 9)} style={{
          background: "#1d7afc", color: "#fff", border: "none", borderRadius: 8,
          padding: "7px 16px", fontSize: 12, fontWeight: 700, cursor: "pointer",
          display: "flex", alignItems: "center", gap: 6,
          boxShadow: "0 2px 8px #1d7afc44", transition: "all 0.15s",
          fontFamily: "'DM Sans', sans-serif",
        }}>
          <span style={{ fontSize: 16, lineHeight: 1 }}>+</span> Add Event
        </button>
      </div>

      {view === "day" && (
        <div style={{ background: "#fff", borderBottom: "1px solid #e8eaed", padding: "8px 28px", display: "flex", gap: 4 }}>
          {weekDates.map((d, i) => (
            <button key={i} onClick={() => setSelectedDay(d)} style={{
              background: sameDay(d, selectedDay) ? "#1d7afc" : "transparent",
              border: `1.5px solid ${sameDay(d, selectedDay) ? "#1d7afc" : "#e8eaed"}`,
              color: sameDay(d, selectedDay) ? "#fff" : sameDay(d, today) ? "#1d7afc" : "#6b7280",
              borderRadius: 8, padding: "6px 14px", fontSize: 12, fontWeight: 600,
              cursor: "pointer", fontFamily: "'DM Sans', sans-serif", transition: "all 0.15s",
            }}>
              {DAYS[d.getDay()]} {d.getDate()}
            </button>
          ))}
        </div>
      )}

      <div style={{ flex: 1, overflowY: "auto", padding: "16px 28px 32px" }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: `52px repeat(${displayDates.length}, 1fr)`,
          minWidth: 520,
          background: "#fff",
          borderRadius: 12,
          border: "1px solid #e8eaed",
          overflow: "hidden",
          boxShadow: "0 2px 12px #0000000a",
        }}>
          <div style={{ background: "#fafbfc", borderBottom: "1px solid #e8eaed", height: 44 }} />
          {displayDates.map((d, i) => (
            <div key={i} style={{
              height: 44, display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center",
              borderLeft: "1px solid #e8eaed", borderBottom: "1px solid #e8eaed",
              background: sameDay(d, today) ? "#e8f1ff" : "#fafbfc",
            }}>
              <span style={{ fontSize: 10, color: sameDay(d, today) ? "#1d7afc" : "#9aa0b0", fontWeight: 600, letterSpacing: 0.5 }}>{DAYS[d.getDay()].toUpperCase()}</span>
              <span style={{ fontSize: 16, fontWeight: 700, color: sameDay(d, today) ? "#1d7afc" : "#1a1a2e", marginTop: 1 }}>{d.getDate()}</span>
            </div>
          ))}

          <div style={{ position: "relative", height: totalH }}>
            {HOURS.map(h => (
              <div key={h} style={{
                position: "absolute", top: h * ROW_H,
                width: "100%", height: ROW_H,
                display: "flex", alignItems: "flex-start",
                justifyContent: "flex-end", paddingRight: 10, paddingTop: 5,
                fontSize: 10, color: "#b0b8c8", fontWeight: 500,
              }}>{hourLabel(h)}</div>
            ))}
          </div>

          {displayDates.map((d, di) => {
            const colEvents = events.filter(e => e.date === d.toDateString());
            return (
              <div key={di} className="time-col"
                onClick={e => handleColumnClick(e, d)}
                style={{
                  position: "relative",
                  height: totalH,
                  borderLeft: "1px solid #e8eaed",
                  background: sameDay(d, today) ? "#fafeff" : "#fff",
                }}>

                {HOURS.map(h => (
                  <div key={h} style={{
                    position: "absolute", top: h * ROW_H, left: 0, right: 0,
                    borderTop: h === 0 ? "none" : "1px solid #f0f2f5",
                    pointerEvents: "none",
                  }} />
                ))}

                {colEvents.map(ev => {
                  const cat = CATEGORIES[ev.category];
                  const top = ev.startHour * ROW_H + 2;
                  const height = ev.duration * ROW_H - 4;
                  const isShort = ev.duration <= 0.5;
                  return (
                    <div key={ev.id} className="event-pill"
                      onClick={e => { e.stopPropagation(); openEditModal(ev); }}
                      style={{
                        position: "absolute",
                        top, left: 4, right: 4,
                        height,
                        background: cat.light,
                        border: `1.5px solid ${cat.color}55`,
                        borderLeft: `3px solid ${cat.color}`,
                        borderRadius: 6,
                        padding: isShort ? "2px 6px" : "4px 8px",
                        overflow: "hidden",
                        display: "flex",
                        flexDirection: isShort ? "row" : "column",
                        alignItems: isShort ? "center" : "flex-start",
                        gap: isShort ? 4 : 2,
                        zIndex: 1,
                      }}>
                      <span style={{ fontSize: isShort ? 11 : 13, lineHeight: 1, flexShrink: 0 }}>{cat.emoji}</span>
                      <span style={{ fontSize: isShort ? 10 : 11, fontWeight: 600, color: cat.color, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", lineHeight: 1.2 }}>
                        {ev.title}
                      </span>
                      {!isShort && (
                        <span style={{ fontSize: 10, color: "#9aa0b0", lineHeight: 1 }}>
                          {ev.duration < 1 ? `${ev.duration * 60} min` : `${ev.duration}h`}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {modal && (
        <div className="overlay" onClick={() => setModal(null)} style={{
          position: "fixed", inset: 0, background: "#00000040",
          display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200,
        }}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{
            background: "#fff", borderRadius: 16, padding: 28, width: 360,
            boxShadow: "0 20px 60px #00000025",
          }}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 22, color: "#1a1a2e" }}>
              {modal.mode === "add" ? "➕ New Event" : "✏️ Edit Event"}
            </div>

            <label style={lbl}>Event Title</label>
            <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              placeholder="e.g. LeetCode practice..." style={inp}
              onKeyDown={e => e.key === "Enter" && saveEvent()} autoFocus />

            <label style={lbl}>Category</label>
            <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
              {Object.entries(CATEGORIES).map(([key, cat]) => (
                <button key={key} className="cat-chip" onClick={() => setForm(f => ({ ...f, category: key }))} style={{
                  flex: "1 1 30%", minWidth: 90, padding: "9px 4px",
                  border: `1.5px solid ${form.category === key ? cat.color : "#e8eaed"}`,
                  background: form.category === key ? cat.light : "#fafbfc",
                  borderRadius: 8, color: form.category === key ? cat.color : "#9aa0b0",
                  fontSize: 11, fontWeight: 600, cursor: "pointer",
                  fontFamily: "'DM Sans', sans-serif", transition: "all 0.15s",
                }}>
                  <div style={{ fontSize: 16 }}>{cat.emoji}</div>
                  <div style={{ marginTop: 2 }}>{cat.label}</div>
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: 12 }}>
              <div style={{ flex: 1 }}>
                <label style={lbl}>Start Time</label>
                <select value={form.startHour} onChange={e => setForm(f => ({ ...f, startHour: e.target.value }))} style={inp}>
                  {HOURS.map(h => <option key={h} value={h}>{hourLabel(h)}</option>)}
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <label style={lbl}>Duration</label>
                <select value={form.duration} onChange={e => setForm(f => ({ ...f, duration: e.target.value }))} style={inp}>
                  {[0.5,1,1.5,2,3,4].map(d => <option key={d} value={d}>{d === 0.5 ? "30 min" : `${d} hr${d > 1 ? "s" : ""}`}</option>)}
                </select>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              {modal.mode === "edit" && (
                <button onClick={() => deleteEvent(modal.eventId)} style={{
                  flex: 1, padding: 10, background: "#fff0f0",
                  border: "1.5px solid #fca5a5", borderRadius: 8, color: "#ef4444",
                  fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
                }}>🗑 Delete</button>
              )}
              <button onClick={() => setModal(null)} style={{
                flex: 1, padding: 10, background: "#f5f7fa",
                border: "1.5px solid #e8eaed", borderRadius: 8, color: "#6b7280",
                fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
              }}>Cancel</button>
              <button onClick={saveEvent} style={{
                flex: 2, padding: 10, background: "#1d7afc", border: "none",
                borderRadius: 8, color: "#fff", fontSize: 12, fontWeight: 700,
                cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
                boxShadow: "0 2px 8px #1d7afc44",
              }}>Save Event</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const ghostBtn = {
  background: "transparent", border: "1.5px solid #e8eaed",
  color: "#6b7280", borderRadius: 8, padding: "6px 14px",
  fontSize: 18, cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
  transition: "background 0.15s", lineHeight: 1,
};
const lbl = { display: "block", fontSize: 11, color: "#9aa0b0", fontWeight: 600, marginBottom: 6, letterSpacing: 0.3 };
const inp = {
  width: "100%", background: "#fafbfc", border: "1.5px solid #e8eaed", borderRadius: 8,
  padding: "9px 12px", color: "#1a1a2e", fontSize: 13,
  fontFamily: "'DM Sans', sans-serif", marginBottom: 16,
  transition: "border-color 0.15s, box-shadow 0.15s",
};
