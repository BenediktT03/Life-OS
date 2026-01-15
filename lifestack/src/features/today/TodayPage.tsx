import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { GlassCard } from "../../components/GlassCard";
import { dbExecute, dbSelect } from "../../lib/db";
import { isoDate } from "../../lib/date";
import { WorkoutCard } from "./WorkoutCard";
import { WeightCard } from "./WeightCard";
import { PillSelect } from "../../components/PillSelect";

type Habit = { id: string; name: string; icon: string | null };
type HabitLog = { habit_id: string; done: number };
type DayTask = { id: string; slot: number; title: string; done: number; note: string | null };
type Meal = {
  id: string;
  meal_type: string;
  veggies: string | null;
  protein: string | null;
  ffcs: string | null;
  accessories: string | null;
  note: string | null;
  kcal: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  fiber_g: number | null;
};
type Category = { id: string; name: string; kind: string };

function uuid(): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const c: any = (globalThis as any).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

const MEAL_TYPES = ["breakfast", "lunch", "snack", "dinner"] as const;

export function TodayPage() {
  const today = useMemo(() => isoDate(), []);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitDone, setHabitDone] = useState<Record<string, boolean>>({});
  const [tasks, setTasks] = useState<DayTask[]>([]);
  const [meals, setMeals] = useState<Record<string, Meal>>({});
  const [categories, setCategories] = useState<Category[]>([]);
  const [macroOpen, setMacroOpen] = useState<Record<string, boolean>>({});

  const [txAmount, setTxAmount] = useState("");
  const [txCategoryId, setTxCategoryId] = useState<string>("");
  const [txNote, setTxNote] = useState("");

  async function ensureTodayRows(dateIso: string) {
    for (let slot = 1; slot <= 5; slot++) {
      await dbExecute(
        "INSERT OR IGNORE INTO day_tasks (id, date, slot, title, done) VALUES (?, ?, ?, '', 0)",
        [uuid(), dateIso, slot]
      );
    }

    for (const mt of MEAL_TYPES) {
      await dbExecute(
        "INSERT OR IGNORE INTO meals (id, date, meal_type, veggies, protein, ffcs, accessories) VALUES (?, ?, ?, NULL, NULL, NULL, NULL)",
        [uuid(), dateIso, mt]
      );
    }

    await dbExecute("INSERT OR IGNORE INTO day_metrics (date) VALUES (?)", [dateIso]);
  }

  async function loadToday() {
    await ensureTodayRows(today);

    const h = await dbSelect<Habit>(
      "SELECT id, name, icon FROM habits WHERE is_active = 1 ORDER BY name ASC"
    );
    setHabits(h);

    const hl = await dbSelect<HabitLog>(
      "SELECT habit_id, done FROM habit_logs WHERE date = ?",
      [today]
    );
    const map: Record<string, boolean> = {};
    for (const row of hl) map[row.habit_id] = row.done === 1;
    setHabitDone(map);

    const t = await dbSelect<DayTask>(
      "SELECT id, slot, title, done, note FROM day_tasks WHERE date = ? ORDER BY slot ASC",
      [today]
    );
    setTasks(t);

    const m = await dbSelect<Meal>(
      "SELECT id, meal_type, veggies, protein, ffcs, accessories, note, kcal, protein_g, carbs_g, fat_g, fiber_g FROM meals WHERE date = ?",
      [today]
    );
    const mMap: Record<string, Meal> = {};
    for (const row of m) mMap[row.meal_type] = row;
    setMeals(mMap);

    const c = await dbSelect<Category>(
      "SELECT id, name, kind FROM finance_categories ORDER BY kind DESC, name ASC"
    );
    setCategories(c);

    if (!txCategoryId) {
      const firstExpense = c.find((x) => x.kind === "expense");
      if (firstExpense) setTxCategoryId(firstExpense.id);
    }
  }

  useEffect(() => {
    loadToday();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function toggleHabit(habitId: string, next: boolean) {
    setHabitDone((prev) => ({ ...prev, [habitId]: next }));
    await dbExecute(
      "INSERT OR REPLACE INTO habit_logs (id, date, habit_id, done) VALUES (?, ?, ?, ?)",
      [uuid(), today, habitId, next ? 1 : 0]
    );
  }

  async function saveTask(taskId: string, patch: Partial<DayTask>) {
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...patch } : t)));
    const current = tasks.find((t) => t.id === taskId);
    const merged = { ...current, ...patch } as DayTask;
    await dbExecute(
      "UPDATE day_tasks SET title = ?, done = ?, note = ? WHERE id = ?",
      [merged.title ?? "", merged.done ? 1 : 0, merged.note ?? null, taskId]
    );
  }

  async function saveMeal(mealId: string, patch: Partial<Meal>) {
    setMeals((prev) => {
      const current = Object.values(prev).find((m) => m.id === mealId);
      if (!current) return prev;
      const updated = { ...current, ...patch };
      return { ...prev, [updated.meal_type]: updated };
    });

    const current = Object.values(meals).find((m) => m.id === mealId);
    const merged = { ...current, ...patch } as Meal;

    await dbExecute(
      "UPDATE meals SET veggies = ?, protein = ?, ffcs = ?, accessories = ?, note = ?, kcal = ?, protein_g = ?, carbs_g = ?, fat_g = ?, fiber_g = ? WHERE id = ?",
      [
        merged.veggies ?? null,
        merged.protein ?? null,
        merged.ffcs ?? null,
        merged.accessories ?? null,
        merged.note ?? null,
        merged.kcal ?? null,
        merged.protein_g ?? null,
        merged.carbs_g ?? null,
        merged.fat_g ?? null,
        merged.fiber_g ?? null,
        mealId,
      ]
    );
  }

  function numOrNull(v: string): number | null {
    const s = v.trim();
    if (!s) return null;
    const n = Number(s.replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }

  async function addExpense() {
    const amt = Number(String(txAmount).replace(",", "."));
    if (!Number.isFinite(amt) || amt <= 0) return;

    await dbExecute(
      "INSERT INTO finance_transactions (id, date, kind, category_id, amount, note) VALUES (?, ?, 'expense', ?, ?, ?)",
      [uuid(), today, txCategoryId || null, amt, txNote || null]
    );

    setTxAmount("");
    setTxNote("");
  }

  const expenseOptions = categories
    .filter((c) => c.kind === "expense")
    .map((c) => ({ value: c.id, label: c.name }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="grid grid-cols-1 gap-5 lg:grid-cols-2"
    >
      <GlassCard title="Tasks (Top 5)" subtitle="Titel + Checkbox. Optional: Notiz.">
        <div className="space-y-2">
          {tasks.map((t) => (
            <div key={t.id} className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-white"
                  checked={t.done === 1}
                  onChange={(e) => void saveTask(t.id, { done: e.target.checked ? 1 : 0 })}
                />
                <input
                  value={t.title}
                  onChange={(e) => void saveTask(t.id, { title: e.target.value })}
                  placeholder={`Task ${t.slot}…`}
                  className="w-full bg-transparent outline-none text-sm text-white/90 placeholder:text-white/40"
                />
              </div>
              <div className="mt-2">
                <input
                  value={t.note ?? ""}
                  onChange={(e) => void saveTask(t.id, { note: e.target.value })}
                  placeholder="Notiz (optional)…"
                  className="w-full bg-transparent outline-none text-xs text-white/70 placeholder:text-white/30"
                />
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassCard title="Habits" subtitle="Schnell abhaken.">
        <div className="space-y-2 text-sm">
          {habits.map((h) => (
            <label
              key={h.id}
              className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-3 py-2"
            >
              <div className="flex items-center gap-2">
                <span className="opacity-90">{h.icon ?? "•"}</span>
                <span className="text-white/85">{h.name}</span>
              </div>
              <input
                type="checkbox"
                className="h-4 w-4 accent-white"
                checked={!!habitDone[h.id]}
                onChange={(e) => void toggleHabit(h.id, e.target.checked)}
              />
            </label>
          ))}
        </div>
        <div className="mt-3 text-xs text-white/55">
          Nächster Schritt: Habit-Standards + Weekly Goals + Kalender.
        </div>
      </GlassCard>

      <GlassCard
        title="Food (Plan / Log)"
        subtitle="Veggies / Protein / FFCs / Accessories + optionale Makros"
        className="lg:col-span-2"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {MEAL_TYPES.map((mt) => {
            const row = meals[mt];
            if (!row) return null;

            const label =
              mt === "breakfast" ? "Breakfast" : mt === "lunch" ? "Lunch" : mt === "snack" ? "Snack" : "Dinner";

            const open = !!macroOpen[mt];

            return (
              <div key={mt} className="rounded-3xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold">{label}</div>
                  <button
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/75 hover:bg-white/10"
                    onClick={() => setMacroOpen((p) => ({ ...p, [mt]: !open }))}
                  >
                    {open ? "Hide macros" : "Macros"}
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <input
                    value={row.veggies ?? ""}
                    onChange={(e) => void saveMeal(row.id, { veggies: e.target.value })}
                    placeholder="Veggies…"
                    className="rounded-full border border-white/10 bg-black/10 px-4 py-2 text-sm outline-none placeholder:text-white/30"
                  />
                  <input
                    value={row.protein ?? ""}
                    onChange={(e) => void saveMeal(row.id, { protein: e.target.value })}
                    placeholder="Protein…"
                    className="rounded-full border border-white/10 bg-black/10 px-4 py-2 text-sm outline-none placeholder:text-white/30"
                  />
                  <input
                    value={row.ffcs ?? ""}
                    onChange={(e) => void saveMeal(row.id, { ffcs: e.target.value })}
                    placeholder="FFCs…"
                    className="rounded-full border border-white/10 bg-black/10 px-4 py-2 text-sm outline-none placeholder:text-white/30"
                  />
                  <input
                    value={row.accessories ?? ""}
                    onChange={(e) => void saveMeal(row.id, { accessories: e.target.value })}
                    placeholder="Accessories…"
                    className="rounded-full border border-white/10 bg-black/10 px-4 py-2 text-sm outline-none placeholder:text-white/30"
                  />
                </div>

                {open ? (
                  <div className="mt-3 grid grid-cols-5 gap-2">
                    <input
                      value={row.kcal ?? ""}
                      onChange={(e) => void saveMeal(row.id, { kcal: numOrNull(e.target.value) as any })}
                      placeholder="kcal"
                      className="rounded-full border border-white/10 bg-black/10 px-3 py-2 text-xs outline-none placeholder:text-white/30"
                    />
                    <input
                      value={row.protein_g ?? ""}
                      onChange={(e) => void saveMeal(row.id, { protein_g: numOrNull(e.target.value) })}
                      placeholder="P"
                      className="rounded-full border border-white/10 bg-black/10 px-3 py-2 text-xs outline-none placeholder:text-white/30"
                    />
                    <input
                      value={row.carbs_g ?? ""}
                      onChange={(e) => void saveMeal(row.id, { carbs_g: numOrNull(e.target.value) })}
                      placeholder="C"
                      className="rounded-full border border-white/10 bg-black/10 px-3 py-2 text-xs outline-none placeholder:text-white/30"
                    />
                    <input
                      value={row.fat_g ?? ""}
                      onChange={(e) => void saveMeal(row.id, { fat_g: numOrNull(e.target.value) })}
                      placeholder="F"
                      className="rounded-full border border-white/10 bg-black/10 px-3 py-2 text-xs outline-none placeholder:text-white/30"
                    />
                    <input
                      value={row.fiber_g ?? ""}
                      onChange={(e) => void saveMeal(row.id, { fiber_g: numOrNull(e.target.value) })}
                      placeholder="Fiber"
                      className="rounded-full border border-white/10 bg-black/10 px-3 py-2 text-xs outline-none placeholder:text-white/30"
                    />
                  </div>
                ) : null}

                <input
                  value={row.note ?? ""}
                  onChange={(e) => void saveMeal(row.id, { note: e.target.value })}
                  placeholder="Notiz (optional)…"
                  className="mt-3 w-full bg-transparent outline-none text-xs text-white/70 placeholder:text-white/30"
                />
              </div>
            );
          })}
        </div>
      </GlassCard>

      <GlassCard title="Finance Quick Add" subtitle="Einheitlicher Pill-Select.">
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-2">
            <input
              value={txAmount}
              onChange={(e) => setTxAmount(e.target.value)}
              placeholder="Betrag (z.B. 12.50)"
              className="rounded-full border border-white/10 bg-black/10 px-4 py-2 text-sm outline-none placeholder:text-white/30"
            />
            <PillSelect
              value={txCategoryId}
              options={expenseOptions}
              onChange={setTxCategoryId}
              placeholder="Kategorie…"
            />
          </div>

          <input
            value={txNote}
            onChange={(e) => setTxNote(e.target.value)}
            placeholder="Notiz (optional)…"
            className="w-full rounded-full border border-white/10 bg-black/10 px-4 py-2 text-sm outline-none placeholder:text-white/30"
          />
          <button
            onClick={() => void addExpense()}
            className="w-full rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm hover:bg-white/15"
          >
            Expense speichern
          </button>
        </div>
      </GlassCard>

      <WeightCard dateIso={today} />

      <WorkoutCard dateIso={today} className="lg:col-span-2" />
    </motion.div>
  );
}

