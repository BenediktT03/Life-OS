import { useEffect, useMemo, useState } from "react";
import { dbExecute, dbSelect } from "../../lib/db";
import { ProgressRing } from "../../components/ProgressRing";
import { Trash2 } from "lucide-react";

type Status = "planned" | "done" | "skipped";
type ItemType = "task" | "appointment" | "reminder" | "custom";

type CalendarItem = {
  id: string;
  type: ItemType;
  title: string;
  date: string;
  start_dt: string | null;
  all_day: number;
  status: Status;
};

function pad2(n: number) {
  return String(n).padStart(2, "0");
}
function iso(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function isoToday(): string {
  return iso(new Date());
}
function timeOf(it: CalendarItem) {
  return it.start_dt ? it.start_dt.slice(11, 16) : "";
}

const statusRank: Record<Status, number> = { planned: 0, skipped: 1, done: 2 };
function compareOpenFirst(a: CalendarItem, b: CalendarItem) {
  const ra = statusRank[a.status] ?? 9;
  const rb = statusRank[b.status] ?? 9;
  if (ra !== rb) return ra - rb;
  const ta = timeOf(a);
  const tb = timeOf(b);
  if (ta !== tb) return ta.localeCompare(tb);
  return a.title.localeCompare(b.title);
}

export function DashboardPage() {
  const today = useMemo(() => isoToday(), []);
  const [tasks, setTasks] = useState<CalendarItem[]>([]);
  const [timed, setTimed] = useState<CalendarItem[]>([]);
  const [week, setWeek] = useState<{ date: string; done: number; total: number }[]>([]);
  const [text, setText] = useState("");

  // Progress zählt ALLES: Timed + To-dos
  const doneCount = useMemo(
    () => [...tasks, ...timed].filter((t) => t.status === "done").length,
    [tasks, timed]
  );
  const totalCount = useMemo(() => tasks.length + timed.length, [tasks, timed]);

  async function loadToday() {
    const t = await dbSelect<CalendarItem>(
      `SELECT id,type,title,date,start_dt,all_day,status
       FROM calendar_items
       WHERE date = ? AND type='task' AND all_day=1`,
      [today]
    );

    const ti = await dbSelect<CalendarItem>(
      `SELECT id,type,title,date,start_dt,all_day,status
       FROM calendar_items
       WHERE date = ? AND NOT (type='task' AND all_day=1)`,
      [today]
    );

    setTasks(t.sort(compareOpenFirst));
    setTimed(ti.sort(compareOpenFirst));
  }

  async function loadWeek() {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 6);

    const startIso = iso(start);
    const endIso = iso(end);

    const rows = await dbSelect<{ date: string; done: number; total: number }>(
      `
      SELECT date,
             SUM(CASE WHEN status='done' THEN 1 ELSE 0 END) as done,
             COUNT(*) as total
      FROM calendar_items
      WHERE date BETWEEN ? AND ?
      GROUP BY date
      ORDER BY date
      `,
      [startIso, endIso]
    );

    const map = new Map(rows.map((r) => [r.date, { done: Number(r.done) || 0, total: Number(r.total) || 0 }]));
    const out: { date: string; done: number; total: number }[] = [];

    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const k = iso(d);
      out.push(map.get(k) ? { date: k, ...map.get(k)! } : { date: k, done: 0, total: 0 });
    }
    setWeek(out);
  }

  useEffect(() => {
    void loadToday();
    void loadWeek();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addTask() {
    const title = text.trim();
    if (!title) return;

    const id = globalThis.crypto?.randomUUID?.() ?? `id_${Date.now()}`;
    await dbExecute(
      `
      INSERT INTO calendar_items (id,type,title,date,start_dt,end_dt,all_day,status,priority,note,updated_at)
      VALUES (?,?,?,?,NULL,NULL,1,'planned',NULL,NULL,?)
      `,
      [id, "task", title, today, new Date().toISOString()]
    );

    setText("");
    await loadToday();
    await loadWeek();
  }

  async function toggle(id: string, current: Status) {
    const next: Status = current === "done" ? "planned" : "done";
    await dbExecute("UPDATE calendar_items SET status=?, updated_at=? WHERE id=?", [
      next,
      new Date().toISOString(),
      id,
    ]);
    await loadToday();
    await loadWeek();
  }

  async function remove(id: string) {
    await dbExecute("DELETE FROM calendar_items WHERE id=?", [id]);
    await loadToday();
    await loadWeek();
  }

  return (
    <div className="h-full w-full overflow-hidden p-4">
      <div className="glass-strong h-full rounded-[28px] p-5 overflow-hidden">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-lg font-semibold">Today</div>
            <div className="text-[11px] text-white/55">{today}</div>
          </div>
          <div className="text-[11px] text-white/45">
            Heute-Liste + Progress (Termine zählen mit).
          </div>
        </div>

        <div className="mt-5 grid h-[calc(100%-60px)] grid-cols-[1fr_420px] gap-4 overflow-hidden">
          {/* Left: Today list */}
          <div className="rounded-[24px] border border-white/10 bg-white/6 p-4 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold">Today List</div>
              <div className="text-[11px] text-white/55">Offen oben, erledigt unten</div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void addTask();
                }}
                placeholder="Neue To-do…"
                className="flex-1 rounded-full border border-white/10 bg-black/10 px-4 py-2 text-sm outline-none placeholder:text-white/30"
              />
              <button
                type="button"
                onClick={() => void addTask()}
                className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm hover:bg-white/15"
              >
                Add
              </button>
            </div>

            <div className="mt-4 flex-1 overflow-auto pr-1">
              <div className="mb-2 text-[11px] uppercase tracking-wide text-white/40">Timed</div>
              {timed.length ? (
                <div className="space-y-2">
                  {timed.map((t) => (
                    <div
                      key={t.id}
                      className={[
                        "flex items-center gap-3 rounded-2xl border p-3",
                        t.status === "done"
                          ? "border-white/15 bg-white/12"
                          : "border-white/10 bg-black/10 hover:bg-white/10",
                      ].join(" ")}
                    >
                      <button
                        type="button"
                        onClick={() => void toggle(t.id, t.status)}
                        className={[
                          "h-5 w-5 rounded-md border grid place-items-center",
                          t.status === "done"
                            ? "border-green-400/60 bg-green-500/20"
                            : "border-white/20 bg-white/5",
                        ].join(" ")}
                      >
                        {t.status === "done" ? <span className="text-green-300 text-xs">✓</span> : null}
                      </button>

                      <div className="w-[52px] text-sm font-semibold text-white/80">
                        {timeOf(t) || "--:--"}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-white/90 truncate">{t.title}</div>
                        <div className="text-[11px] text-white/50">{t.type}</div>
                      </div>

                      <button
                        type="button"
                        onClick={() => void remove(t.id)}
                        className="rounded-xl border border-white/10 bg-white/6 p-2 text-white/70 hover:bg-white/10"
                        aria-label="delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mb-6 text-sm text-white/45">Keine Termine.</div>
              )}

              <div className="mt-6 mb-2 text-[11px] uppercase tracking-wide text-white/40">To-dos</div>
              {tasks.length === 0 ? (
                <div className="text-sm text-white/45">Keine To-dos.</div>
              ) : (
                <div className="space-y-2">
                  {tasks.map((t) => (
                    <div
                      key={t.id}
                      className={[
                        "flex items-center gap-3 rounded-2xl border p-3",
                        t.status === "done"
                          ? "border-white/15 bg-white/12"
                          : "border-white/10 bg-black/10 hover:bg-white/10",
                      ].join(" ")}
                    >
                      <button
                        type="button"
                        onClick={() => void toggle(t.id, t.status)}
                        className={[
                          "h-5 w-5 rounded-md border grid place-items-center",
                          t.status === "done"
                            ? "border-green-400/60 bg-green-500/20"
                            : "border-white/20 bg-white/5",
                        ].join(" ")}
                      >
                        {t.status === "done" ? <span className="text-green-300 text-xs">✓</span> : null}
                      </button>

                      <div
                        className={[
                          "flex-1 text-sm",
                          t.status === "done" ? "text-white/60 line-through" : "text-white",
                        ].join(" ")}
                      >
                        {t.title}
                      </div>

                      <button
                        type="button"
                        onClick={() => void remove(t.id)}
                        className="rounded-xl border border-white/10 bg-white/6 p-2 text-white/70 hover:bg-white/10"
                        aria-label="delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Progress */}
          <div className="flex h-full flex-col gap-4 overflow-hidden">
            <div className="rounded-[24px] border border-white/10 bg-white/6 p-4">
              <div className="text-sm font-semibold mb-3">Progress</div>
              <ProgressRing done={doneCount} total={totalCount} label="Today" />
            </div>

            <div className="rounded-[24px] border border-white/10 bg-white/6 p-4 flex-1 overflow-hidden">
              <div className="text-sm font-semibold">Last 7 days</div>
              <div className="mt-1 text-[11px] text-white/55">
                Grün erledigt, Rot offen (Termine + To-dos).
              </div>

              <div className="mt-4 grid grid-cols-7 gap-2 items-end h-[140px]">
                {week.map((d) => {
                  const pct = d.total <= 0 ? 0 : d.done / d.total;
                  const label = d.date.slice(8, 10);
                  return (
                    <div key={d.date} className="flex flex-col items-center gap-2">
                      <div className="w-full rounded-full bg-red-500/25 h-[120px] overflow-hidden flex items-end">
                        <div className="w-full bg-green-500/85" style={{ height: `${Math.round(pct * 100)}%` }} />
                      </div>
                      <div className="text-[10px] text-white/45">{label}</div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 text-[11px] text-white/45">
                Tipp: Termine kannst du (falls du willst) ebenfalls abhaken → dann zählt’s als “done”.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
