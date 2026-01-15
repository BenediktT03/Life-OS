import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { dbExecute, dbSelect } from "../../lib/db";

type Status = "planned" | "done" | "skipped";
type ItemType = "task" | "appointment" | "reminder" | "custom";

type CalendarItem = {
  id: string;
  type: ItemType;
  title: string;
  date: string; // YYYY-MM-DD
  start_dt: string | null; // YYYY-MM-DDTHH:MM
  end_dt: string | null;
  all_day: number; // 1/0
  status: Status;
  note: string | null;
  updated_at: string | null;
};

type MonthAggRow = {
  date: string; // YYYY-MM-DD
  todo_total: number;
  todo_done: number;
  all_total: number;
  all_done: number;
};

type DayState = "neutral" | "good" | "bad";

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function isoDate(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function parseIsoDate(s: string) {
  const [y, m, d] = s.split("-").map((x) => Number(x));
  return new Date(y, (m || 1) - 1, d || 1);
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function addDays(d: Date, days: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}

function addMonths(d: Date, months: number) {
  return new Date(d.getFullYear(), d.getMonth() + months, 1);
}

function startOfGrid(monthStart: Date) {
  // Monday-first grid
  const jsDay = monthStart.getDay(); // 0=Sun..6=Sat
  const mondayIndex = (jsDay + 6) % 7; // 0=Mon..6=Sun
  return addDays(monthStart, -mondayIndex);
}

function makeGridDays(monthBase: Date) {
  const mStart = startOfMonth(monthBase);
  const gridStart = startOfGrid(mStart);
  const days: Date[] = [];
  for (let i = 0; i < 42; i++) days.push(addDays(gridStart, i));
  return days;
}

function fmtMonthYear(d: Date) {
  return d.toLocaleString("de-CH", { month: "long", year: "numeric" });
}

function hmFromStart(start_dt: string | null) {
  if (!start_dt) return "";
  const t = start_dt.split("T")[1] || "";
  return t.slice(0, 5);
}

function safeUUID() {
  const g = globalThis as unknown as { crypto?: { randomUUID?: () => string } };
  return g.crypto?.randomUUID?.() ?? `id_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

function parseQuickAdd(raw: string): { type: ItemType; title: string; all_day: number; start_dt: string | null } {
  const txt = raw.trim();
  const m = txt.match(/^(\d{1,2})([:.](\d{2}))\s+(.*)$/) || txt.match(/^(\d{1,2})\s+(.*)$/);
  if (m) {
    const hh = Number(m[1]);
    const mm = m[3] ? Number(m[3]) : 0;
    const title = (m[4] ?? m[2] ?? "").trim();
    if (title) return { type: "appointment", title, all_day: 0, start_dt: `T${pad2(hh)}:${pad2(mm)}` };
  }
  return { type: "task", title: txt, all_day: 1, start_dt: null };
}

export function CalendarPage() {
  const [sp] = useSearchParams();
  const todayIso = useMemo(() => isoDate(new Date()), []);

  const initialSelected = useMemo(() => {
    const q = sp.get("date");
    if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
    return todayIso;
  }, [sp, todayIso]);

  const [monthBase, setMonthBase] = useState<Date>(() => startOfMonth(parseIsoDate(initialSelected)));
  const [selected, setSelected] = useState<string>(initialSelected);

  const [quick, setQuick] = useState("");
  const [items, setItems] = useState<CalendarItem[]>([]);
  const [monthAgg, setMonthAgg] = useState<Record<string, MonthAggRow>>({});

  const gridDays = useMemo(() => makeGridDays(monthBase), [monthBase]);
  const monthStartIso = useMemo(() => isoDate(gridDays[0]), [gridDays]);
  const monthEndIso = useMemo(() => isoDate(gridDays[gridDays.length - 1]), [gridDays]);

  const dayProgress = useMemo(() => {
    const total = items.length;
    const done = items.filter((i) => i.status === "done").length;
    return { total, done };
  }, [items]);

  const dayItemsSorted = useMemo(() => {
    // Undone first; then all-day before timed; timed sorted by time
    const copy = [...items];
    copy.sort((a, b) => {
      const aDone = a.status === "done" ? 1 : 0;
      const bDone = b.status === "done" ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;

      const aTimed = a.all_day === 1 ? 0 : 1;
      const bTimed = b.all_day === 1 ? 0 : 1;
      if (aTimed !== bTimed) return aTimed - bTimed;

      const at = hmFromStart(a.start_dt) || "99:99";
      const bt = hmFromStart(b.start_dt) || "99:99";
      if (at !== bt) return at.localeCompare(bt);

      return (a.title || "").localeCompare(b.title || "");
    });
    return copy;
  }, [items]);

  function dayStateFor(dateIso: string): DayState {
    const a = monthAgg[dateIso];
    if (!a) return "neutral";

    // Primary: To-dos (task + all_day)
    if (a.todo_total > 0) return a.todo_done >= a.todo_total ? "good" : "bad";

    // Fallback: any items
    if (a.all_total > 0) return a.all_done >= a.all_total ? "good" : "bad";

    return "neutral";
  }

  async function loadDay() {
    const rows = await dbSelect<CalendarItem>(
      "SELECT * FROM calendar_items WHERE date = ? ORDER BY all_day ASC, start_dt ASC",
      [selected]
    );
    setItems(rows);
  }

  async function loadMonthAgg() {
    // Robust even if date somehow contains time: use substr(date,1,10)
    const rows = await dbSelect<MonthAggRow>(
      `
      SELECT
        substr(date,1,10) as date,
        SUM(CASE WHEN type='task' AND all_day=1 THEN 1 ELSE 0 END) as todo_total,
        SUM(CASE WHEN type='task' AND all_day=1 AND status='done' THEN 1 ELSE 0 END) as todo_done,
        COUNT(*) as all_total,
        SUM(CASE WHEN status='done' THEN 1 ELSE 0 END) as all_done
      FROM calendar_items
      WHERE substr(date,1,10) >= ? AND substr(date,1,10) <= ?
      GROUP BY substr(date,1,10)
      `,
      [monthStartIso, monthEndIso]
    );

    const map: Record<string, MonthAggRow> = {};
    for (const r of rows) {
      map[r.date] = {
        date: r.date,
        todo_total: Number(r.todo_total) || 0,
        todo_done: Number(r.todo_done) || 0,
        all_total: Number(r.all_total) || 0,
        all_done: Number(r.all_done) || 0,
      };
    }
    setMonthAgg(map);
  }

  useEffect(() => {
    void loadDay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  useEffect(() => {
    void loadMonthAgg();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthStartIso, monthEndIso]);

  async function toggleDone(it: CalendarItem) {
    const next: Status = it.status === "done" ? "planned" : "done";
    await dbExecute("UPDATE calendar_items SET status = ?, updated_at = ? WHERE id = ?", [
      next,
      new Date().toISOString(),
      it.id,
    ]);
    await loadDay();
    await loadMonthAgg();
  }

  async function deleteItem(id: string) {
    await dbExecute("DELETE FROM calendar_items WHERE id = ?", [id]);
    await loadDay();
    await loadMonthAgg();
  }

  async function addQuick() {
    const raw = quick.trim();
    if (!raw) return;

    const parsed = parseQuickAdd(raw);
    if (!parsed.title) return;

    const id = safeUUID();
    const start_dt = parsed.start_dt ? `${selected}${parsed.start_dt}` : null;

    await dbExecute(
      `
      INSERT INTO calendar_items (id,type,title,date,start_dt,end_dt,all_day,status,priority,note,updated_at)
      VALUES (?,?,?,?,?,?,?,?,NULL,NULL,?)
      `,
      [id, parsed.type, parsed.title, selected, start_dt, null, parsed.all_day, "planned", new Date().toISOString()]
    );

    setQuick("");
    await loadDay();
    await loadMonthAgg();
  }

  function pickDay(d: Date) {
    const iso = isoDate(d);
    setSelected(iso);
    setMonthBase(startOfMonth(d));
  }

  function jumpToday() {
    const t = parseIsoDate(todayIso);
    setMonthBase(startOfMonth(t));
    setSelected(todayIso);
  }

  return (
    <div className="h-full w-full overflow-hidden p-4">
      <div className="grid h-full grid-cols-[360px_1fr] gap-4 overflow-hidden">
        {/* LEFT: Month picker */}
        <section className="glass-strong h-full overflow-hidden rounded-[28px] p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold">Month</div>
              <div className="text-[11px] text-white/55">{fmtMonthYear(monthBase)}</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMonthBase((m) => addMonths(m, -1))}
                className="h-9 w-9 rounded-full border border-white/12 bg-white/7 hover:bg-white/12"
                title="Prev month"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => setMonthBase((m) => addMonths(m, 1))}
                className="h-9 w-9 rounded-full border border-white/12 bg-white/7 hover:bg-white/12"
                title="Next month"
              >
                →
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-2 text-[11px] text-white/45">
            {["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((d) => (
              <div key={d} className="text-center">
                {d}
              </div>
            ))}
          </div>

          <div className="mt-2 grid grid-cols-7 gap-2">
            {gridDays.map((d, idx) => {
              const iso = isoDate(d);
              const inMonth = d.getMonth() === monthBase.getMonth();
              const isSelected = iso === selected;
              const isToday = iso === todayIso;

              const state = dayStateFor(iso);

              const prevSame =
                idx % 7 !== 0 &&
                state !== "neutral" &&
                dayStateFor(isoDate(gridDays[idx - 1])) === state;

              const nextSame =
                idx % 7 !== 6 &&
                state !== "neutral" &&
                dayStateFor(isoDate(gridDays[idx + 1])) === state;

                const GAP_PX = 8;

                return (
                  <div key={iso} className="relative h-11 w-full overflow-visible">
                    {/* Highlighter: exakt Kastenhöhe, deckt gap ab (nur nach rechts erweitern) */}
                    {state !== "neutral" ? (
                      <div
                        className={[
                          "absolute inset-0 z-0 pointer-events-none",
                          state === "good" ? "bg-green-500/40" : "bg-red-500/40",
                
                          // Rundungen nur an den Enden des Runs
                          prevSame && nextSame
                            ? "rounded-none"
                            : prevSame
                            ? "rounded-l-none rounded-r-2xl"
                            : nextSame
                            ? "rounded-l-2xl rounded-r-none"
                            : "rounded-2xl",
                        ].join(" ")}
                        style={{
                          left: "0px",
                          right: nextSame ? `-${GAP_PX}px` : "0px", // deckt den Zwischenraum ab
                        }}
                      />
                    ) : null}
                
                    <button
                      type="button"
                      onClick={() => pickDay(d)}
                      className={[
                        "relative z-10 h-11 w-full rounded-2xl text-sm transition",
                        inMonth ? "text-white/95" : "text-white/40",
                
                        // WICHTIG: Bei Streak darf der Button NICHTS aufhellen
                        state !== "neutral"
                          ? "bg-transparent border border-transparent shadow-none"
                          : "bg-white/6 border border-white/10 hover:bg-white/10",
                
                        // Selection/Today nur als Ring/Outline
                        isSelected ? "ring-2 ring-white/25" : "",
                        isToday ? "ring-1 ring-white/20" : "",
                      ].join(" ")}
                      title={iso}
                    >
                      {d.getDate()}
                    </button>
                  </div>
                );
                  
                  
            })}
          </div>

          <div className="mt-4 flex items-center justify-between">
            <div className="text-[11px] text-white/45">Selected: {selected}</div>
            <button
              type="button"
              onClick={jumpToday}
              className="rounded-full border border-white/12 bg-white/8 px-4 py-2 text-sm hover:bg-white/12"
            >
              Heute
            </button>
          </div>

          <div className="mt-3 text-[11px] text-white/45">
            Marker-Logik: Wenn To-dos existieren → grün/rot anhand To-dos. Sonst fallback auf alle Einträge.
          </div>
        </section>

        {/* RIGHT: Selected day list + quick add */}
        <section className="glass-strong h-full overflow-hidden rounded-[28px] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">Day</div>
              <div className="text-[11px] text-white/55">{selected}</div>
            </div>

            {/* Progress bar: green done, red open */}
            <div className="flex items-center gap-3">
              <div className="text-[11px] text-white/55">
                {dayProgress.done}/{dayProgress.total}
              </div>
              <div className="h-2 w-[180px] overflow-hidden rounded-full border border-white/10 bg-red-500/20">
                <div
                  className="h-full bg-green-500/55"
                  style={{
                    width:
                      dayProgress.total > 0
                        ? `${Math.round((dayProgress.done / dayProgress.total) * 100)}%`
                        : "0%",
                  }}
                />
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <input
              value={quick}
              onChange={(e) => setQuick(e.target.value)}
              placeholder='Add: "15:00 Zahnarzt" oder "Steuern"'
              className="flex-1 rounded-full border border-white/10 bg-black/10 px-4 py-2 text-sm outline-none placeholder:text-white/30"
              onKeyDown={(e) => {
                if (e.key === "Enter") void addQuick();
              }}
            />
            <button
              type="button"
              onClick={() => void addQuick()}
              className="rounded-full border border-white/12 bg-white/10 px-5 py-2 text-sm hover:bg-white/14"
            >
              Add
            </button>
          </div>

          <div className="mt-2 text-[11px] text-white/45">
            Uhrzeit vorne = Termin. Ohne Uhrzeit = To-do. Termine zählen auch im Tages-Progress.
          </div>

          {/* LIST */}
          <div className="mt-4 flex h-[calc(100%-132px)] flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/6 p-3">
            <div className="mb-2 flex items-center justify-between">
              <div className="text-xs text-white/55">Today list</div>
              <div className="text-[11px] text-white/45">Checkbox = done, Trash = delete</div>
            </div>

            <div className="flex-1 overflow-auto pr-1">
              {dayItemsSorted.length ? (
                <div className="space-y-2">
                  {dayItemsSorted.map((it) => {
                    const done = it.status === "done";
                    const time = it.all_day === 1 ? "" : hmFromStart(it.start_dt);

                    return (
                      <div
                        key={it.id}
                        className={[
                          "flex items-center gap-3 rounded-2xl border px-3 py-2",
                          done ? "border-white/12 bg-white/8" : "border-white/10 bg-black/10 hover:bg-white/8",
                        ].join(" ")}
                      >
                        <button
                          type="button"
                          onClick={() => void toggleDone(it)}
                          className={[
                            "h-6 w-6 rounded-full border grid place-items-center text-xs",
                            done ? "border-white/20 bg-green-500/20" : "border-white/14 bg-white/5 hover:bg-white/10",
                          ].join(" ")}
                          title="Toggle done"
                        >
                          {done ? "✓" : ""}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-3">
                            <div
                              className={[
                                "min-w-0 truncate text-sm font-semibold",
                                done ? "text-white/65 line-through" : "text-white/95",
                              ].join(" ")}
                            >
                              {it.title}
                            </div>
                            <div className="shrink-0 text-[11px] text-white/55">{time ? time : ""}</div>
                          </div>
                          <div className="mt-0.5 text-[11px] text-white/50">{it.type}</div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void deleteItem(it.id);
                          }}
                          className="h-9 w-9 rounded-full border border-white/12 bg-white/7 hover:bg-white/12 grid place-items-center"
                          title="Delete"
                        >
                          <Trash2 size={16} className="opacity-80" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid h-full place-items-center text-sm text-white/45">
                  Keine Einträge. Add oben nutzen.
                </div>
              )}
            </div>

            <div className="mt-3 text-[11px] text-white/45">
              Sortierung: offene zuerst, erledigte unten.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
